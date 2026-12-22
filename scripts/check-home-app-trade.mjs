#!/usr/bin/env node
// check-home-app-trade.mjs — U-56・U-56b ホームに追加したアプリの窓と取引所の見張り (2026-12-22、デザイン)。
//   U-56 ① web.html の頭が指の端末 (hover: none) に manifest-phone (display=browser)、PC に manifest (display=standalone) を選ぶ
//   U-56 ② 取引所を開く口 openTradeQuery (pob-check/trade-links.ts) は Web で openTradeUrl を通す、天秤の「トレードへ」(StepPrices.vue) は onTradeLinkClick と知らせ HomeAppTradeNote
//   U-56 ③ utils/home-app-trade.ts はアプリの窓 (homeAppPhone) の時だけ写す・x-safari-https を試す (ふつうのブラウザは window.open のまま)
//   U-56b 注意の窓 HomeAddGuide.vue は WebApp に置き、フッター (WebFooter) と知らせ (HomeAppTradeNote) から homeGuideOpen で開く。項目の名前「ウェブアプリとして開く」/ “Open as Web App”
// 使い方: node scripts/check-home-app-trade.mjs   (落ちたら exit 1)
import { readFileSync } from "node:fs";
import path from "node:path";

const R = process.cwd();
const read = (p) => readFileSync(path.join(R, p), "utf8");
const bad = [];
const need = (cond, msg) => { if (!cond) bad.push(msg); };

const html = read("web.html");
need(/hover: none\)"\)\.matches \? "\/web\/manifest-phone\.webmanifest" : "\/web\/manifest\.webmanifest"/.test(html), "U-56 ① web.html が指の端末に manifest-phone、PC に manifest を選んでいない");
need(JSON.parse(read("public/web/manifest-phone.webmanifest")).display === "browser", "U-56 ① manifest-phone の display が browser でない");
need(JSON.parse(read("public/web/manifest.webmanifest")).display === "standalone", "U-56 ① PC の manifest の display が standalone でない");

const links = read("src/services/pob-check/trade-links.ts");
need(/else openTradeUrl\(url\)/.test(links), "U-56 ② openTradeQuery が Web で openTradeUrl を通していない");
const step = read("src/web/vaal/StepPrices.vue");
need(/onTradeLinkClick\(\$event, g\.tradeUrl\(row\.key\)\)/.test(step) && /<HomeAppTradeNote/.test(step), "U-56 ② 天秤の「トレードへ」に onTradeLinkClick・HomeAppTradeNote が無い");

const util = read("src/utils/home-app-trade.ts");
need(/if \(!homeAppPhone\) \{ window\.open\(url, "_blank", "noopener"\); return; \}/.test(util), "U-56 ③ ふつうのブラウザの開き方 (window.open) が変わった");
need(/x-safari-\$\{url\}/.test(util) && /copyTradeUrl\(url\)/.test(util), "U-56 ③ アプリの窓で写す・x-safari-https を試すが無い");

const app = read("src/web/WebApp.vue");
const foot = read("src/web/WebFooter.vue");
const note = read("src/components/for-share/trade/HomeAppTradeNote.vue");
const guide = read("src/web/HomeAddGuide.vue");
need(/<HomeAddGuide \/>/.test(app), "U-56b WebApp に HomeAddGuide が無い");
need(/homeGuideOpen = true/.test(foot) && /homeGuideOpen = true/.test(note), "U-56b フッターか知らせから注意の窓を開けない");
need(guide.includes("ウェブアプリとして開く") && guide.includes("Open as Web App"), "U-56b 項目の名前 (ウェブアプリとして開く / Open as Web App) が無い");

if (bad.length) { console.error(bad.map((b) => `✕ ${b}`).join("\n")); process.exit(1); }
console.log("○ check-home-app-trade (U-56・U-56b)");
