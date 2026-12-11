// 木の画面の上の帯を自前の部品で作り直す (モック、12-11・デザイン部長)。
// 本物の上の帯 ([data-tree-head]) は見えなくして残し、こちらの帯のボタンを押すと本物のボタンを押す (動きは本物のまま)。
// 字・押せるか・選んでいる段は本物から毎回写す。見た目は bar.css が html[data-bar] ごとに変える。絵 (ui-art) は使わない
const pick = localStorage.getItem("tree-bar-pick") ?? "a";
const NAMES = { a: "案 A 鍛えた鉄の一本帯", b: "案 B 炉の計器盤", c: "案 C 静かな刻印", d: "案 D 道のりが主役", now: "今のまま", main: "本線の B (tree-forge-b.css)" };
document.documentElement.dataset.bar = pick;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shown = (el) => !!el && el.offsetWidth > 0;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 線の印 (svg、絵ではなく形)
const I = {
  plus: '<path d="M8 3v10M3 8h10"/>',
  copy: '<rect x="5" y="5" width="8" height="8" rx="1.5"/><path d="M3 10V4a1 1 0 0 1 1-1h6"/>',
  check: '<path d="M3 8.5l3 3 7-7"/>',
  play: '<path d="M5 3.5v9l7-4.5z" fill="currentColor"/>',
  dash: '<path d="M3 8h2M7 8h2M11 8h2"/>',
  list: '<path d="M5 4h8M5 8h8M5 12h8"/><circle cx="2.5" cy="4" r=".6"/><circle cx="2.5" cy="8" r=".6"/><circle cx="2.5" cy="12" r=".6"/>',
  undo: '<path d="M5 3L2 6l3 3"/><path d="M2 6h7a4 4 0 0 1 0 8H6"/>',
  redo: '<path d="M11 3l3 3-3 3"/><path d="M14 6H7a4 4 0 0 0 0 8h3"/>',
  find: '<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4"/>',
  clear: '<path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/>',
  info: '<circle cx="8" cy="8" r="6"/><path d="M8 7v4M8 4.8v.4"/>',
  x: '<path d="M4 4l8 8M12 4l-8 8"/>',
  stop: '<rect x="4" y="4" width="8" height="8" rx="1" fill="currentColor"/>',
  sum: '<path d="M3 13V8M7 13V4M11 13V6M14 13H2"/>',
};
const icon = (k) => `<svg class="xb-i" viewBox="0 0 16 16" aria-hidden="true">${I[k]}</svg>`;

// 本物の部品を番号で覚え、こちらのボタンの data-to から押す
let real = [];
const to = (el) => { real.push(el); return real.length - 1; };
const textOf = (el) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
function stepParts(b) {
  const subEl = b.querySelector("span"); const sub = textOf(subEl);
  const all = textOf(b); const main = sub ? all.replace(sub, "").trim() : all;
  const m = main.match(/^(\d)\s*(.*)$/);
  return { n: m?.[1] ?? "", label: m?.[2] ?? main, sub, count: /^\d+$/.test(sub) };
}

function read() {
  real = [];
  const head = $("[data-tree-head]"); if (!head) return null;
  const tabs = $$("[data-tree-tab]").map((t) => ({ to: to(t), on: t.classList.contains("on"), n: textOf($(".dn", t)), name: textOf($(".dl", t)), sub: textOf($(".forge-tab-sub", t)), x: (() => { const x = t.parentElement?.querySelector(".forge-tab-x"); return x ? to(x) : -1; })() }));
  const add = $("[data-tree-tab-add]"), copy = $("[data-tree-tab-copy]");
  const steps = $$("[data-tree-flow-step]").map((b) => ({ to: to(b), on: b.classList.contains("on") || b.getAttribute("aria-current") === "step", off: b.disabled, ...stepParts(b) }));
  const btn = (sel, label) => { const b = $(sel, head); return b && shown(b) ? { to: to(b), off: b.disabled, label: label ?? textOf(b) } : null; };
  const why = [$("[data-tree-test-why]", head), $("[data-tree-run-why]", head)].filter(shown).map(textOf).filter(Boolean);
  const pass = $("[data-tree-bar-pass]", head); const hold = $("[data-tree-run-hold]", head);
  const known = new Set(["data-tree-test", "data-tree-run", "data-tree-run-few", "data-tree-modlist"]);
  const extra = $$("button", $("[data-tree-bar-right]", head) ?? head).filter((b) => shown(b) && !b.closest("[data-tree-top-tools]") && ![...b.attributes].some((a) => known.has(a.name)))
    .map((b) => ({ to: to(b), off: b.disabled, label: textOf(b), stop: /中止|止め/.test(textOf(b)) }));
  const tt = $$("[data-tree-top-tools] button", head).map((b) => ({ to: to(b), off: b.disabled, label: b.getAttribute("aria-label") || b.title || textOf(b), find: !!b.closest("[data-tree-hand-find]") }));
  const tool = (k) => tt.find((x) => ({ undo: /戻す/, redo: /やり直/, find: /探す/, clear: /白紙/ })[k].test(x.label));
  const note = $("[data-site-note]", head);
  return {
    tabs, add: add ? to(add) : -1, copy: copy ? to(copy) : -1, steps,
    test: btn("[data-tree-test]"), run: btn("[data-tree-run]"), few: btn("[data-tree-run-few]"), why,
    pass: shown(pass) ? textOf(pass) : "", hold: shown(hold) ? textOf(hold) : "", extra,
    mod: btn("[data-tree-modlist]", "MOD 一覧"), undo: tool("undo"), redo: tool("redo"), find: tool("find"), clear: tool("clear"),
    note: note ? { label: textOf(note).replace(/^i\s*/, "").replace(/:.*$/, ""), tips: $$("[data-site-note-tip] li", head).map((li) => textOf(li).replace(/^・\s*/, "")) } : null,
  };
}

