/**
 * tree-fx.ts — シミュの木の動き (U-49e ④ の言い直しの案、スイッチ treeFx・開発版だけ。12-11 デザイン部長)。
 * オーナー 12-11「しっかりツリーとして使える形で、アニメーションフル活用で作り込んでくれ」。
 * 3 つ: 育つ (足した箱だけ、親からの線が伸びてから箱が出る) / 道をたどる (箱に乗せると根からの道が灯る) / 流れる (100 人回す間、線を点が流れる)
 * と、回した後の水 (来た人の割合だけカードの下から溜まる) と結果の札の脈。
 * 使える形の守り: 動きは出来事の時だけ・短く・押す / ホイール / キーで即座に終わる (skipAll)。層はみな pointer-events: none。
 * 箱は動かさない (育つ時の新しい箱を除く) = 押す所がずれない。カメラは動かさない。字の大きさ・明るさは下げない。今ある箱は消えない・出直さない。
 * 強さ 3 つ (強・弱・切、既定は強)。動きを減らす設定では切 (水位と札の金の縁は出す、波と脈は止める)。見た目は styles/tree-fx.css。
 * 親子は、木の線 (data-tree-edge) に子の印 (data-edge-to) があればそれを、無ければ線の形 (始まりの箱・終わりの箱) から読む。
 */
import "../styles/tree-fx.css";
import "../styles/tree-a3.css"; // 案 3 の見た目の部品 (.a3-*・カードの .st-flat。印は木の中が付ける)

export type FxLevel = "strong" | "soft" | "off";
const KEY = "tree-fx-level";
const quiet = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
let level: FxLevel = ((): FxLevel => { const v = localStorage.getItem(KEY); return v === "soft" || v === "off" ? v : "strong"; })(); // 既定は強 (オーナー 12-11「一旦モリモリでおけ」)
/** 今効いている強さ (動きを減らす設定なら切) */
export const fxLevel = (): FxLevel => (quiet() ? "off" : level);
export function setFxLevel(v: FxLevel): void {
  level = v; localStorage.setItem(KEY, v);
  document.documentElement.setAttribute("data-tree-fx", fxLevel());
  if (v === "off") { skipAll(); untrace(); }
}
const P = { strong: { spark: 10, glow: 34, dim: 0.4, dots: 7, drop: 18 }, soft: { spark: 3, glow: 16, dim: 0.55, dots: 3, drop: 0 } };
const p = (): (typeof P)["soft"] => P[fxLevel() === "strong" ? "strong" : "soft"];
/** 強の時だけ、木の枠を短く揺らす (220ms・数 px。押す・ホイールで即座に終わる) */
function shake(s: Shape, delay: number, px: number): void {
  if (fxLevel() !== "strong") return;
  const el = s.pane.closest<HTMLElement>(".vue-flow"); if (!el) return;
  keep(el.animate([{ transform: "none" }, { transform: `translate(${px}px, ${px / 2}px)` }, { transform: `translate(${-px * 0.7}px, ${-px / 3}px)` }, { transform: `translate(${(px * 2) / 5}px, 0)` }, { transform: "none" }], { delay, duration: 220 }));
}
const ease = "cubic-bezier(.16,1,.3,1)";
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];

