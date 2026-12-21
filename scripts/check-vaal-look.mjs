#!/usr/bin/env node
// check-vaal-look.mjs — U-49g ヴァールの天秤 (Web) の見た目の見張り (2026-12-21、デザイン部長)。
//   ① 赤の札 --exile-color-vaal-* が style.css の [data-vaal-web] の組にあり、src/web/vaal/*.vue と styles/vaal-web.css に生の色 (hex) が無い (U-46)
//   ② styles/vaal-web.css の節がみな [data-vaal-web] の下 (赤と左右 2 枠をこの画面の外に漏らさない)。look-mark.ts の FORGE_PAGES に page=vaal
//   ③ ジェムの値段は左の 1 か所 (VaalInputs.vue) で SALE_ROWS ごとに手入力と「トレードへ」(g.tradeUrl)。収支・札に売値の入力を置かない
//   ④ 回数の選び (ATTEMPT_OPTIONS / AttemptsSelect) と道の選びは VaalInputs.vue の 1 か所だけ
//   ⑤ 収支の売れた数は既定 0 (CountInput の placeholder-value が 0)、使った数は期待値 (r.auto)
//   ⑥ src/web/vaal/ のファイルは 500 行まで
// U-49h 相場のタブ (Web) のつなぎ: ⑦ スイッチ marketWeb の下で ?page=market・上のタブ「相場」(ヴァールの天秤の左)・中身はアプリの CurrencyRanking を embedded で (app.md の相場の節)
// 使い方: node scripts/check-vaal-look.mjs   (落ちたら exit 1)
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const R = process.cwd();
const bad = [];
const read = (p) => readFileSync(path.join(R, p), "utf8");
const DIR = "src/web/vaal";
const vues = readdirSync(path.join(R, DIR)).filter((f) => /\.(vue|ts)$/.test(f));
const src = Object.fromEntries(vues.map((f) => [f, read(`${DIR}/${f}`)]));
const css = read("src/styles/vaal-web.css").replace(/\/\*[\s\S]*?\*\//g, "");
const style = read("src/style.css");

// ①
const block = style.match(/\[data-vaal-web\]\s*\{([^}]*)\}/)?.[1] ?? "";
for (const v of ["--exile-color-vaal-red", "--exile-color-vaal-red-hi", "--exile-color-vaal-hand", "--exile-color-accent-focus"]) if (!block.includes(`${v}:`)) bad.push(`U-49g ① style.css の [data-vaal-web] に ${v} が無い`);
const HEX = /#[0-9a-fA-F]{3,8}\b/;
for (const [f, t] of Object.entries(src)) {
  const body = f.endsWith(".vue") ? t.replace(/<!--[\s\S]*?-->/g, "") : t.replace(/\/\/.*$/gm, "");
  if (HEX.test(body)) bad.push(`U-49g ① ${DIR}/${f} に生の色: ${body.match(HEX)[0]}`);
}
if (HEX.test(css)) bad.push(`U-49g ① styles/vaal-web.css に生の色: ${css.match(HEX)[0]}`);
// ②
for (const m of css.matchAll(/(@?)([^{}@]+)\{/g)) {
  if (m[1] === "@") continue; // @media などの頭
  const sel = m[2].trim();
  if (!sel || /^(from|to|\d+%)$/.test(sel)) continue;
  for (const one of sel.split(",")) if (!one.trim().startsWith("[data-vaal-web]")) bad.push(`U-49g ② 印の外の節: ${one.trim().slice(0, 80)}`);
}
if (!/FORGE_PAGES = new Set<string>\(\[[^\]]*"page=vaal"/.test(read("src/web/look-mark.ts"))) bad.push("U-49g ② look-mark.ts の FORGE_PAGES に page=vaal が無い");
// ③
const inputs = src["VaalInputs.vue"] ?? "";
if (!/v-for="row in SALE_ROWS"/.test(inputs) || !/g\.tradeUrl\(row\.key\)/.test(inputs) || !/<MoneyInput v-model="saleModel\[row\.key\]/.test(inputs)) bad.push("U-49g ③ VaalInputs.vue に 3 つの売値の手入力と「トレードへ」が無い");
for (const f of ["LedgerCard.vue", "RouteCards.vue"]) if (/g\.sale\.value\[|setEach\(/.test(src[f] ?? "")) bad.push(`U-49g ③ ${f} に売値の入力がある (左の 1 か所だけ)`);
// ④
for (const [f, t] of Object.entries(src)) {
  if (f === "VaalInputs.vue") continue;
  if (/ATTEMPT_OPTIONS|AttemptsSelect|setAttemptsValue|onRoute|<select/.test(t)) bad.push(`U-49g ④ ${f} に回数・道の選びがある (左の 1 か所だけ)`);
}
if (!/ATTEMPT_OPTIONS/.test(inputs) || !/chooseRoute/.test(inputs)) bad.push("U-49g ④ VaalInputs.vue に回数・道の選びが無い");
// ⑤
const led = src["LedgerCard.vue"] ?? "";
if (!/setSoldValue[\s\S]{0,40}|:placeholder-value="0"/.test(led) || !/:placeholder-value="0"/.test(led)) bad.push("U-49g ⑤ 売れた数の既定が 0 でない");
if (!/:placeholder-value="r\.auto"/.test(led)) bad.push("U-49g ⑤ 使った数の既定が期待値 (r.auto) でない");
// ⑥
for (const [f, t] of Object.entries(src)) { const n = t.split("\n").length; if (n > 500) bad.push(`U-49g ⑥ ${DIR}/${f} が ${n} 行 (500 まで)`); }

// ⑦ U-49h
const pageTs = read("src/web/page.ts"), tabs = read("src/components/for-share/ModeTabs.vue"), mw = read("src/web/MarketWebPage.vue");
if (!pageTs.includes('marketPage.value = p === "page=market" && flag("marketWeb")') || !pageTs.includes("export function openMarketPage")) bad.push("U-49h ⑦ page.ts に page=market の開き方 (スイッチ marketWeb) が無い");
const iM = tabs.indexOf('data-mode-tab="market"'), iV = tabs.indexOf('data-mode-tab="vaal"');
if (iM < 0 || iV < 0 || iM > iV || !tabs.includes("flag('marketWeb')")) bad.push("U-49h ⑦ 上のタブ「相場」がヴァールの天秤の左に無い (スイッチ marketWeb の下)");
if (!mw.includes("<CurrencyRanking embedded />") || !mw.includes("closeMarketPage")) bad.push("U-49h ⑦ MarketWebPage.vue が CurrencyRanking を embedded で置いていない / 戻るが無い");

if (bad.length) {
  console.error(`check-vaal-look: 落ち ${bad.length}\n  ` + bad.join("\n  "));
  process.exit(1);
}
console.log(`check-vaal-look: 落ち 0 (${vues.length} ファイル)`);
