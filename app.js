// 아지트 가드너 — 매니저가 가드너별 담당 층을 정하고, 각자 로그인해서 내 층 / 전체를 봐요.
// 데이터: Supabase ag_* 함수(RPC). 함수가 아직 없으면 '체험 모드'(이 기기에만 저장)로 열려요.
(() => {
"use strict";

const CFG = window.AG_CONFIG || {};
const ASSIGN_ON = CFG.assignOn !== false; // false 면 배정 메뉴를 흐리게 잠그고 현장 이슈만
const $root = document.getElementById("root");
const SESSION_KEY = "ag-session", PREF_KEY = "ag-pref", DEMO_KEY = "ag-demo";
const COLORS = ["#16a34a", "#2563eb", "#ea580c", "#7c3aed", "#0d9488", "#db2777", "#475569", "#b45309"];
const DOW = ["일", "월", "화", "수", "목", "금", "토"];

// ── 작은 도우미 ──
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const fmtDay = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`; };
const fmtShort = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
const dayWord = s => { const t = today(); return s === t ? "오늘" : s === addDays(t, 1) ? "내일" : s === addDays(t, -1) ? "어제" : fmtShort(s); };
const load = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const drop = k => { try { localStorage.removeItem(k); } catch {} };
const initial = n => (String(n || "?").trim().replace(/^가드너\s*/, "") || "?").slice(0, 1);

const I = {
  leaf: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21V11M12 14c0-4 3-7 8-7 0 4-3 7-8 7zM12 17c0-3-2.6-6-7-6 0 3.6 2.6 6 7 6z"/></svg>',
  me: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  all: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  assign: '<svg class="i" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>',
  team: '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.3c2 .8 3.5 2.8 3.5 5.7"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7.5"/></svg>',
  left: '<svg class="i" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  right: '<svg class="i" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  warn: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
  ok: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>',
  msg: '<svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  big: '<svg class="i" viewBox="0 0 24 24"><path d="M3 19 8 6l5 13M4.8 15h6.4M15 19l3-8 3 8M15.9 17h4.2"/></svg>',
  moon: '<svg class="i" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  out: '<svg class="i" viewBox="0 0 24 24"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  pen: '<svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>',
  up: '<svg class="i" viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  issue: '<svg class="i" viewBox="0 0 24 24"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>',
  heat: '<svg class="i" viewBox="0 0 24 24"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 9v6"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>',
  pin: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  heart: '<svg class="i" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/></svg>',
  send: '<svg class="i" viewBox="0 0 24 24"><path d="M4 12 20 4l-4 16-4-7z"/><path d="m12 13 8-9"/></svg>',
  cmp: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18"/></svg>',
  sprout: '<svg class="i" viewBox="0 0 24 24"><path d="M7 21h10M12 21v-8"/><path d="M12 13c0-4.5 3-7.5 8-7.5 0 4.5-3 7.5-8 7.5z"/><path d="M12 15.5c0-3.4-2.4-6-6.5-6 0 3.4 2.4 6 6.5 6z"/></svg>',
  book: '<svg class="i" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7"/></svg>',
  key: '<svg class="i" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/></svg>',
  bell: '<svg class="i" viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  cal: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8.5 14.5h2M13.5 14.5h2M8.5 17.5h2"/></svg>',
  cup: '<svg class="i" viewBox="0 0 24 24"><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5"/></svg>',
  share: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>',
};

// ── 백엔드: Supabase RPC ──
const remote = {
  async rpc(fn, args) {
    const key = CFG.sbKey || "";
    const r = await fetch(`${CFG.sbUrl}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}), "Content-Type": "application/json" },
      body: JSON.stringify(args || {}),
    });
    if (!r.ok) {
      const t = await r.json().catch(() => ({}));
      const e = new Error(t.message || `오류 ${r.status}`); e.status = r.status; e.code = t.code; throw e;
    }
    const txt = await r.text(); return txt ? JSON.parse(txt) : null;
  },
  roster() { return this.rpc("ag_roster"); },
  login(id, pin) { return this.rpc("ag_login", { p_id: id, p_pin: pin }); },
  logout(t) { return this.rpc("ag_logout", { p_token: t }).catch(() => {}); },
  board(t, day) { return this.rpc("ag_board", { p_token: t, p_day: day }); },
  assign(t, day, member, zones, note, zoneNotes) { return this.rpc("ag_assign_set", { p_token: t, p_day: day, p_member: member, p_zones: zones, p_note: note, p_zone_notes: zoneNotes || {} }); },
  done(t, day, zone, flag) { return this.rpc("ag_done_set", { p_token: t, p_day: day, p_zone: zone, p_done: flag }); },
  memberDelete(t, id) { return this.rpc("ag_member_delete", { p_token: t, p_id: id }); },
  memberOrder(t, ids) { return this.rpc("ag_member_order", { p_token: t, p_ids: ids }); },
  zoneSave(t, old, code, label) { return this.rpc("ag_zone_save", { p_token: t, p_old: old || null, p_code: code, p_label: label }); },
  zoneAdd(t, code, label) { return this.rpc("ag_zone_add", { p_token: t, p_code: code, p_label: label }); },
  zoneDelete(t, code) { return this.rpc("ag_zone_delete", { p_token: t, p_code: code }); },
  zoneOrder(t, codes) { return this.rpc("ag_zone_order", { p_token: t, p_codes: codes }); },
  memberSave(t, m) { return this.rpc("ag_member_save", { p_token: t, p_id: m.id || null, p_name: m.name, p_role: m.role, p_pin: m.pin || null, p_sort: m.sort, p_active: m.active }); },
  memberPin(t, id, pin) { return this.rpc("ag_member_pin", { p_token: t, p_id: id, p_pin: pin }); },
  memberPins(t) { return this.rpc("ag_member_pins", { p_token: t }); },
  issueList(t, status) { return this.rpc("ag_issue_list", { p_token: t, p_status: status, p_limit: 60 }); },
  issuePhoto(t, id) { return this.rpc("ag_issue_photo", { p_token: t, p_id: id }); },
  issueWeek(t, from) { return this.rpc("ag_issue_week", { p_token: t, p_from: from }); },
  issueSave(t, id, zone, memo, place, day) { return this.rpc("ag_issue_save", { p_token: t, p_id: id || null, p_zone: zone || null, p_memo: memo, p_place: place || "", p_day: day || null }); },
  issuePhotoAdd(t, issue, kind, ph) { return this.rpc("ag_issue_photo_add", { p_token: t, p_issue: issue, p_kind: kind, p_thumb: ph.thumb, p_full: ph.full }); },
  issuePhotoDelete(t, id) { return this.rpc("ag_issue_photo_delete", { p_token: t, p_id: id }); },
  issueDone(t, id, flag, note) { return this.rpc("ag_issue_done", { p_token: t, p_id: id, p_done: flag, p_note: note || "" }); },
  issueDelete(t, id) { return this.rpc("ag_issue_delete", { p_token: t, p_id: id }); },
  commentAdd(t, issue, body) { return this.rpc("ag_issue_comment_add", { p_token: t, p_issue: issue, p_body: body }); },
  commentDelete(t, id) { return this.rpc("ag_issue_comment_delete", { p_token: t, p_id: id }); },
  commentEdit(t, id, body) { return this.rpc("ag_issue_comment_edit", { p_token: t, p_id: id, p_body: body }); },
  react(t, issue, kind, on) { return this.rpc("ag_issue_react", { p_token: t, p_issue: issue, p_kind: kind, p_on: on }); },
  news(t) { return this.rpc("ag_issue_news", { p_token: t }); },
  newsSeen(t) { return this.rpc("ag_issue_news_seen", { p_token: t }); },
  restMonth(t, ym) { return this.rpc("ag_rest_month", { p_token: t, p_ym: ym }); },
  restSet(t, member, day, from, to) { return this.rpc("ag_rest_set", { p_token: t, p_member: member || null, p_day: day, p_from: from, p_to: to }); },
  restCancel(t, member, ym) { return this.rpc("ag_rest_cancel", { p_token: t, p_member: member || null, p_ym: ym }); },
  pushKey() { return this.rpc("ag_push_key"); },
  pushSub(t, s) { return this.rpc("ag_push_subscribe", { p_token: t, p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth, p_ua: navigator.userAgent }); },
  pushUnsub(t, endpoint) { return this.rpc("ag_push_unsubscribe", { p_token: t, p_endpoint: endpoint }); },
  pushTest(t) { return this.rpc("ag_push_test", { p_token: t }); },
};

// ── 백엔드: 체험 모드 (이 기기 localStorage, SQL 과 같은 규칙) ──
const ZONES = [["B1", "지하 1층 춘식도락"], ["1F", "1층 공용"], ["2F", "2층 아지뜰"], ["3F", "3층 공용"], ["4F", "4층 공용"],
  ["5A", "5층 A"], ["5B", "5층 B"], ["6A", "6층 A"], ["6B", "6층 B"], ["7A", "7층 A"], ["7B", "7층 B"], ["8A", "8층 A"],
  ["9A", "9층 A"], ["9B", "9층 B"], ["10A", "10층 A"], ["11A", "11층 A"], ["12A", "12층 A"], ["13A", "13층 A"], ["14A", "14층 A"], ["15A", "15층 A"]]
  .map(([code, label]) => ({ code, label }));
