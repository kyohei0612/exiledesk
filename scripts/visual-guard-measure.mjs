/**
 * visual-guard-measure.mjs — 見た目の見張り (scripts/visual-guard.mjs、shared-ui U-87) の型ごとの測りと ○/× (12-04 2 段目、デザイン部長)。
 * 式は 12-04 デイリー部長の試し (progress/.vg2-daily.mjs) から、場面の印を表 (src/web/visual-scene-table.ts) の sel・sub で渡す形にした。
 * 測る時: ④⑤⑧ と ① (場面 1 つ = 行どうし) は下ごしらえの直後、⑨ は直後に ms の間、⑦ は木の回しの後 (open を押して sel が出てから)。
 * 返す値は平たい物だけ。○/× は judge が数字で決める (AI が絵を見て通す道は無い)
 */
const VIS = `const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };`;
const NAME = `const nm = (e) => (e.getAttribute("aria-label") || e.textContent.trim()).replace(/\\s+/g, " ").slice(0, 18);`;
const Q = (s) => JSON.stringify(s);

/** 型 ④: 横のはみ出し = 頁 (html) と sel の scrollWidth − 見える幅 の大きい方 */
const overX = (r) => r.inner ? spillIn(r) : `(() => { const d = document.documentElement; const e = document.querySelector(${Q(r.sel)}); return { px: Math.max(d.scrollWidth - innerWidth, e ? e.scrollWidth - e.clientWidth : 0), has: !!e }; })()`;
/** 型 ④ (inner): 頁の横のはみ出しと、sel の箱の中の見える物が箱の左右から出る最大 px (中で送る箱の中は除く。エミュ部長の spillIn) */
const spillIn = (r) => `(() => { ${VIS} const sx = Math.max(0, document.documentElement.scrollWidth - innerWidth); const R = [...document.querySelectorAll(${Q(r.sel)})].find(vis); if (!R) return { has: false }; const b = R.getBoundingClientRect(); let m = 0, who = "";
  for (const e of R.querySelectorAll("*")) { if (!vis(e)) continue; let p = e.parentElement, sc = false; while (p && p !== R) { if (getComputedStyle(p).overflowX !== "visible") { sc = true; break; } p = p.parentElement; } if (sc) continue;
    const q = e.getBoundingClientRect(); const d = Math.max(q.right - b.right, b.left - q.left); if (d > m) { m = d; who = e.tagName + "." + String(e.className).split(" ")[0] + ":" + e.textContent.trim().slice(0, 12); } }
  return { has: true, px: Math.round(Math.max(sx, m) * 10) / 10, page: sx, who }; })()`;
/** 型 ⑤ (deep): sel の中の、字を直に持ち横を切っている (overflow が visible でない・line-clamp と中で送る箱は除く) のに幅を 1px 超える物 (エミュ部長の clipIn) */
const clipIn = (r) => `(() => { ${VIS} const R = [...document.querySelectorAll(${Q(r.sel)})].find(vis); if (!R) return { all: 0, n: 0, who: [] }; const out = []; let all = 0;
  for (const e of R.querySelectorAll("*")) { if (!vis(e) || e.clientWidth <= 2) continue; if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; all++;
    const cs = getComputedStyle(e); if (cs.webkitLineClamp !== "none") continue; if (cs.overflowX === "visible" && cs.textOverflow !== "ellipsis") continue; if (cs.overflowX === "auto" || cs.overflowX === "scroll") continue;
    if (e.scrollWidth > e.clientWidth + 1) out.push(e.textContent.trim().slice(0, 16) + "(" + (e.scrollWidth - e.clientWidth) + ")"); }
  return { all, n: out.length, who: out.slice(0, 6) }; })()`;
