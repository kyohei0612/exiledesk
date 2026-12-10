// 木の見せ方 3 案を混ぜた動き (12-11・デザイン部長、モックだけ)。本物の木の画面 (Vue Flow) の上に外から足す。本線のコードは触らない。
// 普段 = 案 1 打つと育つ (開いた時・箱が増えた時: 溶けた線が流れ、箱が打ち落とされて火花)
// 触れる = 案 2 道をたどる (箱に乗せると根からの道が灯り、外はぼけて沈み、カメラが道へ寄る。上に手の並び)
// 回す = 案 3 人が流れる (100 人回すと、点が線を流れ、箱が脈打ち、完成の箱で火花)
// 動きを減らす設定では何もしない (U-49e と同じ)。
const ease = "cubic-bezier(.16,1,.3,1)";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// 動きの強さ (オーナー 12-11: ゲームの横で見ても見づらくないか)。既定は弱 = 揺れなし・火花少なめ・道の外はぼかさず暗くするだけ。切 = 何も動かさない
const LEVELS = { strong: { spark: 1, shake: 1, drop: 70, blur: true, dim: .28, glow: 60, lift: 8, dots: 9 }, soft: { spark: .3, shake: 0, drop: 20, blur: false, dim: .5, glow: 22, lift: 0, dots: 4 } };
let level = reduce ? "off" : (localStorage.getItem("tree-mix-level") || "soft");
const L = () => LEVELS[level] ?? LEVELS.soft;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const css = document.createElement("style");
css.textContent = `
.mix-layer { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; z-index: 50; }
.mix-layer svg { position: absolute; left: 0; top: 0; overflow: visible; }
.mix-molten { fill: none; stroke: var(--exile-color-accent-focus); stroke-width: 6; stroke-linecap: round; filter: drop-shadow(0 0 6px var(--exile-color-accent-focus)) drop-shadow(0 0 16px var(--exile-color-accent-focus)); }
.mix-lit { fill: none; stroke-width: 6; stroke-linecap: round; opacity: 0; }
.mix-spark { position: absolute; border-radius: 50%; }
.mix-dot { position: absolute; left: 0; top: 0; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; offset-rotate: 0deg; opacity: 0; }
.mix-crumbs { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); z-index: 60; display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px; pointer-events: none;
  background: color-mix(in srgb, var(--exile-color-bg-canvas) 82%, transparent); border: 1px solid var(--exile-color-border-subtle); backdrop-filter: blur(10px); opacity: 0; max-width: 90%; overflow: hidden; }
.mix-crumbs span { padding: 2px 9px; border-radius: 999px; border: 1px solid var(--exile-color-border-subtle); font-size: 12px; white-space: nowrap; color: var(--exile-color-text-primary); }
.mix-crumbs em { font-style: normal; color: var(--exile-color-text-tertiary); }
.mix-crumbs span.end { color: var(--exile-color-accent-focus); border-color: var(--exile-color-accent-focus); }
.mix-badge { position: fixed; right: 14px; top: 58px; z-index: 9999; display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 12px; border-radius: 999px; font-size: 12px;
  background: color-mix(in srgb, var(--exile-color-bg-canvas) 85%, transparent); border: 1px solid var(--exile-color-accent-focus); color: var(--exile-color-text-primary); }
.mix-badge button { padding: 4px 12px; border-radius: 999px; border: 0; font: inherit; font-weight: 700; cursor: pointer; background: var(--exile-color-accent-focus); color: var(--exile-color-tab-on-ink, #1d0c02); }
.mix-badge a { color: var(--exile-color-text-secondary); text-decoration: underline; padding-right: 8px; }
.mix-seg { display: inline-flex; align-items: center; gap: 2px; color: var(--exile-color-text-tertiary); }
.mix-seg button { background: transparent; color: var(--exile-color-text-secondary); border: 1px solid color-mix(in srgb, var(--exile-color-accent-focus) 45%, transparent); padding: 3px 10px; }
@media (max-width: 1500px) { .mix-badge > span:first-child { display: none; } .mix-badge { font-size: 11px; gap: 6px; } }
.mix-seg a { padding: 3px 10px; border-radius: 999px; text-decoration: none; }
.mix-seg a[data-on] { color: var(--exile-color-accent-focus); outline: 1px solid var(--exile-color-accent-focus); }
/* 回した後 (案): カードの中は触らない。来た人数は箱の外 (上の札を大きく読める字に・下に細い帯)、来ない箱は黒い幕でなく少し沈めるだけ */
:root[data-look] [data-tree-run-reach] { font-size: 20px !important; font-weight: 700; padding: 2px 12px !important; margin-top: -6px;
  border-color: color-mix(in srgb, var(--exile-color-accent-focus) 70%, transparent) !important; color: var(--exile-color-accent-focus) !important;
  background: color-mix(in srgb, var(--exile-color-bg-canvas) 92%, transparent) !important; box-shadow: 0 4px 14px rgba(0,0,0,.55) !important; }
:root[data-look] [data-tree-run-veil] { background: color-mix(in srgb, var(--exile-color-bg-canvas) 45%, transparent) !important; }
[data-mix-lit] { padding: 3px 12px !important; border-radius: 999px; border: 1px solid var(--exile-color-accent-focus); color: var(--exile-color-text-title) !important;
  background: color-mix(in srgb, var(--exile-color-accent-focus) 14%, transparent); box-shadow: 0 0 0 1px var(--exile-color-accent-focus), 0 0 16px color-mix(in srgb, var(--exile-color-accent-focus) 40%, transparent); }
.mix-water { position: absolute; border-radius: 2px 2px 10px 10px; overflow: hidden; pointer-events: none; mix-blend-mode: screen; z-index: 2;
  transition: top .45s cubic-bezier(.2,.8,.3,1), height .45s cubic-bezier(.2,.8,.3,1);
  background: linear-gradient(180deg, color-mix(in srgb, var(--exile-color-accent-cold) 34%, transparent), color-mix(in srgb, var(--exile-color-accent-cold) 18%, transparent)); }
.mix-water::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: color-mix(in srgb, var(--exile-color-accent-cold) 85%, transparent); box-shadow: 0 0 10px var(--exile-color-accent-cold); }
.mix-water::after { content: ""; position: absolute; left: -50%; top: -5px; width: 200%; height: 10px; opacity: .55;
  background: radial-gradient(ellipse 18px 5px at 50% 100%, color-mix(in srgb, var(--exile-color-accent-cold) 70%, transparent) 60%, transparent 62%) 0 0 / 36px 10px repeat-x; animation: mix-wave 2.4s linear infinite; }
.mix-water[data-calm]::after { animation: none; }
@keyframes mix-wave { to { transform: translateX(36px); } }
.mix-reach { position: absolute; height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--exile-color-text-tertiary) 30%, transparent); overflow: hidden; }
.mix-reach i { position: absolute; inset: 0 auto 0 0; border-radius: 3px; background: var(--exile-color-accent-focus); box-shadow: 0 0 8px var(--exile-color-accent-focus); }
.mix-seg button[data-on] { background: var(--exile-color-accent-focus); color: var(--exile-color-tab-on-ink, #1d0c02); }
`;
document.head.appendChild(css);
const badge = document.createElement("div"); badge.className = "mix-badge";
badge.innerHTML = `<span>モック: 木の見せ方 (育つ・道をたどる・人が流れる)</span><span class="mix-seg" data-mix-level>動き <button type="button" data-v="strong">強</button><button type="button" data-v="soft">弱</button><button type="button" data-v="off">切</button></span><button type="button" data-mix-flow>▶ 回した時の流れ</button><button type="button" data-mix-grow>↻ 育つ</button><a data-mix-tree></a>`;
// 木の切り替え: オーナーの木 (未設定 2 個なので本物の回しは押せない) / 回せる木 (本物の 100 人回しの後の見え方) / 大きい木 (重さの試し)
const TREES = [["", "r/s5UpXCCA"], ["jacket", "回せる木 (艶のあるジャケット)"], ["breach", "大きい木 (ブリーチの指輪)"]];
const curTree = new URLSearchParams(location.search).get("tree") ?? "";
$("[data-mix-tree]", badge).outerHTML = `<span class="mix-seg">木 ${TREES.map(([k, n]) => `<a href="${location.pathname}${k ? `?tree=${k}` : ""}" ${k === curTree ? "data-on" : ""}>${n}</a>`).join("")}</span>`;
const paintLevel = () => $$("[data-mix-level] button", badge).forEach((b) => b.toggleAttribute("data-on", b.dataset.v === level));
paintLevel();
$$("[data-mix-level] button", badge).forEach((b) => b.onclick = () => { level = b.dataset.v; localStorage.setItem("tree-mix-level", level); paintLevel(); if (level === "off") { unfocus(readTree() ?? {}); $$(".mix-layer").forEach((x) => x.replaceChildren(Object.assign(document.createElementNS("http://www.w3.org/2000/svg", "svg"), {}))); } });
document.body.appendChild(badge);