const demo = {
  db() {
    let d = load(DEMO_KEY, null);
    if (!d) {
      const t = today();
      d = { members: [
        { id: "ma", name: "관리자", role: "admin", pin: "9999", sort: -1, active: true },
        { id: "m0", name: "매니저", role: "manager", pin: "0427", sort: 0, active: true },
        { id: "m1", name: "가드너 1", role: "crew", pin: "1111", sort: 1, active: true },
        { id: "m2", name: "가드너 2", role: "crew", pin: "2222", sort: 2, active: true },
        { id: "m3", name: "가드너 3", role: "crew", pin: "3333", sort: 3, active: true },
        { id: "m4", name: "가드너 4", role: "crew", pin: "4444", sort: 4, active: true },
      ], assign: [
        { day: t, member: "m0", zones: ["B1", "1F", "2F"], note: "" },
        { day: t, member: "m1", zones: ["3F", "4F", "5A", "5B"], note: "", zone_notes: { "5A": "창가 화분은 물을 조금만 주세요.", "4F": "회의실 앞 고무나무 잎 닦기" } },
        { day: t, member: "m2", zones: ["6A", "6B", "7A", "7B"], note: "" },
        { day: t, member: "m3", zones: ["8A", "9A", "9B", "10A"], note: "" },
        { day: t, member: "m4", zones: ["11A", "12A", "13A", "14A"], note: "" },
      ], zones: ZONES.map(z => ({ ...z })), done: [{ day: t, zone: "B1", member: "m0" }, { day: t, zone: "3F", member: "m1" }], sessions: {} };
      save(DEMO_KEY, d);
    }
    if (!d.zones) d.zones = ZONES.map(z => ({ ...z }));
    if (!d.members.some(m => m.role === "admin")) d.members.unshift({ id: "ma", name: "관리자", role: "admin", pin: "9999", sort: -1, active: true });
    if (!d.issues) d.issues = [];
    if (!d.photos) d.photos = [];
    if (!d.comments) d.comments = [];
    if (!d.hearts) d.hearts = [];
    return d;
  },
  put(d) { save(DEMO_KEY, d); },
  me(t) { const d = this.db(), id = d.sessions[t], m = d.members.find(x => x.id === id && x.active); if (!m) { const e = new Error("AUTH"); e.code = "28000"; throw e; } return m; },
  eff(d, day) {
    const out = [];
    for (const m of d.members.filter(x => x.active)) {
      const a = d.assign.filter(x => x.member === m.id && x.day <= day).sort((p, q) => q.day.localeCompare(p.day))[0];
      if (a) out.push({ ...a });
    }
    return out;
  },
  async roster() { return this.db().members.filter(m => m.active).sort((a, b) => a.sort - b.sort).map(({ id, name, role }) => ({ id, name, role })); },
  async login(id, pin) {
    const d = this.db(), m = d.members.find(x => x.id === id && x.active);
    if (!m) return { ok: false, err: "none" };
    if (m.pin !== pin) return { ok: false, err: "pin", left: 4 };
    const t = "demo-" + Math.random().toString(36).slice(2); d.sessions[t] = m.id; this.put(d);
    return { ok: true, token: t, me: { id: m.id, name: m.name, role: m.role } };
  },
  async logout(t) { const d = this.db(); delete d.sessions[t]; this.put(d); },
  async board(t, day) {
    const m = this.me(t), d = this.db();
    return { me: { id: m.id, name: m.name, role: m.role }, today: today(),
      members: d.members.filter(x => x.active).sort((a, b) => a.sort - b.sort).map(({ id, name, role, sort }) => ({ id, name, role, sort })),
      zones: d.zones, assign: this.eff(d, day), done: d.done.filter(x => x.day === day) };
  },
  async assign(t, day, member, zones, note, zoneNotes) {
    this.mgr(t);
    const d = this.db(); d.assign = d.assign.filter(x => !(x.day === day && x.member === member));
    const zone_notes = Object.fromEntries(Object.entries(zoneNotes || {}).filter(([k, v]) => zones.includes(k) && String(v).trim()).map(([k, v]) => [k, String(v).trim().slice(0, 500)]));
    d.assign.push({ day, member, zones, note, zone_notes }); this.put(d);
  },
  async done(t, day, zone, flag) {
    const m = this.me(t), d = this.db();
    if (m.role === "crew" && (day !== today() || !this.eff(d, day).some(a => a.member === m.id && a.zones.includes(zone)))) throw new Error("FORBIDDEN");
    d.done = d.done.filter(x => !(x.day === day && x.zone === zone));
    if (flag) d.done.push({ day, zone, member: m.id });
    this.put(d);
  },
  async memberSave(t, p) {
    const me = this.adm(t);
    if (!p.name.trim()) throw new Error("이름을 적어 주세요");
    if (p.pin && !/^\d{4}$/.test(p.pin)) throw new Error("비밀번호는 숫자 4자리예요");
    if (p.id === me.id && (p.role !== "admin" || !p.active)) throw new Error("내 계정은 관리자에서 뺄 수 없어요");
    const d = this.db();
    if (!p.id) { if (!p.pin) throw new Error("비밀번호 4자리를 정해 주세요"); const id = "m" + Date.now(); d.members.push({ id, name: p.name.trim(), role: p.role, pin: p.pin, sort: p.sort ?? 99, active: true }); this.put(d); return id; }
    const m = d.members.find(x => x.id === p.id); Object.assign(m, { name: p.name.trim(), role: p.role, sort: p.sort ?? m.sort, active: p.active }); if (p.pin) m.pin = p.pin; this.put(d); return m.id;
  },
  mgr(t) { const m = this.me(t); if (m.role === "crew") throw new Error("FORBIDDEN"); return m; },
  adm(t) { const m = this.me(t); if (m.role !== "admin") throw new Error("FORBIDDEN"); return m; },
  async memberPin(t, id, pin) {
    this.adm(t); if (!/^\d{4}$/.test(pin || "")) throw new Error("비밀번호는 숫자 4자리예요");
    const d = this.db(), m = d.members.find(x => x.id === id); if (!m) throw new Error("크루를 찾지 못했어요");
    m.pin = pin; this.put(d);
  },
  async memberPins(t) { this.adm(t); return this.db().members.map(m => ({ id: m.id, pin: m.pin })); },
  async memberDelete(t, id) {
    const me = this.adm(t); if (id === me.id) throw new Error("내 계정은 삭제할 수 없어요");
    const d = this.db(); d.members = d.members.filter(x => x.id !== id); d.assign = d.assign.filter(x => x.member !== id); this.put(d);
  },
  async memberOrder(t, ids) { this.adm(t); const d = this.db(); ids.forEach((id, i) => { const m = d.members.find(x => x.id === id); if (m) m.sort = i; }); this.put(d); },
  async zoneSave(t, old, code, label) {
    this.adm(t); const d = this.db(), zs = d.zones; code = String(code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{1,6}$/.test(code)) throw new Error("층 이름은 영어·숫자 6자 이내예요 (예: 5A, B1)");
    if (!String(label || "").trim()) throw new Error("설명을 적어 주세요 (예: 5층 A)");
    if (code !== old && zs.some(z => z.code === code)) throw new Error("이미 있는 층이에요");
    if (!old) zs.push({ code, label: label.trim() });
    else {
      Object.assign(zs.find(z => z.code === old), { code, label: label.trim() });
      if (code !== old) { d.assign.forEach(a => (a.zones = a.zones.map(z => (z === old ? code : z)))); d.done.forEach(x => { if (x.zone === old) x.zone = code; }); d.issues.forEach(x => { if (x.zone === old) x.zone = code; }); }
    }
    this.put(d);
  },
  async zoneAdd(t, code, label) {
    this.me(t); const d = this.db(); code = String(code || "").replace(/층|\s/g, "").toUpperCase();
    if (!/^[A-Z0-9]{1,6}$/.test(code)) throw new Error("층 이름은 영어·숫자 6자 이내예요 (예: 7B, B1)");
    if (!d.zones.some(z => z.code === code)) { d.zones.push({ code, label: String(label || "").trim() || code + "층" }); this.put(d); }
    return code;
  },
  async zoneDelete(t, code) {
    this.adm(t); const d = this.db();
    d.zones = d.zones.filter(z => z.code !== code); d.assign.forEach(a => (a.zones = a.zones.filter(z => z !== code))); d.done = d.done.filter(x => x.zone !== code);
    d.issues.forEach(x => { if (x.zone === code) x.zone = null; }); this.put(d);
  },
  async zoneOrder(t, codes) { this.adm(t); const d = this.db(); d.zones.sort((a, b) => codes.indexOf(a.code) - codes.indexOf(b.code)); this.put(d); },
  // 현장 이슈 (이 기기 저장 공간이 작아서 사진을 많이 넣으면 저장이 안 될 수 있어요)
  async issueList(t, status) {
    this.me(t); const d = this.db(), nm = id => d.members.find(m => m.id === id)?.name || "";
    const at = x => x.done_at || x.created_at;
    let items = d.issues.filter(x => (status === "done") === !!x.done_at).sort((a, b) => at(b).localeCompare(at(a)));
    if (status === "done") items = items.slice(0, 60);
    const places = [...new Set([...d.issues].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(x => x.place).filter(Boolean))].slice(0, 12);
    return { open: d.issues.filter(x => !x.done_at).length, done: d.issues.filter(x => x.done_at).length, places,
      items: items.map(x => ({ ...x, created_name: nm(x.created_by), done_name: nm(x.done_by),
        photos: d.photos.filter(p => p.issue_id === x.id).map(p => ({ id: p.id, kind: p.kind, thumb: p.thumb, by: p.created_by })) })) };
  },
  async issueWeek(t, from) {
    this.me(t); const d = this.db(), to = addDays(from, 6), t0 = today(), nm = id => d.members.find(m => m.id === id)?.name || "";
    const cur = from <= t0 && t0 <= to;
    d.issues.forEach(x => { if (!x.day) x.day = ymd(new Date(x.created_at)); });
    const items = d.issues.filter(x => (x.day >= from && x.day <= to) || (cur && x.day < from && !x.done_at))
      .sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at))
      .map(x => ({ ...x, carry: x.day < from, created_name: nm(x.created_by), done_name: nm(x.done_by),
        photos: d.photos.filter(p => p.issue_id === x.id).map(p => ({ id: p.id, kind: p.kind, thumb: p.thumb, by: p.created_by })),
        comments: d.comments.filter(c => c.issue_id === x.id).map(c => ({ id: c.id, body: c.body, by: c.created_by, name: nm(c.created_by), at: c.created_at })),
        hearts: d.hearts.filter(h => h.issue_id === x.id).map(h => ({ by: h.member_id, kind: h.kind || "heart", name: nm(h.member_id) })) }));
    const places = [...new Set([...d.issues].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(x => x.place).filter(Boolean))].slice(0, 12);
    return { from, to, open_all: d.issues.filter(x => !x.done_at).length, places, items };
  },
  async issuePhoto(t, id) { this.me(t); return this.db().photos.find(p => p.id === id)?.full_img || null; },
  async issueSave(t, id, zone, memo, place, day) {
    day = day && day <= today() ? day : today();
    const m = this.me(t), d = this.db(); if (id && m.role === "crew" && d.issues.find(i => i.id === id)?.created_by !== m.id) throw new Error("FORBIDDEN");
    zone = d.zones.some(z => z.code === zone) ? zone : null; memo = String(memo || "").trim().slice(0, 1000); place = String(place || "").trim().slice(0, 40);
    if (!id) { id = "i" + Date.now(); d.issues.push({ id, day, zone, place, memo, created_by: m.id, created_at: new Date().toISOString(), done_at: null, done_by: null, done_note: "" }); }
    else { const x = d.issues.find(i => i.id === id); if (!x) throw new Error("이슈를 찾지 못했어요"); Object.assign(x, { day, zone, place, memo }); }
    this.put(d); return id;
  },
  async issuePhotoAdd(t, issue, kind, ph) {
    const m = this.me(t), d = this.db(); if (kind === "before" && m.role === "crew" && d.issues.find(i => i.id === issue)?.created_by !== m.id) throw new Error("FORBIDDEN");
    if (d.photos.filter(p => p.issue_id === issue && p.kind === kind).length >= 4) throw new Error("사진은 4장까지 올릴 수 있어요");
    const id = "p" + Date.now() + Math.random().toString(36).slice(2, 6);
    d.photos.push({ id, issue_id: issue, kind, thumb: ph.thumb, full_img: ph.full, created_by: m.id });
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch { throw new Error("체험 모드 저장 공간이 꽉 찼어요"); }
    return id;
  },
  async issuePhotoDelete(t, id) {
    const m = this.me(t), d = this.db(), p = d.photos.find(x => x.id === id);
    if (p && m.role === "crew" && p.created_by !== m.id) throw new Error("FORBIDDEN");
    d.photos = d.photos.filter(x => x.id !== id); this.put(d);
  },
  async issueDone(t, id, flag, note) {
    const m = this.me(t), d = this.db(), x = d.issues.find(i => i.id === id); if (!x) throw new Error("이슈를 찾지 못했어요");
    if (flag) Object.assign(x, { done_at: x.done_at || new Date().toISOString(), done_by: x.done_by || m.id, done_note: String(note || "").trim().slice(0, 1000) });
    else {
      if (m.role === "crew" && x.done_by !== m.id) throw new Error("FORBIDDEN");
      Object.assign(x, { done_at: null, done_by: null, done_note: "" }); d.photos = d.photos.filter(p => !(p.issue_id === id && p.kind === "after"));
    }
    this.put(d);
  },
  async issueDelete(t, id) { const m = this.me(t), d = this.db(); if (m.role === "crew" && d.issues.find(i => i.id === id)?.created_by !== m.id) throw new Error("FORBIDDEN"); d.issues = d.issues.filter(x => x.id !== id); d.photos = d.photos.filter(p => p.issue_id !== id); d.comments = d.comments.filter(c => c.issue_id !== id); d.hearts = d.hearts.filter(h => h.issue_id !== id); this.put(d); },
  async commentAdd(t, issue, body) {
    const m = this.me(t), d = this.db(), x = d.issues.find(i => i.id === issue); body = String(body || "").trim().slice(0, 500);
    if (!body) throw new Error("댓글 내용을 적어 주세요"); if (!x) throw new Error("이슈를 찾지 못했어요");
    const id = "c" + Date.now(); d.comments.push({ id, issue_id: issue, body, created_by: m.id, created_at: new Date().toISOString() }); this.put(d); return id;
  },
  async commentEdit(t, id, body) {
    const m = this.me(t), d = this.db(), c = d.comments.find(x => x.id === id); body = String(body || "").trim().slice(0, 500);
    if (!body) throw new Error("댓글 내용을 적어 주세요"); if (!c) throw new Error("댓글을 찾지 못했어요");
    if (c.created_by !== m.id) throw new Error("FORBIDDEN");
    c.body = body; c.edited_at = new Date().toISOString(); this.put(d);
  },
  async commentDelete(t, id) {
    const m = this.me(t), d = this.db(), c = d.comments.find(x => x.id === id);
    if (c && m.role === "crew" && c.created_by !== m.id) throw new Error("FORBIDDEN");
    d.comments = d.comments.filter(x => x.id !== id); this.put(d);
  },
  async react(t, issue, kind, on) {
    const m = this.me(t), d = this.db(); d.hearts = d.hearts.filter(h => !(h.issue_id === issue && h.member_id === m.id && (h.kind || "heart") === kind));
    if (on) { if (!d.issues.find(i => i.id === issue)?.done_at) throw new Error("조치 완료한 이슈에만 칭찬을 남길 수 있어요"); d.hearts.push({ issue_id: issue, member_id: m.id, kind, created_at: new Date().toISOString() }); }
    this.put(d);
  },
  async news(t) {
    const m = this.me(t), d = this.db(), nm = id => d.members.find(x => x.id === id)?.name || "";
    d.seen = d.seen || {}; if (!d.seen[m.id]) { d.seen[m.id] = new Date().toISOString(); this.put(d); }
    const since = d.seen[m.id], mine = d.issues.filter(i => i.created_by === m.id || i.done_by === m.id), at = id => mine.find(i => i.id === id);
    const pick = (x, i) => ({ issue: i.id, day: i.day, zone: i.zone, place: i.place, memo: (i.memo || "").slice(0, 40), name: nm(x.by), at: x.at });
    const items = [
      ...d.hearts.filter(h => at(h.issue_id) && h.member_id !== m.id && (h.created_at || "") > since).map(h => ({ type: "react", kind: h.kind || "heart", ...pick({ by: h.member_id, at: h.created_at }, at(h.issue_id)) })),
      ...d.comments.filter(c => at(c.issue_id) && c.created_by !== m.id && c.created_at > since).map(c => ({ type: "comment", body: c.body.slice(0, 80), ...pick({ by: c.created_by, at: c.created_at }, at(c.issue_id)) })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    return { count: items.length, items: items.slice(0, 20) };
  },
  // 1+1 휴게 (SQL v12 와 같은 규칙)
  async restMonth(t, ym) {
    this.me(t); const d = this.db(), nm = id => d.members.find(m => m.id === id && m.active);
    const items = (d.rest || []).filter(r => r.ym === ym && nm(r.member)).sort((a, b) => a.day.localeCompare(b.day) || (a.from || "").localeCompare(b.from || "")).map(r => ({ ...r, name: nm(r.member).name }));
    return { ym, items };
  },
  async restSet(t, member, day, from, to) {
    const me = this.me(t), d = this.db(), id = member || me.id, ym = day.slice(0, 7);
    if (id !== me.id && me.role === "crew") throw new Error("FORBIDDEN");
    if ([0, 6].includes(parse(day).getDay())) throw new Error("주말은 고를 수 없어요");
    d.rest = d.rest || [];
    d.rest = d.rest.filter(r => !(r.member === id && r.ym === ym)); if (!/^\d{1,2}:\d{2}$/.test(from || "") || !/^\d{1,2}:\d{2}$/.test(to || "")) throw new Error("쉬는 시간을 골라 주세요");
    if (to <= from) throw new Error("끝나는 시간이 시작보다 늦어야 해요");
    d.rest.push({ member: id, ym, day, from, to }); this.put(d);
  },
  async restCancel(t, member, ym) {
    const me = this.me(t), d = this.db(), id = member || me.id;
    if (id !== me.id && me.role === "crew") throw new Error("FORBIDDEN");
    const r = (d.rest || []).find(x => x.member === id && x.ym === ym); if (!r) return;
    d.rest = d.rest.filter(x => x !== r); this.put(d);
  },
  async newsSeen(t) { const m = this.me(t), d = this.db(); d.seen = d.seen || {}; d.seen[m.id] = new Date().toISOString(); this.put(d); },
};

// ── 상태 ──
const pref = load(PREF_KEY, {});
const S = {
  api: remote, mode: "remote",
  sess: load(SESSION_KEY, null),   // {token, me, mode}
  roster: null, pick: null, pin: "", pinMsg: "",
  board: null, day: today(), view: null, allMode: pref.allMode || "person",
  sheet: null, busy: false,
};
const isMgr = () => ["manager", "admin"].includes(S.board?.me.role);
const isAdmin = () => S.board?.me.role === "admin";
const ROLE = { admin: "관리자", manager: "매니저", crew: "가드너" };
const roleName = r => ROLE[r] || "가드너";
const workers = () => (S.board?.members || []).filter(m => m.role !== "admin");   // 층을 맡는 사람 (관리자는 빠짐)
const firstView = me => !ASSIGN_ON ? "issues" : me.role === "admin" ? "all" : me.role === "manager" && !assignOf(me.id)?.zones.length ? "all" : "me";
const applyPref = () => {
  const r = document.documentElement;
  if (pref.big) r.dataset.big = "1"; else delete r.dataset.big;
  if (pref.theme) r.dataset.theme = pref.theme; else delete r.dataset.theme;
};
applyPref();

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false; t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
}
function errMsg(e) {
  if (e?.code === "42501" || /FORBIDDEN/.test(e?.message)) return "이 일은 할 수 있는 권한이 없어요.";
  if (missingFn(e)) return "서버 업데이트가 필요해요 (v3.sql 실행).";
  if (e instanceof TypeError) return "인터넷 연결을 확인해 주세요.";
  return e?.message || "잠시 후 다시 해 주세요.";
}
const missingFn = e => e && (e.status === 404 || e.code === "PGRST202" || e.code === "42883");

// ── 데이터 계산 ──
const colorOf = id => { const i = (S.board?.members || S.roster || []).findIndex(m => m.id === id); return COLORS[(i < 0 ? 0 : i) % COLORS.length]; };
// 이름 앞 앞글자 동그라미는 쓰지 않아요 (Jamie 11-10: 이름만 깔끔하게)
const avatar = () => "";
const zoneNote = (a, code) => a?.zone_notes?.[code] || "";
const zoneLabel = code => S.board?.zones.find(z => z.code === code)?.label || code;
const assignOf = id => S.board?.assign.find(a => a.member === id) || null;
const doneOf = code => S.board?.done.find(d => d.zone === code) || null;
const memberName = id => S.board?.members.find(m => m.id === id)?.name || "";
const zoneOrder = code => { const i = S.board?.zones.findIndex(z => z.code === code); return i < 0 ? 999 : i; };
const sortZones = zs => [...zs].sort((a, b) => zoneOrder(a) - zoneOrder(b));
const ownersOf = code => (S.board?.members || []).filter(m => assignOf(m.id)?.zones.includes(code));

