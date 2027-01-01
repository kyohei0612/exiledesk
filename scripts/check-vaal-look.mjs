#!/usr/bin/env node
// check-vaal-look.mjs — U-49g ヴァールの天秤 (Web) の見た目の見張り (2026-12-21、デザイン部長)。
//   ① 赤の札 --exile-color-vaal-* が styles/vaal-web.css の頭の [data-vaal-web] の組にあり (12-21 に style.css から移した、値は rgb())、src/web/vaal/*.vue と styles/vaal-web.css に生の色 (hex) が無い (U-46)
//   ② styles/vaal-web.css の節がみな [data-vaal-web] の下 (赤をこの画面の外に漏らさない)。look-mark.ts の FORGE_PAGES に page=vaal
//   ③ ジェムの値段は段 ② の 1 か所 (StepPrices.vue) で SALE_ROWS ごとに手入力と「トレードへ」(g.tradeUrl)。収支・札に売値の入力を置かない
//   ④ 回数 / 予算の選び (ATTEMPT_OPTIONS)・道の選び・表示通貨は「比べ方」(CompareRow.vue、答えの札 RouteCards.vue のすぐ下) の 1 か所だけ (12-22 に ① から移した。お気に入りの並びの切り替えは選びに数えない)
//   ⑩ 12-22: 素材の単価は白の字 (灰色の参考値を使わない)・ジェムの値段は行ごとに 高貴 / カオス / 神 を選ぶ (UnitPick.vue)・収支の単位の付いた所も選ぶ・答えと収支はジェムの値段 3 つがそろうまで閉じる (resultsOpen)
//   ⑧ U1T (12-21): 上のタブ「計算 / お気に入り / 履歴」(VaalWebPage.vue)・タブと段の札は付いて来る (.vw-sticky が sticky)・覚える所はジェム部長の口 vaal-memory だけ (src/web/vaal に localStorage を書かない)
//   ⑤ 収支の使った数も売れた数も既定は期待値 (r.auto・s.auto、12-23 オーナー「デフォで期待値通りの結果を表示」)、数え方は ledger-exact.ts (帳簿の切り上げた単価 L.ledgerRows の unit・L.ledgerTotals を使わない)。答えの前はジェムの値段だけ (素材・前提は StepInputs.vue、12-23)
//   ⑥ src/web/vaal/ のファイルは 500 行まで
// U-49h 相場のタブ (Web) のつなぎ: ⑦ ?page=market・?page=market-unique (スイッチ marketWeb の分かれ道は 01-01 に片付けた)・上のタブ「相場」(ヴァールの天秤の左)・中身はアプリの CurrencyRanking を embedded で (app.md の相場の節)
// U-31 入れる印: ⑪ まだ打っていない欄は破線の縁 + 「ここに入れる」、触る前の既定の予算は覚えない
// U-49i コスメのページも印: ⑨ look-mark.ts の FORGE_PAGES に page=skins (天秤・相場と同じ。赤の差し色 data-vaal-web は付けない)
// 使い方: node scripts/check-vaal-look.mjs   (落ちたら exit 1)
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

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
const cmpRow = src["CompareRow.vue"] ?? "";
const led0 = src["LedgerCard.vue"] ?? "";
if (!/v-for="row in SALE_ROWS"/.test(inputs) || !/g\.tradeUrl\(row\.key\)/.test(inputs) || !/<NumStep v-model="saleModel\[row\.key\]/.test(inputs)) bad.push("U-49g ③ StepPrices.vue に 3 つの売値の手入力と「トレードへ」が無い");
// ② のジェムの値段を直す欄は ② だけ。収支の買うジェムの単価・3 つの売値の「直す」は ② のジェムの値段へ書く口 (setSale・setMaterial → setSalePrice) を通し、
// 答えも動く (「その他」だけ収支の中の上書き setEach、app.md A-35 12-23 オーナー「期待値の計算と収支の期待値が合わんから抜けてそう」)。g.sale を直に書かない
for (const f of ["LedgerCard.vue", "RouteCards.vue"]) if (/g\.sale\.value\[/.test(src[f] ?? "")) bad.push(`U-49g ③ ${f} が ② のジェムの値段を直している (段 ② の 1 か所だけ)`);
if (/setEach\(/.test(src["RouteCards.vue"] ?? "")) bad.push("U-49g ③ RouteCards.vue に売値の入力がある");
// ④
for (const [f, t] of Object.entries(src)) {
  if (f === "CompareRow.vue" || f === "UnitPick.vue") continue; // UnitPick は単位 (高貴 / カオス / 神) の選びで、回数・道ではない
  if (/ATTEMPT_OPTIONS|AttemptsSelect|setAttemptsValue|onRoute|<select/.test(t)) bad.push(`U-49g ④ ${f} に回数・道の選びがある (② の頭の「比べ方」1 か所だけ、12-22)`);
}
if (!/ATTEMPT_OPTIONS/.test(cmpRow) || !/chooseRoute/.test(cmpRow) || !/<select data-ui="\.currency"[^>]*setDisplayCurrency\(/.test(cmpRow)) bad.push("U-49g ④ CompareRow.vue に回数・道・表示通貨の選びが無い");
if (!/<CompareRow /.test(src["RouteCards.vue"] ?? "")) bad.push("U-49g ④ 比べ方 (CompareRow) が答えの札 (RouteCards.vue) のすぐ下に無い (12-22)");
// ⑩ 12-22: 素材の単価は白の字 (灰色の placeholder-exalted を使わない)・ジェムの値段は行ごとに 高貴 / カオス / 神 を選ぶ・収支の単位の付いた列も選ぶ・答えと収支は値段がそろうまで閉じる
if (/placeholder-exalted/.test(inputs)) bad.push("U-49g ⑩ StepPrices.vue の素材の単価が灰色の参考値 (白の字で入れる、12-22)");
if (!/<UnitPick [^>]*vaal-sale-cur=/.test(inputs)) bad.push("U-49g ⑩ StepPrices.vue にジェムの値段の単位 (高貴 / カオス / 神) のプルダウンが無い");
// 12-22 オーナー「デフォですうち入ってる場所は適正で表示して直すボタンで各自直せてそこだけ、その時にもプルダウンで選べる」:
// 収支の単価・売値は行ごとの「直す」(MoneyCell)。費用・売上・合計は計算で出る物なので単位のプルダウンを直に置かない
// 12-23 (A-35): 値段は上 1 か所。収支の単価・売値は「上で直す」(goEditAbove) で上の欄へ移り、収支の中の「直す」(MoneyCell) は「その他」だけ
if ((led0.match(/<MoneyCell /g) ?? []).length !== 1 || !/<MoneyCell v-if="s\.slot === 'other'"/.test(led0)) bad.push("U-49g ⑩ LedgerCard.vue の収支の中の「直す」(MoneyCell) が「その他」だけでない (ほかの単価・売値は上で直す、A-35 12-23)");
if ((led0.match(/goEditAbove\(/g) ?? []).length < 2) bad.push("U-49g ⑩ LedgerCard.vue の単価・売値に「上で直す」(goEditAbove) が無い");
for (const f of ["StepPrices.vue", "StepInputs.vue"]) if (!/editAbove/.test(src[f] ?? "") || !/vw-jumped/.test(src[f] ?? "")) bad.push(`U-49g ⑩ ${f} が収支の「上で直す」を受けて欄を開き印を付けていない (editAbove・vw-jumped)`);
if (/<UnitPick /.test(led0)) bad.push("U-49g ⑩ LedgerCard.vue (収支) に単位のプルダウンが直にある (費用・売上・合計は適正の字だけ、単価・売値は MoneyCell の「直す」の中)");
if (!/editing/.test(src["MoneyCell.vue"] ?? "") || !/<UnitPick /.test(src["MoneyCell.vue"] ?? "")) bad.push("U-49g ⑩ MoneyCell.vue が「直す」で開いた時だけ単位を選ぶ形になっていない");
if (!/blank|\?\? 0\)/.test(led0)) bad.push("U-49g ⑩ LedgerCard.vue の使った数で、空にした欄を 0 にしていない (オーナー 12-22「空欄は0とする」)");
for (const f of ["RouteCards.vue", "LedgerCard.vue"]) if (!/resultsOpen/.test(src[f] ?? "")) bad.push(`U-49g ⑩ ${f} がジェムの値段 3 つがそろうまで閉じていない (resultsOpen)`);
// ⑤
const led = led0;
if (!/:placeholder-value="s\.auto"/.test(led)) bad.push("U-49g ⑤ 売れた数の既定が期待値 (s.auto) でない (12-23)");
if (!/props\.v\.exact/.test(led) || /L\.ledgerTotals|L\.ledgerRows\.value|L\.ledgerSales\.value/.test(led)) bad.push("U-49g ⑤ LedgerCard.vue の表・合計が答えと同じ数え方 (ledger-exact.ts の v.exact) でない (12-23)");
if (/vaal-mats|vaal-prem/.test(inputs) || !/vaal-mats/.test(src["StepInputs.vue"] ?? "")) bad.push("U-49g ⑤ 素材の単価・確率の前提が答えの前 (StepPrices.vue) にある。答えの下の StepInputs.vue へ (12-23)");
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
// 01-01 にスイッチ marketWeb の分かれ道を片付けた (G-56): applyMarket はスイッチ無しで page=market・page=market-unique を受け、上のタブ「相場」もスイッチ無し
const marketTs = read("src/web/market-page.ts");
const applyBody = marketTs.slice(marketTs.indexOf("export function applyMarket"), marketTs.indexOf("export function applyMarket") + 400);
if (!pageTs.includes("marketPage.value = applyMarket(p)") || !marketTs.includes("export function applyMarket") || !applyBody.includes('if ((p !== "page=market" && p !== "page=market-unique")) return false;') || !pageTs.includes("export function openMarketPage")) bad.push("U-49h ⑦ page.ts・market-page.ts に page=market / page=market-unique の開き方 (applyMarket・openMarketPage) が無い");
const iM = tabs.indexOf('data-mode-tab="market"'), iV = tabs.indexOf('data-mode-tab="vaal"');
const marketTab = iM < 0 ? "" : tabs.slice(tabs.lastIndexOf("<button", iM), tabs.indexOf("</button>", iM));
if (iM < 0 || iV < 0 || iM > iV || !marketTab.includes("openMarketPage()")) bad.push("U-49h ⑦ 上のタブ「相場」がヴァールの天秤の左に無い / 押して openMarketPage を開かない");
if (/flag\(\s*["'](marketWeb|vaalGemWeb)["']\s*\)/.test(tabs + marketTs + pageTs)) bad.push("U-49h ⑦ 片付けたスイッチ marketWeb / vaalGemWeb をまだ見ている (名前は release-flags から消えた)");
if (!mw.includes(`<CurrencyRanking embedded :unique-on="flag('uniqueWeb')" v-model:tab="marketTab" />`) || !mw.includes("closeMarketPage")) bad.push("U-49h ⑦ MarketWebPage.vue が CurrencyRanking を embedded で置いていない / 戻るが無い");

// ⑨ U-49i
if (!/FORGE_PAGES = new Set<string>\(\[[^\]]*"page=skins"/.test(read("src/web/look-mark.ts"))) bad.push("U-49i ⑨ look-mark.ts の FORGE_PAGES に page=skins が無い");
if (readdirSync(path.join(R, "src/views/skins")).some((f) => f.endsWith(".vue") && read(`src/views/skins/${f}`).includes("data-vaal-web"))) bad.push("U-49i ⑨ コスメのページに赤の差し色の印 data-vaal-web がある");

// ⑪ U-31 (12-23): まだ一度も打っていない欄は入れる印 (破線の縁 + 「ここに入れる」)。予算 (CompareRow)・ジェムの値段 (StepPrices)・全部 0 の後の数 (LedgerCard)
if (!/\.vw-need[^{]*\{[^}]*outline: 2px dashed var\(--exile-color-accent-focus\)/.test(css)) bad.push("U-31 ⑪ styles/vaal-web.css の .vw-need が破線の差し色でない");
for (const f of ["CompareRow.vue", "StepPrices.vue", "LedgerCard.vue"]) if (!/vw-need/.test(src[f] ?? "")) bad.push(`U-31 ⑪ ${f} に入れる印 (vw-need) が無い`);
for (const f of ["CompareRow.vue", "StepPrices.vue"]) if (!/ここに入れる/.test(src[f] ?? "")) bad.push(`U-31 ⑪ ${f} に「ここに入れる」が無い`);
if (!/budgetTouched\.value && budgetTyped/.test(read("src/web/vaal/use-vaal-web.ts"))) bad.push("U-31 ⑪ use-vaal-web.ts が触る前の既定の予算を覚えている (打った時だけ budgetTyped)");

// U-56・U-56b (12-22): 天秤の「トレードへ」を含む、ホームに追加したアプリの窓と取引所の見張りを一緒に回す (check-all の 1 行を増やさない)
const home = spawnSync(process.execPath, [path.join(R, "scripts/check-home-app-trade.mjs")], { cwd: R, encoding: "utf8" });
if (home.status !== 0) bad.push(`U-56 check-home-app-trade.mjs が落ちた: ${(home.stderr || home.stdout || "").trim()}`);

if (bad.length) {
  console.error(`check-vaal-look: 落ち ${bad.length}\n  ` + bad.join("\n  "));
  process.exit(1);
}
console.log(`check-vaal-look: 落ち 0 (${vues.length} ファイル)`);