/** 今の木の形: 箱 (Vue Flow の座標)・親子・線 */
function readTree() {
  const pane = $(".vue-flow__transformationpane"), svg = $("[data-tree-lines]");
  if (!pane || !svg) return null;
  const box = {};
  for (const n of $$(".vue-flow__node", pane)) {
    const b = $("[data-tree-box]", n); if (!b) continue;
    const m = new DOMMatrix(getComputedStyle(n).transform); let x = m.e, y = m.f;
    for (let e = b; e && e !== n; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    box[b.dataset.boxId] = { id: b.dataset.boxId, el: b, node: n, x, y, w: b.offsetWidth, h: b.offsetHeight, cx: x + b.offsetWidth / 2 };
  }
  const inside = (p) => Object.values(box).find((b) => p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 4 && p.y <= b.y + b.h + 4);
  const atTop = (p) => Object.values(box).find((b) => Math.abs(p.x - b.cx) < 40 && Math.abs(p.y - b.y) < 30);
  const parent = {}, edge = {}; // edge[child] = [stem の d, 子への d]
  for (const g of $$(":scope > g", svg)) {
    const ps = $$(":scope > path", g); if (ps.length < 2) continue;
    const stem = ps[0], L = stem.getTotalLength(), from = inside(stem.getPointAtLength(0)); if (!from) continue;
    for (const p of ps.slice(1)) { const to = atTop(p.getPointAtLength(p.getTotalLength())); if (to && to.id !== from.id) { parent[to.id] = from.id; edge[to.id] = [stem.getAttribute("d"), p.getAttribute("d"), Number(p.getAttribute("stroke-width")) || 2]; } }
    if (!L) continue;
  }
  const depth = (id) => { let d = 0; for (let x = parent[id]; x; x = parent[x]) d++; return d; };
  const chain = (id) => { const out = []; for (let x = id; x; x = parent[x]) out.unshift(x); return out; };
  return { pane, svg, box, parent, edge, depth, chain };
}

/** 足す層 (Vue Flow の座標のまま)。back = 箱の下 (線・点・光、箱の中を通る所は隠れる)、無印 = 箱の上 (火花) */
function layer(t, back = false) {
  const cls = back ? "mix-layer mix-back" : "mix-layer mix-front";
  let l = t.pane.querySelector(back ? ".mix-back" : ".mix-front");
  if (!l) { l = document.createElement("div"); l.className = cls; l.innerHTML = `<svg width="1" height="1"></svg>`; if (back) l.style.zIndex = "-1"; t.pane.appendChild(l); }
  return l;
}
const svgPath = (l, d, cls, style = {}) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); p.setAttribute("pathLength", "1"); p.setAttribute("class", cls); Object.assign(p.style, style); $("svg", l).appendChild(p); return p; };
function sparks(l, x, y, delay, { n: n0 = 12, color = "var(--exile-color-accent-focus)", spread = 120, up = 90, size = 5, seed = 1 } = {}) {
  const n = Math.round(n0 * L().spark);
  for (let i = 0; i < n; i++) {
    const r = ((i * 97 + seed * 31) % 100) / 100, a = (i / n) * Math.PI + Math.PI + (r - .5) * .6, sp = spread * (.5 + r), dx = Math.cos(a) * sp, dy = Math.sin(a) * up * (.6 + r);
    const s = document.createElement("i"); s.className = "mix-spark"; Object.assign(s.style, { left: x + "px", top: y + "px", width: size + "px", height: size + "px", background: color, boxShadow: `0 0 8px ${color}` }); l.appendChild(s);
    s.animate([{ transform: "scale(1.4)", opacity: 1 }, { transform: `translate(${dx * .7}px, ${dy}px)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px, ${dy + 80}px) scale(.4)`, opacity: 0 }], { delay, duration: 800 + r * 400, easing: "cubic-bezier(.2,.7,.4,1)", fill: "both" }).finished.then(() => s.remove()).catch(() => {});
  }
}
const shake = (el, delay, px = 4) => el && L().shake && el.animate([{ transform: "none" }, { transform: `translate(${px}px, ${px / 2}px)` }, { transform: `translate(${-px * .7}px, ${-px / 3}px)` }, { transform: `translate(${px * .4}px, 0)` }, { transform: "none" }], { delay, duration: 220 });

