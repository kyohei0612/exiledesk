// 木の見せ方の 3 案の共通: 見本の木 (数はすべて見本) を .world に描く。案ごとの動きは各 html の CSS と data-id で付ける。
// 撮る台本は kit.js の window.__seek(秒) で全部の動きを止めて 1 コマずつ撮る。
window.TREE = [
  { id: "s", s: 1, x: 395, cls: "start", k: "スタート", t: "頑丈なハンマー (ノーマル)", n: 100 },
  { id: "a", s: 2, x: 395, cls: "hit", k: "当たりの箱", t: "物理ダメージ % T1", n: 100, p: "s" },
  { id: "b", s: 3, x: 205, cls: "hit", k: "当たりの箱", t: "+ 物理ダメージ 追加", n: 38, p: "a" },
  { id: "c", s: 3, x: 585, cls: "junk", k: "外れの箱", t: "狙いでない MOD", n: 62, p: "a" },
  { id: "d", s: 4, x: 205, cls: "any", k: "打った後の箱", t: "レア (MOD 3)", n: 38, p: "b" },
  { id: "e", s: 5, x: 60, cls: "hit end", k: "当たりの箱 · 完成", t: "攻撃速度 T1", n: 41, p: "d" },
  { id: "f", s: 5, x: 350, cls: "junk", k: "外れの箱", t: "サフィックスの外れ", n: 21, p: "d" },
];
window.HANDS = { s: ["変成のオーブ", 205, "当たるまで"], a: ["増強のオーブ", 190], b: ["王者のオーブ", 40], d: ["高貴なオーブ", 48, "+ お告げ"] };
window.UNDER = { c: "↩ 1 段目へ (洗浄)", f: "消去 → ↩ 4 段目へ" };
window.Y = (s) => 22 + (s - 1) * 128;

/** .world に箱・手の札・線を描き、{ pos, path } を返す。path[id] = 親から id への線 */
window.drawTree = (world, { width = (n) => 1 + n / 22 } = {}) => {
  const pos = {}, path = {};
  for (const b of TREE) {
    const x = b.x, y = Y(b.s); pos[b.id] = { x, y, cx: x + 93, bottom: y + 76 };
    world.insertAdjacentHTML("beforeend", `<div class="bx ${b.cls}" data-id="${b.id}" style="left:${x}px;top:${y}px;--w:${b.n}%"><div class="k">${b.k}</div><b>${b.t}</b><div class="n"><span>${b.n} 人</span><span>${b.n}%</span></div><div class="meter"><i></i></div></div>`);
    if (HANDS[b.id]) { const [nm, h, em] = HANDS[b.id]; world.insertAdjacentHTML("beforeend", `<div class="hand" data-hand="${b.id}" style="left:${x + 93}px;top:${y + 84}px"><div class="orb" style="--h:${h}"></div>${nm}${em ? ` <em class="dim">${em}</em>` : ""}</div>`); }
    if (UNDER[b.id]) world.insertAdjacentHTML("beforeend", `<div class="under" data-under="${b.id}" style="left:${x + 93}px;top:${y + 86}px">${UNDER[b.id]}</div>`);
  }
  let svg = "";
  for (const b of TREE) if (b.p) {
    const p = pos[b.p], c = pos[b.id], y1 = p.bottom + 32, y2 = c.y, m = (y1 + y2) / 2;
    path[b.id] = `M${p.cx} ${p.bottom} L${p.cx} ${y1} C${p.cx} ${m} ${c.cx} ${m} ${c.cx} ${y2}`;
    svg += `<path class="edge" data-edge="${b.id}" pathLength="1" d="${path[b.id]}" stroke-width="${width(b.n)}"/>`;
  }
  world.insertAdjacentHTML("afterbegin", `<svg class="edges">${svg}</svg>`);
  return { pos, path };
};

/** 火花: (x, y) から n 個が飛び散って落ちる (t ms から)。color は CSS の色 */
window.sparks = (world, x, y, t, { n = 12, color = "var(--ac)", spread = 90, up = 70, size = 3, seed = 1 } = {}) => {
  for (let i = 0; i < n; i++) {
    const r = ((i * 97 + seed * 31) % 100) / 100, a = (i / n) * Math.PI + Math.PI + (r - .5) * .6, sp = spread * (.5 + r);
    const dx = Math.cos(a) * sp, dy = Math.sin(a) * up * (.6 + r), s = document.createElement("i");
    Object.assign(s.style, { position: "absolute", left: x + "px", top: y + "px", width: size + "px", height: size + "px", borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}`, zIndex: 5, pointerEvents: "none" });
    world.appendChild(s);
    s.animate([{ transform: "translate(0,0) scale(1.4)", opacity: 0 }, { transform: "translate(0,0) scale(1.4)", opacity: 1, offset: .02 }, { transform: `translate(${dx * .7}px, ${dy}px) scale(1)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px, ${dy + 60}px) scale(.4)`, opacity: 0 }],
      { delay: t, duration: 700 + r * 400, easing: "cubic-bezier(.2,.7,.4,1)", fill: "both" });
  }
};
/** 揺れ: el を t ms から短く揺らす (重さ) */
window.shake = (el, t, px = 4) => el.animate([{ transform: "none" }, { transform: `translate(${px}px, ${px / 2}px)` }, { transform: `translate(${-px * .7}px, ${-px / 3}px)` }, { transform: `translate(${px * .4}px, 0)` }, { transform: "none" }], { delay: t, duration: 220, fill: "none" });

/** 根から id までの道 (id の並び) */
window.chain = (id) => { const by = Object.fromEntries(TREE.map((b) => [b.id, b])), out = []; for (let x = by[id]; x; x = by[x.p]) out.unshift(x.id); return out; };
