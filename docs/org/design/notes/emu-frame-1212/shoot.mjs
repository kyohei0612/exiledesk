// エミュの枠の型の見本を撮る: node docs/org/design/notes/emu-frame-1212/shoot.mjs [origin] [outDir]
// 今の開発版のエミュに emu-frames.css を差し、<html data-emu-frame> を 無し・a・b・c・d で替えて 1440×900 で撮る (上の段〜工程 と MOD 一覧の 2 か所)
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const ORIGIN = process.argv[2] ?? "http://localhost:1440";
const OUT = process.argv[3] ?? process.env.OUT ?? join(here, "../../../../../progress/owner-snaps/emu-frame-patterns");
mkdirSync(OUT, { recursive: true });
// url(art/x.webp) は data: に替えて差す (サーバーに置かない)
const css = (process.env.CSS ?? "emu-frames.css").split(",").map((f) => readFileSync(join(here, f), "utf8")).join("\n").replace(/url\(art\/([\w.-]+)\)/g, (_, f) => `url("data:image/webp;base64,${readFileSync(join(here, "art", f)).toString("base64")}")`);
// 並びが変わらないかの印: 面の位置と大きさを型ごとに比べる
const boxes = `JSON.stringify([...document.querySelectorAll("[data-stage-table] .g-panel, [data-mod-sec], [data-mod-sec] .grid > div")].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(Math.round).join(","); }))`;
const c = await openChrome(9491);
try {
  await c.size(1440, 900, false);
  await c.go(`${ORIGIN}/web.html?lang=ja`);
  await c.until(`!!document.querySelector('[data-stage-table]')`, 30000);
  await sleep(3000);
  await c.ev(`(() => { const s = document.createElement('style'); s.id = 'emu-frames'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s); return 1; })()`);
  let base = null;
  for (const p of (process.env.TYPES ?? "now,a,b,c,d").split(",")) {
    await c.ev(`(() => { const r = document.documentElement; if (${JSON.stringify(p)} === 'now') r.removeAttribute('data-emu-frame'); else r.setAttribute('data-emu-frame', ${JSON.stringify(p)}); scrollTo(0, 0); return 1; })()`);
    await sleep(600);
    const b = await c.ev(boxes);
    if (base === null) base = b;
    console.log(p, "並び", b === base ? "同じ" : "違う");
    await c.shot(`${OUT}/${p}-1-stage-1440.png`);
    if (process.env.ZOOM) { // カレンシーの面の左上を 3 倍で (オーナーが「縁ぎりぎり」と示した所)
      const r = await c.ev(`(() => { const s = [...document.querySelectorAll("[data-stage-table] section.g-panel")].find((e) => e.innerText.includes("カレンシー")); const b = s.getBoundingClientRect(); return { x: b.x - 16, y: b.y + scrollY - 16, width: 260, height: 90 }; })()`);
      const z = await c.send("Page.captureScreenshot", { format: "png", clip: { ...r, scale: 3 } });
      writeFileSync(`${OUT}/${p}-3-corner-x3.png`, Buffer.from(z.result.data, "base64"));
    }
    await c.ev(`(() => { const s = document.querySelector('[data-mod-sec]'); scrollTo(0, s.getBoundingClientRect().top + scrollY - 120); return 1; })()`);
    await sleep(600);
    await c.shot(`${OUT}/${p}-2-modlist-1440.png`);
  }
  console.log("済み", OUT, "errors", c.errors.slice(0, 3));
} finally { c.close(); }