// ── 휴대폰 알림 (Web Push) ──
// 안드로이드: 크롬에서 바로 · 아이폰: 사파리 '홈 화면에 추가' 후 그 아이콘으로 열어야 해요 (iOS 16.4+)
const UA = navigator.userAgent;
const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const IS_STANDALONE = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const IN_APP = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(UA);
const CAN_PUSH = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const swReady = CAN_PUSH ? navigator.serviceWorker.register(new URL("sw.js", document.currentScript?.src || location.href)).then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
const b64key = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
// 상태: on · off · denied · ios-install · inapp · unsupported · demo · server(v8.sql 전)
async function pushCheck() {
  const was = S.push;
  S.push = S.mode === "demo" ? "demo" : IN_APP ? "inapp" : IS_IOS && !IS_STANDALONE ? "ios-install" : !CAN_PUSH ? "unsupported"
    : Notification.permission === "denied" ? "denied" : "off";
  if (S.push === "off" && Notification.permission === "granted" && S.sess) {
    const sub = await (await swReady)?.pushManager.getSubscription().catch(() => null);
    if (sub) {   // 이 기기가 이미 구독 중이면 지금 로그인한 사람으로 다시 이어 줘요
      try { await remote.pushSub(S.sess.token, sub.toJSON()); S.push = "on"; }
      catch (e) { if (missingFn(e)) S.push = "server"; }
    }
  }
  if (was !== S.push && S.board) render();
}
async function pushOn() {
  if (Notification.permission !== "granted" && await Notification.requestPermission() !== "granted") {
    S.push = Notification.permission === "denied" ? "denied" : "off"; return false;
  }
  const reg = await swReady; if (!reg) throw new Error("알림을 준비하지 못했어요. 새로고침 후 다시 해 주세요.");
  let key;
  try { key = await remote.pushKey(); } catch (e) { if (missingFn(e)) { S.push = "server"; return false; } throw e; }
  if (!key) { S.push = "server"; return false; }
  let sub = await reg.pushManager.getSubscription();
  const same = sub?.options?.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") === key;
  if (sub && !same) { await sub.unsubscribe().catch(() => {}); sub = null; }
  sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64key(key) });
  await remote.pushSub(S.sess.token, sub.toJSON());
  S.push = "on"; return true;
}
async function pushOff(keepDevice) {
  const sub = await (await swReady)?.pushManager.getSubscription().catch(() => null);
  if (sub && S.sess && S.mode !== "demo") await remote.pushUnsub(S.sess.token, sub.endpoint).catch(() => {});
  if (sub && !keepDevice) await sub.unsubscribe().catch(() => {});
  if (S.push === "on") S.push = "off";
}
// 알림을 눌러 들어오면 (?issue=…&day=…) 그 이슈로 가요
async function openFromUrl(href) {
  const q = new URL(href, location.href).searchParams, id = q.get("issue"), day = q.get("day");
  if (location.search) history.replaceState(null, "", location.pathname);
  if (!id || !S.board) return;
  if (S.sheet) S.sheet = null;
  S.view = "issues"; S.issueTab = "all"; S.flash = id; if (day) S.issueWeek = monday(day);
  render(); await loadIssues(); render();
  document.getElementById("is-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => { if (S.flash === id) S.flash = null; }, 2500);
}
navigator.serviceWorker?.addEventListener("message", e => { if (e.data?.type === "open") openFromUrl(e.data.url).catch(() => {}); });

// ── 시작 ──
async function boot() {
  if (S.sess) {
    S.api = S.sess.mode === "demo" ? demo : remote; S.mode = S.sess.mode || "remote";
    try {
      await loadBoard(); S.view = S.view || firstView(S.board.me); render(); bgIssues(); pushCheck();
      if (location.search.includes("issue=")) openFromUrl(location.href).catch(() => {});
      return;
    }
    catch (e) { if (e.code !== "28000" && !/AUTH/.test(e.message)) { renderFatal(errMsg(e)); return; } logoutLocal(); }
  }
  await showLogin();
}
async function loadBoard() {
  S.board = await S.api.board(S.sess.token, S.day);
  // 관리자에게만: 크루별 현재 비밀번호 (v16.sql 실행 전이면 조용히 숨김)
  if (S.board?.me?.role === "admin") {
    try { S.pins = Object.fromEntries((await S.api.memberPins(S.sess.token) || []).map(r => [r.id, r.pin])); } catch (e) { S.pins = null; }
  } else S.pins = null;
}
function logoutLocal() { drop(SESSION_KEY); S.sess = null; S.board = null; S.issues = null; S.sheet = null; S.view = null; S.pick = null; S.pin = ""; S.pinMsg = ""; S.day = today(); }

async function showLogin() {
  S.api = remote; S.mode = "remote";
  if (!CFG.sbUrl || !CFG.sbKey || new URLSearchParams(location.search).has("demo")) { S.api = demo; S.mode = "demo"; }
  try { S.roster = await S.api.roster(); }
  catch (e) {
    if (missingFn(e)) { S.api = demo; S.mode = "demo"; S.roster = await demo.roster(); }
    else { renderFatal(errMsg(e)); return; }
  }
  renderLogin();
}

function renderFatal(msg) {
  $root.innerHTML = `<div class="login"><div class="login__brand"><span class="mark">${I.leaf}</span><b>아지트 가드너</b></div>
    <div class="empty"><b>화면을 열지 못했어요</b><p>${esc(msg)}</p><button class="btn btn--main" data-act="reload">다시 열기</button></div></div>`;
}

// ── 로그인 ──
function renderLogin() {
  document.body.classList.remove("is-edu", "is-manual"); window.AGM?.hush(); document.getElementById("edu-frame")?.remove();
  const brand = `<div class="login__brand"><span class="mark">${I.leaf}</span><b>아지트 가드너</b><span>KAKAO AGIT · LINKAGELAB</span></div>`;
  const demoNote = S.mode === "demo" ? `<p class="demo-note">지금은 <b>체험 모드</b>예요. 기록이 이 기기에만 저장돼요.<br>비밀번호: 관리자 9999 · 매니저 0427 · 가드너 1 → 1111, 가드너 2 → 2222 …</p>` : "";
  if (!S.pick) {
    $root.innerHTML = `<main class="login">${brand}<h1>누구세요?<br><small style="font-size:1.05rem;color:var(--ink-2);font-weight:700">내 이름을 눌러요</small></h1>
      <div class="who">${S.roster.map((m, i) => `<button data-act="pick" data-id="${esc(m.id)}" style="--i:${i}">${avatar(m, "av--xl")}<b>${esc(m.name)}</b><small>${roleName(m.role)}</small></button>`).join("")}</div>${demoNote}</main>`;
    return;
  }
  const m = S.roster.find(x => x.id === S.pick);
  $root.innerHTML = `<main class="login">${brand}<section class="pin" aria-label="비밀번호 입력">
    <div class="pin__who">${avatar(m, "av--xl")}<b>${esc(m.name)}</b></div>
    <p class="pin__q">비밀번호 4자리를 눌러요</p>
    <div class="dots" id="dots" aria-label="${S.pin.length}자리 입력함">${[0, 1, 2, 3].map(i => `<i class="${i < S.pin.length ? "on" : ""}"></i>`).join("")}</div>
    <p class="pin__msg" role="alert">${esc(S.pinMsg)}</p>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="key" data-k="${n}" aria-label="${n}">${n}</button>`).join("")}
      <button class="fn" data-act="back-who">처음으로</button><button data-act="key" data-k="0" aria-label="0">0</button><button class="fn" data-act="del">지우기</button></div>
  </section></main>`;
}
async function pressKey(k) {
  if (S.busy || S.pin.length >= 4) return;
  S.pin += k; S.pinMsg = ""; renderLogin();
  if (S.pin.length < 4) return;
  S.busy = true;
  try {
    const r = await S.api.login(S.pick, S.pin);
    if (r.ok) {
      S.sess = { token: r.token, me: r.me, mode: S.mode }; save(SESSION_KEY, S.sess);
      S.pick = null; S.pin = ""; S.day = today();
      await loadBoard();
      S.view = firstView(r.me); S.issues = null;
      render(); bgIssues(); pushCheck(); toast(`${r.me.name}님, 안녕하세요`);
      if (location.search.includes("issue=")) openFromUrl(location.href).catch(() => {});
    } else {
      S.pin = "";
      S.pinMsg = r.err === "locked" ? `여러 번 틀렸어요. ${Math.ceil((r.wait || 300) / 60)}분 뒤에 다시 해요.` : r.err === "pin" ? "비밀번호가 달라요. 다시 눌러요." : "이름을 다시 골라 주세요.";
      renderLogin(); const d = document.getElementById("dots"); d?.classList.add("shake");
      navigator.vibrate?.(200);
    }
  } catch (e) { S.pin = ""; S.pinMsg = errMsg(e); renderLogin(); }
  finally { S.busy = false; }
}

// ── 앱 화면 ──
// [키, 이름, 아이콘, 휴대폰 아래 탭 이름]
const MGR_VIEWS = ["assign", "admin"];
const locked = k => !ASSIGN_ON && ["me", "all", "assign"].includes(k);
const navAttr = k => locked(k) ? 'aria-disabled="true" class="is-off" title="준비 중이에요"' : S.view === k ? 'aria-current="page"' : "";
function navItems() {
  const items = [["me", "내 업무", I.me, "내 업무"], ["all", "전체 보기", I.all, "전체"], ["issues", "현장 이슈", I.issue, "현장 이슈"], ["heat", "체감 온도 기록", I.heat, "체감 온도"], ["rest", "일정 공유", I.cal, "일정"], ["plants", "아지트 식물", I.sprout, "식물"], ["edu", "교육 자료", I.book, "교육"]];
  if (isMgr()) items.push(["assign", "업무 배정", I.assign, "배정"]);
  if (isAdmin()) items.push(["admin", "관리자 설정", I.team, "설정"]);
  return items;
}
function render() {
  if (!S.board) return;
  const me = S.board.me, nav = navItems();
  const views = { me: viewMe, all: viewAll, issues: viewIssues, heat: viewHeat, rest: viewRest, plants: () => window.AGP ? AGP.view() : "", edu: () => window.AGM ? AGM.view() : "", assign: viewAssign, admin: viewAdmin };
  if (!nav.some(([k]) => k === S.view) || locked(S.view)) S.view = firstView(me);
  const badge = k => k !== "issues" ? "" : S.news?.count ? `<span class="badge badge--news num" title="새 소식">${I.heart}${S.news.count}</span>`
    : S.issues?.open_all ? `<span class="badge num">${S.issues.open_all}</span>` : "";
  const banner = S.mode === "demo" ? `<span class="mode-banner">체험 모드<span class="d-only"> · 이 기기에만 저장</span></span>` : "";
  $root.innerHTML = `<div class="app">
    <aside class="side" aria-label="메뉴">
      <div class="brand"><span class="mark">${I.leaf}</span><div><b>아지트 가드너</b><span>KAKAO AGIT · LINKAGELAB</span></div></div>
      <nav class="nav"><h6>메뉴</h6>${nav.filter(([k]) => !MGR_VIEWS.includes(k)).map(n => navBtn(n, badge)).join("")}${nav.some(([k]) => MGR_VIEWS.includes(k)) ? `<h6>${isAdmin() ? "관리자" : "매니저"}</h6>${nav.filter(([k]) => MGR_VIEWS.includes(k)).map(n => navBtn(n, badge)).join("")}` : ""}</nav>
      <div class="side__me">${avatar(me, "av--sm")}<div><b>${esc(me.name)}</b><small>${roleName(me.role)}</small></div><button class="btn btn--ghost" data-act="logout">나가기</button></div>
    </aside>
    <main class="main" id="main">
      <div class="topbar${S.mode === "demo" ? " is-demo" : ""}">
        <div class="m-head"><span class="mark">${I.leaf}</span><b>아지트 가드너</b></div>
        ${banner}<span class="sp"></span>
        <button class="tool${S.push === "on" ? " is-on" : ""}" data-act="push-open" aria-label="휴대폰 알림 ${S.push === "on" ? "켜짐" : "설정"}">${I.bell}<span>${S.push === "on" ? "알림 켜짐" : "알림"}</span></button>
        <button class="tool" data-act="big" aria-pressed="${!!pref.big}">${I.big}<span>글자 크게</span></button>
        <button class="tool" data-act="theme" aria-label="화면 밝기 바꾸기">${I.moon}</button>
        <button class="tool m-only" data-act="logout" aria-label="나가기">${I.out}</button>
      </div>
      ${views[S.view]()}
    </main>
    <nav class="tabbar" aria-label="메뉴">${nav.filter(([k]) => !locked(k)).map(([k, l, ic, short]) => `<button data-act="go" data-v="${k}" aria-label="${l}" ${navAttr(k)}><i class="tabbar__ic">${ic}${badge(k)}</i><span>${short}</span></button>`).join("")}</nav>
  </div>${S.sheet ? renderSheet() : ""}`;
  if (S.sheet) setTimeout(() => $root.querySelector(".sheet [autofocus]")?.focus(), 30);
  syncEdu();
}
// 교육 자료: 첫 화면은 직무 매뉴얼(manual/), "교육 자료실"을 누르면 팀 교육 포털 자료실을 앱 안에 띄워요. 화면을 다시 그려도 새로 열리지 않게 #root 밖에 한 번만 만들어요.
const EDU_URL = CFG.eduUrl || "https://linkagelab-edu.pages.dev/library";
function syncEdu() {
  const edu = !!S.sess && !!S.board && S.view === "edu", on = edu && (!window.AGM || AGM.lib());
  document.body.classList.toggle("is-manual", edu);
  if (!edu) window.AGM?.hush();
  let f = document.getElementById("edu-frame");
  if (on && !f) {
    f = document.createElement("iframe");
    Object.assign(f, { id: "edu-frame", src: EDU_URL, title: "교육 자료" }); f.setAttribute("allow", "fullscreen");
    document.body.appendChild(f);
  }
  document.body.classList.toggle("is-edu", on);
  if (on) { const t = $root.querySelector(".mn-tabs"); document.documentElement.style.setProperty("--edu-top", (t ? t.getBoundingClientRect().bottom + window.scrollY + 10 : 0) + "px"); }
  document.documentElement.style.setProperty("--tabbar-h", ($root.querySelector(".tabbar")?.offsetHeight || 0) + "px");
}
const navBtn = ([k, l, ic], badge) => `<button data-act="go" data-v="${k}" ${navAttr(k)}>${ic}<span>${l}</span>${badge(k)}${locked(k) ? `<small class="soon">준비 중</small>` : ""}</button>`;

function dateBar() {
  if (!isMgr()) return "";
  const t = today();
  return `<div class="datebar"><div class="d">
      <button data-act="day" data-n="-1" aria-label="하루 전">${I.left}</button>
      <label>${fmtDay(S.day)}<input type="date" value="${S.day}" data-act="dayset" aria-label="날짜 고르기"></label>
      <button data-act="day" data-n="1" aria-label="하루 뒤">${I.right}</button></div>
    ${S.day !== t ? `<button class="tool" data-act="today">오늘로</button>` : ""}</div>`;
}

// 내 업무
function viewMe() {
  const me = S.board.me, a = assignOf(me.id), zs = sortZones(a?.zones || []);
  const doneN = zs.filter(z => doneOf(z)).length, isToday = S.day === today();
  const head = `<header class="head"><h1>안녕하세요, ${esc(me.name)}님</h1><p>${dayWord(S.day) === "오늘" ? "오늘은 " : ""}${fmtDay(S.day)}이에요</p></header>`;
  if (!zs.length) return `${head}${dateBar()}<div class="empty"><b>${dayWord(S.day)} 맡은 층이 없어요</b><p>매니저에게 물어봐요.</p><button class="btn" data-act="go" data-v="all">${I.all} 전체 보기</button></div>`;
  const pct = Math.round(doneN / zs.length * 100);
  const all = doneN === zs.length;
  return `${head}${dateBar()}
    <div class="progress" role="status"><b>${all ? "모두 다 했어요!" : `${zs.length}곳 중 <span class="num">${doneN}</span>곳 했어요`}</b><div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div></div>
    ${a?.note ? `<div class="memo">${I.msg}<div><h3>매니저가 남긴 말</h3><p>${esc(a.note)}</p></div></div>` : ""}
    <h2 class="sec-h"><span style="font-size:1.35rem;color:var(--ink);font-weight:800">${dayWord(S.day)} 내가 맡은 층</span></h2>
    <div class="tiles">${zs.map((z, i) => {
      const d = doneOf(z), can = isToday || isMgr();
      return `<article class="tile ${d ? "done" : ""}" style="--i:${i}">
        <div class="tile__z"><div><b>${esc(z)}</b><span>${esc(zoneLabel(z))}</span></div><span class="check" aria-hidden="true">${I.check}</span></div>
        ${zoneNote(a, z) ? `<p class="tile__note">${I.msg}<span>${esc(zoneNote(a, z))}</span></p>` : ""}
        ${d ? `<button class="btn btn--wide" data-act="done" data-z="${esc(z)}" data-f="0" ${can ? "" : "disabled"}><span class="undo"><b>다 했어요 ✓</b><small>잘못 눌렀으면 다시 누르기</small></span></button>`
            : `<button class="btn btn--main btn--wide" data-act="done" data-z="${esc(z)}" data-f="1" ${can ? "" : "disabled"}>${I.check} 다 했어요</button>`}
      </article>`;
    }).join("")}</div>`;
}

// 전체 보기
function viewAll() {
  const t = S.day === today();
  const head = `<header class="head"><h1>전체 보기</h1><p>${dayWord(S.day) === "오늘" ? "오늘 " : ""}${fmtDay(S.day)} · 누가 어느 층을 맡았는지 봐요</p></header>`;
  const seg = `<div class="seg" role="group" aria-label="보는 방법"><button data-act="allmode" data-m="person" aria-pressed="${S.allMode === "person"}">사람별</button><button data-act="allmode" data-m="zone" aria-pressed="${S.allMode === "zone"}">층별</button></div>`;
  let body;
  if (S.allMode === "person") {
    const ms = [...workers()].sort((a, b) => (b.id === S.board.me.id) - (a.id === S.board.me.id));
    body = `<div class="people">${ms.map((m, i) => {
      const a = assignOf(m.id), zs = sortZones(a?.zones || []), dn = zs.filter(z => doneOf(z)).length, mine = m.id === S.board.me.id;
      return `<article class="person ${mine ? "me" : ""}" style="--i:${i}">
        <div class="person__h">${avatar(m, "av--lg")}<div><b>${esc(m.name)}${mine ? '<span class="tag tag--me">나</span>' : ""}${m.role !== "crew" ? `<span class="tag">${roleName(m.role)}</span>` : ""}</b>
          <small>${zs.length ? `${zs.length}곳 · ${dn}곳 완료` : "맡은 층 없음"}</small></div></div>
        ${zs.length ? `<div class="chips">${zs.map(z => `<span class="chip ${doneOf(z) ? "done" : ""}" title="${esc(zoneLabel(z))}">${doneOf(z) ? I.check : ""}${esc(z)}</span>`).join("")}</div>` : `<span class="none">${t ? "오늘은 쉬어요" : "배정 없음"}</span>`}
        ${zs.filter(z => zoneNote(a, z)).map(z => `<p class="note"><b>${esc(z)}</b> ${esc(zoneNote(a, z))}</p>`).join("")}
        ${a?.note ? `<p class="note">${esc(a.note)}</p>` : ""}
      </article>`;
    }).join("")}</div>`;
  } else {
    body = `<div class="zones">${S.board.zones.map((z, i) => {
      const own = ownersOf(z.code), d = doneOf(z.code), mine = own.some(m => m.id === S.board.me.id);
      return `<article class="zone ${d ? "done" : ""} ${own.length ? "" : "free"} ${mine ? "mine" : ""}" style="--i:${i}">
        <div class="zone__t"><b>${esc(z.code)}</b><span class="check" aria-label="${d ? "완료" : "아직"}">${I.check}</span></div>
        <span>${esc(z.label)}</span>
        <div class="ppl">${own.length ? own.map(m => `<em>${avatar(m)}${esc(m.name)}</em>`).join("") : `<span class="nobody">담당 없음</span>`}</div>
      </article>`;
    }).join("")}</div>`;
  }
  return `${head}${dateBar()}${seg}${body}`;
}

// 업무 배정 (매니저)
function viewAssign() {
  const used = new Set(S.board.assign.flatMap(a => a.zones));
  const free = S.board.zones.filter(z => !used.has(z.code)).map(z => z.code);
  const dup = S.board.zones.filter(z => ownersOf(z.code).length > 1).map(z => z.code);
  return `<header class="head"><h1>업무 배정</h1><p>날짜를 고르고, 사람마다 맡을 층을 정해요. 정한 날부터 다시 바꿀 때까지 그대로 이어져요.</p></header>
    ${dateBar()}
    ${free.length ? `<div class="alert">${I.warn}<div>아직 담당이 없는 층 ${free.length}곳 · ${free.map(esc).join(", ")}</div></div>` : `<div class="alert ok">${I.ok}<div>모든 층에 담당이 있어요.</div></div>`}
    ${dup.length ? `<div class="alert">${I.warn}<div>두 사람이 같이 맡은 층 · ${dup.map(esc).join(", ")}</div></div>` : ""}
    <div class="rows">${workers().map(m => {
      const a = assignOf(m.id), zs = sortZones(a?.zones || []);
      const from = a && a.day !== S.day ? `<span class="from">${fmtShort(a.day)}에 정한 그대로예요</span>` : a ? `<span class="from">${dayWord(S.day)} 새로 정했어요</span>` : "";
      return `<article class="row">${avatar(m, "av--lg")}
        <div class="row__body"><div class="row__who"><b>${esc(m.name)}${m.role !== "crew" ? `<span class="tag">${roleName(m.role)}</span>` : ""}</b></div>
          ${zs.length ? `<div class="chips">${zs.map(z => `<span class="chip ${doneOf(z) ? "done" : ""}">${esc(z)}</span>`).join("")}</div>` : `<span class="from">맡은 층 없음</span>`}
          ${zs.filter(z => zoneNote(a, z)).map(z => `<p class="note"><b>${esc(z)}</b> ${esc(zoneNote(a, z))}</p>`).join("")}
          ${a?.note ? `<p class="note">“${esc(a.note)}”</p>` : ""}${from}</div>
        <button class="btn" data-act="edit-assign" data-id="${esc(m.id)}">층 정하기</button></article>`;
    }).join("")}</div>`;
}

// 현장 이슈: 매니저가 사진으로 남기고, 조치하면 '조치 완료' (조치 후 사진·메모는 선택)
const fmtWhen = iso => {
  const d = new Date(iso), k = ymd(d), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${k === today() ? "오늘" : k === addDays(today(), -1) ? "어제" : fmtShort(k)} ${hm}`;
};
const thumbs = (ps, label) => ps.length ? `<div class="shots"><h4>${label} <span class="num">${ps.length}</span></h4><div class="shots__g">${ps.map(p =>
  `<button class="shot" data-act="photo" data-id="${esc(p.id)}" aria-label="${label} 사진 크게 보기"><img src="${p.thumb}" alt="" loading="lazy"></button>`).join("")}</div></div>` : "";
