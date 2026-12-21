// UX の 3 案 (u1〜u3) を撮る: node docs/org/design/notes/vaal-gem-1221/shoot-u.mjs [outDir]
// file:// で開くだけ (サーバーは使わない)。1440 で未選び (?s=empty) と選んだ後、390 で選んだ後
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "ux");
mkdirSync(OUT, { recursive: true });
const SHOTS = (process.env.SHOTS ?? "u1,u2,u3").split(",").flatMap((p) => [[p, "empty", 1440], [p, "", 1440], [p, p === "u3" ? "need" : "", 390]]);
// QS="u1t?v=first@1440,u1t?t=fav@390" の形なら、その通りに撮る (タブの案 U1T)
const LIST = process.env.QS ? process.env.QS.split(",").map((x) => { const [pq, w] = x.split("@"); const [p, q] = pq.split("?"); return [p, q ?? "", Number(w)]; }) : SHOTS.map(([p, s, w]) => [p, s ? `s=${s}` : "", w]);
const c = await openChrome(9493);
try {
  for (const [p, q, w] of LIST) {
    await c.size(w, 900, w < 768);
    await c.go(pathToFileURL(join(here, `${p}.html`)).href + (q ? `?${q}` : ""));
    await sleep(900);
    const o = JSON.parse(await c.ev(`JSON.stringify({ h: Math.ceil(document.documentElement.scrollHeight), hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 })`));
    const z = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(o.h, 6000), scale: 1 } });
    const f = `${p}-${q.replace(/[=&]/g, "-") || "picked"}-${w}.png`;
    writeFileSync(join(OUT, f), Buffer.from(z.result.data, "base64"));
    console.log(f, JSON.stringify(o));
  }
  console.log("済み", OUT, "errors", c.errors.slice(0, 3));
} finally { c.close(); }
