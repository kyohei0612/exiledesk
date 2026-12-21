// カレンシー相場・ヴァールの天秤のページにも上の切り替えタブ (ModeTabs) を出した形を撮り、タブで直に移れるかを確かめる (12-21 オーナー「タブは見えた状態に」)
// node docs/org/design/notes/vaal-gem-1221/shoot-tabs.mjs [outDir]。dev:web (1440) が立っている時だけ
// 撮り: emu (比べ用)・market・vaal・skins (12-21 足した) を 1440x900 と 390x844 の見えている所。移り: 相場 → 各タブ、天秤 → 各タブ で URL と出た画面
import { openChrome, sleep } from "../../../../../scripts/sim-watch/cdp.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "web-tabs");
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:1440/web.html";
const PAGES = { emu: "?lang=ja", market: "?lang=ja&page=market", vaal: "?lang=ja&page=vaal", skins: "?lang=ja&page=skins" };
const READY = { emu: "[data-mode-tabs]", market: "[data-market-web] [data-mode-tabs]", vaal: "[data-vaal-web]", skins: "[data-skins-page]" };
const c = await openChrome(9493);
const wait = async (sel) => { for (let t = 0; t < 40 && !(await c.ev(`!!document.querySelector(${JSON.stringify(sel)})`)); t++) await sleep(500); };
try {
  for (const size of ["1440x900", "390x844"]) {
    const [w, h] = size.split("x").map(Number);
    await c.size(w, h, w < 768);
    for (const [name, q] of Object.entries(PAGES)) {
      await c.go(`${BASE}${q}`);
      await wait(READY[name]);
      await sleep(2500);
      const o = JSON.parse(await c.ev(`(() => {
        const vw = document.documentElement.clientWidth;
        const tabs = [...document.querySelectorAll("[data-mode-tabs]")].filter((e) => e.getClientRects().length);
        const t = tabs[0]?.getBoundingClientRect();
        return JSON.stringify({ tabs: tabs.length, on: tabs[0] ? [...tabs[0].querySelectorAll("[aria-selected=true]")].map((b) => b.dataset.modeTab) : [], top: t ? Math.round(t.top) : null, left: t ? Math.round(t.left) : null,
          back: [...document.querySelectorAll("button")].filter((b) => b.getClientRects().length && /クラフトへ戻る|Back to craft/.test(b.textContent)).length, hScroll: document.documentElement.scrollWidth > vw + 1 });
      })()`));
      const z = await c.send("Page.captureScreenshot", { format: "png" });
      const f = `tabs-${name}-${w}.png`;
      writeFileSync(join(OUT, f), Buffer.from(z.result.data, "base64"));
      console.log(f, JSON.stringify(o));
    }
  }
  // 移り: 1440 で、相場と天秤から各タブを押す
  await c.size(1440, 900, false);
  for (const from of ["market", "vaal", "skins"]) {
    for (const to of ["hand", "sim", "daily", "market", "vaal", "skins"]) {
      if (to === from) continue;
      await c.go(`${BASE}${PAGES[from]}`);
      await wait(READY[from]);
      await sleep(1500);
      await c.ev(`[...document.querySelectorAll("[data-mode-tabs]")].find((e) => e.getClientRects().length)?.querySelector('[data-mode-tab="${to}"]')?.click()`);
      await sleep(2000);
      const r = JSON.parse(await c.ev(`JSON.stringify({ url: location.search, title: document.title, market: !!document.querySelector("[data-market-web]"), vaal: !!document.querySelector("[data-vaal-web]"), tabs: [...document.querySelectorAll("[data-mode-tabs]")].filter((e) => e.getClientRects().length).length })`));
      console.log(`${from} → ${to}`, JSON.stringify(r));
    }
  }
  console.log("済み", OUT, "errors", JSON.stringify(c.errors.slice(0, 5)));
} finally { c.close(); }