// 7B → 7층 B, B1 → 지하 1층, 12 → 12층
const zoneAutoLabel = c => { let m = /^B(\d+)$/.exec(c); if (m) return `지하 ${m[1]}층`; m = /^(\d+)([A-Z]*)$/.exec(c); return m ? `${m[1]}층${m[2] && m[2] !== "F" ? " " + m[2] : ""}` : c; };
const issuePlace = x => x.zone && x.place ? `${zoneLabel(x.zone)} · ${x.place}` : x.place || (x.zone ? zoneLabel(x.zone) : "위치 정하지 않음");
const monday = d => { const w = (parse(d).getDay() + 6) % 7; return addDays(d, -w); };
function issueCard(x, i) {
  const me = S.board.me, before = x.photos.filter(p => p.kind === "before"), after = x.photos.filter(p => p.kind === "after");
  const canUndo = isMgr() || x.done_by === me.id, canEdit = isMgr() || x.created_by === me.id;
  return `<article class="issue ${x.done_at ? "is-done" : ""}${S.flash === x.id ? " is-flash" : ""}" id="is-${esc(x.id)}" style="--i:${i}">
      <div class="issue__h">${x.zone ? `<span class="zcode">${esc(x.zone)}</span>` : `<span class="zcode zcode--none">${I.pin}</span>`}
        <div><b>${esc(issuePlace(x))}</b><small>${esc(x.created_name || "알 수 없음")} · ${x.carry ? fmtShort(x.day) + "부터" : fmtShort(x.day)}</small></div>
        ${x.done_at ? `<span class="state state--done">${I.check} 조치 완료</span>` : `<span class="state">진행 중</span>`}</div>
      ${x.memo ? `<p class="issue__memo">${esc(x.memo)}</p>` : ""}
      ${thumbs(before, x.done_at ? "조치 전" : "현장 사진")}
      ${x.done_at ? `<div class="issue__done"><p class="issue__by">${I.ok}<span><b>${esc(x.done_name || "알 수 없음")}</b> · ${fmtWhen(x.done_at)} 조치</span></p>${x.done_note ? `<p class="issue__memo">${esc(x.done_note)}</p>` : ""}${thumbs(after, "조치 후")}${before.length && after.length ? `<button class="btn btn--sm cmp-btn" data-act="compare" data-id="${esc(x.id)}">${I.cmp} 조치 전·후 비교</button>` : ""}</div>` : ""}
      ${!x.comments ? "" : x.done_at ? issueTalk(x, true) : (() => {
        const open = S.talkOpen?.has(x.id) || S.flash === x.id, n = x.comments.length;
        return `<button class="talk-btn" data-act="talk" data-id="${esc(x.id)}" aria-expanded="${open}">${I.msg}<span>댓글${n ? ` <b class="num">${n}</b>` : " 남기기"}</span>${open ? I.up : I.down}</button>${open ? issueTalk(x, false) : ""}`;
      })()}
      <div class="issue__acts">
        ${x.done_at ? (canUndo ? `<button class="btn btn--sm" data-act="issue-done" data-id="${esc(x.id)}">조치 내용 수정</button><button class="btn btn--sm" data-act="issue-undo" data-id="${esc(x.id)}">진행 중으로</button>` : "")
                    : `<button class="btn btn--main" data-act="issue-done" data-id="${esc(x.id)}">${I.check} 조치 완료</button>`}
        ${canEdit ? `<button class="btn btn--sm" data-act="edit-issue" data-id="${esc(x.id)}">${x.done_at ? "이슈 수정" : "수정"}</button><button class="btn btn--sm btn--danger" data-act="ask-del" data-k="issue" data-id="${esc(x.id)}">삭제</button>` : ""}
      </div></article>`;
}
// 조치 완료한 이슈 아래: 하트 + 댓글
const CHEERS = [["heart", "", "하트"], ["thanks", "🌱", "고마워요"], ["best", "👏", "최고예요"], ["clean", "✨", "깔끔해요"]];
const cheerName = k => CHEERS.find(c => c[0] === k)?.[2] || "하트";
function issueTalk(x, cheers) {
  const me = S.board.me, hearts = (x.hearts || []).map(h => ({ ...h, kind: h.kind || "heart" }));
  const names = [...new Set(hearts.map(h => h.name || "알 수 없음"))];
  const who = names.length ? `${names.join(", ")}님이 칭찬했어요` : "수고했어요, 칭찬을 남겨 주세요";
  const chips = CHEERS.map(([k, emo, label]) => {
    const list = hearts.filter(h => h.kind === k), on = list.some(h => h.by === me.id);
    return `<button class="cheer cheer--${k}" data-act="react" data-id="${esc(x.id)}" data-k="${k}" aria-pressed="${on}" aria-label="${label} ${on ? "빼기" : "누르기"}">${k === "heart" ? I.heart : `<span class="cheer__e" aria-hidden="true">${emo}</span>${label}`}${list.length || k === "heart" ? `<span class="num">${list.length}</span>` : ""}</button>`;
  }).join("");
  const list = x.comments.map(c => {
    const editing = S.cmtEdit === c.id && c.by === me.id;
    return `<li class="cmt"><div class="cmt__h"><b>${esc(c.name || "알 수 없음")}</b><small>${fmtWhen(c.at)}</small>
      ${c.by === me.id && !editing ? `<button class="cmt__ed" data-act="cmt-edit" data-id="${esc(c.id)}" aria-label="댓글 고치기">수정</button>` : ""}
      ${isMgr() || c.by === me.id ? `<button class="cmt__x" data-act="cmt-del" data-id="${esc(c.id)}" aria-label="댓글 지우기">${I.x}</button>` : ""}</div>
      ${editing ? `<form class="cmt-edit" data-id="${esc(c.id)}"><textarea maxlength="500" rows="2" aria-label="댓글 고치기">${esc(c.body)}</textarea>
        <div class="cmt-edit__b"><button type="button" class="btn btn--sm" data-act="cmt-edit-cancel">취소</button><button class="btn btn--sm btn--main">저장</button></div></form>`
        : `<p>${esc(c.body)}</p>`}</li>`;
  }).join("");
  return `<div class="talk">
      ${cheers ? `<div class="cheers">${chips}</div><small class="cheers__who">${esc(who)}</small>` : ""}
      ${list ? `<ul class="cmts">${list}</ul>` : ""}
      <form class="cmt-in" data-issue="${esc(x.id)}"><input type="text" maxlength="500" placeholder="댓글 남기기" aria-label="댓글" enterkeyhint="send"><button class="btn btn--sm" aria-label="댓글 올리기">${I.send}</button></form>
    </div>`;
}
// 현장 이슈 · 주간 보기 (월~일). 이번 주에는 지난주부터 남은 진행 중 이슈도 같이 보여요.
// 한 줄 목록: 이슈 한 건 = 한 줄, 누르면 그 자리에서 카드(사진·댓글·버튼)가 펼쳐짐
const isOpenRow = x => S.issueOpen?.has(x.id) || S.flash === x.id;
// 같은 장소(층+위치)에서 몇 번째로 나온 이슈인지 — 지금 불러온 주 안에서 셈
function samePlaceNth(x, all) {
  const key = y => `${y.zone || ""}|${(y.place || "").trim()}`;
  if (!x.zone && !(x.place || "").trim()) return 0;
  const same = all.filter(y => key(y) === key(x)).sort((a, b) => a.created_at.localeCompare(b.created_at));
  return same.length > 1 ? same.findIndex(y => y.id === x.id) + 1 : 0;
}
function issueRow(x, i, all) {
  const nth = samePlaceNth(x, all), nPh = x.photos.length, nCm = x.comments?.length || 0;
  const again = nth > 1 ? `<span class="again">같은 곳 ${nth}번째</span>` : "";
  if (isOpenRow(x)) {
    return issueCard(x, i).replace(/<\/article>$/, `${again ? `<p class="again-line">${again} 이번 주에 같은 곳에서 또 나왔어요</p>` : ""}
      <button class="fold" data-act="irow" data-id="${esc(x.id)}" aria-expanded="true">${I.up} 접기</button></article>`);
  }
  return `<button class="irow ${x.done_at ? "is-done" : ""}" data-act="irow" data-id="${esc(x.id)}" aria-expanded="false" style="--i:${i}">
      <span class="irow__st" aria-label="${x.done_at ? "조치 완료" : "진행 중"}"></span>
      ${x.zone ? `<span class="zcode zcode--sm">${esc(x.zone)}</span>` : `<span class="zcode zcode--sm zcode--none">${I.pin}</span>`}
      <span class="irow__t"><b>${esc(x.memo || issuePlace(x))}</b><small>${esc(issuePlace(x))} · ${esc(x.created_name || "알 수 없음")}</small>${again}</span>
      <span class="irow__m">${x.done_at ? `<span class="irow__done">${I.check}완료</span>` : `<span class="irow__open">진행 중</span>`}
        <span class="irow__n">${nPh ? `${I.cam}<span class="num">${nPh}</span>` : ""}${nCm ? `${I.msg}<span class="num">${nCm}</span>` : ""}</span></span>
    </button>`;
}
function viewIssues() {
  const wk = S.issueWeek || monday(today()), cur = wk === monday(today()), tab = S.issueTab || "all", d = S.issues;
  const head = `<header class="head"><h1>현장 이슈</h1><p>현장 사진으로 이슈를 남기고, 조치했으면 '조치 완료'를 눌러요.</p></header>`;
  const bar = `<div class="datebar"><div class="d">
      <button data-act="iweek" data-n="-7" aria-label="지난주">${I.left}</button>
      <label>${fmtShort(wk)} – ${fmtShort(addDays(wk, 6))}${cur ? " · 이번 주" : ""}<input type="date" value="${wk}" max="${today()}" data-act="iweekset" aria-label="주 고르기"></label>
      <button data-act="iweek" data-n="7" aria-label="다음 주" ${cur ? "disabled" : ""}>${I.right}</button></div>
    ${cur ? "" : `<button class="tool" data-act="iweek-now">이번 주로</button>`}</div>`;
  const add = `<button class="btn btn--main add-btn" data-act="new-issue">${I.cam} 이슈 올리기</button>`;
  if (d?.missing) return `${head}<div class="empty"><b>서버 업데이트가 필요해요</b><p>Supabase 에서 v4.sql 을 실행하면 열려요.</p></div>`;
  if (!d || d.week !== wk) return `${head}${bar}${add}<div class="empty"><p>불러오는 중…</p></div>`;
  const inWeek = d.items.filter(x => !x.carry), carry = d.items.filter(x => x.carry);
  const nOpen = inWeek.filter(x => !x.done_at).length, nDone = inWeek.length - nOpen;
  const sum = `<div class="wsum"><div><b class="num">${inWeek.length}</b><span>올라온 이슈</span></div><div><b class="num">${nOpen}</b><span>진행 중</span></div><div><b class="num">${nDone}</b><span>조치 완료</span></div></div>`;
  const seg = `<div class="seg" role="group" aria-label="보기"><button data-act="issuetab" data-t="all" aria-pressed="${tab === "all"}">전체</button><button data-act="issuetab" data-t="open" aria-pressed="${tab === "open"}">진행 중</button><button data-act="issuetab" data-t="done" aria-pressed="${tab === "done"}">조치 완료</button></div>`;
  const keep = x => tab === "all" || (tab === "open" ? !x.done_at : !!x.done_at);
  const cards = inWeek.filter(keep), carried = carry.filter(keep);
  let i = 0, body = "";
  if (carried.length) body += `<section class="dayg"><h2 class="dayh">지난주부터 진행 중 <span class="num">${carried.length}</span></h2><div class="issues issues--rows">${carried.map(x => issueRow(x, i++, d.items)).join("")}</div></section>`;
  const days = [...new Set(cards.map(x => x.day))].sort().reverse();
  body += days.map(day => {
    const list = cards.filter(x => x.day === day);
    return `<section class="dayg"><h2 class="dayh">${dayWord(day) === "오늘" || dayWord(day) === "어제" ? dayWord(day) + " · " : ""}${fmtDay(day)} <span class="num">${list.length}</span></h2><div class="issues issues--rows">${list.map(x => issueRow(x, i++, d.items)).join("")}</div></section>`;
  }).join("");
  if (!body) body = `<div class="empty"><b>${tab === "open" ? "진행 중인 이슈가 없어요" : tab === "done" ? "조치 완료한 이슈가 없어요" : cur ? "이번 주 이슈가 아직 없어요" : "이 주에는 이슈가 없었어요"}</b><p>${cur ? "현장에서 사진을 찍어 올려 보세요." : "주를 바꿔서 볼 수 있어요."}</p></div>`;
  return `${head}${restTodayCard()}${pushCard()}${newsCard()}${bar}${sum}${add}${seg}${body}`;
}
// 알림 켜기 안내 (켤 수 있는 상태일 때만, '나중에'를 누르면 숨겨요)
function pushCard() {
  if (pref.pushHide || !["off", "ios-install", "inapp"].includes(S.push)) return "";
  const t = S.push === "off" ? "휴대폰 알림을 켜 보세요" : S.push === "ios-install" ? "아이폰은 홈 화면에 추가하면 알림이 와요" : "카카오톡 안에서는 알림이 안 와요";
  return `<section class="pushcard" aria-label="알림 안내"><i class="pushcard__ic">${I.bell}</i><div><b>${t}</b><small>새 이슈 · 조치 완료 · 댓글을 바로 알려 드려요</small></div>
    <div class="pushcard__a"><button class="btn btn--sm btn--main" data-act="push-open">${S.push === "off" ? "알림 켜기" : "방법 보기"}</button><button class="btn btn--sm btn--ghost" data-act="push-hide">나중에</button></div></section>`;
}
// 새 소식: 내가 올리거나 조치한 이슈에 다른 사람이 남긴 칭찬·댓글
function newsCard() {
  const n = S.news; if (!n?.count) return "";
  const line = y => y.type === "comment" ? `<b>${esc(y.name || "알 수 없음")}</b>님 댓글 “${esc(y.body)}”`
    : `<b>${esc(y.name || "알 수 없음")}</b>님이 ${y.kind === "heart" ? "하트를 눌렀어요" : `‘${cheerName(y.kind)}’를 남겼어요`}`;
  const emo = y => y.type === "comment" ? I.msg : y.kind === "heart" ? I.heart : `<span aria-hidden="true">${CHEERS.find(c => c[0] === y.kind)?.[1] || ""}</span>`;
  return `<section class="news" aria-label="새 소식"><div class="news__h"><h2>새 소식 <span class="num">${n.count}</span></h2><button class="btn btn--sm" data-act="news-seen">확인했어요</button></div>
    <ul>${n.items.slice(0, 5).map(y => `<li><button data-act="news-go" data-id="${esc(y.issue)}" data-day="${esc(y.day)}"><i class="news__ic ${y.type === "comment" ? "" : "is-" + esc(y.kind)}">${emo(y)}</i>
      <span><span class="news__t">${line(y)}</span><small>${esc(issuePlace(y))} · ${fmtWhen(y.at)}</small></span></button></li>`).join("")}</ul></section>`;
}
async function loadIssues() {
  if (!S.sess) return;
  const wk = S.issueWeek || monday(today());
  const news = S.api.news(S.sess.token).then(n => { S.news = n; }, () => { S.news = null; });
  try { S.issues = { ...(await S.api.issueWeek(S.sess.token, wk)), week: wk }; }
  catch (e) {
    if (e.code === "28000" || /AUTH/.test(e.message)) throw e;
    if (missingFn(e)) S.issues = { open_all: 0, items: [], week: wk, missing: true };
  }
  await news;
}
// 사진 줄이기: 큰 사진(긴 변 1280px)과 목록용 작은 사진(320px) — DB 용량 아끼려고 1600→1280
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("사진을 읽지 못했어요")); i.src = url; });
    const draw = (max, q) => {
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q);
    };
    return S.mode === "demo" ? { full: draw(900, .6), thumb: draw(240, .6) } : { full: draw(1280, .72), thumb: draw(320, .65) };
  } finally { URL.revokeObjectURL(url); }
}
const photoPicker = (s, label) => {
  const have = (s.photos || []).filter(p => !s.del?.includes(p.id)), n = have.length + s.add.length;
  return `<div class="field"><span>${label} <small>(4장까지${s.type === "done" ? " · 선택" : ""})</small></span>
    <div class="shots__g">${have.map(p => `<div class="shot"><img src="${p.thumb}" alt=""><button class="shot__x" data-act="photo-rm" data-id="${esc(p.id)}" aria-label="사진 빼기">${I.x}</button></div>`).join("")}
      ${s.add.map((p, i) => `<div class="shot"><img src="${p.thumb}" alt=""><button class="shot__x" data-act="photo-rm" data-i="${i}" aria-label="사진 빼기">${I.x}</button></div>`).join("")}
      ${n < 4 ? `<label class="shot shot--add">${I.cam}<span>${s.busyPhoto ? "줄이는 중…" : "사진 추가"}</span><input type="file" accept="image/*" multiple data-act="photo-in" hidden></label>` : ""}</div></div>`;
};

// 관리자 설정 (관리자): 크루 목록 · 층 목록
function viewAdmin() {
  const tab = S.adminTab || "crew";
  const seg = `<div class="seg" role="group" aria-label="설정 종류"><button data-act="admintab" data-t="crew" aria-pressed="${tab === "crew"}">크루 목록 <span class="num">${S.board.members.length}</span></button><button data-act="admintab" data-t="zone" aria-pressed="${tab === "zone"}">층 목록 <span class="num">${S.board.zones.length}</span></button></div>`;
  const arrows = (kind, id, i, n) => `<button class="btn btn--sm btn--ghost" data-act="move" data-k="${kind}" data-id="${esc(id)}" data-n="-1" aria-label="위로" ${i === 0 ? "disabled" : ""}>${I.up}</button><button class="btn btn--sm btn--ghost" data-act="move" data-k="${kind}" data-id="${esc(id)}" data-n="1" aria-label="아래로" ${i === n - 1 ? "disabled" : ""}>${I.down}</button>`;
  if (tab === "zone") {
    return `<header class="head"><h1>관리자 설정</h1><p>층 이름과 설명, 순서를 정해요. 바꾸면 모든 크루 화면에 바로 반영돼요.</p></header>${seg}
    <div class="rows">${S.board.zones.map((z, i, a) => {
      const own = ownersOf(z.code);
      return `<article class="row row--admin"><span class="zcode">${esc(z.code)}</span>
      <div class="row__body"><div class="row__who"><b>${esc(z.label)}</b><small>${own.length ? "담당 · " + esc(own.map(o => o.name).join(", ")) : "담당 없음"}</small></div></div>
      <div class="row__acts">${arrows("zone", z.code, i, a.length)}<button class="btn btn--sm" data-act="edit-zone" data-id="${esc(z.code)}">수정</button><button class="btn btn--sm btn--danger" data-act="ask-del" data-k="zone" data-id="${esc(z.code)}">삭제</button></div></article>`;
    }).join("")}</div>
    <button class="btn btn--ink add-btn" data-act="edit-zone" data-id="">${I.plus} 층 추가</button>`;
  }
  return `<header class="head"><h1>관리자 설정</h1><p>크루 이름·역할과 비밀번호를 정해요. 바꾸면 로그인 화면과 모든 크루 화면에 바로 반영돼요.</p></header>${seg}
    <div class="rows">${S.board.members.map((m, i, a) => {
      const zs = sortZones(assignOf(m.id)?.zones || []), mine = m.id === S.board.me.id;
      return `<article class="row row--admin">${avatar(m, "av--lg")}
      <div class="row__body"><div class="row__who"><b>${esc(m.name)}${mine ? '<span class="tag tag--me">나</span>' : ""}</b><small>${roleName(m.role)}${m.role === "admin" ? "" : ` · ${zs.length ? esc(zs.join(", ")) : "맡은 층 없음"}`}</small>${S.pins ? `<small class="row__pin">비밀번호 <b>${S.pins[m.id] ? esc(S.pins[m.id]) : "알 수 없음"}</b></small>` : ""}</div></div>
      <div class="row__acts">${arrows("member", m.id, i, a.length)}<button class="btn btn--sm" data-act="edit-pin" data-id="${esc(m.id)}">${I.key} 비밀번호</button><button class="btn btn--sm" data-act="edit-member" data-id="${esc(m.id)}">수정</button>${mine ? "" : `<button class="btn btn--sm btn--danger" data-act="ask-del" data-k="member" data-id="${esc(m.id)}">삭제</button>`}</div></article>`;
    }).join("")}</div>
    <button class="btn btn--ink add-btn" data-act="edit-member" data-id="">${I.plus} 크루 추가</button>
    <p class="hint">크루가 비밀번호를 잊거나 5번 틀려 잠기면 '비밀번호'에서 새로 정해 주세요. 새로 정하면 잠금도 바로 풀려요. 내 계정은 삭제할 수 없어요.</p>`;
}