/* ---- 木の形 ---- */
type Box = { id: string; el: HTMLElement; node: HTMLElement; x: number; y: number; w: number; h: number };
export type Shape = { pane: HTMLElement; box: Record<string, Box>; parent: Record<string, string>; edge: Record<string, string[]>; chain: (id: string) => string[] };
/** 木の形を読む。pane = 木の描き面 (.vue-flow__transformationpane、タブごとの面のうち見えている物。無ければ最初の物) */
export function readShape(paneIn?: HTMLElement | null): Shape | null {
  const pane = paneIn ?? document.querySelector<HTMLElement>("[data-tree-page] .vue-flow__transformationpane"), svg = pane?.querySelector("[data-tree-lines]");
  if (!pane || !svg) return null;
  const box: Record<string, Box> = {};
  for (const node of $$(".vue-flow__node", pane)) {
    const el = node.querySelector<HTMLElement>("[data-tree-box][data-box-id]"); if (!el) continue;
    const m = new DOMMatrix(getComputedStyle(node).transform); let x = m.e, y = m.f;
    for (let e: HTMLElement | null = el; e && e !== node; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
    box[el.dataset.boxId!] = { id: el.dataset.boxId!, el, node, x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  const list = Object.values(box);
  const inside = (q: DOMPoint): Box | undefined => list.find((b) => q.x >= b.x - 4 && q.x <= b.x + b.w + 4 && q.y >= b.y - 4 && q.y <= b.y + b.h + 4);
  const atTop = (q: DOMPoint): Box | undefined => list.find((b) => Math.abs(q.x - (b.x + b.w / 2)) < 40 && Math.abs(q.y - b.y) < 30);
  const parent: Record<string, string> = {}, edge: Record<string, string[]> = {};
  for (const g of $$<SVGGElement>(":scope > g[data-tree-edge]", svg)) {
    const ps = $$<SVGPathElement>(":scope > path", g); if (ps.length < 2) continue;
    const stem = ps[0]!, from = box[g.dataset.edgeId ?? ""] ?? inside(stem.getPointAtLength(0)); if (!from) continue;
    for (const q of ps.slice(1)) {
      const to = box[q.dataset.edgeTo ?? ""] ?? atTop(q.getPointAtLength(q.getTotalLength()));
      if (to && to.id !== from.id) { parent[to.id] = from.id; edge[to.id] = [stem.getAttribute("d") ?? "", q.getAttribute("d") ?? ""]; }
    }
  }
  const chain = (id: string): string[] => { const out: string[] = []; for (let x: string | undefined = id; x && !out.includes(x); x = parent[x]) out.unshift(x); return out; };
  return { pane, box, parent, edge, chain };
}

/* ---- 層と後片付け ---- */
const running = new Set<Animation>();
const keep = (a: Animation, done?: () => void): Animation => { running.add(a); a.finished.then(() => { running.delete(a); done?.(); }, () => { running.delete(a); done?.(); }); return a; };
/** 動いている物を全部すぐ終わらせる (押す・ホイール・キー。使う手を待たせない) */
export function skipAll(): void { for (const a of [...running]) { try { a.finish(); } catch { a.cancel(); } } }
function layer(s: Shape, back: boolean): HTMLElement {
  const cls = back ? "tfx-layer tfx-back" : "tfx-layer tfx-front";
  let l = s.pane.querySelector<HTMLElement>(back ? ":scope > .tfx-back" : ":scope > .tfx-front");
  if (!l) { l = document.createElement("div"); l.className = cls; l.innerHTML = `<svg width="1" height="1"></svg>`; s.pane.appendChild(l); }
  return l;
}
function path(l: HTMLElement, d: string, cls: string, color?: string): SVGPathElement {
  const q = document.createElementNS("http://www.w3.org/2000/svg", "path");
  q.setAttribute("d", d); q.setAttribute("pathLength", "1"); q.setAttribute("class", cls);
  if (color) q.style.setProperty("--c", color);
  l.querySelector("svg")!.appendChild(q); return q;
}
const kindOf = (b: Box): "hit" | "junk" | "done" => (/完成|Complete/.test(b.el.textContent?.slice(0, 80) ?? "") ? "done" : /外れ|消えた|Junk|lost/i.test(b.el.textContent?.slice(0, 50) ?? "") ? "junk" : "hit");
const kindOfAny = (ids: string[], s: Shape): boolean => ids.some((id) => s.box[id] && kindOf(s.box[id]!) === "done");
const COLOR = { hit: "var(--exile-color-accent-focus)", junk: "var(--exile-color-signal-down)", done: "var(--exile-color-signal-up)" };
function sparks(l: HTMLElement, x: number, y: number, delay: number, n: number, color: string, seed: number): void {
  for (let i = 0; i < n; i++) {
    const r = ((i * 97 + seed * 31) % 100) / 100, a = Math.PI + (i / n) * Math.PI + (r - 0.5) * 0.6, dx = Math.cos(a) * 70 * (0.5 + r), dy = Math.sin(a) * 50 * (0.6 + r);
    const s = document.createElement("i"); s.className = "tfx-spark"; s.style.cssText = `left:${x}px;top:${y}px;--c:${color}`; l.appendChild(s);
    keep(s.animate([{ transform: "scale(1.3)", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx * 1.3}px, ${dy + 50}px) scale(.4)`, opacity: 0 }], { delay, duration: 600 + r * 300, easing: "cubic-bezier(.2,.7,.4,1)", fill: "both" }), () => s.remove());
  }
}

/* ---- 育つ: 足した箱だけ。親からの線が伸び (220ms) てから箱が 120ms で出る。今ある箱は触らない ---- */
export function grow(ids: string[], s = readShape()): void {
  if (!s || fxLevel() === "off" || !ids.length) return;
  const front = layer(s, false), back = layer(s, true), o = p();
  ids.forEach((id, i) => {
    const b = s.box[id]; if (!b) return;
    const c = COLOR[kindOf(b)], t0 = i * 60;
    for (const d of s.edge[id] ?? []) { const q = path(back, d, "tfx-molten", c); keep(q.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.5 }, { strokeDashoffset: 0, opacity: 0 }], { delay: t0, duration: 520, easing: "ease-out", fill: "both" }), () => q.remove()); }
    keep(b.el.animate([{ opacity: 0, transform: `translateY(${-o.drop}px) scale(.97)` }, { opacity: 1, transform: "none" }], { delay: t0 + 200, duration: o.drop ? 220 : 120, easing: ease, fill: "backwards" }));
    keep(b.el.animate([{ boxShadow: `0 0 0 2px ${c}, 0 0 ${o.glow}px ${c}` }, { boxShadow: "0 0 0 0 transparent" }], { delay: t0 + 320, duration: 600, easing: "ease-out" }));
    sparks(front, b.x + b.w / 2, b.y, t0 + 300, o.spark, c, i + 1);
    if (kindOf(b) === "done") sparks(front, b.x + b.w / 2, b.y + b.h / 2, t0 + 360, o.spark * 3, c, i + 7);
  });
  shake(s, 320, kindOfAny(ids, s) ? 6 : 3);
}

/* ---- 道をたどる: 乗せた箱まで根から順に灯る。道の外は暗くするだけ (ぼかさない・動かさない)。上に手の並び (手の札の本物の絵) ---- */
let traced: { s: Shape; id: string; anims: Animation[]; crumbs: HTMLElement | null } | null = null;
export function trace(id: string, s = readShape()): void {
  if (!s || fxLevel() === "off" || traced?.id === id || !s.box[id]) return;
  untrace();
  const ch = s.chain(id), on = new Set(ch), back = layer(s, true), o = p(), c = COLOR[kindOf(s.box[id]!)];
  const anims: Animation[] = [];
  for (const b of Object.values(s.box)) if (!on.has(b.id)) anims.push(b.node.animate([{ opacity: 1 }, { opacity: o.dim }], { duration: 180, easing: ease, fill: "forwards" }));
  for (const h of $$("[data-hand-of]", s.pane)) if (!on.has(h.dataset.handOf!) || h.dataset.handOf === id) anims.push(h.animate([{ opacity: 1 }, { opacity: o.dim }], { duration: 180, fill: "forwards" }));
  for (const c of $$("[data-tree-back-copy], [data-tree-back-copy-line]", s.pane)) anims.push(c.animate([{ opacity: 1 }, { opacity: o.dim }], { duration: 180, fill: "forwards" })); // ↩ の写しの札は道に入らないので暗く (シミュの係の気づき 12-11)
  for (const q of $$("path.a3-back", s.pane)) if (q.dataset.backFrom === id || q.dataset.backTo === id) q.dataset.tfxLit = ""; // 案 3: 乗せた箱の ↩ の弧だけ濃く
  ch.slice(1).forEach((x, k) => { for (const d of s.edge[x] ?? []) { const q = path(back, d, "tfx-lit", c); q.dataset.tfxTrace = ""; keep(q.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { delay: k * 70, duration: 200, easing: "ease-out", fill: "both" })); } });
  anims.push(s.box[id]!.el.animate([{ boxShadow: "0 0 0 0 transparent" }, { boxShadow: `0 0 0 2px ${c}, 0 0 ${o.glow}px ${c}` }], { delay: Math.max(0, ch.length - 2) * 70, duration: 200, fill: "forwards" }));
  // 上に手の並び: 道の手の札を写す (絵は札の img = 棚と同じカレンシーの絵 iconOfKey のまま)
  const host = s.pane.closest(".vue-flow")?.parentElement ?? null;
  let crumbs: HTMLElement | null = null;
  if (host && ch.length > 1) {
    crumbs = document.createElement("div"); crumbs.className = "tfx-crumbs";
    ch.slice(0, -1).forEach((x, k) => {
      const chip = s.pane.querySelector<HTMLElement>(`[data-tree-hand][data-hand-of="${x}"]`); if (!chip) return;
      const step = document.createElement("span"); step.className = "tfx-step"; step.style.animationDelay = `${k * 50}ms`;
      for (const img of $$<HTMLImageElement>("img", chip).slice(0, 3)) { const i2 = document.createElement("img"); i2.src = img.src; i2.alt = ""; step.appendChild(i2); }
      // 名前: お告げ付きの札 (行が 2 つ以上) は 1 行目のカレンシーの名前と「+ お告げ n」、1 つなら札の名前
      const rows = $$("[data-tree-hand-row]", chip).map((r) => (r.textContent ?? "").replace(/^[\s・]+/, "").trim()).filter(Boolean);
      const name = document.createElement("b");
      name.textContent = rows.length > 1 ? `${rows[0]} + ${rows.length - 1}` : (chip.querySelector("[data-tree-hand-name]") ?? chip).textContent!.trim().replace(/\s+/g, " ").slice(0, 28);
      step.appendChild(name);
      crumbs!.appendChild(step);
    });
    if (crumbs.children.length) host.appendChild(crumbs); else crumbs = null;
  }
  traced = { s, id, anims, crumbs };
}
export function untrace(): void {
  if (!traced) return;
  const t = traced; traced = null;
  for (const a of t.anims) a.cancel();
  t.s.pane.querySelectorAll("[data-tfx-trace]").forEach((q) => q.remove());
  t.s.pane.querySelectorAll("path.a3-back[data-tfx-lit]").forEach((q) => q.removeAttribute("data-tfx-lit"));
  t.crumbs?.remove();
}

/* ---- 流れる: 100 人回す間、線を点が流れて箱がふっと光る。外れは赤・完成は緑 ---- */
export function flow(s = readShape()): void {
  if (!s || fxLevel() === "off") return;
  const ids = Object.keys(s.edge); if (!ids.length || Object.keys(s.box).length > 250) return;
  // 重さ: 点は木全体で 160 まで (線が多い木は線 1 本あたりを減らす)。線が 80 本を超える木は箱の光と火花なし
  const back = layer(s, true), front = layer(s, false), many = ids.length > 80, o = p(), per = Math.max(1, Math.min(o.dots, Math.floor(160 / ids.length)));
  let k = 0;
  for (const id of ids) {
    const b = s.box[id]!, kind = kindOf(b), c = COLOR[kind], d0 = (s.chain(id).length - 2) * 260, n = per;
    for (let i = 0; i < n; i++, k++) {
      const dot = document.createElement("i"); dot.className = "tfx-dot"; dot.style.cssText = `offset-path:path("${s.edge[id]!.join(" ")}");--c:${c}`; back.appendChild(dot);
      keep(dot.animate([{ offsetDistance: "0%", opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { offsetDistance: "100%", opacity: 0 }], { delay: d0 + ((k * 137) % 17) * 60, duration: 760, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "both" }), () => dot.remove());
    }
    if (!many) keep(b.el.animate([{ boxShadow: "0 0 0 0 transparent" }, { boxShadow: `0 0 0 2px ${c}, 0 0 ${o.glow}px ${c}` }, { boxShadow: "0 0 0 0 transparent" }], { delay: d0 + 600, duration: 700 }));
    if (kind === "done" && !many) { sparks(front, b.x + b.w / 2, b.y + b.h / 2, d0 + 700, o.spark * 2, c, 5); shake(s, d0 + 700, 5); }
  }
}

/* ---- 水: 来た人の割合 (0〜1) だけ、カードの中に下から薄い青。回している間は上がり、回した後も残る ---- */
export function water(ratio: Map<string, number>, s = readShape()): void {
  if (!s) return;
  const l = layer(s, false);
  for (const el of $$(".tfx-water", l)) if (!ratio.has(el.dataset.id!)) el.remove();
  for (const [id, r] of ratio) {
    const b = s.box[id]; if (!b) continue;
    let el = l.querySelector<HTMLElement>(`.tfx-water[data-id="${CSS.escape(id)}"]`);
    if (!el) { el = document.createElement("div"); el.className = "tfx-water"; el.dataset.id = id; el.style.cssText = `left:${b.x + 3}px;width:${b.w - 6}px;top:${b.y + b.h - 3}px;height:0`; l.appendChild(el); void el.offsetWidth; }
    const h = Math.round((b.h - 6) * Math.max(0, Math.min(1, r)));
    el.style.cssText = `left:${b.x + 3}px;width:${b.w - 6}px;top:${b.y + b.h - 3 - h}px;height:${h}px`;
  }
}
export const clearWater = (): void => { document.querySelectorAll(".tfx-water").forEach((e) => e.remove()); };

/* ---- 結果の札: 3 回脈打って、その後は金の縁のまま (切なら縁だけ) ---- */
export function pulseChip(el: HTMLElement | null): void {
  if (!el) return;
  el.setAttribute("data-tfx-lit", "");
  if (fxLevel() !== "off") keep(el.animate([{ boxShadow: "0 0 0 0 var(--exile-color-accent-focus)" }, { boxShadow: "0 0 0 7px transparent, 0 0 22px var(--exile-color-accent-focus)" }, { boxShadow: "0 0 0 1px var(--exile-color-accent-focus)" }], { duration: 800, iterations: 3, easing: "ease-out" }));
}

/** 札の金の縁を外す (木を変えた時。シミュの係が呼ぶ) */
export function unlitChip(): void { document.querySelectorAll("[data-tfx-lit]").forEach((e) => e.removeAttribute("data-tfx-lit")); }

/* ---- 見張り (スイッチ treeFx の時だけ look-mark.ts が 1 回呼ぶ) ---- */
let wired = false;
/** 強さの印 (<html data-tree-fx>) と「押す・ホイール・キーで動きを即座に終わらせる」だけ。育つ・道をたどる・流れる・水・札の脈は木の中 (シミュの use-tree-fx.ts) が呼ぶ */
export function startTreeFx(): void {
  if (wired) return; wired = true;
  document.documentElement.setAttribute("data-tree-fx", fxLevel());
  const inTree = (e: Event): boolean => !!(e.target as Element | null)?.closest?.("[data-tree-page]");
  for (const ev of ["pointerdown", "wheel", "keydown"] as const) addEventListener(ev, (e) => { if (inTree(e) || ev === "keydown") skipAll(); }, { capture: true, passive: true });
}
