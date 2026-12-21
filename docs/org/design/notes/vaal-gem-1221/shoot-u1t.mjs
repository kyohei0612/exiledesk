// ヴァールの天秤 (Web、U-49g の U1T) の作りを撮る: node docs/org/design/notes/vaal-gem-1221/shoot-u1t.mjs [outDir]
// dev:web (1440) が立っている時だけ。場面 SHOTS = "名前@幅x高さ[@lang]" のカンマ区切り。名前は
//   first = 初めて (覚える所を空に) / calc = 2 回目以降の計算 (見本を入れて前回のジェムで開く) / edit = calc で ② の「直す」を押した形 / fav / hist = そのタブ
// 見本 (お気に入り 5・最近 5・売値・残した収支 4) は localStorage に直に入れる (撮りの台本だけ。画面はジェム部長の口 vaal-memory を通す)
// PART=セレクタ ならその部分だけを 2 倍で撮る (スマホの細かい所)。横に送れる箱 (.overflow-x-auto) の送りの幅も出す
// 全体の高さで撮り、はみ出し (横の送り棒・枠の外の物) を数える
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "web-u1t");
mkdirSync(OUT, { recursive: true });
const SHOTS = (process.env.SHOTS ?? "first@1440x900,calc@1440x900,fav@1440x900,hist@1440x900,calc@390x844,fav@390x844,calc@1920x1080,calc@1280x720").split(",");

const H = 3600_000, D = 24 * H, now = Date.now();
const SEED = {
  "exiledesk.gem.fav": ["Ice Shot", "Spark", "Comet", "Gas Arrow", "Arc"],
  "exiledesk.gem.recent": [["Ice Shot", 0.2 * H], ["Spark", 14 * H], ["Bone Cage", 15 * H], ["Comet", 4 * D], ["Lightning Arrow", 5 * D]].map(([en, ago]) => ({ en, at: now - ago })),
  // 売値は高貴 (アイスショットは今日、スパークは昨日、コメット・ガスアローは古い = 琥珀、アークは無し)
  "exiledesk.gem.manualSale": {
    "Ice Shot": { level21: 3200, quality23: 300, finished: 5200, at: now - 0.2 * H },
    Spark: { level21: 2600, quality23: 260, finished: 4300, at: now - 14 * H },
    Comet: { level21: 1500, quality23: 220, finished: 2600, at: now - 4 * D },
    "Gas Arrow": { level21: 1200, quality23: 150, finished: 1900, at: now - 6 * D },
  },
  "exiledesk.gem.history": [
    { id: "h4", at: now - 0.1 * H, league: "", en: "Ice Shot", route: "buy23", attempts: 20, profit: 6900 },
    { id: "h3", at: now - 1 * D, league: "", en: "Spark", route: "craft", attempts: 30, profit: -890 },
    { id: "h2", at: now - 3 * D, league: "", en: "Ice Shot", route: "buy23", attempts: 10, profit: 3400 },
    { id: "h1", at: now - 4 * D, league: "", en: "Comet", route: "buyFinished", attempts: 5, profit: 0 },
  ],
};
const c = await openChrome(9493);
try {
  for (const shot of SHOTS) {
    const [name, size, lang = "ja"] = shot.split("@");
    const seeded = name !== "first";
    const [w, h] = size.split("x").map(Number);
    await c.size(w, h, w < 768);
    await c.go(`http://localhost:1440/web.html?lang=${lang}`);
    for (let t = 0; t < 40 && !(await c.ev(`!!document.body?.innerText`)); t++) await sleep(500);
    await c.ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("exiledesk.gem.")) localStorage.removeItem(k);
      ${!seeded ? "" : `const s = ${JSON.stringify(SEED)}; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v));`} })()`);
    await c.go(`http://localhost:1440/web.html?page=vaal&lang=${lang}`);
    for (let t = 0; t < 40 && !(await c.ev(`!!document.querySelector("[data-vaal-web] [data-vaal-step]")`)); t++) await sleep(500); // 初めの読み込みは遅い
    await sleep(3000);
    if (name === "edit") {
      await c.ev(`document.querySelector('[data-vaal-step="prices"] .vw-r')?.click()`);
      await sleep(1000);
    }
    if (name === "fav" || name === "hist") {
      await c.ev(`document.querySelector('[data-vaal-tab="${name}"]')?.click()`);
      await sleep(1200);
    }
    const info = await c.ev(`(() => {
      const root = document.querySelector("[data-vaal-web]");
      const vw = document.documentElement.clientWidth;
      const scrollers = [...document.querySelectorAll("[data-vaal-web] .overflow-x-auto")].map((e) => e.scrollWidth - e.clientWidth);
      const over = root ? [...root.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1); }).slice(0, 5).map((e) => e.className || e.tagName) : [];
      return JSON.stringify({ page: !!root, hScroll: document.documentElement.scrollWidth > vw + 1, over, scrollers, h: Math.ceil(document.documentElement.scrollHeight) });
    })()`);
    const o = JSON.parse(info);
    const box = process.env.PART ? JSON.parse(await c.ev(`JSON.stringify((({ x, y, width, height }) => ({ x, y: y + scrollY, width, height }))(document.querySelector(${JSON.stringify(process.env.PART)}).getBoundingClientRect()))`)) : { x: 0, y: 0, width: w, height: o.h };
    const z = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...box, scale: process.env.PART ? 2 : 1 } });
    const f = `u1t-${name}-${lang}-${w}${process.env.PART ? "-part" : ""}.png`;
    writeFileSync(join(OUT, f), Buffer.from(z.result.data, "base64"));
    console.log(f, JSON.stringify(o));
  }
  console.log("済み", OUT, "errors", JSON.stringify(c.errors.slice(0, 5)));
} finally { c.close(); }