// ── 시트 ──
function zoneNoteFields(s) {
  if (!s.zones.length) return `<p class="hint">위에서 층을 누르면, 그 층에 전달할 내용을 적는 칸이 생겨요.</p>`;
  return `<h3 class="znotes__h">층별 전달 내용 <small>(선택 · 가드너 층 타일에 크게 보여요)</small></h3>` + sortZones(s.zones).map(z =>
    `<div class="znote"><label for="zn-${esc(z)}"><b>${esc(z)}</b><span>${esc(zoneLabel(z))}</span></label><textarea id="zn-${esc(z)}" data-zn="${esc(z)}" rows="2" maxlength="500" placeholder="예) 창가 화분은 물을 조금만 주세요.">${esc(s.zoneNotes[z] || "")}</textarea></div>`).join("");
}
// ── 체감온도 기록 — 아지트 가든 대시보드(체감온도기록)와 같은 구글 시트(heatLogs)를 함께 써요 ──
// 공식·단계는 garden-dash js/app.js 의 htFeel·htLevel 과 같아요 (5~9월 여름: 기온+습도, 10~4월 겨울: 기온+바람)
const HEAT_API = CFG.heatApi || "";
const HEAT_PENDING = "ag-heat-pending";
const htSummer = m => m >= 5 && m <= 9;
function htFeel(dateStr, t, rh, wind) {
  const T = Number(t);
  if (!isFinite(T)) return null;
  const m = Number(String(dateStr || "").slice(5, 7)) || (new Date().getMonth() + 1);
  if (htSummer(m)) {
    const RH = Number(rh);
    if (!isFinite(RH)) return Math.round(T * 10) / 10;
    const tw = T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.67633)
      + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;
    const f = -0.2442 + 0.55399 * tw + 0.45535 * T - 0.0022 * tw * tw + 0.00278 * tw * T + 3.0;
    return Math.round(f * 10) / 10;
  }
  const V = (Number(wind) || 0) * 3.6;
  if (T <= 10 && V >= 4.8) {
    const f = 13.12 + 0.6215 * T - 11.37 * Math.pow(V, 0.16) + 0.3965 * Math.pow(V, 0.16) * T;
    return Math.round(f * 10) / 10;
  }
  return Math.round(T * 10) / 10;
}
// [단계, 크루에게 보여줄 말, 색 키]
function htLevel(feel, dateStr) {
  if (feel == null) return ["—", "", "none"];
  const m = Number(String(dateStr || "").slice(5, 7)) || (new Date().getMonth() + 1);
  if (htSummer(m) || feel >= 25) {
    if (feel >= 38) return ["위험", "옥외 작업을 멈춰요. 시원한 곳에서 쉬어요.", "danger"];
    if (feel >= 35) return ["경고", "1시간마다 15분 쉬어요. 오후 2~5시 옥외 작업은 줄여요.", "warn"];
    if (feel >= 33) return ["주의", "2시간마다 20분 이상 쉬어요. 물을 자주 마셔요.", "caution"];
    if (feel >= 31) return ["관심", "물과 그늘을 준비해요. 몸이 이상하면 바로 말해요.", "watch"];
    return ["보통", "평소처럼 일해요. 물은 자주 마셔요.", "ok"];
  }
  if (feel <= -45) return ["위험", "옥외 작업을 멈춰요. 따뜻한 곳에 있어요.", "danger"];
  if (feel <= -25) return ["경고", "옥외 작업을 짧게 해요. 자주 따뜻한 곳에서 쉬어요.", "warn"];
  if (feel <= -10) return ["주의", "장갑·모자를 쓰고 따뜻한 곳에서 자주 쉬어요.", "caution"];
  return ["보통", "평소처럼 일해요. 옷을 따뜻하게 입어요.", "ok"];
}
const HT_RANK = { none: 0, ok: 1, watch: 2, caution: 3, warn: 4, danger: 5 };
function htNorm(x) {
  const r = {
    id: String(x.id || ""), date: String(x.date || "").slice(0, 10), time: String(x.time || "").slice(0, 5),
    place: x.place || "실내", zone: x.zone || "",
    temp: x.temp === "" || x.temp == null ? "" : Number(x.temp),
    hum: x.hum === "" || x.hum == null ? "" : Number(x.hum),
    wind: x.wind === "" || x.wind == null ? "" : Number(x.wind),
    by: x.by || "", action: x.action || "", memo: x.memo || "", created: Number(x.created) || 0, photo: String(x.photo || ""),
  };
  r.feel = htFeel(r.date, r.temp, r.hum, r.wind);
  return r;
}
function htPost(data, deleted) {
  if (!HEAT_API || S.mode === "demo") return Promise.resolve();
  return fetch(HEAT_API, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ type: "heatLogs", data, deleted: deleted || [] }) });
}
// 시트가 기준 — 이 기기에서 방금(10분 안) 넣고 아직 시트에 안 보이는 것만 남겨 둬요 (대시보드와 같은 규칙)
async function loadHeat(quiet) {
  if (!S.heat) S.heat = { list: [], loaded: false, err: "" };
  let remote = null;
  if (HEAT_API && S.mode !== "demo") {
    try {
      const r = await fetch(HEAT_API + (HEAT_API.includes("?") ? "&" : "?") + "action=heat&t=" + Date.now(), { cache: "no-store" });
      const j = await r.json();
      remote = (Array.isArray(j.heatLogs) ? j.heatLogs : []).map(htNorm).filter(x => x.id && x.date);
      S.heat.err = "";
    } catch (e) { S.heat.err = "시트를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요."; }
  }
  const ids = new Set((remote || []).map(x => x.id));
  let pend = load(HEAT_PENDING, []).map(htNorm);
  pend = pend.filter(x => !ids.has(x.id) && (S.mode === "demo" || Date.now() - x.created < 10 * 60 * 1000));
  // 시트에 아직 안 보이는 내 기록은 한 번 더 보내요 (id 로 합쳐져서 두 번 생기지 않아요)
  const resend = pend.filter(x => Date.now() - x.created > 60 * 1000);
  if (remote && resend.length) htPost(resend).catch(() => {});
  save(HEAT_PENDING, pend);
  S.heat.list = (remote || S.heat.list.filter(x => !pend.some(p => p.id === x.id))).concat(pend);
  S.heat.loaded = true;
  if (S.view === "heat" && !S.sheet && !quiet) render();
  else if (S.view === "heat" && !S.sheet) render();
}
setInterval(() => { if (S.sess && S.view === "heat" && !S.sheet && document.visibilityState === "visible") loadHeat(true); }, 60 * 1000);

function heatRow(x) {
  const lv = htLevel(x.feel, x.date);
  return `<li class="ht-row">
    <span class="ht-row__t num">${esc(x.time || "—")}</span>
    <span class="ht-row__w"><b>${esc(x.place)}</b>${x.zone ? `<small>${esc(x.zone)}</small>` : ""}</span>
    <span class="ht-row__v num">${x.temp === "" ? "—" : x.temp + "℃"}<small>${x.hum === "" ? "" : x.hum + "%"}</small></span>
    <span class="ht-chip ht-lv--${lv[2]}"><b class="num">${x.feel == null ? "—" : x.feel + "℃"}</b>${lv[0]}</span>
    <span class="ht-row__by">${x.photo ? `<a class="ht-ph" href="${esc(x.photo.split("\n")[0])}" target="_blank" rel="noopener" aria-label="온도계 사진 보기">${I.cam}사진</a>` : ""}${esc(x.by || "")}</span>
  </li>`;
}
function viewHeat() {
  const head = `<header class="head"><h1>체감온도 기록</h1></header>`;
  const add = `<button class="btn btn--main add-btn ht-add" data-act="heat-new">${I.heat} 체감온도 기록하기</button>`;
  if (!HEAT_API && S.mode !== "demo") return `${head}<div class="empty"><b>연결 주소가 없어요</b><p>config.js 에 heatApi 를 넣으면 열려요.</p></div>`;
  const h = S.heat;
  if (!h || !h.loaded) { if (!h) loadHeat(); return `${head}${add}<div class="empty"><p>불러오는 중…</p></div>`; }
  const ym = S.heatYm || today().slice(0, 7), cur = ym === today().slice(0, 7);
  const [yy, mm] = ym.split("-").map(Number);
  const bar = `<div class="datebar"><div class="d">
      <button data-act="heat-month" data-n="-1" aria-label="지난달">${I.left}</button>
      <label>${yy}년 ${mm}월${cur ? " · 이번 달" : ""}</label>
      <button data-act="heat-month" data-n="1" aria-label="다음 달" ${cur ? "disabled" : ""}>${I.right}</button></div>
    ${cur ? "" : `<button class="tool" data-act="heat-now">이번 달로</button>`}</div>`;
  const inMonth = h.list.filter(x => x.date.slice(0, 7) === ym).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
  let top = "";
  if (cur) {
    const t = today(), todays = inMonth.filter(x => x.date === t);
    const max = todays.reduce((a, x) => (x.feel != null && (a == null || HT_RANK[htLevel(x.feel, x.date)[2]] > HT_RANK[htLevel(a.feel, a.date)[2]] || (HT_RANK[htLevel(x.feel, x.date)[2]] === HT_RANK[htLevel(a.feel, a.date)[2]] && x.feel > a.feel)) ? x : a), null);
    const lv = max ? htLevel(max.feel, max.date) : null;
    top = max
      ? `<section class="ht-today ht-lv--${lv[2]}"><span>오늘 가장 높은 체감온도</span><b class="num">${max.feel}℃</b><em>${lv[0]}</em><p>${esc(lv[1])}</p><small>${esc(max.time)} · ${esc(max.place)}${max.zone ? " · " + esc(max.zone) : ""} · ${esc(max.by)} · 오늘 ${todays.length}번</small></section>`
      : `<section class="ht-today is-none"><span>오늘은 아직 기록이 없어요</span><p>온도계를 보고 기록해 주세요.</p></section>`;
  }
  const days = [...new Set(inMonth.map(x => x.date))];
  const list = days.length ? days.map(d => {
    const rows = inMonth.filter(x => x.date === d);
    return `<section class="dayg"><h2 class="dayh">${esc(dayWord(d))}<span class="num">${rows.length}</span></h2><ul class="ht-list">${rows.map(heatRow).join("")}</ul></section>`;
  }).join("") : `<div class="empty"><p>${yy}년 ${mm}월 기록이 없어요.</p></div>`;
  const err = h.err ? `<p class="ht-err">${esc(h.err)}</p>` : "";
  return `${head}${add}${top}${bar}${err}${list}`;
}

