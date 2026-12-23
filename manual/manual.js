// 가든 직무 매뉴얼 : 교육 탭 첫 화면. 내용은 manual/data.js, 그림은 manual/img
(function () {
"use strict";
const M = window.AG_MANUAL, DIR = "manual/img/", LS = "ag-manual-seen";
let ctx = null;
const st = () => (ctx.S.mn ||= { tab: "book", v: "home", id: "", i: 0, chk: {} });
const all = () => [...M.lessons, M.pest], lesson = id => all().find(x => x.id === id), esc = s => ctx.esc(s);
const season = () => { const m = new Date().getMonth() + 1; return m < 3 || m > 11 ? "winter" : m < 6 ? "spring" : m < 9 ? "summer" : "autumn"; };
const wide = () => matchMedia("(min-width:1100px)").matches;
const seenKey = () => LS + "-" + (ctx.S.board?.me?.id || "");
const seen = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || "[]"); } catch (e) { return []; } };
const setSeen = id => { const a = new Set(seen()); a.add(id); try { localStorage.setItem(seenKey(), JSON.stringify([...a])); } catch (e) {} };

const P = {
  back: "m15 5-7 7 7 7", next: "m9 5 7 7-7 7", ok: "m5 12.5 4.500 4.500L19 7.500", no: "M6 6l12 12M18 6 6 18",
  cam: "M4 8h3l2-3h6l2 3h3v11H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z", say: "M4 9v6h4l5 4V5L8 9H4ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11",
  find: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 21 21",
  hand: "M8 12V5.500a1.500 1.500 0 0 1 3 0V11M11 10V4a1.500 1.500 0 0 1 3 0v7M14 11V5.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-6 7-3 0-4.500-1.500-6-5l-1.500-3.500c-.500-1.500 1.500-2.500 2.500-1L8 14"
};
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const O = 'stroke="#16160f" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"';
const PIC = {
  drop: `<path fill="#bfe3f5" ${O} d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/>`,
  sun: `<circle cx="12" cy="12" r="4.200" fill="#ffd84d" ${O}/><path fill="none" ${O} d="M12 2.500v2.200M12 19.300v2.200M2.500 12h2.200M19.300 12h2.200M5.300 5.300l1.500 1.500M17.200 17.200l1.500 1.500M5.300 18.700l1.500-1.500M17.200 6.800l1.500-1.500"/>`,
  temp: `<path fill="#ffb9a8" ${O} d="M9.500 13.500V5a2.500 2.500 0 0 1 5 0v8.500a4.500 4.500 0 1 1-5 0Z"/><path fill="none" ${O} d="M12 9v7"/>`,
  leaf: `<path fill="#8bd13f" ${O} d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15Z"/><path fill="none" ${O} d="M4 21c3-6 6-9 11-12"/>`,
  pot: `<path fill="#e39a63" ${O} d="M5 11h14v3H5zM6.500 14h11L16 21H8z"/><path fill="#8bd13f" ${O} d="M12 11V6c0-2 1.500-3.500 4-3.500 0 2-1.500 3.500-4 3.500"/>`,
  cut: `<path fill="none" ${O} d="M8.300 15 17 4M15.700 15 7 4"/><circle cx="6.500" cy="17.500" r="3" fill="#fff" ${O}/><circle cx="17.500" cy="17.500" r="3" fill="#fff" ${O}/>`,
  bug: `<path fill="none" ${O} d="M7 10 3.500 8M7 14H3M7.500 17 4.500 20M17 10l3.500-2M17 14h4M16.500 17l3 3M10 5 8.500 3M14 5l1.500-2"/><ellipse cx="12" cy="13" rx="5" ry="7" fill="#ff9d8a" ${O}/><path fill="none" ${O} d="M12 9v10M7.500 9.500h9"/>`
};
const pic = k => `<svg class="mn-pic" viewBox="0 0 24 24" aria-hidden="true">${PIC[k]}</svg>`;
/* 증상 그림 : 화분 하나를 상태별로 바꿔 그려요 */
function plant(k) {
  const o = 'stroke="#16160f" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"', g = "#6bb33c";
  const L = (x, y, r, c = g, s = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C-15 -8 -19 -27 -8 -44C10 -34 15 -14 0 0Z" fill="${c}" ${o}/>`;
  const T = (x, y, r) => L(x, y, r) + `<path transform="translate(${x} ${y}) rotate(${r})" d="M-15 -30C-14 -36 -12 -40 -8 -44C-2 -40 3 -35 6 -30C-1 -27 -8 -33 -15 -30Z" fill="#a8622d" ${o}/>`;
  const pot = `<path d="M34 78h40v9H34zM38 87h32l-4 23H42z" fill="#e39a63" ${o}/>`;
  let stem = `<path d="M54 78V44" fill="none" ${o}/>`, lv = L(54, 72, -52) + L(54, 72, 68) + L(54, 58, -22) + L(54, 56, 40), ex = "";
  if (k === "yellow") lv = L(54, 72, -52, "#ffd84d") + L(54, 72, 68, "#ffd84d") + L(54, 58, -22, "#e9d64a") + L(54, 56, 40);
  if (k === "droop") { stem = `<path d="M54 78C54 60 53 54 52 46" fill="none" ${o}/>`; lv = L(53, 50, -128) + L(54, 50, 142) + L(52, 46, -100, g, .9) + L(53, 46, 112, g, .9); }
  if (k === "tip") lv = T(54, 72, -52) + T(54, 72, 68) + T(54, 58, -22) + T(54, 56, 40);
  if (k === "fall") { lv = L(54, 58, -22) + L(54, 60, 44); ex = L(26, 108, -80, "#c9b84a", .62) + L(82, 110, 75, "#c9b84a", .62); }
  if (k === "wet") ex = `<path d="M34 78c6-6 12 3 20-1s12 4 20 1v9H34z" fill="#6fb7de" ${o}/><path d="M26 112h56" fill="none" ${o}/><path d="M88 84c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z" fill="#8fcdee" ${o}/>`;
  if (k === "bug") ex = [[40, 32], [76, 42], [28, 56]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-6 -4l-3-3M6 -4l3-3M-7 3l-4 2M7 3l4 2" fill="none" ${o}/><ellipse rx="6" ry="4.500" fill="#d6452f" ${o}/></g>`).join("");
  if (k === "mold") ex = [[40, 34, 5], [33, 54, 4.5], [72, 38, 5], [80, 58, 4], [46, 77, 5], [62, 77, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${o}/>`).join("");
  const top = k === "tilt" ? `<g transform="rotate(32 54 78)">${stem}${lv}</g>` : stem + lv;
  return `<svg class="mn-plant" viewBox="0 0 108 116" aria-hidden="true">${pot}${top}${ex}</svg>`;
}

/* 단계 그림 : 캐릭터와 화분, 도구를 내용에 맞게 한 장면으로 (data.js 의 scene) */
function scene(k) {
  const o = 'stroke="#16160f" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"';
  const pl = (id, x, y, w) => plant(id).replace('class="mn-plant"', `x="${x}" y="${y}" width="${w}" height="${w * 116 / 108}"`);
  const who = (n, x, y, w, h) => `<image href="${DIR}${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const lf = (x, y, r, s = 1, c = "#6bb33c") => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C${-15 * s} ${-8 * s} ${-19 * s} ${-27 * s} ${-8 * s} ${-44 * s}C${10 * s} ${-34 * s} ${15 * s} ${-14 * s} 0 0Z" fill="${c}" ${o}/>`;
  const tuft = (x, y, s = 1) => lf(x, y, -62, s) + lf(x, y, 72, s) + lf(x, y - 10 * s, -24, s) + lf(x, y - 10 * s, 40, s);
  const pot = (x, y, w, h, c = "#e39a63") => `<path d="M${x + w * .1} ${y + 16}h${w * .8}l${-w * .1} ${h - 16}h${-w * .6}Z" fill="${c}" ${o}/><rect x="${x}" y="${y}" width="${w}" height="18" rx="4" fill="${c}" ${o}/>`;
  const arrow = (d, c = "#1b6b36") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const drop = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-14C7-5 10 0 10 5A10 10 0 0 1-10 5C-10 0-7-5 0-14Z" fill="#8fcdee" ${o}/>`;
  const SOIL = "#8a5a38", HAND = "#f3d38a";
  const ball = (x, y) => `<path d="M${x - 36} ${y}h72l-10 50c-14 8-38 8-52 0Z" fill="${SOIL}" ${o}/><path d="M${x - 16} ${y + 14}c4 12-4 20 0 34M${x + 4} ${y + 12}c-5 14 5 22 1 38M${x + 20} ${y + 14}c2 10-5 16-3 28" fill="none" stroke="#e8cfae" stroke-width="3" stroke-linecap="round"/>`;
  const S = {
    /* 물 주기 */
    touch: tuft(84, 152, 1.35) + `<ellipse cx="120" cy="154" rx="68" ry="13" fill="${SOIL}" ${o}/>` + pot(44, 158, 152, 84)
      + `<path d="M138 6h48v36h-48z" fill="#fff" ${o}/><path d="M140 42h44v30c0 13-7 20-17 20v50a9.500 9.500 0 0 1-19 0V96c-12 2-21-6-24-17-2-8 8-12 12-5l4 6Z" fill="${HAND}" ${o}/>`,
    /* 잎 관리 */
    cloth: who("pepi", -6, 84, 138, 169) + `<path d="M138 150h88a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-88a8 8 0 0 1-8-8v-16a8 8 0 0 1 8-8Z" fill="#fff" ${o}/><path d="M138 182h88a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-88a8 8 0 0 1-8-8v-16a8 8 0 0 1 8-8Z" fill="#bfe3f5" ${o}/><path d="M212 152v28M212 184v28" fill="none" stroke="#3f93c4" stroke-width="5"/>` + drop(166, 112, 1.2) + drop(200, 92, 1.6),
    wipe: `<path d="M104 236V206" fill="none" ${o}/><path d="M104 212C28 176 34 76 96 26C166 74 172 170 104 212Z" fill="#6bb33c" ${o}/><path d="M102 204C104 150 102 96 97 52M103 150l28-20M103 172l-26-22M101 116l24-18M102 134 76 114" fill="none" ${o}/>`
      + `<path d="M58 78c14-7 26 6 40 0s26-6 38 2v36c-14 7-26-5-40 1s-24 5-38-2Z" fill="#fff" ${o}/><path d="M118 74c8-10 24-8 30 2l38-14 8 26-42 16c-14 6-32-2-36-14-2-8-2-11 2-16Z" fill="${HAND}" ${o}/><path d="M186 58l40-13v34l-32 12Z" fill="#fff" ${o}/>` + arrow("M206 124v78M186 184l20 20 20-20"),
    flip: who("dudu", -8, 66, 170, 184) + `<path d="M196 104C156 88 158 40 190 12C226 36 230 86 196 104Z" fill="#4f9a34" ${o}/><path d="M195 98C196 70 193 48 190 32" fill="none" ${o}/><path d="M196 226C156 210 158 162 190 134C226 158 230 208 196 226Z" fill="#b9dd96" ${o}/><path d="M195 220C196 192 193 170 190 154M195 194l14-10M194 204l-15-12" fill="none" ${o}/>` + `<path d="M229 92c8 14 8 32-2 46M232 124l-5 15-14-6" fill="none" stroke="#1b6b36" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
    /* 분갈이 */
    pull: tuft(120, 92, 1.3) + ball(120, 94) + pot(68, 172, 104, 72) + arrow("M40 176v-72M22 122l18-18 18 18") + arrow("M200 176v-72M182 122l18-18 18 18"),
    brush: tuft(104, 106, 1.3) + ball(104, 108) + [[60, 184, 7], [82, 200, 9], [104, 184, 6], [124, 204, 8], [146, 188, 6], [98, 222, 7], [66, 222, 5], [136, 226, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SOIL}" ${o}/>`).join("")
      + `<path d="M150 118l32 14-9 24-32-12Z" fill="#fff" ${o}/><path d="M144 126l10 4M141 134l10 4" fill="none" ${o}/><path d="M184 134l44 20-7 18-45-18Z" fill="#e9c48f" ${o}/>`,
    bigger: `<path d="M14 182h62v14H14zM20 196h50l-7 42H27Z" fill="none" stroke="#6b6b60" stroke-width="3.400" stroke-dasharray="7 7" stroke-linejoin="round"/>` + arrow("M34 154c6-20 24-30 44-28M64 112l16 14-14 15") + tuft(162, 134, 1.45) + `<ellipse cx="162" cy="138" rx="58" ry="12" fill="${SOIL}" ${o}/>` + pot(96, 142, 132, 100),
    /* 가지치기 */
    pick: who("dudu", -10, 74, 164, 177) + pot(152, 186, 74, 56) + `<path d="M188 186V96M188 156l-26-34M188 140l30-40M206 162 172 78" fill="none" ${o}/>` + lf(188, 98, 4, .9) + lf(218, 102, 24, .75) + lf(173, 82, -16, .75) + lf(163, 124, -52, .6) + `<circle cx="186" cy="98" r="50" fill="none" stroke="#b42318" stroke-width="5" stroke-dasharray="11 9" stroke-linecap="round"/>`,
    snip: `<path d="M66 246C70 190 74 150 72 30" fill="none" stroke="#16160f" stroke-width="17" stroke-linecap="round"/><path d="M66 246C70 190 74 150 72 30" fill="none" stroke="#9a6a42" stroke-width="10" stroke-linecap="round"/>` + lf(76, 170, 62, 1.35) + lf(68, 176, -66, 1.2) + lf(74, 62, 48, 1) + lf(70, 64, -48, 1)
      + `<path d="M40 132 104 104" fill="none" stroke="#b42318" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/><path d="M96 92 174 124l-6 13Z" fill="#d7dce0" ${o}/><path d="M92 124l84-22 4 14Z" fill="#eef1f3" ${o}/><circle cx="160" cy="118" r="5" fill="#16160f"/><ellipse cx="202" cy="92" rx="24" ry="16" transform="rotate(-24 202 92)" fill="none" stroke="#16160f" stroke-width="15"/><ellipse cx="202" cy="92" rx="24" ry="16" transform="rotate(-24 202 92)" fill="none" stroke="#d6452f" stroke-width="8"/><ellipse cx="200" cy="146" rx="24" ry="16" transform="rotate(24 200 146)" fill="none" stroke="#16160f" stroke-width="15"/><ellipse cx="200" cy="146" rx="24" ry="16" transform="rotate(24 200 146)" fill="none" stroke="#d6452f" stroke-width="8"/>`,
    tidy: who("pepi", 106, 84, 138, 169) + lf(44, 140, -38, 1) + lf(70, 142, 8, 1.1) + lf(92, 142, 48, 1) + `<path d="M14 134h104l-13 104H27Z" fill="#e9c48f" ${o}/><path d="M18 164h97M21 192h90M26 218h82M46 136l5 100M66 136v100M88 136l-5 100" fill="none" stroke="#b98a52" stroke-width="3.500"/><path d="M14 134h104" fill="none" ${o}/>` + lf(40, 62, 100, .75, "#c9b84a") + lf(88, 38, -110, .75) + arrow("M66 62v26M54 78l12 12 12-12"),
    /* 병충해 */
    photo: who("dudu", -8, 84, 154, 167) + pl("bug", 142, 128, 98)
      + `<path d="M150 34h17l8-13h26l8 13h17a7 7 0 0 1 7 7v44a7 7 0 0 1-7 7h-76a7 7 0 0 1-7-7V41a7 7 0 0 1 7-7Z" fill="#3b4656" ${o}/><circle cx="188" cy="62" r="18" fill="#bfe3f5" ${o}/><circle cx="188" cy="62" r="7.500" fill="#16160f"/><path d="M216 45h5" fill="none" stroke="#ffd84d" stroke-width="5" stroke-linecap="round"/>`,
    apart: pl("bug", 0, 90, 104) + pl("", 128, 126, 66) + pl("", 176, 126, 66)
      + `<path d="M117 44v162" fill="none" ${o} stroke-dasharray="3 12"/><path d="M4 198h100M132 198h104" fill="none" ${o}/>` + arrow("M98 62H36M54 44 36 62l18 18", "#b42318"),
    // 알리기 : 펭귄이 사진을 담아 휴대폰으로 보내기
    tell: `<rect x="16" y="26" width="98" height="172" rx="15" fill="#fff" ${o}/><path d="M53 39h24" fill="none" ${o}/><rect x="27" y="51" width="76" height="82" rx="9" fill="#fde6e1" ${o}/>` + pl("bug", 32, 55, 66)
      + `<path d="M30 148h52M30 162h36" fill="none" stroke="#9aa39a" stroke-width="5" stroke-linecap="round"/><circle cx="92" cy="176" r="13" fill="#bff000" ${o}/><path d="m86 176 4.500 4.500 8-9" fill="none" ${o}/>` + who("pepi", 104, 88, 134, 164)
      + `<path d="M140 22h76a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12h-30l-13 14-1-14h-32a12 12 0 0 1-12-12V34a12 12 0 0 1 12-12Z" fill="#fff" ${o}/><path d="M178 32v17" fill="none" stroke="#b42318" stroke-width="7" stroke-linecap="round"/><circle cx="178" cy="60" r="4" fill="#b42318"/>`,
    // 지시에 따르기 : 확인된 지시서와 약제 분무기
    follow: `<rect x="22" y="44" width="116" height="164" rx="12" fill="#e9c48f" ${o}/><rect x="34" y="62" width="92" height="134" rx="5" fill="#fff" ${o}/><path d="M60 52V40a8 8 0 0 1 8-8h24a8 8 0 0 1 8 8v12Z" fill="#aeb4ba" ${o}/>`
      + [84, 118, 152].map(y => `<rect x="44" y="${y}" width="20" height="20" rx="5" fill="#bff000" ${o}/><path d="m49 ${y + 10} 4 4.500 7-8.500" fill="none" ${o}/><path d="M76 ${y + 10}h38" fill="none" stroke="#9aa39a" stroke-width="5" stroke-linecap="round"/>`).join("")
      + `<path d="M164 126c0-14 12-14 12-30h26c0 16 14 16 14 30v72a12 12 0 0 1-12 12h-28a12 12 0 0 1-12-12Z" fill="#8fcdee" ${o}/><path d="M164 150h52v36h-52z" fill="#fff" ${o}/><path d="M177 178c-1-14 6-20 25-20 0 15-9 22-25 20Z" fill="#6bb33c" ${o}/><path d="M178 96V80h22v16ZM166 80V60h38c12 0 18 8 20 20ZM172 80c0 10-4 14-10 17" fill="#d6452f" ${o}/>`
  };
  return `<svg class="mn-scene" viewBox="0 0 240 250" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${S[k]}</svg>`;
}

/* ── 화면 ── */
const tabs = s => `<div class="mn-tabs" role="group" aria-label="교육 보기"><button data-act="mn-tab" data-v="book" aria-pressed="${s.tab === "book"}">직무 매뉴얼</button><button data-act="mn-tab" data-v="lib" aria-pressed="${s.tab === "lib"}">교육 자료실</button></div>`;
const canSay = () => "speechSynthesis" in window;
const bar = t => `<header class="mn-bar"><button class="mn-back" data-act="mn-home" aria-label="매뉴얼 첫 화면으로">${ic("back")}</button><h1>${esc(t)}</h1>${canSay() ? `<button class="mn-say" data-act="mn-say">${ic("say")}<span>읽어 주기</span></button>` : ""}</header>`;
const toc = s => {
  const b = (v, id, n) => `<button data-act="mn-go" data-v="${v}" data-id="${id}" ${(s.v === v && (!id || s.id === id)) ? 'aria-current="page"' : ""}>${esc(n)}</button>`;
  return `<nav class="mn-toc" aria-label="매뉴얼 차례"><h2>기본 배우기</h2>${M.lessons.map(l => b("lesson", l.id, l.n)).join("")}<h2>이상할 때</h2>${b("signals", "", "식물 신호 찾기")}${b("lesson", "pest", "병충해 대응")}<h2>계절</h2>${b("season", season(), "계절별 관리")}</nav>`;
};
function home() {
  const sn = seen(), n = M.lessons.filter(l => sn.includes(l.id)).length, se = M.seasons.find(x => x.id === season());
  return `<section class="mn-hero"><h1>식물을 살리는<br>가든 관리의 기본</h1><img class="d" src="${DIR}dudu.webp" alt="돋보기로 잎을 살피는 두더지"><img class="p" src="${DIR}pepi.webp" alt="기록판을 든 펭귄"></section>
    <button class="mn-find" data-act="mn-go" data-v="signals" data-id="">${ic("find")}<span><b>식물이 이상해 보여요</b><small>모습을 보고 할 일을 찾아요</small></span>${ic("next")}</button>
    <section><div class="mn-h"><h2>기본 배우기</h2><span>${M.lessons.length}개 중 <b class="num">${n}</b>개 봤어요</span></div>
      <div class="mn-grid">${M.lessons.map(l => `<button data-act="mn-go" data-v="lesson" data-id="${l.id}">${pic(l.ic)}<b>${esc(l.s)}</b>${sn.includes(l.id) ? `<i class="mn-done" title="봤어요">${ic("ok")}</i>` : ""}</button>`).join("")}</div></section>
    <div class="mn-two"><button class="mn-row" data-act="mn-go" data-v="season" data-id="${se.id}"><img src="${DIR}th-${se.id}.webp" alt=""><span><b>지금은 ${se.n}</b><small>${esc(se.one)}</small></span></button>
      <button class="mn-row" data-act="mn-go" data-v="lesson" data-id="pest"><i>${pic("bug")}</i><span><b>병충해 대응</b><small>사진부터 찍고 바로 알려요</small></span></button></div>
    <section class="mn-rem"><h2>세 가지만 기억해요</h2><ol><li><b>물은 흙을 보고</b>겉흙이 마르면 천천히 줘요</li><li><b>잎과 흙을 살펴요</b>색, 처짐, 젖음이 식물의 신호예요</li><li><b>모르면 매니저에게</b>병충해, 누수, 큰 고사는 바로 알려요</li></ol></section>`;
}
const ul = (h, xs, ok) => `<div class="mn-list ${ok ? "is-ok" : "is-no"}"><h2>${h}</h2><ul>${xs.map(x => `<li><i>${ic(ok ? "ok" : "no")}</i>${esc(x)}</li>`).join("")}</ul></div>`;
const report = (memo, cls = "") => `<button class="mn-report ${cls}" data-act="mn-report" data-memo="${esc(memo)}">${ic("cam")}사진 찍어 알리기</button>`;
function page(p, l, i, no) {
  const on = i === st().i ? " is-on" : "";
  if (p.k === "step") return `<article class="mn-page mn-step${on}"><div class="mn-ph ${p.who ? "is-" + p.who : ""}">${p.scene ? scene(p.scene) : p.img ? `<img src="${DIR}${p.img}.webp" alt="" style="object-position:${p.pos} 50%">` : `<img src="${DIR}${p.who}.webp" alt="">`}</div><div class="mn-tx"><span class="mn-no">${no}번째</span><h2>${esc(p.t)}</h2><p>${esc(p.d)}</p></div></article>`;
  if (p.k === "info") return `<article class="mn-page mn-info${on}"><div class="mn-ih"><h2>${esc(p.t)}</h2><img src="${DIR}${p.who}.webp" alt=""></div><dl>${p.rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></article>`;
  if (p.k === "list") return `<article class="mn-page mn-lists${on}">${p.h ? `<h2 class="mn-lh">${esc(p.h)}</h2>` : ""}${ul("이렇게 해요", p.yes, 1)}${ul("이건 안 돼요", p.no, 0)}</article>`;
  return `<article class="mn-page mn-lead${on}"><div><h2>이럴 땐 매니저에게 알려요</h2><p>${esc(p.d)}</p>${report(l.n)}</div><img src="${DIR}pepi.webp" alt="기록판을 든 펭귄"></article>`;
}
function lessonView(s) {
  const l = lesson(s.id), N = l.pages.length, last = s.i === N - 1; let no = 0;
  return `${bar(l.n)}<div class="mn-dots" role="img" aria-label="${N}장 중 ${s.i + 1}장">${l.pages.map((_, i) => `<i class="${i <= s.i ? "on" : ""}"></i>`).join("")}</div>
    <div class="mn-pages n${l.pages.filter(p => p.k === "step").length}">${l.pages.map((p, i) => page(p, l, i, p.k === "step" ? ++no : 0)).join("")}</div>
    <div class="mn-nav"><button class="btn" data-act="mn-prev">${s.i ? "이전" : "처음"}</button><button class="btn btn--main" data-act="mn-next">${last ? "다 봤어요" : "다음"}</button></div>
    <button class="btn btn--main mn-alldone" data-act="mn-done">${seen().includes(l.id) ? "봤어요. 첫 화면으로" : "다 봤어요"}</button>`;
}
const signals = () => `${bar("어떤 모습이에요?")}<div class="mn-sig">${M.signals.map(x => `<button data-act="mn-go" data-v="signal" data-id="${x.id}"><span class="c-${x.c}">${plant(x.id)}</span><b>${esc(x.n)}</b></button>`).join("")}</div>`;
function signal(s) {
  const x = M.signals.find(y => y.id === s.id);
  return `${bar(x.t)}<div class="mn-sd"><div class="mn-top c-${x.c}">${plant(x.id)}<p>${esc(x.why)}</p></div>
    <section class="mn-card"><h2>먼저 확인해요</h2>${x.ask.map((q, i) => `<button class="mn-chk" data-act="mn-chk" data-i="${i}" aria-pressed="${!!s.chk[i]}"><i>${ic("ok")}</i>${esc(q)}</button>`).join("")}</section>
    <section class="mn-card" id="mn-todo"><h2>이렇게 해봐요</h2><ol>${x.todo.map(t => `<li>${esc(t)}</li>`).join("")}</ol></section>
    <p class="mn-when">${esc(x.lead)}</p></div>
    <div class="mn-judge">${x.first === "lead" ? "" : `<button class="is-me" data-act="mn-me">${ic("hand")}내가 할 수 있어요</button>`}<button class="is-lead" data-act="mn-report" data-memo="${esc(x.t)}">${ic("cam")}매니저에게 알려요</button></div>`;
}
const seasonView = s => { const x = M.seasons.find(y => y.id === s.id);
  return `${bar("계절별 관리")}<div class="mn-seas" role="group" aria-label="계절">${M.seasons.map(y => `<button data-act="mn-go" data-v="season" data-id="${y.id}" aria-pressed="${y.id === s.id}">${y.n}</button>`).join("")}</div>
    <article class="mn-sc"><img src="${DIR}${x.id}.webp" alt=""><div><h2>${x.n}, ${esc(x.h)}</h2><ul>${x.x.map(t => `<li>${ic("ok")}${esc(t)}</li>`).join("")}</ul></div></article>`; };
function view() {
  const s = st();
  if (s.tab === "lib") return `<div class="mn is-lib">${tabs(s)}</div>`;
  const body = s.v === "lesson" ? lessonView(s) : s.v === "signals" ? signals() : s.v === "signal" ? signal(s) : s.v === "season" ? seasonView(s) : home();
  return `<div class="mn is-${s.v}">${tabs(s)}<div class="mn-body">${s.v === "home" ? "" : toc(s)}<div class="mn-main">${body}</div></div></div>`;
}

/* ── 읽어 주기 ── */
const hush = () => { if (canSay()) speechSynthesis.cancel(); };
function say() {
  if (speechSynthesis.speaking) return hush();
  const root = document.querySelector(".mn-main"), els = [...root.querySelectorAll("h1,h2,p,li,dt,dd,.mn-chk,.mn-sig b")].filter(e => e.offsetParent);
  const u = new SpeechSynthesisUtterance(els.map(e => e.innerText.trim().replace(/[.?!]?$/, m => m || ".")).join(" ").replace(/(\d+)~(\d+)/g, "$1에서 $2").replace(/℃/g, "도"));
  u.lang = "ko-KR"; u.rate = .9; const v = speechSynthesis.getVoices().find(x => x.lang.startsWith("ko")); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function act(a, el) {
  const s = st(), S = ctx.S, up = () => { ctx.render(); window.scrollTo({ top: 0 }); };
  if (a === "mn-say") { say(); return true; }
  hush();
  switch (a) {
    case "mn-tab": s.tab = el.dataset.v; if (s.tab === "book") s.v = "home"; up(); break;
    case "mn-home": s.v = s.v === "signal" ? "signals" : "home"; up(); break;
    case "mn-go": Object.assign(s, { v: el.dataset.v, id: el.dataset.id, i: 0, chk: {} }); up(); break;
    case "mn-prev": if (s.i) s.i--; else s.v = "home"; up(); break;
    case "mn-next": if (s.i < lesson(s.id).pages.length - 1) { s.i++; up(); break; } // 마지막 장이면 아래로
    case "mn-done": setSeen(s.id); s.v = "home"; up(); ctx.toast("잘 봤어요!"); break;
    case "mn-chk": s.chk[el.dataset.i] = !s.chk[el.dataset.i]; ctx.render(); break;
    case "mn-me": document.getElementById("mn-todo")?.scrollIntoView({ behavior: "smooth", block: "center" }); ctx.toast("좋아요. 순서대로 해봐요"); break;
    case "mn-report": ctx.report(el.dataset.memo); break;
    default: return false;
  }
  return true;
}
window.AGM = { init(c) { ctx = c; }, view, act, hush, lib: () => st().tab === "lib" };
})();