/** 型 ⑦ (pin): sel が頁を送った所で CSS の top に止まっている (上端 − top) */
const pinTop = (r) => `(() => { ${VIS} const e = [...document.querySelectorAll(${Q(r.sel)})].find(vis); if (!e) return { none: true }; const want = parseFloat(getComputedStyle(e).top) || 0; return { pin: true, top: Math.round(e.getBoundingClientRect().top * 10) / 10, want, y: Math.round(scrollY) }; })()`;
/** 型 ⑤: 字の切れ = sel の中身が枠の内側を越える (scrollWidth/Height > client + 1) 数と名前 */
const clipped = (r) => r.deep ? clipIn(r) : `(() => { ${VIS} ${NAME} const all = [...document.querySelectorAll(${Q(r.sel)})].filter(vis)${r.px ? ".filter((e) => getComputedStyle(e).textOverflow !== \"ellipsis\")" : ""}; const lim = ${r.px ? Number(r.tol) : 1}; const bad = all.filter((e) => e.scrollWidth > e.clientWidth + lim || e.scrollHeight > e.clientHeight + lim).map((e) => nm(e) + " " + (e.scrollWidth - e.clientWidth) + "/" + (e.scrollHeight - e.clientHeight) + " 幅 " + e.clientWidth + " 字 " + getComputedStyle(e).fontSize + " " + getComputedStyle(e).whiteSpace); return { all: all.length, n: bad.length, who: bad.slice(0, 6), first: all[0] ? nm(all[0]) : "" }; })()`;
/** 型 ⑧: 押せる大きさ (幅・背の小さい方) が tol 未満の数 */
const small = (r) => `(() => { ${VIS} ${NAME} const all = [...document.querySelectorAll(${Q(r.sel)})].filter(vis); const bad = all.filter((e) => { const q = e.getBoundingClientRect(); return Math.min(q.width, q.height) < ${Number(r.tol)}; }).map((e) => { const q = e.getBoundingClientRect(); return nm(e) + " " + Math.round(q.width) + "x" + Math.round(q.height); }); return { all: all.length, n: bad.length, who: bad.slice(0, 8) }; })()`;
/** 型 ① (場面 1 つ): sel の行の高さの最大 − 最小・行の 1 つ目の子のはみ出し・sub の欄の切れ */
const rows = (r) => `(() => { ${VIS} const rs = [...document.querySelectorAll(${Q(r.sel)})].filter(vis); if (!rs.length) return { n: 0 }; const hs = rs.map((e) => e.getBoundingClientRect().height);
  const over = rs.map((e) => e.firstElementChild).filter((e) => e && e.scrollWidth > e.clientWidth + 1).length;
  const cut = ${r.sub ? `[...document.querySelectorAll(${Q(r.sub)})].filter(vis).filter((e) => e.scrollWidth > e.clientWidth + 1).length` : "0"};
  return { n: rs.length, d: Math.round((Math.max(...hs) - Math.min(...hs)) * 10) / 10, hmin: Math.round(Math.min(...hs) * 10) / 10, over, cut }; })()`;
/** 型 ⑨: sel (数) の幅と sub (横の組) の x を rAF ごとに ms の間 */
const widthWatch = (r) => `new Promise((done) => { ${VIS} const t = [...document.querySelectorAll(${Q(r.sel)})].find(vis); if (!t) return done({ none: true });
  const bs = ${r.sub ? `[...document.querySelectorAll(${Q(r.sub)})].filter(vis)` : "[]"}; const x0 = bs.map((b) => b.getBoundingClientRect().left);
  let wmin = 1e9, wmax = 0, mv = 0; const ticks = new Set(); const s = performance.now();
  const f = () => { const w = t.getBoundingClientRect().width; wmin = Math.min(wmin, w); wmax = Math.max(wmax, w); ticks.add(t.textContent); bs.forEach((b, i) => { mv = Math.max(mv, Math.abs(b.getBoundingClientRect().left - x0[i])); });
    if (performance.now() - s < ${Number(r.ms ?? 4500)}) requestAnimationFrame(f); else done({ dw: Math.round((wmax - wmin) * 10) / 10, w: Math.round(wmax * 10) / 10, mv: Math.round(mv * 10) / 10, ticks: ticks.size, last: t.textContent.trim().slice(0, 20) }); };
  requestAnimationFrame(f); })`;
/** 型 ⑦ (窓): sel の窓 (近い role=dialog) が画面の中・sub のボタンが一番上で字が切れず窓の内側 */
const dialogBox = (r) => r.pin ? pinTop(r) : `(() => { ${VIS} ${NAME} const a = [...document.querySelectorAll(${Q(r.sel)})].find(vis); if (!a) return { none: true }; const box = a.closest("[role=dialog]") ?? a; const q = box.getBoundingClientRect();
  const out = Math.max(0, -q.left, -q.top, q.right - innerWidth, q.bottom - innerHeight);
  const bs = ${r.sub ? `[...document.querySelectorAll(${Q(r.sub)})].filter(vis)` : "[]"};
  const notTop = bs.filter((b) => { const p = b.getBoundingClientRect(); const e = document.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2); return !e || !b.contains(e); }).map(nm);
  const cut = bs.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1).map(nm);
  const outBox = bs.filter((b) => { const p = b.getBoundingClientRect(); return p.left < q.left - 1 || p.right > q.right + 1 || p.bottom > q.bottom + 1; }).map(nm);
  return { box: [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)], out: Math.round(out), btn: bs.length, notTop, cut, outBox }; })()`;

