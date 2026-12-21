#!/usr/bin/env node
// check-vaal-look.mjs — U-49g ヴァールの天秤 (Web) の見た目の見張り (2026-12-21、デザイン部長)。
//   ① 赤の札 --exile-color-vaal-* が styles/vaal-web.css の頭の [data-vaal-web] の組にあり (12-21 に style.css から移した、値は rgb())、src/web/vaal/*.vue と styles/vaal-web.css に生の色 (hex) が無い (U-46)
//   ② styles/vaal-web.css の節がみな [data-vaal-web] の下 (赤をこの画面の外に漏らさない)。look-mark.ts の FORGE_PAGES に page=vaal
//   ③ ジェムの値段は段 ② の 1 か所 (StepPrices.vue) で SALE_ROWS ごとに手入力と「トレードへ」(g.tradeUrl)。収支・札に売値の入力を置かない
//   ④ 回数の選び (ATTEMPT_OPTIONS / AttemptsSelect) と道の選びは段 ① (StepGem.vue) の 1 か所だけ (お気に入りの並びの切り替えは選びに数えない)
//   ⑧ U1T (12-21): 上のタブ「計算 / お気に入り / 履歴」(VaalWebPage.vue)・タブと段の札は付いて来る (.vw-sticky が sticky)・覚える所はジェム部長の口 vaal-memory だけ (src/web/vaal に localStorage を書かない)
//   ⑤ 収支の売れた数は既定 0 (CountInput の placeholder-value が 0)、使った数は期待値 (r.auto)
//   ⑥ src/web/vaal/ のファイルは 500 行まで
// U-49h 相場のタブ (Web) のつなぎ: ⑦ スイッチ marketWeb の下で ?page=market・上のタブ「相場」(ヴァールの天秤の左)・中身はアプリの CurrencyRanking を embedded で (app.md の相場の節)
// U-49i コスメのページも印: ⑨ look-mark.ts の FORGE_PAGES に page=skins (天秤・相場と同じ。赤の差し色 data-vaal-web は付けない)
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
const block = css.match(/\[data-vaal-web\]\s*\{([^}]*)\}/)?.[1] ?? "";
for (const v of ["--exile-color-vaal-red", "--exile-color-vaal-red-hi", "--exile-color-vaal-hand", "--exile-color-accent-focus"]) if (!block.includes(`${v}:`)) bad.push(`U-49g ① styles/vaal-web.css の [data-vaal-web] に ${v} が無い`);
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
const inputs = src["StepPrices.vue"] ?? "";
const gemStep = src["StepGem.vue"] ?? "";
if (!/v-for="row in SALE_ROWS"/.test(inputs) || !/g\.tradeUrl\(row\.key\)/.test(inputs) || !/<MoneyInput v-model="saleModel\[row\.key\]/.test(inputs)) bad.push("U-49g ③ StepPrices.vue に 3 つの売値の手入力と「トレードへ」が無い");
for (const f of ["LedgerCard.vue", "RouteCards.vue"]) if (/g\.sale\.value\[|setEach\(/.test(src[f] ?? "")) bad.push(`U-49g ③ ${f} に売値の入力がある (段 ② の 1 か所だけ)`);
// ④
for (const [f, t] of Object.entries(src)) {
  if (f === "StepGem.vue") continue;
  if (/ATTEMPT_OPTIONS|AttemptsSelect|setAttemptsValue|onRoute|<select/.test(t)) bad.push(`U-49g ④ ${f} に回数・道の選びがある (段 ① の 1 か所だけ)`);
}
if (!/ATTEMPT_OPTIONS/.test(gemStep) || !/chooseRoute/.test(gemStep)) bad.push("U-49g ④ StepGem.vue に回数・道の選びが無い");
// ⑤
const led = src["LedgerCard.vue"] ?? "";
if (!/setSoldValue[\s\S]{0,40}|:placeholder-value="0"/.test(led) || !/:placeholder-value="0"/.test(led)) bad.push("U-49g ⑤ 売れた数の既定が 0 でない");
if (!/:placeholder-value="r\.auto"/.test(led)) bad.push("U-49g ⑤ 使った数の既定が期待値 (r.auto) でない");
// ⑥
for (const [f, t] of Object.entries(src)) { const n = t.split("\n").length; if (n > 500) bad.push(`U-49g ⑥ ${DIR}/${f} が ${n} 行 (500 まで)`); }

// ⑧ U1T
const pageV = src["VaalWebPage.vue"] ?? "";
for (const id of ["calc", "fav", "hist"]) if (!pageV.includes(`id: "${id}"`)) bad.push(`U-49g ⑧ VaalWebPage.vue に上のタブ ${id} が無い`);
if (!/\.vw-sticky \{[^}]*position: sticky/.test(css)) bad.push("U-49g ⑧ .vw-sticky が sticky でない (タブと段の札が付いて来ない)");
for (const [f, t] of Object.entries(src)) if (/localStorage/.test(t)) bad.push(`U-49g ⑧ ${f} が localStorage を直に触る (覚える所はジェム部長の vaal-memory だけ)`);

// ⑦ U-49h
const pageTs = read("src/web/page.ts"), tabs = read("src/components/for-share/ModeTabs.vue"), mw = read("src/web/MarketWebPage.vue");
if (!pageTs.includes('marketPage.value = p === "page=market" && flag("marketWeb")') || !pageTs.includes("export function openMarketPage")) bad.push("U-49h ⑦ page.ts に page=market の開き方 (スイッチ marketWeb) が無い");
const iM = tabs.indexOf('data-mode-tab="market"'), iV = tabs.indexOf('data-mode-tab="vaal"');
if (iM < 0 || iV < 0 || iM > iV || !tabs.includes("flag('marketWeb')")) bad.push("U-49h ⑦ 上のタブ「相場」がヴァールの天秤の左に無い (スイッチ marketWeb の下)");
if (!mw.includes("<CurrencyRanking embedded />") || !mw.includes("closeMarketPage")) bad.push("U-49h ⑦ MarketWebPage.vue が CurrencyRanking を embedded で置いていない / 戻るが無い");

// ⑨ U-49i
if (!/FORGE_PAGES = new Set<string>\(\[[^\]]*"page=skins"/.test(read("src/web/look-mark.ts"))) bad.push("U-49i ⑨ look-mark.ts の FORGE_PAGES に page=skins が無い");
if (readdirSync(path.join(R, "src/views/skins")).some((f) => f.endsWith(".vue") && read(`src/views/skins/${f}`).includes("data-vaal-web"))) bad.push("U-49i ⑨ コスメのページに赤の差し色の印 data-vaal-web がある");

if (bad.length) {
  console.error(`check-vaal-look: 落ち ${bad.length}\n  ` + bad.join("\n  "));
  process.exit(1);
}
console.log(`check-vaal-look: 落ち 0 (${vues.length} ファイル)`);
