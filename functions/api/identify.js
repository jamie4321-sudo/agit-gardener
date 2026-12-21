// 사진으로 식물 찾기 (Cloudflare Pages Functions · POST /api/identify)
// 휴대폰에서 줄인 사진 1장을 받아 Pl@ntNet 식물 판별 API에 넘기고, 필요한 칸만 돌려줘요.
// Pl@ntNet 열쇠는 코드에 없어요 → Cloudflare Pages 설정 > 환경 변수(비밀) PLANTNET_KEY 에 넣어요.
// 무료: 하루 500건 (UTC 자정 = 한국 오전 9시에 다시 채워져요)
const API = "https://my-api.plantnet.org/v2/identify/all";
const MAX = 8 * 1024 * 1024;   // 휴대폰에서 짧은 쪽 1280px 로 줄여 보내니 보통 0.5~1MB

const okOrigin = o => { try { const h = new URL(o).hostname; return h === "agit-gardener.pages.dev" || h.endsWith(".agit-gardener.pages.dev") || h === "localhost" || h === "127.0.0.1"; } catch { return false; } };
const out = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function ask(key, img, lang, noReject = false) {
  const fd = new FormData();
  fd.append("images", img, "plant.jpg");
  fd.append("organs", "auto");
  const q = new URLSearchParams({ "api-key": key, "nb-results": "10", "include-related-images": "false", lang });
  if (noReject) q.set("no-reject", "true");   // 배경(사무실·화분)이 많아 "식물 아님"으로 거절될 때 한 번 더
  return fetch(`${API}?${q}`, { method: "POST", body: fd });
}

export async function onRequestPost({ request, env }) {
  if (!okOrigin(request.headers.get("Origin") || "")) return out({ error: "forbidden" }, 403);
  const KEY = (env.PLANTNET_KEY || env.PLANTNET_API_KEY || env.PLANT_NET_KEY || "").trim();
  if (!KEY) return out({ error: "nokey" }, 503);

  let img;
  try { img = (await request.formData()).get("image"); } catch { return out({ error: "bad" }, 400); }
  if (!img || typeof img === "string" || !img.size) return out({ error: "bad" }, 400);
  if (img.size > MAX) return out({ error: "big" }, 413);

  let r = await ask(KEY, img, "ko");
  if (r.status === 400) r = await ask(KEY, img, "en");   // 한국어 이름이 안 되면 영어로
  let weak = false;
  if (r.status === 404) { r = await ask(KEY, img, "en", true); weak = true; }   // 거절되면 거절 없이 다시 물어봐요
  if (r.status === 404) return out({ results: [], notPlant: true });   // 그래도 식물을 못 찾음
  if (r.status === 429) return out({ error: "quota" }, 429);
  if (!r.ok) return out({ error: "upstream", status: r.status }, 502);

  const j = await r.json();
  const nm = x => x?.scientificNameWithoutAuthor || "";
  return out({
    results: (j.results || []).map(x => ({
      score: x.score,
      sci: nm(x.species),
      genus: nm(x.species?.genus),
      family: nm(x.species?.family),
      common: (x.species?.commonNames || []).slice(0, 3),
    })),
    left: j.remainingIdentificationRequests ?? null,
    weak,
  });
}
export const onRequestGet = () => new Response("agit-gardener identify", { status: 200 });
