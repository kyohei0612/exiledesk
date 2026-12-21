// ヴァールの天秤のモック 3 案を撮る: node docs/org/design/notes/vaal-gem-1221/shoot.mjs [outDir]
// file:// で開くだけ (サーバーは使わない)。1440 幅で全体を撮る
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? here;
mkdirSync(OUT, { recursive: true });
const c = await openChrome(9493);
try {
  for (const p of (process.env.PAGES ?? "a,b,c").split(",")) {
    await c.size(1440, 900, false);
    await c.go(pathToFileURL(join(here, `${p}.html`)).href);
    await sleep(1200);
    const h = await c.ev(`Math.ceil(document.documentElement.scrollHeight)`);
    const z = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: h, scale: 1 } });
    writeFileSync(join(OUT, `${p}-1440.png`), Buffer.from(z.result.data, "base64"));
    console.log(p, "高さ", h);
  }
  console.log("済み", OUT, "errors", c.errors.slice(0, 3));
} finally { c.close(); }