const b = (x, cls, inner, title) => x ? `<button type="button" class="${cls}" data-to="${x.to}" ${x.off ? "disabled" : ""} ${title ? `title="${esc(title)}" aria-label="${esc(title)}"` : ""}>${inner}</button>` : "";
function draw(s) {
  const tabs = s.tabs.map((t) => `<span class="xb-tab${t.on ? " on" : ""}"><button type="button" class="xb-tab-b" data-to="${t.to}" title="${esc(`${t.name} ${t.sub}`)}"><b class="xb-tab-n">${esc(t.n)}</b><span class="xb-tab-t"><span class="xb-tab-name">${esc(t.name)}</span><small class="xb-tab-sub">${esc(t.sub)}</small></span></button>${t.x >= 0 && s.tabs.length > 1 ? `<button type="button" class="xb-tab-x" data-to="${t.x}" aria-label="この木を閉じる">${icon("x")}</button>` : ""}</span>`).join("");
  const cur = s.steps.findIndex((x) => x.on);
  const steps = s.steps.map((x, i) => `<button type="button" class="xb-step${x.on ? " on" : ""}${i < cur ? " done" : ""}" data-to="${x.to}" ${x.off ? "disabled" : ""}><b class="xb-step-n">${esc(x.n)}</b><span class="xb-step-t">${esc(x.label)}${x.sub ? ` <small class="${x.count ? "xb-step-c" : "xb-step-sub"}">${esc(x.sub)}</small>` : ""}</span></button>`).join('<i class="xb-step-j" aria-hidden="true"></i>');
  const extra = s.extra.map((x) => b(x, `xb-btn xb-ghost${x.stop ? " xb-stop" : ""}`, `${icon(x.stop ? "stop" : /まとめ/.test(x.label) ? "sum" : "dash")}<span>${esc(x.label)}</span>`)).join("");
  const note = s.note ? `<span class="xb-note" tabindex="0">${icon("info")}<span>${esc(s.note.label)}</span><span class="xb-note-tip" role="tooltip">${s.note.tips.map((t) => `<span>${esc(t)}</span>`).join("")}</span></span>` : "";
  return `
  <div class="xb-row xb-row1">
    <div class="xb-tabs" role="tablist" aria-label="木">${tabs}
      ${s.add >= 0 ? `<button type="button" class="xb-ico xb-add" data-to="${s.add}" title="木を足す" aria-label="木を足す">${icon("plus")}</button>` : ""}
      ${s.copy >= 0 ? `<button type="button" class="xb-ico xb-copy" data-to="${s.copy}" title="この木をコピー" aria-label="この木をコピー">${icon("copy")}<span>コピー</span></button>` : ""}
    </div>
    <nav class="xb-steps" aria-label="作る順">${steps}</nav>
  </div>
  <div class="xb-row xb-row2">
    <div class="xb-acts">
      ${b(s.test, "xb-btn xb-test", `${icon("check")}<span>${esc(s.test?.label)}</span>`)}
      ${b(s.run, "xb-btn xb-run", `${icon("play")}<span>${esc(s.run?.label)}</span>`)}
      ${b(s.few, "xb-btn xb-few", `<span>${esc(s.few?.label)}</span>`)}
      ${s.why.length ? `<span class="xb-why">${esc(s.why[0])}</span>` : ""}
    </div>
    <div class="xb-result">${s.pass ? `<span class="xb-pass">${icon("check")}${esc(s.pass.replace(/^✓\s*/, ""))}</span>` : ""}${s.hold ? `<span class="xb-hold">${esc(s.hold)}</span>` : ""}${extra}</div>
    <div class="xb-tools">
      ${b(s.mod, "xb-btn xb-mod", `${icon("list")}<span>MOD 一覧</span>`)}
      <span class="xb-tool-g">${b(s.undo, "xb-ico", `${icon("undo")}<span>戻す</span>`, "1 つ戻す")}${b(s.redo, "xb-ico", icon("redo"), "やり直し")}${b(s.find, "xb-ico xb-find", `${icon("find")}<span>探す</span>`, s.find?.label)}${b(s.clear, "xb-ico", `${icon("clear")}<span>白紙</span>`, "白紙に戻す")}</span>
      ${note}
    </div>
  </div>`;
}