// ---- 案 1 打つと育つ: 開いた時は全部を段の順に、後から増えた箱はその箱だけ ----
const seen = new Set();
function grow(t, ids) {
  if (level === "off") return;
  const l = layer(t), lb = layer(t, true), byDepth = [...ids].sort((a, b) => t.depth(a) - t.depth(b)), d0 = Math.min(...byDepth.map(t.depth));
  for (const id of byDepth) {
    const b = t.box[id], dt = (t.depth(id) - d0) * 380 + (byDepth.indexOf(id) % 6) * 40, junk = /外れ|消えて|×/.test(b.el.textContent.slice(0, 40));
    const hot = junk ? "var(--exile-color-danger, #ff7272)" : "var(--exile-color-accent-focus)";
    if (t.edge[id]) for (const d of t.edge[id].slice(0, 2)) {
      const m = svgPath(lb, d, "mix-molten", junk ? { stroke: hot, filter: `drop-shadow(0 0 6px ${hot})` } : {});
      m.animate([{ strokeDasharray: "1 1", strokeDashoffset: 1, opacity: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0, opacity: 1, offset: .3 }, { strokeDasharray: "1 1", strokeDashoffset: 0, opacity: 0 }], { delay: dt, duration: 1500, easing: "ease-out", fill: "both" }).finished.then(() => m.remove()).catch(() => {});
    }
    const land = dt + 300;
    b.el.animate([{ opacity: 0, transform: `translateY(-${L().drop}px) scale(${level === "strong" ? 1.06 : 1})`, easing: "cubic-bezier(.6,0,1,.6)" }, { opacity: 1, transform: level === "strong" ? "translateY(0) scale(1.04, .9)" : "none", offset: .55 }, { opacity: 1, transform: level === "strong" ? "translateY(-4px) scale(.99, 1.02)" : "none", offset: .8 }, { opacity: 1, transform: "none" }], { delay: land - 260, duration: 470, fill: "backwards" });
    b.el.animate([{ boxShadow: `0 0 0 3px ${hot}, 0 0 ${L().glow}px ${hot}` }, { boxShadow: "0 0 0 0 transparent" }], { delay: land, duration: level === "strong" ? 1500 : 900, easing: "ease-out" });
    for (const s of $$(`[data-hand-of="${t.parent[id]}"]`, t.pane)) s.animate([{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.2)", offset: .6 }, { opacity: 1, transform: "none" }], { delay: dt - 120, duration: 360, fill: "backwards" });
    sparks(l, b.x + 20, b.y + b.h, land, { n: 9, color: hot, spread: 80, up: 50, seed: land });
    sparks(l, b.x + b.w - 20, b.y + b.h, land, { n: 9, color: hot, spread: 80, up: 50, seed: land + 7 });
    shake($(".vue-flow"), land, 3);
    if (/完成/.test(b.el.textContent.slice(0, 60))) { sparks(l, b.cx, b.y + b.h / 2, land + 80, { n: 30, color: "var(--exile-color-success, #6ee7a0)", spread: 220, up: 170, size: 6, seed: 3 }); shake($(".vue-flow"), land, 7); }
  }
}

// ---- 案 2 道をたどる: 乗せた箱まで根から灯る・外はぼける・カメラが寄る・上に手の並び ----
let focus = null, focusAnims = [], camAnim = null, comet = null, crumbs = null;
function unfocus(t) {
  if (!focus) return; focus = null;
  for (const a of focusAnims) { try { a.reverse(); } catch { a.cancel(); } }
  focusAnims = [];
  if (camAnim) { const c = camAnim; c.reverse(); c.finished.then(() => c.cancel()).catch(() => {}); camAnim = null; }
  if (comet) { comet.remove(); comet = null; }
  if (crumbs) crumbs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
  $$(".mix-lit", t.pane).forEach((p) => p.remove());
}
function doFocus(t, id) {
  if (level === "off" || focus === id) return; unfocus(t); focus = id;
  const ch = t.chain(id), on = new Set(ch), l = layer(t, true), junk = /外れ/.test(t.box[id].el.textContent.slice(0, 60)), col = junk ? "var(--exile-color-danger, #ff7272)" : "var(--exile-color-accent-focus)";
  for (const b of Object.values(t.box)) {
    if (on.has(b.id)) { const k = ch.indexOf(b.id);
      focusAnims.push(b.el.animate([{ transform: "none", boxShadow: "0 0 0 0 transparent" }, { transform: L().lift ? `translateY(-${L().lift}px) scale(1.04)` : "none", boxShadow: `0 0 0 2px ${col}, 0 20px 40px rgba(0,0,0,.6), 0 0 40px ${col}`, offset: .4 }, { transform: L().lift ? "translateY(-3px) scale(1.02)" : "none", boxShadow: `0 0 0 2px ${col}, 0 0 24px ${col}` }], { delay: 120 + k * 120, duration: 600, easing: ease, fill: "both" }));
    } else focusAnims.push(b.node.animate([{ opacity: 1, filter: "none" }, { opacity: L().dim, filter: L().blur ? "blur(2px) saturate(.2)" : "saturate(.5)" }], { duration: 320, easing: ease, fill: "forwards" }));
  }
  for (const h of $$("[data-hand-of]", t.pane)) if (!on.has(h.dataset.handOf) || h.dataset.handOf === id) focusAnims.push(h.animate([{ opacity: 1 }, { opacity: .25 }], { duration: 320, fill: "forwards" }));
  focusAnims.push(t.svg.animate([{ opacity: 1 }, { opacity: .35 }], { duration: 320, fill: "forwards" }));
  // 道の線を根から順に灯す + 光が流れる
  let route = "";
  ch.slice(1).forEach((x, k) => { for (const d of t.edge[x].slice(0, 2)) { route += d + " "; const p = svgPath(l, d, "mix-lit", { stroke: col, filter: `drop-shadow(0 0 8px ${col})` });
    p.animate([{ opacity: 1, strokeDasharray: "1 1", strokeDashoffset: 1 }, { opacity: 1, strokeDasharray: "1 1", strokeDashoffset: 0 }], { delay: 100 + k * 120, duration: 260, fill: "both" }); } });
  if (route) { comet = document.createElement("div"); comet.className = "mix-dot"; Object.assign(comet.style, { offsetPath: `path("${route.trim()}")`, width: "18px", height: "18px", margin: "-9px 0 0 -9px", background: "var(--exile-color-text-primary)", boxShadow: `0 0 20px 8px ${col}` }); l.appendChild(comet);
    comet.animate([{ offsetDistance: "0%", opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .92 }, { offsetDistance: "100%", opacity: 0 }], { delay: 500, duration: 1400, iterations: Infinity, easing: "ease-in-out" }); }
  // カメラ: 道の全体が入るように寄る (今より寄るだけ。離れたら戻る)
  const xs = ch.map((x) => t.box[x]), x0 = Math.min(...xs.map((b) => b.x)), x1 = Math.max(...xs.map((b) => b.x + b.w)), y0 = Math.min(...xs.map((b) => b.y)), y1 = Math.max(...xs.map((b) => b.y + b.h));
  const vp = t.pane.parentElement.getBoundingClientRect(), now = new DOMMatrix(getComputedStyle(t.pane).transform);
  const k = Math.min(Math.max(now.a, Math.min((vp.width - 160) / (x1 - x0), (vp.height - 120) / (y1 - y0))), now.a * 1.7, 1.1);
  const tx = vp.width / 2 - ((x0 + x1) / 2) * k, ty = vp.height / 2 - ((y0 + y1) / 2) * k + 20;
  camAnim = t.pane.animate([{ transform: now.toString() }, { transform: `matrix(${k}, 0, 0, ${k}, ${tx}, ${ty})` }], { duration: 900, easing: ease, fill: "forwards" });
  // 上に手の並び (道の手の札の字)
  const host = t.pane.closest(".vue-flow")?.parentElement; if (host && getComputedStyle(host).position === "static") host.style.position = "relative";
  if (!crumbs && host) { crumbs = document.createElement("div"); crumbs.className = "mix-crumbs"; host.appendChild(crumbs); }
  if (crumbs) {
    const names = ch.slice(0, -1).map((x) => ($(`[data-tree-hand][data-hand-of="${x}"] [data-tree-hand-name]`, t.pane) ?? $(`[data-hand-of="${x}"]`, t.pane))?.textContent.trim().replace(/\s+/g, " ").slice(0, 18)).filter(Boolean);
    const last = t.box[id].el.textContent.trim().replace(/\s+/g, " ").slice(0, 22);
    crumbs.innerHTML = names.map((n) => `<span>${n}</span><em>›</em>`).join("") + `<span class="end">${last}</span>`;
    crumbs.animate([{ opacity: 0, transform: "translate(-50%, -8px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { duration: 320, easing: ease, fill: "forwards" });
    [...crumbs.children].forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { delay: 120 + i * 60, duration: 280, easing: ease, fill: "both" }));
  }
}

// ---- 案 3 人が流れる: 100 人回す ----
function flow(t) {
  if (level === "off") return;
  const l = layer(t), lb = layer(t, true), ids = Object.keys(t.edge), many = ids.length > 40, maxW = Math.max(...ids.map((x) => t.edge[x][2]));
  let k = 0;
  for (const id of ids) {
    const [stem, to, w] = t.edge[id], n = many ? 1 : Math.max(1, Math.round((w / maxW) * L().dots)), d0 = (t.depth(id) - 1) * 520, junk = /外れ/.test(t.box[id].el.textContent.slice(0, 60));
    const col = junk ? "var(--exile-color-danger, #ff7272)" : /完成/.test(t.box[id].el.textContent.slice(0, 60)) ? "var(--exile-color-success, #6ee7a0)" : "var(--exile-color-accent-focus)";
    for (let i = 0; i < n; i++, k++) {
      const dot = document.createElement("div"); dot.className = "mix-dot"; Object.assign(dot.style, { offsetPath: `path("${stem} ${to}")`, background: col, boxShadow: `0 0 12px 3px ${col}` }); lb.appendChild(dot);
      dot.animate([{ offsetDistance: "0%", opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .9 }, { offsetDistance: "100%", opacity: 0 }], { delay: d0 + ((k * 137) % 23) * 70, duration: 1000, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "both" }).finished.then(() => dot.remove()).catch(() => {});
    }
    const b = t.box[id];
    if (!many) b.el.animate([{ transform: "none" }, { transform: "scale(1.04)" }], { delay: d0 + 700, duration: 220, iterations: level === "strong" ? 6 : 2, direction: "alternate", easing: "ease-in-out" });
    b.el.animate([{ boxShadow: "0 0 0 0 transparent" }, { boxShadow: `0 0 0 2px ${col}, 0 0 36px ${col}` }, { boxShadow: "0 0 0 0 transparent" }], { delay: d0 + 700, duration: 1400 });
    if (junk && !many) sparks(l, b.cx, b.y + 10, d0 + 900, { n: 10, color: col, spread: 60, up: 50, size: 4, seed: k });
    if (/完成/.test(b.el.textContent.slice(0, 60))) { sparks(l, b.cx, b.y + b.h / 2, d0 + 1200, { n: 34, color: col, spread: 240, up: 190, size: 6, seed: 5 }); shake($(".vue-flow"), d0 + 1200, 6); }
  }
  const run = $("[data-tree-run]"); run?.animate([{ boxShadow: "0 0 0 0 var(--exile-color-accent-focus)" }, { boxShadow: "0 0 0 10px transparent" }], { duration: 700, iterations: 3 });
}

// ---- 案 3 の水位 (オーナー 12-11「カード内に水みたいに溜まっていく案３をこのアイテムカードでやる」): 来た人の割合だけカードの中に下から水が溜まる。
//      回している間は人数が増えるたびに水位が上がり、回した後も残る。字が読めるよう薄い青を screen で重ねる (暗い地だけ明るくなり、字の明るさは落ちない) ----
function drawReach(t) {
  const l = layer(t), want = new Map();
  for (const r of $$("[data-tree-run-reach]", t.pane)) { const n = Number(r.textContent.replace(/[^\d]/g, "")); if (t.box[r.dataset.boxId] && n >= 0) want.set(r.dataset.boxId, n); }
  const goal = Number((document.body.innerText.match(/回している\s*\d+\s*\/\s*(\d+)/) || [])[1] || 0);
  const all = Math.max(1, goal, ...want.values()); // 回している間は目標の人数 (100)、回した後は根に来た人数で割る
  for (const el of $$(".mix-water", l)) if (!want.has(el.dataset.id)) el.remove();
  for (const [id, n] of want) {
    const b = t.box[id], h = Math.round((b.h - 6) * Math.min(1, n / all)); let el = $(`.mix-water[data-id="${id}"]`, l);
    if (!el) { el = document.createElement("div"); el.className = "mix-water"; el.dataset.id = id; Object.assign(el.style, { left: `${b.x + 3}px`, width: `${b.w - 6}px`, top: `${b.y + b.h - 3}px`, height: "0px" }); l.appendChild(el); el.getBoundingClientRect(); }
    Object.assign(el.style, { left: `${b.x + 3}px`, width: `${b.w - 6}px`, top: `${b.y + b.h - 3 - h}px`, height: `${h}px` });
    el.toggleAttribute("data-calm", level === "off");
  }
}

// ---- 回し終えた時 (オーナー 12-11「札を光らせるだけ」): 「100 人回した結果」の窓は開かず (開いたらすぐ木に戻す)、道具の列の結果の札を光らせる。
//      窓は「結果のまとめ」・段の札 4 から開く (そちらは今のまま)。動きの強さが切でも札の印は付ける (光の脈だけ止める)
let runAt = 0, resultLit = false;
document.addEventListener("click", (e) => { if (e.target.closest?.("[data-tree-run], [data-tree-run-few]")) { runAt = Date.now(); resultLit = false; } }, true);
new MutationObserver(() => {
  // 札は描き直されるので、光らせた後は毎回印を付け直す
  if (resultLit) { const el = document.querySelector("[data-tree-run-sum]") ?? document.querySelector("[data-tree-run-hold]"); if (el && !el.hasAttribute("data-mix-lit")) el.setAttribute("data-mix-lit", ""); }
  if (!runAt) return;
  if (Date.now() - runAt > 180000) { runAt = 0; return; }
  const back = $$("button").find((b) => /ツリーに戻る|Back to tree/.test(b.textContent));
  if (!back) return;
  runAt = 0; back.click();
  setTimeout(() => {
    const el = $("[data-tree-run-sum]") ?? $("[data-tree-run-hold]"); if (!el) return;
    resultLit = true; el.setAttribute("data-mix-lit", "");
    if (level !== "off") el.animate([{ boxShadow: "0 0 0 0 var(--exile-color-accent-focus)" }, { boxShadow: "0 0 0 8px transparent, 0 0 28px var(--exile-color-accent-focus)" }, { boxShadow: "0 0 0 1px var(--exile-color-accent-focus)" }], { duration: 900, iterations: 3, easing: "ease-out" });
  }, 120);
}).observe(document.body, { childList: true, subtree: true });

// ---- つなぐ ----
window.__mix = { readTree, grow, doFocus, unfocus, flow, seen };
if (!reduce) {
  let t = null, timer = 0, hoverTimer = 0;
  const refresh = () => { t = readTree(); return t; };
  // 木が出揃ったら育てる (初回は全部、後から増えた箱はその箱だけ)
  // 回している間は木がずっと描き直されるので、水位だけは 250ms ごとに描く (待ち続けて描かれないのを防ぐ)
  let lastReach = 0;
  new MutationObserver(() => { if (Date.now() - lastReach > 250 && refresh()) { lastReach = Date.now(); drawReach(t); } clearTimeout(timer); timer = setTimeout(() => {
    if (!refresh()) return;
    drawReach(t);
    const ids = Object.keys(t.box).filter((x) => !seen.has(x)); ids.forEach((x) => seen.add(x));
    if (ids.length && !focus) grow(t, ids);
  }, 400); }).observe(document.body, { childList: true, subtree: true });
  // 乗せる (350ms 留まったら道をたどる)、木の地に出たら戻す
  document.addEventListener("pointerover", (e) => {
    const b = e.target.closest?.("[data-tree-box]"); clearTimeout(hoverTimer);
    if (b && t) hoverTimer = setTimeout(() => { refresh(); if (t.box[b.dataset.boxId]) doFocus(t, b.dataset.boxId); }, 350);
    else if (!e.target.closest?.("[data-hand-of], .mix-crumbs") && focus) hoverTimer = setTimeout(() => unfocus(t), 300);
  });
  // 回す: 100 人回すを押した時
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-tree-run]")) setTimeout(() => { unfocus(refresh()); if (t) flow(t); }, 600); }, true);
  // 札のボタン (この木は未設定があり 100 人回すが押せないので、流れはここから見せる)
  $("[data-mix-flow]", badge).onclick = () => { unfocus(refresh()); if (t) flow(t); };
  $("[data-mix-grow]", badge).onclick = () => { if (refresh()) grow(t, Object.keys(t.box)); };
  // 自分で寄せ引きしたらカメラの上書きをやめる
  document.addEventListener("wheel", () => { if (camAnim) { camAnim.cancel(); camAnim = null; } }, { passive: true, capture: true });
}