// ── 일정 공유 › 1+1 휴게 (한 달에 한 번, 평일 몇 시~몇 시, 같은 날 몇 명이든 · 오늘·지난 날도 등록/취소) ──
const SLOT = { am: "오전", pm: "오후" };   // v13 전 기록
const restTime = r => r.from && r.to ? `${r.from}~${r.to}` : SLOT[r.slot] || "";
const hhmm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`, mins = v => { const [h, m] = String(v).split(":").map(Number); return h * 60 + m; };
const restOf = id => S.rest?.ym === S.restYm ? S.rest.items.find(r => r.member === id) || null : null;
const restOn = day => (S.rest?.items || []).filter(r => r.day === day);
const isWeekend = day => [0, 6].includes(parse(day).getDay());
const dayLabel = day => { const d = parse(day); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };
async function loadRest(quiet) {
  const ym = S.restYm = S.restYm || today().slice(0, 7);
  try {
    const r = await S.api.restMonth(S.sess.token, ym);
    if (ym !== S.restYm) return;
    S.rest = { ym, items: (r.items || []).map(x => ({ ...x, day: String(x.day).slice(0, 10) })), loaded: true, err: "" };
  } catch (e) {
    if (e.code === "28000" || /AUTH/.test(e.message)) throw e;
    S.rest = { ym, items: [], loaded: true, err: missingFn(e) ? "서버 업데이트가 필요해요 (v12.sql 실행)." : errMsg(e) };
  }
  if (!quiet && S.view === "rest" && !S.sheet) render();
}
const restCanAct = day => !isWeekend(day);
// 빈 날을 누르면 바로 등록 창, 누가 쉬는 날이면 아래에 그날 명단을 보여 줘요
function restPick(day) {
  S.restDay = day;
  if (!restOn(day).length && restCanAct(day) && !S.rest?.err) restOpen(day);
  else { render(); document.querySelector(".rs-day")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
}
function restOpen(day) {
  const me = S.board.me, ws = workers();
  const member = me.role !== "admin" ? me.id : (ws.find(w => !restOf(w.id)) || ws[0])?.id;
  if (!member) { toast("등록할 크루가 없어요"); return; }
  const o = restOf(member); S.sheet = { type: "rest", day, member, from: o?.from || "", to: o?.to || "" }; render();
}
function viewRest() {
  const head = `<header class="head rs-head"><h1>일정 공유</h1><button class="btn btn--main rs-add" data-act="rest-add">${I.plus}등록</button></header>
    <div class="rs-kinds" role="group" aria-label="일정 종류 보기"><button data-act="rest-kind-show" aria-pressed="${!S.restHide}">${I.cup}1+1 휴게</button><button class="is-soon" disabled>${I.plus}준비 중</button></div>`;
  const ym = S.restYm = S.restYm || today().slice(0, 7), R = S.rest;
  if (!R || R.ym !== ym || !R.loaded) { if (!R || R.ym !== ym) loadRest().catch(() => {}); return `${head}<div class="empty"><p>불러오는 중…</p></div>`; }
  const [yy, mm] = ym.split("-").map(Number), t = today(), curYm = t.slice(0, 7), me = S.board.me;
  // 내 칸
  let mine = "";
  if (me.role !== "admin") {
    const r = restOf(me.id), past = ym < curYm;
    const [title, sub, pill] = r
      ? r.day < t ? [`${dayLabel(r.day)} ${restTime(r)}에 썼어요`, "푹 쉬셨나요?", `<span class="rs-pill is-ok">썼어요</span>`]
        : [`${dayLabel(r.day)} ${restTime(r)}에 쉬어요`, "날짜·시간을 바꾸려면 '수정'을 눌러요", `<span class="rs-pill">예정</span>`]
      : past ? [`${mm}월엔 1+1 휴게를 안 썼어요`, "", `<span class="rs-pill">0 / 1</span>`]
        : [`${mm}월 1+1 아직 안 썼어요`, "쉬고 싶은 날을 달력에서 눌러 주세요", `<span class="rs-pill is-wait">0 / 1</span>`];
    const btns = r ? `<div class="rs-mine__a"><button class="btn btn--sm btn--ghost" data-act="rest-mine">그 날 보기</button><button class="btn btn--sm btn--ghost" data-act="rest-edit" data-id="${esc(me.id)}">${I.pen}수정</button><button class="btn btn--sm btn--ghost" data-act="rest-ask-cancel" data-id="${esc(me.id)}">취소</button></div>` : "";
    mine = `<section class="rs-mine${r ? " is-set" : ""}">${avatar(me, "av--lg")}<div class="rs-mine__t"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>${pill}${btns}</section>`;
  }
  // 달력
  const first = new Date(yy, mm - 1, 1).getDay(), last = new Date(yy, mm, 0).getDate();
  let cells = "";
  for (let i = 0; i < first; i++) cells += `<span class="rs-cell is-blank"></span>`;
  for (let d = 1; d <= last; d++) {
    const day = `${ym}-${pad(d)}`, ppl = restOn(day), we = isWeekend(day), mineHere = ppl.some(p => p.member === me.id);
    const cls = [we && "is-we", day < t && "is-past", day === t && "is-today", mineHere && "is-mine", S.restDay === day && "is-sel"].filter(Boolean).join(" ");
    const faces = S.restHide || !ppl.length ? "" : `<small class="rs-cnt">${ppl.length}명</small>`;
    const lbl = `${mm}월 ${d}일${we ? " 주말" : ""}${ppl.length ? ` · ${ppl.map(p => p.name + " " + restTime(p)).join(", ")}` : ""}`;
    cells += `<button class="rs-cell ${cls}" data-act="rest-day" data-d="${day}" aria-label="${esc(lbl)}" ${we ? "disabled" : ""}><b class="num">${d}</b><span class="rs-faces">${faces}</span></button>`;
  }
  const nx = new Date(Number(curYm.slice(0, 4)), Number(curYm.slice(5)), 1), maxYm = `${nx.getFullYear()}-${pad(nx.getMonth() + 1)}`;   // 다음 달까지만
  const cal = `<section class="rs-cal">
    <div class="rs-cal__h"><button class="rs-nav" data-act="rest-month" data-n="-1" aria-label="지난달">${I.left}</button>
      <b>${yy}년 ${mm}월</b>
      <button class="rs-nav" data-act="rest-month" data-n="1" aria-label="다음 달" ${ym >= maxYm ? "disabled" : ""}>${I.right}</button></div>
    <div class="rs-wd" aria-hidden="true">${DOW.map(w => `<span>${w}</span>`).join("")}</div>
    <div class="rs-grid">${cells}</div>
    <p class="rs-legend"><span><i class="is-mine"></i>내 휴게</span><span><i class="is-today"></i>오늘</span><span>지난 날도 눌러서 적을 수 있어요</span>${ym !== curYm ? `<button class="rs-back" data-act="rest-now">이번 달로</button>` : ""}</p>
  </section>`;
  // 고른 날
  let dayBox = "";
  if (S.restDay && S.restDay.slice(0, 7) === ym) {
    const day = S.restDay, ppl = restOn(day), meIn = ppl.some(p => p.member === me.id);
    const rows = ppl.map(p => {
      const can = p.member === me.id || isMgr();
      return `<li>${avatar({ id: p.member, name: p.name })}<b>${esc(p.name)}${p.member === me.id ? ` <small>나</small>` : ""}</b><span class="rs-pill">${restTime(p)}</span>${can ? `<button class="rs-x" data-act="rest-edit" data-id="${esc(p.member)}" aria-label="${esc(p.name)} 휴게 수정">${I.pen}</button><button class="rs-x" data-act="rest-ask-cancel" data-id="${esc(p.member)}" aria-label="${esc(p.name)} 휴게 취소">${I.x}</button>` : ""}</li>`;
    }).join("");
    const why = isWeekend(day) ? "주말이에요" : "";
    const btn = why ? `<p class="rs-why">${why}</p>` : !meIn || isMgr() ? `<button class="btn btn--main btn--wide" data-act="rest-open" data-d="${day}">${meIn || me.role === "admin" ? "크루 대신 등록" : "이날 쉴게요"}</button>` : "";
    dayBox = `<section class="rs-day"><h2>${dayLabel(day)}${day === t ? " · 오늘" : ""}</h2>${ppl.length ? `<ul class="rs-ppl">${rows}</ul>` : `<p class="rs-none">아직 쉬는 사람이 없어요</p>`}${btn}</section>`;
  }
  // 크루 전체
  const ws = workers(), done = ws.filter(w => restOf(w.id)).length;
  const list = `<section class="rs-team"><h2>${mm}월 크루 <span class="num">${ws.length}명 중 ${done}명 등록</span></h2><ul>${ws.map(w => {
    const r = restOf(w.id);
    return `<li><div><b>${esc(w.name)}${w.id === me.id ? ` <small>나</small>` : ""}</b><small class="num">${r ? `${dayLabel(r.day)} ${restTime(r)}` : "아직 안 정했어요"}</small></div>${r ? r.day < t ? `<span class="rs-st is-ok">썼어요 ${I.check}</span>` : `<span class="rs-st">예정</span>` : `<span class="rs-st is-wait">미등록</span>`}</li>`;
  }).join("")}</ul></section>`;
  const err = R.err ? `<div class="empty"><b>아직 열 수 없어요</b><p>${esc(R.err)}</p></div>` : "";
  return `${head}${err}${restTodayCard()}${mine}${cal}${dayBox}${list}`;
}
// 오늘 쉬는 크루 — 일정 공유·현장 이슈 맨 위에 보여요 (모두가 서로 볼 수 있게)
async function loadRestNow() {
  const ym = today().slice(0, 7);
  try { const r = await S.api.restMonth(S.sess.token, ym); S.restNow = { ym, items: (r.items || []).map(x => ({ ...x, day: String(x.day).slice(0, 10) })) }; }
  catch (e) { if (e.code === "28000" || /AUTH/.test(e.message)) throw e; S.restNow = null; }
}
function restTodayCard() {
  const t = today(), src = S.rest?.ym === t.slice(0, 7) ? S.rest.items : S.restNow?.items || [];
  const ppl = src.filter(r => r.day === t);
  if (!ppl.length) return "";
  return `<section class="rs-now" aria-label="오늘 쉬는 크루"><span class="rs-now__h">${I.cal}오늘 1+1 휴게</span><ul>${ppl.map(p => `<li>${avatar({ id: p.member, name: p.name }, "rs-av2")}<b>${esc(p.name)}</b><span class="rs-pill">${restTime(p)}</span></li>`).join("")}</ul></section>`;
}
const restSync = () => { const f = document.getElementById("rs-from"), t = document.getElementById("rs-to"), d = document.getElementById("rs-date"); if (S.sheet && f) { S.sheet.from = f.value; S.sheet.to = t.value; } if (S.sheet && d?.value) S.sheet.day = d.value; };
function restSheet() {
  const s = S.sheet, me = S.board.me;
  const wrap = (title, sub, body, foot) => `<div class="scrim" data-act="close"></div><section class="sheet sheet--sm rs-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet__h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
    ${body ? `<div class="sheet__b">${body}</div>` : ""}<div class="sheet__f">${foot}</div></section>`;
  if (s.cancel) {
    const r = restOf(s.member), who = s.member === me.id ? "" : `${esc(memberName(s.member))}님 `;
    return wrap("1+1 휴게 취소", r ? `${who}${dayLabel(r.day)} ${restTime(r)} 휴게를 취소할까요?` : "",
      "", `<button class="btn btn--ghost" data-act="close">아니요</button><button class="btn btn--ink" data-act="rest-cancel">취소하기</button>`);
  }
  const old = restOf(s.member), others = isMgr() && !s.edit ? workers() : [];
  // 수정할 때는 같은 달 안에서만 날짜를 옮겨요 (한 달에 한 번 규칙)
  const ym = s.edit && old ? old.day.slice(0, 7) : "", lastD = ym ? new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0).getDate() : 0;
  const lim = ym ? ` min="${ym}-01" max="${ym}-${pad(lastD)}"` : "";
  const dateF = s.pickDay ? `<div class="field"><label for="rs-date">날짜</label><input id="rs-date" type="date" value="${s.day}"${lim}></div>` : "";
  const who = others.length > 1 ? `<div class="field"><span>누가 쉬어요?</span><div class="rs-who">${others.map(w => `<button data-act="rest-who" data-id="${esc(w.id)}" aria-pressed="${s.member === w.id}">${esc(w.name)}</button>`).join("")}</div></div>` : "";
  const move = s.edit ? "" : old && old.day !== s.day ? `<p class="rs-move">지금 ${dayLabel(old.day)} ${restTime(old)} → <b>이날로 바뀌어요</b></p>` : "";
  if (s.edit && old) {
    const whoName = s.member === me.id ? "" : `${esc(memberName(s.member))}님 · `;
    const len2 = s.from && s.to && s.to > s.from ? mins(s.to) - mins(s.from) : 0;
    const body2 = `${dateF}<div class="field"><span>몇 시부터 몇 시까지 쉬어요?</span>
      <div class="rs-time"><label><small>시작</small><input id="rs-from" type="time" step="600" value="${esc(s.from)}" aria-label="시작 시간"></label><i aria-hidden="true">~</i><label><small>끝</small><input id="rs-to" type="time" step="600" value="${esc(s.to)}" aria-label="끝 시간"></label></div>
      <div class="rs-len" role="group" aria-label="쉬는 시간 길이">${[[60, "1시간", "4h 크루"], [120, "2시간", "8h 크루"]].map(([m, l, w]) => `<button data-act="rest-len" data-m="${m}" aria-pressed="${len2 === m}"><b>${l}</b><small>${w}</small></button>`).join("")}</div>
    </div><p class="rs-move">지금 ${dayLabel(old.day)} ${restTime(old)}</p>`;
    return wrap("1+1 휴게 수정", `${whoName}바꿀 날짜와 시간을 골라 주세요. 같은 달 안에서만 바꿀 수 있어요.`, body2,
      `<button class="btn btn--ghost" data-act="close">닫기</button><button class="btn btn--main" data-act="rest-save">수정</button>`);
  }
  const len = s.from && s.to && s.to > s.from ? mins(s.to) - mins(s.from) : 0;
  const body = `${dateF}${who}<div class="field"><span>몇 시부터 몇 시까지 쉬어요?</span>
      <div class="rs-time"><label><small>시작</small><input id="rs-from" type="time" step="600" value="${esc(s.from)}" aria-label="시작 시간"></label><i aria-hidden="true">~</i><label><small>끝</small><input id="rs-to" type="time" step="600" value="${esc(s.to)}" aria-label="끝 시간"></label></div>
      <div class="rs-len" role="group" aria-label="쉬는 시간 길이">${[[60, "1시간", "4h 크루"], [120, "2시간", "8h 크루"]].map(([m, l, w]) => `<button data-act="rest-len" data-m="${m}" aria-pressed="${len === m}"><b>${l}</b><small>${w}</small></button>`).join("")}</div>
    </div>${move}`;
  return wrap(s.pickDay ? "1+1 휴게 등록" : dayLabel(s.day), "언제 쉴까요? 한 달에 한 번 4h는 1시간, 8h크루는 2시간 휴식이에요.", body,
    `<button class="btn btn--ghost" data-act="close">닫기</button><button class="btn btn--main" data-act="rest-save">등록</button>`);
}

function heatOpen() {
  const now = new Date(), last = (S.heat?.list || []).slice().sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))[0];
  S.sheet = { type: "heat", step: 0, place: "", zone: "", temp: last && last.temp !== "" ? last.temp : 24, hum: last && last.hum !== "" ? last.hum : 50,
    wind: 0, date: today(), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, done: null, photos: [], add: [], del: [] };
  render();
}
function htSteps(s) {
  const st = ["place", "temp", "hum"];
  if (!htSummer(Number(s.date.slice(5, 7))) && s.place === "옥외") st.push("wind");
  st.push("check");
  return st;
}
function htStepper(id, k, val, unit) {
  return `<div class="ht-step">
    <button type="button" class="ht-step__b" data-act="ht-dn" data-k="${k}" aria-label="내리기">−</button>
    <label class="ht-step__v"><input id="${id}" type="text" inputmode="decimal" value="${val}" aria-label="숫자 넣기"><span>${unit}</span></label>
    <button type="button" class="ht-step__b" data-act="ht-up" data-k="${k}" aria-label="올리기">+</button></div>`;
}
function heatSheet() {
  const s = S.sheet;
  const wrap = (title, body, foot) => `<div class="scrim" data-act="close"></div><section class="sheet ht-sheet" role="dialog" aria-modal="true" aria-label="체감온도 기록하기">
    <div class="sheet__h"><div><h2>${title}</h2>${s.done ? "" : `<p class="ht-dots" aria-hidden="true">${htSteps(s).map((_, j) => `<i class="${j === s.step ? "on" : j < s.step ? "done" : ""}"></i>`).join("")}</p>`}</div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
    <div class="sheet__b">${body}</div>${foot ? `<div class="sheet__f">${foot}</div>` : ""}</section>`;
  const back = s.step > 0 ? `<button class="btn btn--ghost" data-act="ht-back">뒤로</button>` : `<button class="btn btn--ghost" data-act="close">닫기</button>`;
  if (s.done) {
    const x = s.done, lv = htLevel(x.feel, x.date);
    return wrap("기록했어요", `<div class="ht-result ht-lv--${lv[2]}"><span>체감온도</span><b class="num">${x.feel}℃</b><em>${lv[0]}</em><p>${esc(lv[1])}</p></div>`,
      `<button class="btn btn--ghost" data-act="close">닫기</button><button class="btn btn--main" data-act="ht-again">하나 더 기록하기</button>`);
  }
  const k = htSteps(s)[s.step];
  if (k === "place") {
    return wrap("어디서 재요?", `<div class="ht-big2">
        <button class="ht-bigbtn" data-act="ht-place" data-p="실내" aria-pressed="${s.place === "실내"}"><b>실내</b><small>사무실 · 로비 · 정원</small></button>
        <button class="ht-bigbtn" data-act="ht-place" data-p="옥외" aria-pressed="${s.place === "옥외"}"><b>옥외</b><small>테라스 · 바깥 화단</small></button></div>
      <div class="field"><label for="ht-zone">자리 <small>(써도 되고 안 써도 돼요)</small></label><input id="ht-zone" value="${esc(s.zone)}" maxlength="20" placeholder="예) 5층 테라스" autocomplete="off"></div>`,
      `<button class="btn btn--ghost" data-act="close">닫기</button>`);
  }
  if (k === "temp") return wrap("온도는 몇 도예요?", `<p class="ht-hint">온도계에 보이는 숫자를 넣어요. − + 로 바꿀 수 있어요.</p>${htStepper("ht-temp", "temp", s.temp, "℃")}`, `${back}<button class="btn btn--main" data-act="ht-next">다음</button>`);
  if (k === "hum") return wrap("습도는 몇 % 예요?", `<p class="ht-hint">온도계의 % 숫자를 넣어요.</p>${htStepper("ht-hum", "hum", s.hum, "%")}`, `${back}<button class="btn btn--main" data-act="ht-next">다음</button>`);
  if (k === "wind") {
    const ws = [[0, "바람 없음", "나뭇잎이 안 흔들려요"], [2, "약한 바람", "나뭇잎이 살랑"], [5, "보통 바람", "작은 가지가 흔들려요"], [9, "강한 바람", "큰 가지가 흔들려요"]];
    return wrap("바람은 어때요?", `<div class="ht-big2">${ws.map(([v, t, sm]) => `<button class="ht-bigbtn" data-act="ht-wind" data-w="${v}" aria-pressed="${Number(s.wind) === v}"><b>${t}</b><small>${sm}</small></button>`).join("")}</div>`, back);
  }
  const feel = htFeel(s.date, s.temp, s.hum, s.wind), lv = htLevel(feel, s.date);
  return wrap("체감온도예요", `<div class="ht-result ht-lv--${lv[2]}"><span>체감온도</span><b class="num">${feel == null ? "—" : feel + "℃"}</b><em>${lv[0]}</em><p>${esc(lv[1])}</p></div>
    <ul class="ht-recap">
      <li><span>누가</span><b>${esc(S.board.me.name)}</b></li>
      <li><span>어디</span><b>${esc(s.place)}${s.zone ? " · " + esc(s.zone) : ""}</b></li>
      <li><span>온도</span><b class="num">${s.temp}℃ · 습도 ${s.hum}%${htSteps(s).includes("wind") ? ` · 바람 ${s.wind}m/s` : ""}</b></li>
      <li><span>언제</span><b class="ht-when"><input id="ht-date" type="date" value="${s.date}" max="${today()}" aria-label="날짜"><input id="ht-time" type="time" value="${s.time}" aria-label="시간"></b></li>
    </ul>
    ${photoPicker(s, "온도계 사진 · 선택")}`, `${back}<button class="btn btn--main" data-act="ht-save" ${s.busy || s.busyPhoto ? "disabled" : ""}>${s.busy ? "사진 올리는 중…" : "기록하기"}</button>`);
}
async function heatSave() {
  const s = S.sheet; if (!s || s.busy) return;
  const rec = htNorm({ id: "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: s.date, time: s.time, place: s.place || "실내", zone: s.zone,
    temp: s.temp, hum: s.hum, wind: htSteps(s).includes("wind") ? s.wind : "", by: S.board.me.name, action: "", memo: "", created: Date.now() });
  if (s.add.length && HEAT_API && S.mode !== "demo") {
    s.busy = true; render();
    const urls = [];
    for (const [i, ph] of s.add.entries()) {
      try {
        const r = await fetch(HEAT_API, { method: "POST", body: JSON.stringify({ type: "uploadSwapPhoto", name: `heat_${rec.date}_${i + 1}.jpg`, data: ph.full }) });
        const j = await r.json();
        if (j && j.ok && j.url) urls.push(j.url); else throw new Error((j && j.error) || "업로드 실패");
      } catch (e) { toast("사진 한 장을 못 올렸어요. 기록은 남길게요"); }
    }
    rec.photo = urls.join("\n");
  }
  s.busy = true;
  const pend = load(HEAT_PENDING, []); pend.push(rec); save(HEAT_PENDING, pend);
  if (!S.heat) S.heat = { list: [], loaded: true, err: "" };
  S.heat.list = S.heat.list.concat(rec);
  try { await htPost([rec]); }
  catch (e) { toast("인터넷이 끊겨 아직 못 보냈어요. 다시 열면 또 보내요"); }
  S.sheet = { type: "heat", done: rec, step: 0, date: rec.date, place: rec.place };
  render();
}

function renderSheet() {
  const s = S.sheet;
  if (s.type === "heat") return heatSheet();
  if (s.type === "plant") return window.AGP ? AGP.sheet() : "";
  if (s.type === "rest") return restSheet();
  if (s.type === "kind") return `<div class="scrim" data-act="close"></div><section class="sheet sheet--sm" role="dialog" aria-modal="true" aria-label="무엇을 등록할까요?">
    <div class="sheet__h"><div><h2>무엇을 등록할까요?</h2></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
    <div class="sheet__b rs-kpick">
      <button data-act="rest-kind"><span class="rs-kpick__ic">${I.cup}</span><span><b>1+1 휴게</b><small>한 달에 한 번 · 4h 1시간 / 8h 2시간</small></span></button>
      <button class="is-soon" disabled><span class="rs-kpick__ic">${I.plus}</span><span><b>준비 중</b><small>다른 일정이 들어올 자리</small></span></button>
    </div></section>`;
  if (s.type === "assign") {
    const m = S.board.members.find(x => x.id === s.id);
    return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(m.name)} 담당 층">
      <div class="sheet__h">${avatar(m, "av--lg")}<div><h2>${esc(m.name)}님 담당 층</h2><p>${fmtDay(S.day)}부터 · ${s.zones.length}곳 골랐어요</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        <div class="pick">${S.board.zones.map(z => {
          const on = s.zones.includes(z.code), others = ownersOf(z.code).filter(o => o.id !== m.id);
          return `<button data-act="toggle-zone" data-z="${esc(z.code)}" aria-pressed="${on}"><b>${esc(z.code)}</b><small>${others.length ? esc(others.map(o => o.name).join(", ")) : esc(z.label)}</small></button>`;
        }).join("")}</div>
        <div class="znotes" id="znotes">${zoneNoteFields(s)}</div>
        <div class="field"><label for="note">전체에게 남길 말 <small>(선택 · 가드너 화면 맨 위에 보여요)</small></label><textarea id="note" maxlength="500" placeholder="예) 오늘은 물 주는 날이에요.">${esc(s.note)}</textarea></div>
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="clear-zones">모두 빼기</button><button class="btn btn--main" data-act="save-assign">저장하기</button></div></section>`;
  }
  if (s.type === "member") {
    const isNew = !s.id;
    return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${isNew ? "크루 추가" : "크루 고치기"}">
      <div class="sheet__h"><div><h2>${isNew ? "크루 추가" : `${esc(s.name)} 고치기`}</h2><p>${isNew ? "이름과 비밀번호 4자리를 정해요" : "비밀번호는 목록의 '비밀번호' 버튼에서 바꿔요"}</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        <div class="field"><label for="m-name">이름</label><input id="m-name" value="${esc(s.name)}" maxlength="20" autocomplete="off" ${isNew ? "autofocus" : ""}></div>
        <div class="field"><span>역할</span><div class="seg" role="group">${["crew", "manager", "admin"].map(r => `<button data-act="role" data-r="${r}" aria-pressed="${s.role === r}">${roleName(r)}</button>`).join("")}</div>
          <small>${{ crew: "가드너는 내 업무·전체 보기를 보고, 현장 이슈를 올려요.", manager: "매니저는 업무 배정과 모든 현장 이슈 고치기·지우기를 해요.", admin: "관리자는 매니저 일에 더해 크루·비밀번호·층 목록을 관리해요." }[s.role]}</small></div>
        ${isNew ? `<div class="field"><label for="m-pin">비밀번호 (숫자 4자리)</label><input id="m-pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0000"></div>` : ""}
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close">취소</button><button class="btn btn--main" data-act="save-member">저장하기</button></div></section>`;
  }
  if (s.type === "zone") {
    const isNew = !s.old;
    return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${isNew ? "층 추가" : "층 수정"}">
      <div class="sheet__h"><div><h2>${isNew ? "층 추가" : `${esc(s.old)} 수정`}</h2><p>크루 화면에 크게 보이는 이름이에요</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        <div class="field"><label for="z-code">층 이름 (영어·숫자, 예: 5A · B1)</label><input id="z-code" value="${esc(s.code)}" maxlength="6" autocomplete="off" autocapitalize="characters" ${isNew ? "autofocus" : ""}></div>
        <div class="field"><label for="z-label">설명 (예: 5층 A · 2층 아지뜰)</label><input id="z-label" value="${esc(s.label)}" maxlength="30" autocomplete="off"></div>
        ${isNew ? "" : '<p class="hint">층 이름을 바꾸면 배정과 완료 기록도 새 이름으로 같이 바뀌어요.</p>'}
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close">취소</button><button class="btn btn--main" data-act="save-zone">저장하기</button></div></section>`;
  }
  if (s.type === "pin") {
    const m = S.board.members.find(x => x.id === s.id);
    return `<div class="scrim" data-act="close"></div><section class="sheet sheet--sm" role="dialog" aria-modal="true" aria-label="${esc(m.name)} 비밀번호">
      <div class="sheet__h">${avatar(m, "av--lg")}<div><h2>${esc(m.name)}님 비밀번호</h2><p>${S.pins && S.pins[m.id] ? `지금 비밀번호 <b>${esc(S.pins[m.id])}</b> · ` : ""}숫자 4자리로 새로 정해요</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        <div class="field"><label for="p-new">새 비밀번호</label><input id="p-new" class="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="••••" autofocus></div>
        <div class="field"><label for="p-again">한 번 더</label><input id="p-again" class="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="••••"></div>
        <p class="hint">저장하면 잠금이 풀리고, ${esc(m.name)}님이 다른 기기에서 로그인해 둔 것은 끊겨요. 새 비밀번호는 직접 알려 주세요.</p>
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close">취소</button><button class="btn btn--main" data-act="save-pin">저장하기</button></div></section>`;
  }
  if (s.type === "issue") {
    const isNew = !s.id;
    return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${isNew ? "이슈 올리기" : "이슈 수정"}">
      <div class="sheet__h"><div><h2>${isNew ? "현장 이슈 올리기" : "이슈 수정"}</h2><p>사진과 내용 중 하나는 꼭 있어야 해요</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        <div class="field"><label for="i-day">날짜</label><input id="i-day" type="date" value="${esc(s.day)}" max="${today()}"></div>
        ${photoPicker(s, "현장 사진")}
        <div class="field"><label for="i-memo">어떤 이슈인가요?</label><textarea id="i-memo" maxlength="1000" placeholder="예) 5A 창가 몬스테라 잎이 노랗게 변했어요. 물 주기 확인 필요.">${esc(s.memo)}</textarea></div>
        <div class="field"><label for="i-place">어디인가요? <small>(선택 · 직접 적어도 돼요)</small></label>
          <input id="i-place" value="${esc(s.place)}" maxlength="40" autocomplete="off" placeholder="예) 3층 회의실 앞, 1층 로비 입구">
          ${(S.issues?.places || []).length ? `<div class="places"><small>최근 위치</small>${S.issues.places.map(pl => `<button class="place" data-act="issue-place" data-p="${esc(pl)}" aria-pressed="${s.place === pl}">${I.pin}${esc(pl)}</button>`).join("")}</div>` : ""}</div>
        <div class="field"><span>층 <small>(선택 · 없으면 추가해요)</small></span><div class="pick">${S.board.zones.map(z => `<button data-act="issue-zone" data-z="${esc(z.code)}" aria-pressed="${s.zone === z.code}"><b>${esc(z.code)}</b><small>${esc(z.label)}</small></button>`).join("")}<button class="pick__add" data-act="issue-zone-new" aria-expanded="${!!s.zoneNew}">${I.plus}<small>층 추가</small></button></div>
          ${s.zoneNew ? `<div class="zadd"><div class="zadd__row"><label class="zadd__code"><span>층 이름</span><input id="za-code" value="${esc(s.zaCode || "")}" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="예) 7B" autofocus></label><label class="zadd__label"><span>설명 <small>(선택)</small></span><input id="za-label" value="${esc(s.zaLabel || "")}" maxlength="30" autocomplete="off" placeholder="예) 7층 B"></label></div><p class="hint">영어·숫자 6자 이내 (예: 7B, B1, RF). 추가하면 모두의 층 목록에 생기고 이 이슈에 바로 골라져요.</p><div class="zadd__f"><button class="btn btn--ghost" data-act="issue-zone-new">닫기</button><button class="btn btn--main" data-act="issue-zone-add">추가하기</button></div></div>` : ""}</div>
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close">취소</button><button class="btn btn--main" data-act="save-issue" ${s.busyPhoto ? "disabled" : ""}>${isNew ? "올리기" : "저장하기"}</button></div></section>`;
  }
  if (s.type === "done") {
    const x = S.issues?.items.find(i => i.id === s.id), edit = !!x?.done_at;
    return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${edit ? "조치 내용 수정" : "조치 완료"}">
      <div class="sheet__h">${x?.zone ? `<span class="zcode">${esc(x.zone)}</span>` : ""}<div><h2>${edit ? "조치 내용 수정" : "조치 완료"}</h2><p>${esc(x?.memo ? x.memo.slice(0, 40) + (x.memo.length > 40 ? "…" : "") : "현장 이슈")}</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b">
        ${photoPicker(s, "조치 후 사진")}
        <div class="field"><label for="d-note">어떻게 조치했나요? <small>(선택)</small></label><textarea id="d-note" maxlength="1000" placeholder="예) 잎 정리하고 물 양 줄였어요.">${esc(s.note)}</textarea></div>
      </div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close">취소</button><button class="btn btn--main" data-act="save-done" ${s.busyPhoto ? "disabled" : ""}>${edit ? "저장하기" : `${I.check} 조치 완료`}</button></div></section>`;
  }
  if (s.type === "push") {
    const st = S.push, steps = a => `<ol class="steps">${a.map(x => `<li><span>${x}</span></li>`).join("")}</ol>`;
    const what = `<ul class="pushwhat"><li>${I.issue}<span><b>새 현장 이슈</b> 누군가 이슈를 올리면</span></li><li>${I.ok}<span><b>조치 완료</b> 내가 올린 이슈를 조치하면</span></li><li>${I.msg}<span><b>댓글 · 칭찬</b> 내 이슈에 댓글·스티커가 달리면</span></li></ul>`;
    const body = {
      on: `<div class="alert ok">${I.ok}<div><b>이 휴대폰으로 알림을 받고 있어요</b></div></div>${what}`,
      off: `<p class="lead">알림을 켜면 앱을 닫아 둬도 휴대폰으로 알려 드려요.</p>${what}<p class="hint">'알림 켜기'를 누르면 휴대폰이 "알림을 허용할까요?" 하고 물어요. <b>허용</b>을 눌러 주세요.</p>`,
      "ios-install": `<p class="lead">아이폰은 <b>홈 화면에 추가</b>한 앱에서만 알림을 받을 수 있어요. (iOS 16.4 이상)</p>
        ${steps([`<b>사파리</b>로 이 화면을 열어요`, `아래쪽 <b>공유</b> 버튼 ${I.share} 을 눌러요`, `<b>홈 화면에 추가</b>를 누르고 '추가'`, `홈 화면의 <b>아지트 가드너</b> 아이콘으로 열어요`, `로그인한 뒤 위쪽 ${I.bell} <b>알림</b> → <b>알림 켜기</b>`])}`,
      inapp: `<p class="lead">카카오톡 같은 앱 안에서 연 화면은 알림을 받을 수 없어요. 휴대폰 기본 브라우저로 열어 주세요.</p>
        ${steps(IS_IOS ? [`오른쪽 아래 <b>공유</b> 버튼 → <b>Safari로 열기</b>`, `사파리에서 <b>공유 → 홈 화면에 추가</b>`, `홈 화면 아이콘으로 열고 <b>알림 켜기</b>`] : [`오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기</b> (크롬)`, `크롬에서 로그인하고 <b>알림 켜기</b>`])}
        <button class="btn btn--ghost" data-act="push-copy">주소 복사하기</button>`,
      denied: `<p class="lead">이 휴대폰에서 알림이 <b>막혀</b> 있어요. 설정에서 풀어 주세요.</p>
        ${steps(IS_IOS ? [`아이폰 <b>설정</b> → <b>알림</b>`, `<b>아지트 가드너</b> → <b>알림 허용</b> 켜기`, `앱으로 돌아와 다시 <b>알림 켜기</b>`] : [`주소창 왼쪽 <b>자물쇠(또는 ⓘ)</b> 를 눌러요`, `<b>권한 → 알림</b> → <b>허용</b>`, `화면을 새로고침하고 다시 <b>알림 켜기</b>`])}`,
      unsupported: `<p class="lead">이 브라우저는 알림을 지원하지 않아요. 안드로이드는 <b>크롬</b>, 아이폰은 <b>사파리</b>로 열어 주세요.</p>`,
      demo: `<p class="lead">체험 모드에서는 알림을 쓸 수 없어요.</p>`,
      server: `<p class="lead">서버 준비가 아직 안 됐어요. 관리자에게 알려 주세요. (v8.sql)</p>`,
    }[st] || `<p class="lead">확인하는 중…</p>`;
    const foot = st === "on" ? `<button class="btn btn--ghost" data-act="push-off">알림 끄기</button><button class="btn btn--main" data-act="push-test">${I.bell} 시험 알림</button>`
      : st === "off" ? `<button class="btn btn--ghost" data-act="close">닫기</button><button class="btn btn--main" data-act="push-on" autofocus>${I.bell} 알림 켜기</button>`
      : `<button class="btn btn--main" data-act="close" autofocus>알겠어요</button>`;
    return `<div class="scrim" data-act="close"></div><section class="sheet sheet--sm" role="dialog" aria-modal="true" aria-label="휴대폰 알림">
      <div class="sheet__h"><span class="zcode">${I.bell}</span><div><h2>휴대폰 알림</h2><p>${IS_IOS ? "아이폰" : /Android/.test(UA) ? "안드로이드" : "이 기기"}</p></div><button class="x" data-act="close" aria-label="닫기">${I.x}</button></div>
      <div class="sheet__b pushsheet">${body}</div><div class="sheet__f">${foot}</div></section>`;
  }
  if (s.type === "photo") {
    return `<div class="scrim scrim--dark" data-act="close"></div><section class="viewer" role="dialog" aria-modal="true" aria-label="사진 크게 보기">
      <button class="x" data-act="close" aria-label="닫기" autofocus>${I.x}</button>
      ${s.src ? `<img src="${s.src}" alt="현장 사진">` : `<p>${s.err ? esc(s.err) : "불러오는 중…"}</p>`}</section>`;
  }
  if (s.type === "compare") {
    return `<div class="scrim scrim--dark" data-act="close"></div><section class="viewer cmp" role="dialog" aria-modal="true" aria-label="조치 전후 비교">
      <button class="x" data-act="close" aria-label="닫기" autofocus>${I.x}</button>
      <div class="cmp__box" style="--x:${s.x}%" role="slider" tabindex="0" aria-label="조치 전후 비교 위치" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.x)}">
        <img class="cmp__b" src="${s.bsrc}" alt="조치 전" draggable="false"><img class="cmp__a" src="${s.asrc}" alt="조치 후" draggable="false">
        <span class="cmp__line"><i>${I.left}${I.right}</i></span><span class="cmp__tag">조치 전</span><span class="cmp__tag cmp__tag--a">조치 후</span></div>
      <p class="cmp__hint">가운데 선을 좌우로 밀어 보세요</p></section>`;
  }
  if (s.type === "confirm") {
    const isZone = s.kind === "zone", isIssue = s.kind === "issue", m = isZone || isIssue ? null : S.board.members.find(x => x.id === s.id);
    const title = isIssue ? "이 이슈를 삭제할까요?" : isZone ? `${esc(s.id)} 층을 삭제할까요?` : `${esc(m?.name)}님을 삭제할까요?`;
    const desc = isIssue ? "사진과 조치 기록이 모두 지워져요. 되돌릴 수 없어요." : isZone ? "배정에서도 빠지고, 이 층의 완료 기록도 지워져요." : "로그인 목록과 배정에서 사라져요. 되돌릴 수 없어요.";
    return `<div class="scrim" data-act="close"></div><section class="sheet sheet--sm" role="alertdialog" aria-modal="true" aria-label="삭제 확인">
      <div class="sheet__b confirm">${isIssue ? `<span class="zcode">${I.issue}</span>` : isZone ? `<span class="zcode">${esc(s.id)}</span>` : avatar(m, "av--xl")}<h2>${title}</h2><p>${desc}</p></div>
      <div class="sheet__f"><button class="btn btn--ghost" data-act="close" autofocus>취소</button><button class="btn btn--danger-fill" data-act="do-del">삭제하기</button></div></section>`;
  }
  return "";
}
function syncSheetFields() {
  if (!S.sheet) return;
  const n = document.getElementById("note"); if (n) S.sheet.note = n.value;
  const nm = document.getElementById("m-name"); if (nm) S.sheet.name = nm.value;
  const p = document.getElementById("m-pin"); if (p) S.sheet.pin = p.value;
  const zc = document.getElementById("z-code"); if (zc) S.sheet.code = zc.value;
  const zl = document.getElementById("z-label"); if (zl) S.sheet.label = zl.value;
  const zac = document.getElementById("za-code"); if (zac) S.sheet.zaCode = zac.value;
  const zal = document.getElementById("za-label"); if (zal) S.sheet.zaLabel = zal.value;
  const im = document.getElementById("i-memo"); if (im) S.sheet.memo = im.value;
  const ip = document.getElementById("i-place"); if (ip) S.sheet.place = ip.value;
  const idy = document.getElementById("i-day"); if (idy) S.sheet.day = idy.value || today();
  const dn = document.getElementById("d-note"); if (dn) S.sheet.note = dn.value;
  const hz = document.getElementById("ht-zone"); if (hz) S.sheet.zone = hz.value.trim();
  [["ht-temp", "temp", -30, 50], ["ht-hum", "hum", 0, 100]].forEach(([id, k, lo, hi]) => { const el = document.getElementById(id); if (!el) return; const n = parseFloat(String(el.value).replace(",", ".")); if (isFinite(n)) S.sheet[k] = Math.min(hi, Math.max(lo, Math.round(n * 10) / 10)); });
  const hd = document.getElementById("ht-date"); if (hd && hd.value) S.sheet.date = hd.value;
  const htm = document.getElementById("ht-time"); if (htm && htm.value) S.sheet.time = htm.value;
  document.querySelectorAll("[data-zn]").forEach(t => { if (S.sheet.zoneNotes) S.sheet.zoneNotes[t.dataset.zn] = t.value; });
}