let bar = null, last = "";
function render() {
  if (pick === "now" || pick === "main") return;
  const head = $("[data-tree-head]"); if (!head) return;
  if (!bar || !bar.isConnected) {
    bar = document.createElement("div"); bar.className = "xb"; bar.dataset.xb = pick;
    head.parentElement.insertBefore(bar, head);
    head.setAttribute("data-xb-hidden", "");
    bar.addEventListener("click", (e) => {
      const el = e.target.closest("[data-to]"); if (!el || el.disabled) return;
      const r = real[Number(el.dataset.to)]; if (!r) return;
      r.click();
      if (el.classList.contains("xb-find")) requestAnimationFrame(() => placeFind(el));
    });
  }
  const s = read(); if (!s) return;
  const html = draw(s);
  if (html !== last) { bar.innerHTML = html; last = html; }
}
// 探すの一覧は本物の帯の中に出るので、こちらのボタンの下へ置き直す
function placeFind(el) {
  const list = $("[data-tree-hand-find-list]"); if (!list) return;
  const r = el.getBoundingClientRect();
  Object.assign(list.style, { position: "fixed", top: `${r.bottom + 6}px`, left: `${Math.max(8, Math.min(innerWidth - list.offsetWidth - 8, r.right - list.offsetWidth))}px`, right: "auto" });
}

// 案を切り替える札 (右下。モックだけ)
function picker() {
  const p = document.createElement("div"); p.className = "xb-pick";
  p.innerHTML = `<span>上の帯の案</span>${Object.entries(NAMES).map(([k, v]) => `<a href="?page=sim-tree&bar=${k}" class="${k === pick ? "on" : ""}" title="${esc(v)}">${k === "now" ? "今" : k.toUpperCase()}</a>`).join("")}<b>${esc(NAMES[pick])}</b>`;
  p.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); localStorage.setItem("tree-bar-pick", new URL(a.href).searchParams.get("bar")); location.href = location.pathname; });
  document.body.appendChild(p);
}

let t = 0;
const mo = new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(render); });
const start = () => { if (!$("[data-tree-head]")) return setTimeout(start, 200); render(); mo.observe($("[data-tree-page]") ?? document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "disabled", "aria-current"] }); };
start(); picker();
window.__xb = { read, render };

// ?bar=main = 本線の tree-forge-b.css (src/styles/) をそのまま当てて見る (シミュ部長が根の印と段の番号の印を入れる前の確かめ用)。
// 根の印 data-tree-look-b と段の番号の <b data-flow-n> をここで足す (本線では SimTreePage.vue・TreeFlowSteps.vue が出す)
if (pick === "main") {
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/src/styles/tree-forge-b.css?v=" + Date.now(); document.head.appendChild(l);
  const mark = () => {
    const page = document.querySelector("[data-tree-page][data-sim-forge]"); if (page && !page.hasAttribute("data-tree-look-b")) page.setAttribute("data-tree-look-b", "");
    for (const st of document.querySelectorAll("[data-tree-flow-step]")) {
      if (st.querySelector("[data-flow-n]")) continue;
      const tn = [...st.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (!tn) continue;
      const m = tn.textContent.match(/^\s*(\d)\s*([\s\S]*)$/); if (!m) continue;
      const nb = document.createElement("b"); nb.setAttribute("data-flow-n", ""); nb.textContent = m[1]; st.insertBefore(nb, tn); tn.textContent = ` ${m[2].trim()} `;
    }
  };
  new MutationObserver(mark).observe(document.body, { subtree: true, childList: true }); mark();
}
