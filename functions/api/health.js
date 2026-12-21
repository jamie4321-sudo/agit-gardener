// 사진으로 식물 건강 체크 (Cloudflare Pages Functions · POST /api/health)
// 줄인 사진 1장 + (Pl@ntNet이 찾은) 식물 이름·도감 관리 기준을 받아 Gemini에게 상태를 물어봐요.
// 열쇠는 코드에 없어요 → Cloudflare Pages 설정 > 환경 변수(비밀) GEMINI_KEY (Google AI Studio에서 발급)
// 모델을 바꾸려면 환경 변수 GEMINI_MODEL (기본 gemini-flash-latest)
// 진단이 아니라 "보이는 증상 1차 체크"예요. 병명을 단정하지 않게 지시해요.
const MAX = 4 * 1024 * 1024;
const okOrigin = o => { try { const h = new URL(o).hostname; return h === "agit-gardener.pages.dev" || h.endsWith(".agit-gardener.pages.dev") || h === "localhost" || h === "127.0.0.1"; } catch { return false; } };
const out = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const cut = (s, n) => String(s || "").slice(0, n);

const SCHEMA = {
  type: "OBJECT",
  properties: {
    photoOk: { type: "BOOLEAN", description: "식물 상태를 볼 수 있는 사진인지 (너무 멀거나 흐리거나 식물이 아니면 false)" },
    status: { type: "STRING", enum: ["good", "watch", "act"], description: "good 건강 · watch 지켜보기 · act 바로 조치" },
    summary: { type: "STRING", description: "한 문장 요약, 쉬운 말" },
    signs: { type: "ARRAY", items: { type: "STRING" }, description: "사진에서 실제로 보이는 증상 (최대 4개, 보이지 않으면 빈 배열)" },
    todo: { type: "ARRAY", items: { type: "STRING" }, description: "가드너가 오늘 할 일 (최대 3개, 짧게)" },
    cause: { type: "STRING", description: "의심되는 원인 한 줄 (확실하지 않으면 '의심'이라고 표현)" },
    confidence: { type: "STRING", enum: ["high", "mid", "low"] },
    issue: { type: "BOOLEAN", description: "관리자에게 현장 이슈로 올려야 하는지 (해충, 급격한 시듦, 썩음, 넘어짐 등)" },
  },
  required: ["photoOk", "status", "summary", "signs", "todo", "cause", "confidence", "issue"],
};

function prompt(p) {
  return [
    "너는 판교 카카오 아지트 사옥의 실내·외 식물을 돌보는 가드너 팀의 식물 건강 도우미야.",
    "쉬운 말이 필요한 크루도 함께 봐. 아주 쉬운 한국어로, 짧은 문장으로, 존댓말(~해요)로 답해.",
    "사진에서 실제로 보이는 것만 말해. 병명을 단정하지 말고, 보이지 않는 것은 추측하지 마.",
    "오래된 아래 잎 한두 장이 누렇게 되는 것처럼 자연스러운 변화는 good으로 봐.",
    "해충(응애 거미줄, 깍지벌레 흰 솜, 진딧물), 줄기·뿌리 썩음, 갑자기 전체가 시듦, 곰팡이는 act 와 issue=true.",
    p.n ? `이 식물은 '${p.n}'(${p.sci || "학명 모름"})이야.` : "식물 이름은 모르는 상태야. 이름을 맞히려 하지 말고 상태만 봐.",
    p.w ? `우리 팀 물 주기 기준: ${p.w}` : "",
    p.sign ? `우리 팀이 알고 있는 증상과 원인: ${p.sign}` : "",
    p.tip ? `알아두기: ${p.tip}` : "",
    "우리 팀 기준이 사진과 맞으면 그 표현과 조치를 우선 써.",
  ].filter(Boolean).join("\n");
}

export async function onRequestPost({ request, env }) {
  if (!okOrigin(request.headers.get("Origin") || "")) return out({ error: "forbidden" }, 403);
  // 열쇠 이름을 다르게 넣었어도 찾아요 (GEMINI_KEY 권장)
  const KEY = (env.GEMINI_KEY || env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.GOOGLE_AI_KEY || env.GEMINI || "").trim();
  if (!KEY) return out({ error: "nokey" }, 503);

  let fd;
  try { fd = await request.formData(); } catch { return out({ error: "bad" }, 400); }
  const img = fd.get("image");
  if (!img || typeof img === "string" || !img.size) return out({ error: "bad" }, 400);
  if (img.size > MAX) return out({ error: "big" }, 413);
  const p = { n: cut(fd.get("n"), 40), sci: cut(fd.get("sci"), 80), w: cut(fd.get("w"), 300), sign: cut(fd.get("sign"), 300), tip: cut(fd.get("tip"), 300) };

  const bytes = new Uint8Array(await img.arrayBuffer());
  let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const model = env.GEMINI_MODEL || "gemini-flash-latest";

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt(p) }] },
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: img.type || "image/jpeg", data: btoa(bin) } }, { text: "이 식물의 건강 상태를 체크해 줘." }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA },
    }),
  });
  if (r.status === 429) return out({ error: "quota" }, 429);
  if (!r.ok) return out({ error: "upstream", status: r.status }, 502);

  const j = await r.json();
  try {
    const h = JSON.parse(j.candidates?.[0]?.content?.parts?.map(x => x.text || "").join("") || "{}");
    if (!h.status) throw 0;
    return out({
      photoOk: h.photoOk !== false, status: ["good", "watch", "act"].includes(h.status) ? h.status : "watch",
      summary: cut(h.summary, 200), signs: (h.signs || []).slice(0, 4).map(x => cut(x, 80)), todo: (h.todo || []).slice(0, 3).map(x => cut(x, 80)),
      cause: cut(h.cause, 120), confidence: h.confidence || "mid", issue: !!h.issue,
    });
  } catch { return out({ error: "parse" }, 502); }
}
export const onRequestGet = () => new Response("agit-gardener health", { status: 200 });
