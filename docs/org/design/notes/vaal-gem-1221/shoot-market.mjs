// Web の相場のページ (U-49h、?page=market) を撮る: node docs/org/design/notes/vaal-gem-1221/shoot-market.mjs [outDir]
// dev:web (1440) が立っている時だけ。SIZES の幅 × 日英で全体を撮り、横の送り棒を見る
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "market");
mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES ?? "1920x1080,1440x900,1280x720,390x844").split(",").map((s) => s.split("x").map(Number));
const c = await openChrome(9493);
try {
  for (const lang of (process.env.LANGS ?? "ja,en").split(",")) for (const [w, h] of SIZES) {
    await c.size(w, h, w < 768);
    await c.go(`http://localhost:1440/web.html?page=market&lang=${lang}`);
    for (let t = 0; t < 40 && !(await c.ev(`!!document.querySelector('[data-mode-tab="market"][aria-selected="true"]')`)); t++) await sleep(500);
    await sleep(3500);
    const o = JSON.parse(await c.ev(`JSON.stringify({ tab: !!document.querySelector('[data-mode-tab="market"][aria-selected="true"]'), hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, h: Math.ceil(document.documentElement.scrollHeight) })`));
    const z = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(o.h, 6000), scale: 1 } });
    const f = `market-${lang}-${w}.png`;
    writeFileSync(join(OUT, f), Buffer.from(z.result.data, "base64"));
    console.log(f, JSON.stringify(o));
  }
  console.log("済み", OUT, "errors", c.errors.slice(0, 5));
} finally { c.close(); }