/** 下ごしらえの直後に測る型か (⑨ は時間を取るので別に数える) */
/** 型 ⑫: 主な部品 (parts の印ごと) が見えていて (幅・背 0 でない) 窓の左右の外へ tol px より出ない。12-11 本番 0.1.903 のシミュのベース選び (タブと一覧が右の外) は絵の比べも ④ も素通りした */
const partsIn = (r) => `(() => { ${VIS} const W = innerWidth, bad = [];
  for (const s of ${Q(r.parts ?? [])}) { const es = [...document.querySelectorAll(s)].filter(vis); if (!es.length) { bad.push(s + " 見えない"); continue; }
    for (const e of es) { const q = e.getBoundingClientRect(); const o = Math.max(-q.left, q.right - W); if (o > ${Number(r.tol)}) { bad.push(s + " 外 " + Math.round(o) + "px (" + Math.round(q.left) + ".." + Math.round(q.right) + " / 窓 " + W + ")"); break; } } }
  return { parts: ${(r.parts ?? []).length}, n: bad.length, who: bad.slice(0, 6) }; })()`;
export const atPrep = (r, sceneCount) => r.type === 10 || r.type === 4 || r.type === 5 || r.type === 8 || r.type === 9 || r.type === 12 || (r.type === 1 && sceneCount === 1);

/** 測る式 (c.ev に渡す)。無い型は null */
export function measureExpr(r) {
  if (r.type === 4) return overX(r);
  if (r.type === 5) return clipped(r);
  if (r.type === 8) return small(r);
  if (r.type === 1) return rows(r);
  if (r.type === 9) return widthWatch(r);
  if (r.type === 7) return dialogBox(r);
  if (r.type === 12) return partsIn(r);
  return null;
}

/** ○/× と記録の文。g = measureExpr の返り (場面ごと)。測れなかった場面は × */
export function judge(r, g) {
  if (!g || typeof g !== "object") return { ok: false, val: `測れない (${g ?? "返り無し"})` };
  if (g.err) return { ok: false, val: `測れない (${g.err})` };
  if (r.type === 10) return { ok: g.errs <= r.tol, val: `JS エラー ${g.errs}${g.ex ? " " + g.ex : ""}` };
  if (r.type === 4 && r.inner) return g.has ? { ok: g.px <= r.tol, val: `はみ出し ${g.px} px (頁 ${g.page}・${g.who || "-"})` } : { ok: false, val: `${r.sel} が無い` };
  if (r.type === 4) return g.has ? { ok: g.px <= r.tol, val: `横のはみ出し ${g.px} px` } : { ok: false, val: `${r.sel} が無い` };
  if (r.type === 5) return { ok: g.all > 0 && g.n <= (r.px ? 0 : r.tol), val: `枠を越えた ${g.n} / ${g.all} (${g.who.join(",") || (g.first ? "例 " + g.first : "")})` };
  if (r.type === 8) return { ok: g.all > 0 && g.n === 0, val: `${r.tol} px 未満 ${g.n} / ${g.all} (${g.who.join(",")})` };
  if (r.type === 1) return g.n ? { ok: g.d <= r.tol && g.over === 0 && g.cut === 0, val: `行 ${g.n}・高さの差 ${g.d} px (最小 ${g.hmin})・行のはみ出し ${g.over}・欄の切れ ${g.cut}` } : { ok: false, val: "行が無い" };
  if (r.type === 12) return { ok: g.parts > 0 && g.n === 0, val: `窓の外・見えない部品 ${g.n} / ${g.parts}${g.n ? ` (${g.who.join(",")})` : ""}` };
  if (r.type === 9) return g.none ? { ok: false, val: "数が無い" } : { ok: g.ticks >= 3 && g.dw <= r.tol && g.mv <= r.tol, val: `幅の揺れ ${g.dw} px (幅 ${g.w}・${g.ticks} 通り・最後 ${g.last})・横の組のずれ ${g.mv} px` };
  if (r.type === 7) {
    if (g.none) return { ok: false, val: `${r.sel} が出ない` };
    if (g.pin) return { ok: g.y > 0 && Math.abs(g.top - g.want) <= r.tol, val: `下へ ${g.y} px 送った所で上端 ${g.top} px (止まる所 ${g.want})` };
    const ok = g.out <= r.tol && (!r.sub || g.btn > 0) && !g.notTop.length && !g.cut.length && !g.outBox.length;
    return { ok, val: `窓 ${g.box.join(",")}・画面の外 ${g.out} px・ボタン ${g.btn}・一番上でない ${g.notTop.join(",") || 0}・字の切れ ${g.cut.join(",") || 0}・窓の外 ${g.outBox.join(",") || 0}` };
  }
  return { ok: false, val: `台本に型 ${r.type} の測り方が無い` };
}
