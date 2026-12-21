// ヴァールの天秤 (Web、U-49g) の作りを撮る: node docs/org/design/notes/vaal-gem-1221/shoot-web.mjs [outDir]
// dev:web (1440) が立っている時だけ。1920・1440・1280x720・390 × 日英、全体の高さで撮り、はみ出し (横の送り棒・枠の外の物) を数える
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "web");
mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES ?? "1920x1080,1440x900,1280x720,390x844").split(",").map((s) => s.split("x").map(Number));
const LANGS = (process.env.LANGS ?? "ja,en").split(",");
const c = await openChrome(9493);
try {
  for (const lang of LANGS) for (const [w, h] of SIZES) {
    await c.size(w, h, w < 768);
    await c.go(`http://localhost:1440/web.html?page=vaal&lang=${lang}`);
    for (let t = 0; t < 40 && !(await c.ev(`!!document.querySelector("[data-vaal-web] .vw-in")`)); t++) await sleep(500); // 初めの読み込みは遅い
    await sleep(2500);
    if (process.env.GEM) { // ジェムを選んだ形も撮る (探しの欄に打って Enter)
      await c.ev(`(() => { const i = document.querySelector("[data-vaal-web] .vw-in"); i.focus(); i.value = ${JSON.stringify(process.env.GEM)}; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await sleep(400);
      await c.ev(`document.querySelector("[data-vaal-web] .vw-list li")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))`);
      await sleep(1500);
    }
    if (process.env.SALE) { // ① の売値を打つ (表示通貨で、カンマ区切り 3 つ)
      await c.ev(`(() => { const v = ${JSON.stringify(process.env.SALE.split(","))}; [...document.querySelectorAll("[data-vaal-web] .vw-sale input")].forEach((i, n) => { if (v[n] == null) return; i.focus(); i.value = v[n]; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); i.blur(); }); })()`);
      await sleep(1500);
    }
    const info = await c.ev(`(() => {
      const root = document.querySelector("[data-vaal-web]");
      const vw = document.documentElement.clientWidth;
      const over = root ? [...root.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1); }).slice(0, 5).map((e) => e.className.toString().slice(0, 40) + ":" + Math.round(e.getBoundingClientRect().right)) : [];
      return JSON.stringify({ page: !!root, hScroll: document.documentElement.scrollWidth > vw + 1, over, h: Math.ceil(document.documentElement.scrollHeight) });
    })()`);
    const o = JSON.parse(info);
    // PART=セレクタ なら、その部分だけを撮る (スマホの細かい所を見る時)
    const box = process.env.PART ? JSON.parse(await c.ev(`JSON.stringify((({ x, y, width, height }) => ({ x, y: y + scrollY, width, height }))(document.querySelector(${JSON.stringify(process.env.PART)}).getBoundingClientRect()))`)) : { x: 0, y: 0, width: w, height: Math.min(o.h, 6000) };
    const z = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...box, scale: 1 } });
    const f = `vaal-${lang}-${w}${process.env.GEM ? "-gem" : ""}${process.env.SALE ? "-sale" : ""}${process.env.PART ? "-part" : ""}.png`;
    writeFileSync(join(OUT, f), Buffer.from(z.result.data, "base64"));
    console.log(f, JSON.stringify(o));
  }
  console.log("済み", OUT, "errors", c.errors.slice(0, 5));
} finally { c.close(); }
