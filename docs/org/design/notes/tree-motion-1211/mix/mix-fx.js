// モックの札 (12-11 夜・デザイン部長)。動きは本物の部品 src/web/tree-fx.ts (スイッチ treeFx、開発版では main.ts から入る) をそのまま使う。
// ここは見本のための札だけ: 強さ (強 / 弱 / 切)・「▶ 流れ」(未設定のある木は 100 人回すが押せないので)・「↻ 育つ」(足した時の動きを今の箱で)・「✦ 札」(回し終えた時の札の脈)・木の切り替え。
const fx = await import("/src/web/tree-fx.ts");
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const css = document.createElement("style");
css.textContent = `
.mix-badge { position: fixed; right: 14px; top: 58px; z-index: 9999; display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 12px; border-radius: 999px; font-size: 12px;
  background: color-mix(in srgb, var(--exile-color-bg-canvas) 88%, transparent); border: 1px solid var(--exile-color-accent-focus); color: var(--exile-color-text-primary); }
.mix-badge button { padding: 3px 10px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--exile-color-accent-focus) 45%, transparent); font: inherit; font-weight: 700; cursor: pointer; background: transparent; color: var(--exile-color-text-secondary); }
.mix-badge button[data-on], .mix-badge button[data-act] { background: var(--exile-color-accent-focus); color: var(--exile-color-tab-on-ink, #1d0c02); border-color: transparent; }
.mix-badge a { color: var(--exile-color-text-secondary); padding: 3px 8px; border-radius: 999px; text-decoration: none; }
.mix-badge a[data-on] { color: var(--exile-color-accent-focus); outline: 1px solid var(--exile-color-accent-focus); }
.mix-badge .seg { display: inline-flex; align-items: center; gap: 2px; color: var(--exile-color-text-tertiary); }`;
document.head.appendChild(css);
const TREES = [["", "r/s5UpXCCA"], ["jacket", "回せる木"], ["breach", "大きい木"]];
const cur = new URLSearchParams(location.search).get("tree") ?? "";
const badge = document.createElement("div"); badge.className = "mix-badge";
badge.innerHTML = `<span class="seg" data-lv>動き <button data-v="strong">強</button><button data-v="soft">弱</button><button data-v="off">切</button></span>`
  + `<button data-act="flow">▶ 流れ</button><button data-act="grow">↻ 育つ</button><button data-act="pulse">✦ 札</button>`
  + `<span class="seg">木 ${TREES.map(([k, n]) => `<a href="${location.pathname}${k ? `?tree=${k}` : ""}" ${k === cur ? "data-on" : ""}>${n}</a>`).join("")}</span>`;
document.body.appendChild(badge);
const paint = () => $$("[data-lv] button", badge).forEach((b) => b.toggleAttribute("data-on", b.dataset.v === fx.fxLevel()));
$$("[data-lv] button", badge).forEach((b) => (b.onclick = () => { fx.setFxLevel(b.dataset.v); paint(); }));
paint();
badge.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]")?.dataset.act;
  if (a === "flow") fx.flow();
  // 育つ: 見本として下の段の箱 3 つを「今足した」形で動かす
  if (a === "grow") { const s = fx.readShape(); if (s) fx.grow(Object.keys(s.edge).slice(-3), s); }
  if (a === "pulse") fx.pulseChip($("[data-tree-run-sum]") ?? $("[data-tree-run-hold]"));
});
// 回し終えた時の札の脈と、窓を開かない形は木の中 (シミュの use-tree-fx.ts・TreeRunBar.vue) がする