// ── 동작 ──
async function act(a, el) {
  if (a.startsWith("pg-") && window.AGP?.act(a, el)) return;
  if (a.startsWith("mn-") && window.AGM?.act(a, el)) return;
  try {
    switch (a) {
      case "reload": location.reload(); break;
      case "pick": S.pick = el.dataset.id; S.pin = ""; S.pinMsg = ""; renderLogin(); break;
      case "back-who": S.pick = null; S.pin = ""; S.pinMsg = ""; renderLogin(); break;
      case "key": pressKey(el.dataset.k); break;
      case "del": S.pin = S.pin.slice(0, -1); S.pinMsg = ""; renderLogin(); break;
      case "logout":
        if (!confirm("로그아웃 할까요?")) return;
        await pushOff(true); S.api.logout(S.sess.token); logoutLocal(); await showLogin(); break;
      case "go": if (locked(el.dataset.v)) { toast("배정은 준비 중이에요"); break; } S.view = el.dataset.v; render(); window.scrollTo({ top: 0 }); if (S.view === "issues") { await loadIssues(); if (!S.sheet) render(); } if (S.view === "heat") loadHeat(); if (S.view === "rest") loadRest(); break;
      case "push-open": S.sheet = { type: "push" }; render(); pushCheck(); break;
      case "push-hide": pref.pushHide = true; save(PREF_KEY, pref); render(); toast("위쪽 종 버튼에서 언제든 켤 수 있어요"); break;
      case "push-on": {
        el.disabled = true;
        const ok = await pushOn(); render();
        toast(ok ? "알림을 켰어요" : S.push === "denied" ? "알림이 막혀 있어요. 방법을 확인해 주세요" : S.push === "server" ? "서버 준비가 아직 안 됐어요" : "알림을 켜지 않았어요");
        if (ok) remote.pushTest(S.sess.token).catch(() => {});
        break;
      }
      case "push-off": el.disabled = true; await pushOff(false); render(); toast("알림을 껐어요"); break;
      case "push-test": el.disabled = true; await remote.pushTest(S.sess.token); toast("시험 알림을 보냈어요. 잠시 뒤 휴대폰을 확인해 주세요"); el.disabled = false; break;
      case "push-copy": {
        const u = location.origin + location.pathname;
        try { await navigator.clipboard.writeText(u); toast("주소를 복사했어요"); } catch { prompt("이 주소를 복사해 주세요", u); }
        break;
      }
      case "big": pref.big = !pref.big; save(PREF_KEY, pref); applyPref(); render(); break;
      case "theme": {
        const dark = pref.theme ? pref.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
        pref.theme = dark ? "light" : "dark"; save(PREF_KEY, pref); applyPref();
        document.querySelector('meta[name="theme-color"]').content = pref.theme === "dark" ? "#0a0a0b" : "#f4f5f1"; break;
      }
      case "allmode": S.allMode = el.dataset.m; pref.allMode = S.allMode; save(PREF_KEY, pref); render(); break;
      case "day": S.day = addDays(S.day, +el.dataset.n); await refresh(); break;
      case "today": S.day = today(); await refresh(); break;
      case "done": {
        const f = el.dataset.f === "1"; el.disabled = true;
        await S.api.done(S.sess.token, S.day, el.dataset.z, f); await refresh();
        if (f) { navigator.vibrate?.(40); const a2 = assignOf(S.board.me.id); toast(a2 && a2.zones.every(z => doneOf(z)) ? "모두 다 했어요! 수고했어요" : `${el.dataset.z} 다 했어요`); }
        break;
      }
      case "edit-assign": { const a2 = assignOf(el.dataset.id); S.sheet = { type: "assign", id: el.dataset.id, zones: [...(a2?.zones || [])], note: a2?.note || "", zoneNotes: { ...(a2?.zone_notes || {}) } }; render(); break; }
      case "toggle-zone": {
        syncSheetFields(); const z = el.dataset.z, zs = S.sheet.zones;
        S.sheet.zones = zs.includes(z) ? zs.filter(x => x !== z) : sortZones([...zs, z]);
        el.setAttribute("aria-pressed", S.sheet.zones.includes(z));
        const p = document.querySelector(".sheet__h p"); if (p) p.textContent = `${fmtDay(S.day)}부터 · ${S.sheet.zones.length}곳 골랐어요`;
        const box = document.getElementById("znotes"); if (box) box.innerHTML = zoneNoteFields(S.sheet);
        if (S.sheet.zones.includes(z)) { const t = document.getElementById(`zn-${z}`); t?.scrollIntoView({ block: "nearest", behavior: "smooth" }); t?.focus({ preventScroll: true }); }
        break;
      }
      case "clear-zones": syncSheetFields(); S.sheet.zones = []; render(); break;
      case "save-assign": {
        syncSheetFields(); el.disabled = true;
        const zn = Object.fromEntries(S.sheet.zones.map(z => [z, (S.sheet.zoneNotes[z] || "").trim()]).filter(([, v]) => v));
        await S.api.assign(S.sess.token, S.day, S.sheet.id, sortZones(S.sheet.zones), S.sheet.note.trim(), zn);
        S.sheet = null; await refresh(); toast("저장했어요"); break;
      }
      case "edit-member": {
        const m = S.board.members.find(x => x.id === el.dataset.id);
        S.sheet = m ? { type: "member", id: m.id, name: m.name, role: m.role, sort: m.sort, pin: "" } : { type: "member", id: "", name: "", role: "crew", sort: S.board.members.length, pin: "" };
        render(); break;
      }
      case "role": syncSheetFields(); S.sheet.role = el.dataset.r; render(); break;
      case "save-member": {
        syncSheetFields(); const s = S.sheet;
        if (!s.name.trim()) { toast("이름을 적어 주세요"); return; }
        if (s.pin && !/^\d{4}$/.test(s.pin)) { toast("비밀번호는 숫자 4자리예요"); return; }
        if (!s.id && !s.pin) { toast("비밀번호 4자리를 정해 주세요"); return; }
        el.disabled = true;
        await S.api.memberSave(S.sess.token, { id: s.id || null, name: s.name, role: s.role, pin: s.pin || null, sort: s.sort, active: true });
        S.sheet = null; await refresh(); toast(s.id ? "수정했어요" : "추가했어요"); break;
      }
      case "admintab": S.adminTab = el.dataset.t; render(); break;
      case "edit-zone": {
        const z = S.board.zones.find(x => x.code === el.dataset.id);
        S.sheet = { type: "zone", old: z?.code || "", code: z?.code || "", label: z?.label || "" }; render(); break;
      }
      case "save-zone": {
        syncSheetFields(); const s = S.sheet; el.disabled = true;
        await S.api.zoneSave(S.sess.token, s.old || null, s.code.trim().toUpperCase(), s.label.trim());
        S.sheet = null; await refresh(); toast(s.old ? "수정했어요" : "추가했어요"); break;
      }
      case "ask-del": S.sheet = { type: "confirm", kind: el.dataset.k, id: el.dataset.id }; render(); break;
      case "do-del": {
        const s = S.sheet; el.disabled = true;
        if (s.kind === "zone") await S.api.zoneDelete(S.sess.token, s.id);
        else if (s.kind === "issue") await S.api.issueDelete(S.sess.token, s.id);
        else await S.api.memberDelete(S.sess.token, s.id);
        S.sheet = null; await refresh(); toast("삭제했어요"); break;
      }
      case "edit-pin": S.sheet = { type: "pin", id: el.dataset.id }; render(); break;
      case "save-pin": {
        const a1 = document.getElementById("p-new").value, a2 = document.getElementById("p-again").value;
        if (!/^\d{4}$/.test(a1)) { toast("비밀번호는 숫자 4자리예요"); return; }
        if (a1 !== a2) { toast("두 번 적은 비밀번호가 달라요"); return; }
        el.disabled = true; await S.api.memberPin(S.sess.token, S.sheet.id, a1);
        S.sheet = null; render(); toast("비밀번호를 바꿨어요"); break;
      }
      case "issuetab": S.issueTab = el.dataset.t; render(); break;
      case "iweek": S.issueWeek = addDays(S.issueWeek || monday(today()), +el.dataset.n); if (S.issueWeek > monday(today())) S.issueWeek = monday(today()); render(); await loadIssues(); if (!S.sheet) render(); break;
      case "iweek-now": S.issueWeek = monday(today()); render(); await loadIssues(); if (!S.sheet) render(); break;
      case "new-issue": S.sheet = { type: "issue", id: "", day: today(), zone: "", place: "", memo: "", photos: [], add: [], del: [] }; render(); break;
      case "edit-issue": {
        const x = S.issues.items.find(i => i.id === el.dataset.id);
        S.sheet = { type: "issue", id: x.id, day: x.day, zone: x.zone || "", place: x.place || "", memo: x.memo, photos: x.photos.filter(p => p.kind === "before"), add: [], del: [] }; render(); break;
      }
      case "issue-place": syncSheetFields(); S.sheet.place = S.sheet.place === el.dataset.p ? "" : el.dataset.p; render(); break;
      case "issue-zone": syncSheetFields(); S.sheet.zone = S.sheet.zone === el.dataset.z ? "" : el.dataset.z; render(); break;
      case "issue-zone-new": syncSheetFields(); S.sheet.zoneNew = !S.sheet.zoneNew; render(); if (S.sheet.zoneNew) document.getElementById("za-code")?.focus(); break;
      case "issue-zone-add": {
        syncSheetFields(); const s = S.sheet, code = String(s.zaCode || "").replace(/층|\s/g, "").toUpperCase();
        if (!/^[A-Z0-9]{1,6}$/.test(code)) { toast("층 이름은 영어·숫자 6자 이내예요 (예: 7B, B1)"); return; }
        const had = S.board.zones.some(z => z.code === code);
        el.disabled = true;
        const got = await S.api.zoneAdd(S.sess.token, code, (s.zaLabel || "").trim() || zoneAutoLabel(code));
        await loadBoard();
        if (S.sheet !== s) return;
        Object.assign(s, { zone: got || code, zoneNew: false, zaCode: "", zaLabel: "" }); render();
        toast(had ? `이미 있는 층이라 ${code}을(를) 골랐어요` : `${code} 층을 추가했어요`); break;
      }
      case "photo-rm": {
        syncSheetFields();
        if (el.dataset.i != null) S.sheet.add.splice(+el.dataset.i, 1); else S.sheet.del.push(el.dataset.id);
        render(); break;
      }
      case "save-issue": {
        syncSheetFields(); const s = S.sheet, kept = s.photos.filter(p => !s.del.includes(p.id)).length;
        if (!s.memo.trim() && !kept && !s.add.length) { toast("사진이나 내용을 넣어 주세요"); return; }
        el.disabled = true; el.textContent = "올리는 중…";
        const id = await S.api.issueSave(S.sess.token, s.id || null, s.zone, s.memo.trim(), s.place.trim(), s.day);
        for (const pid of s.del) await S.api.issuePhotoDelete(S.sess.token, pid);
        for (const ph of s.add) await S.api.issuePhotoAdd(S.sess.token, id, "before", ph);
        S.sheet = null; S.issueWeek = monday(s.day); await refresh(); toast(s.id ? "수정했어요" : "이슈를 올렸어요"); break;
      }
      case "issue-done": {
        const x = S.issues.items.find(i => i.id === el.dataset.id);
        S.sheet = { type: "done", id: x.id, note: x.done_note || "", photos: x.photos.filter(p => p.kind === "after"), add: [], del: [] }; render(); break;
      }
      case "save-done": {
        syncSheetFields(); const s = S.sheet, edit = !!S.issues.items.find(i => i.id === s.id)?.done_at;
        el.disabled = true; el.textContent = "저장하는 중…";
        for (const pid of s.del) await S.api.issuePhotoDelete(S.sess.token, pid);
        for (const ph of s.add) await S.api.issuePhotoAdd(S.sess.token, s.id, "after", ph);
        await S.api.issueDone(S.sess.token, s.id, true, s.note.trim());
        S.sheet = null; await refresh(); navigator.vibrate?.(40); toast(edit ? "조치 내용을 고쳤어요" : "조치 완료했어요. 수고했어요"); break;
      }
      case "react": {
        const x = S.issues.items.find(i => i.id === el.dataset.id), k = el.dataset.k, me = S.board.me;
        const mineK = h => h.by === me.id && (h.kind || "heart") === k, on = !x.hearts.some(mineK);
        x.hearts = on ? [...x.hearts, { by: me.id, kind: k, name: me.name }] : x.hearts.filter(h => !mineK(h)); render();
        if (on) navigator.vibrate?.(20);
        try { await S.api.react(S.sess.token, x.id, k, on); } finally { await loadIssues(); if (!S.sheet) render(); }
        break;
      }
      case "irow": {
        const id = el.dataset.id; S.issueOpen = S.issueOpen || new Set();
        if (S.issueOpen.has(id) || S.flash === id) { S.issueOpen.delete(id); if (S.flash === id) S.flash = null; } else S.issueOpen.add(id);
        // 펼치기·접기 때는 목록이 다시 떠오르는 애니메이션을 끔 (깜빡임 방지)
        document.documentElement.classList.add("calm"); clearTimeout(S.calmT);
        render();
        S.calmT = setTimeout(() => document.documentElement.classList.remove("calm"), 700);
        document.getElementById(`is-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        break;
      }
      case "talk": {
        const id = el.dataset.id; S.talkOpen = S.talkOpen || new Set();
        if (S.talkOpen.has(id)) S.talkOpen.delete(id); else S.talkOpen.add(id);
        render(); if (S.talkOpen.has(id)) document.querySelector(`#is-${CSS.escape(id)} .cmt-in input`)?.focus({ preventScroll: true });
        break;
      }
      case "news-seen": el.disabled = true; await S.api.newsSeen(S.sess.token); S.news = { count: 0, items: [] }; render(); toast("새 소식을 확인했어요"); break;
      case "news-go": {
        const id = el.dataset.id; S.issueWeek = monday(el.dataset.day); S.issueTab = "all"; S.flash = id;
        await loadIssues(); render();
        document.getElementById("is-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => { if (S.flash === id) S.flash = null; }, 2500); break;
      }
      case "compare": {
        const x = S.issues.items.find(i => i.id === el.dataset.id), b = x.photos.find(p => p.kind === "before"), a = x.photos.find(p => p.kind === "after");
        const s = S.sheet = { type: "compare", x: 50, bsrc: b.thumb, asrc: a.thumb }; render();
        const [bf, af] = await Promise.all([S.api.issuePhoto(S.sess.token, b.id).catch(() => null), S.api.issuePhoto(S.sess.token, a.id).catch(() => null)]);
        if (S.sheet === s) { s.bsrc = bf || s.bsrc; s.asrc = af || s.asrc; render(); }
        break;
      }
      case "cmt-edit": {
        S.cmtEdit = el.dataset.id; render();
        const ta = document.querySelector(`.cmt-edit[data-id="${CSS.escape(el.dataset.id)}"] textarea`);
        if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
        break;
      }
      case "cmt-edit-cancel": { S.cmtEdit = null; render(); break; }
      case "cmt-del": {
        if (!confirm("댓글을 지울까요?")) return;
        el.disabled = true; await S.api.commentDelete(S.sess.token, el.dataset.id); await loadIssues(); if (!S.sheet) render(); toast("댓글을 지웠어요"); break;
      }
      case "issue-undo": {
        if (!confirm("진행 중으로 되돌릴까요? 조치 후 사진도 같이 지워져요.")) return;
        el.disabled = true; await S.api.issueDone(S.sess.token, el.dataset.id, false, ""); await refresh(); toast("진행 중으로 되돌렸어요"); break;
      }
      case "photo": {
        const id = el.dataset.id; S.sheet = { type: "photo", id, src: null }; render();
        try { const src = await S.api.issuePhoto(S.sess.token, id); if (S.sheet?.id === id) { S.sheet.src = src; if (!src) S.sheet.err = "사진을 찾지 못했어요"; render(); } }
        catch (e) { if (S.sheet?.id === id) { S.sheet.err = errMsg(e); render(); } }
        break;
      }
      case "move": {
        const isZone = el.dataset.k === "zone", list = (isZone ? S.board.zones : S.board.members).map(x => isZone ? x.code : x.id);
        const i = list.indexOf(el.dataset.id), k = i + +el.dataset.n;
        if (i < 0 || k < 0 || k >= list.length) return;
        [list[i], list[k]] = [list[k], list[i]]; el.disabled = true;
        await (isZone ? S.api.zoneOrder(S.sess.token, list) : S.api.memberOrder(S.sess.token, list));
        await refresh(); break;
      }
      case "heat-new": heatOpen(); break;
      case "heat-month": { const [y, m] = (S.heatYm || today().slice(0, 7)).split("-").map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); S.heatYm = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); break; }
      case "heat-now": S.heatYm = today().slice(0, 7); render(); break;
      case "ht-place": syncSheetFields(); S.sheet.place = el.dataset.p; S.sheet.step++; render(); break;
      case "ht-wind": S.sheet.wind = Number(el.dataset.w); S.sheet.step++; render(); break;
      case "ht-up": case "ht-dn": { syncSheetFields(); const k = el.dataset.k, st = k === "temp" ? 0.5 : 5, lo = k === "temp" ? -30 : 0, hi = k === "temp" ? 50 : 100; S.sheet[k] = Math.min(hi, Math.max(lo, Math.round(((Number(S.sheet[k]) || 0) + (a === "ht-up" ? st : -st)) * 10) / 10)); render(); break; }
      case "ht-next": syncSheetFields(); S.sheet.step++; render(); break;
      case "ht-back": syncSheetFields(); S.sheet.step = Math.max(0, S.sheet.step - 1); render(); break;
      case "ht-save": syncSheetFields(); await heatSave(); break;
      case "ht-again": heatOpen(); break;
      case "rest-month": { const [y, m] = S.restYm.split("-").map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); S.restYm = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; S.restDay = null; render(); await loadRest(); break; }
      case "rest-now": S.restYm = today().slice(0, 7); S.restDay = null; render(); await loadRest(); break;
      case "rest-day": restPick(el.dataset.d); break;
      case "rest-open": restOpen(el.dataset.d); break;
      case "rest-add": S.sheet = { type: "kind" }; render(); break;
      case "rest-kind": {
        let d = S.restDay && S.restDay.slice(0, 7) === S.restYm ? S.restDay : today();
        while (isWeekend(d)) d = addDays(d, 1);
        restOpen(d); if (S.sheet?.type === "rest") { S.sheet.pickDay = true; render(); } break;
      }
      case "rest-kind-show": S.restHide = !S.restHide; render(); break;
      case "rest-mine": { const r = restOf(S.board.me.id); if (r) { S.restDay = r.day; render(); document.querySelector(".rs-day")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); } break; }
      case "rest-who": { restSync(); const o = restOf(el.dataset.id); Object.assign(S.sheet, { member: el.dataset.id }, o?.from ? { from: o.from, to: o.to } : {}); render(); break; }
      case "rest-len": {
        restSync(); const s = S.sheet;
        if (!s.from) { toast("시작 시간을 먼저 골라 주세요"); document.getElementById("rs-from")?.focus(); break; }
        s.to = hhmm(mins(s.from) + Number(el.dataset.m)); render(); break;
      }
      case "rest-save": {
        restSync(); const s = S.sheet;
        if (!s.from || !s.to) { toast("시작과 끝 시간을 골라 주세요"); break; }
        if (s.to <= s.from) { toast("끝나는 시간이 시작보다 늦어야 해요"); break; }
        if (!s.day || isWeekend(s.day)) { toast("평일 날짜를 골라 주세요"); break; }
        const was = s.edit ? restOf(s.member) : null;
        if (was && s.day.slice(0, 7) !== was.day.slice(0, 7)) { toast("같은 달 안에서만 바꿀 수 있어요"); break; }
        if (was && was.day === s.day && was.from === s.from && was.to === s.to) { S.sheet = null; render(); toast("바뀐 내용이 없어요"); break; }
        el.disabled = true;
        try { await S.api.restSet(S.sess.token, s.member === S.board.me.id ? null : s.member, s.day, s.from, s.to); }
        catch (e2) { if (missingFn(e2)) { toast("서버 업데이트가 필요해요 (v13.sql 실행)."); el.disabled = false; break; } throw e2; }
        S.sheet = null; S.restDay = s.day; S.restYm = s.day.slice(0, 7); await Promise.all([loadRest(true), loadRestNow()]); render(); navigator.vibrate?.(40);
        toast(`${s.member === S.board.me.id ? "" : memberName(s.member) + "님 "}${fmtShort(s.day)} ${s.from}~${s.to}${s.edit ? "으로 바꿨어요" : " 등록했어요"}`); break;
      }
      case "rest-edit": {
        const o = restOf(el.dataset.id); if (!o) { toast("수정할 일정이 없어요"); break; }
        S.sheet = { type: "rest", edit: true, pickDay: true, member: el.dataset.id, day: o.day, from: o.from || "", to: o.to || "" }; render(); break;
      }
      case "rest-ask-cancel": S.sheet = { type: "rest", cancel: true, member: el.dataset.id, ym: S.restYm }; render(); break;
      case "rest-cancel": {
        const s = S.sheet; el.disabled = true;
        await S.api.restCancel(S.sess.token, s.member === S.board.me.id ? null : s.member, s.ym);
        S.sheet = null; await Promise.all([loadRest(true), loadRestNow()]); render(); toast("1+1 휴게를 취소했어요"); break;
      }
      case "close": S.sheet = null; render(); break;
    }
  } catch (e) {
    if (e.code === "28000" || /AUTH/.test(e.message)) { logoutLocal(); await showLogin(); toast("다시 로그인해 주세요"); return; }
    toast(errMsg(e)); if (el) el.disabled = false;
  }
}
async function refresh() { await Promise.all([loadBoard(), loadIssues(), loadRestNow(), S.view === "rest" ? loadRest(true) : null]); if (!S.sheet) render(); }
const bgIssues = () => Promise.all([loadIssues(), loadRestNow()]).then(() => { if (!S.sheet && S.board) render(); }).catch(() => {});

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.tagName === "INPUT" || el.disabled) return;
  act(el.dataset.act, el);
});
// 위치를 직접 적으면 '최근 위치' 버튼 선택도 따라가요
document.addEventListener("input", e => {
  if (e.target.id !== "i-place" || !S.sheet) return;
  S.sheet.place = e.target.value;
  document.querySelectorAll('[data-act="issue-place"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.p === e.target.value.trim()));
});
document.addEventListener("change", async e => {
  if (e.target.dataset?.act === "photo-in" && S.sheet) {
    const s = S.sheet, files = [...e.target.files], room = 4 - (s.photos.filter(p => !s.del.includes(p.id)).length + s.add.length);
    if (files.length > room) toast(`사진은 4장까지예요. ${room}장만 넣었어요`);
    syncSheetFields(); s.busyPhoto = true; render();
    try { for (const f of files.slice(0, room)) s.add.push(await shrink(f)); }
    catch (err) { toast(errMsg(err)); }
    finally { s.busyPhoto = false; if (S.sheet === s) render(); }
    return;
  }
  if (e.target.dataset?.act === "iweekset" && e.target.value) { S.issueWeek = monday(e.target.value); loadIssues().then(() => !S.sheet && render()).catch(err => toast(errMsg(err))); return; }
  if (e.target.dataset?.act === "dayset" && e.target.value) { S.day = e.target.value; refresh().catch(err => toast(errMsg(err))); }
});
// 전·후 비교: 손가락으로 끌면 선이 따라와요 (다시 그리지 않고 --x 만 바꿔요)
const cmpSet = (box, v) => { S.sheet.x = Math.max(0, Math.min(100, v)); box.style.setProperty("--x", S.sheet.x + "%"); box.setAttribute("aria-valuenow", Math.round(S.sheet.x)); };
const cmpAt = (box, e) => { const r = box.getBoundingClientRect(); cmpSet(box, (e.clientX - r.left) / r.width * 100); };
document.addEventListener("pointerdown", e => {
  const box = e.target.closest?.(".cmp__box"); if (!box || S.sheet?.type !== "compare") return;
  box.setPointerCapture(e.pointerId); box.dataset.drag = "1"; cmpAt(box, e);
});
document.addEventListener("pointermove", e => { const box = e.target.closest?.(".cmp__box"); if (box?.dataset.drag) cmpAt(box, e); });
document.addEventListener("pointerup", e => { const box = e.target.closest?.(".cmp__box"); if (box) delete box.dataset.drag; });
// 댓글: 엔터나 보내기 버튼
document.addEventListener("submit", async e => {
  const ef = e.target.closest(".cmt-edit");
  if (ef) {
    e.preventDefault();
    const ta = ef.querySelector("textarea"), btns = ef.querySelectorAll("button"), body = ta.value.trim();
    if (!body) { ta.focus(); return; }
    btns.forEach(b => (b.disabled = true)); ta.disabled = true;
    try { await S.api.commentEdit(S.sess.token, ef.dataset.id, body); S.cmtEdit = null; await loadIssues(); if (!S.sheet) render(); toast("댓글을 고쳤어요"); }
    catch (err) {
      if (err.code === "28000" || /AUTH/.test(err.message)) { logoutLocal(); await showLogin(); toast("다시 로그인해 주세요"); return; }
      toast(missingFn(err) ? "서버 업데이트가 필요해요 (v10.sql 실행)." : errMsg(err));
      btns.forEach(b => (b.disabled = false)); ta.disabled = false;
    }
    return;
  }
  const f = e.target.closest(".cmt-in"); if (!f) return;
  e.preventDefault();
  const inp = f.querySelector("input"), btn = f.querySelector("button"), body = inp.value.trim();
  if (!body || btn.disabled) return;
  btn.disabled = inp.disabled = true;
  try { await S.api.commentAdd(S.sess.token, f.dataset.issue, body); await loadIssues(); if (!S.sheet) render(); }
  catch (err) {
    if (err.code === "28000" || /AUTH/.test(err.message)) { logoutLocal(); await showLogin(); toast("다시 로그인해 주세요"); return; }
    toast(errMsg(err)); btn.disabled = inp.disabled = false;
  }
});
document.addEventListener("keydown", e => {
  if (S.sheet && e.key === "Escape") { S.sheet = null; render(); return; }
  if (S.sheet?.type === "compare" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { const box = document.querySelector(".cmp__box"); if (box) cmpSet(box, S.sheet.x + (e.key === "ArrowLeft" ? -5 : 5)); return; }
  if (!S.sess && S.pick && !S.sheet) {
    if (/^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (e.key === "Backspace") { S.pin = S.pin.slice(0, -1); renderLogin(); }
    else if (e.key === "Escape") { S.pick = null; S.pin = ""; renderLogin(); }
  }
});
// 댓글 고치기: 엔터 = 저장, 시프트+엔터 = 줄바꿈, Esc = 취소
document.addEventListener("keydown", e => {
  const ta = e.target.closest?.(".cmt-edit textarea"); if (!ta) return;
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ta.form.requestSubmit(); }
  else if (e.key === "Escape") { S.cmtEdit = null; render(); }
});
// 30초마다, 그리고 화면으로 돌아올 때 새로고침 (시트 열려 있으면 건너뜀 · 댓글 쓰거나 고치는 중이면 건너뜀)
const typing = () => S.cmtEdit != null || (!!document.activeElement?.closest?.(".cmt-in") && !!document.activeElement.value);
const tick = () => { if (S.sess && S.board && !S.sheet && !typing() && document.visibilityState === "visible") refresh().catch(() => {}); };
setInterval(tick, 30000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !S.sess) return;
  if (!isMgr() && S.day !== today()) S.day = today();   // 크루는 늘 오늘
  tick();
});

window.AGP?.init({ S, render, esc, I, toast });
// 매뉴얼의 "매니저에게 알려요"는 현장 이슈 올리기를 열어요
window.AGM?.init({ S, render, esc, toast, report: memo => { S.sheet = { type: "issue", id: "", day: today(), zone: "", place: "", memo, photos: [], add: [], del: [] }; render(); } });
boot();
})();
