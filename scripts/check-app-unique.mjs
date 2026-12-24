// check-app-unique.mjs — カレンシー相場のタブ「ユニーク」の見張り (app.md A-19b、12-24 アプリ部長)。外へは何も送らない・取らない。
//   ① 取るのはサーバーだけ: views/unique/ に poe.ninja の口・取引所の API (/api/trade2) の字が無い。取引所は検索を開く trade2QueryUrl だけ (Y-42b)
//   ② ルーンマスターを入れない: server の uniques.ts が Runemastered の行を落とす
//   ③ 種類と半分がそろう: server の UNIQUE_TYPES 8 つ = 画面の UNIQUE_KINDS、半分の受け持ち UNIQUE_PARTS が両方で同じで 8 つを 1 回ずつ、/uniques.json を画面が読む
//   ⑦ CPU の枠: 8 本を 1 回の cron で読まない (半分 2 つ、専用の cron UNIQUES_CRON)
//   ④ Web はスイッチの下だけ: src/web/ から views/unique/ を直に読まない (CurrencyRanking.vue を通す)・uniqueTabOn が「アプリ、または uniqueOn」の形・Web の側は uniqueOn に flag("uniqueWeb") を渡す
//   ⑤ ★ の数はカレンシーの ★ (A-17c) と同じ 30
//   ⑥ 見回りを戻していない: 取引所の最安を取る unique-watch の読みが無い
// 使い方: node scripts/check-app-unique.mjs [--root <dir>]   (落ちがあれば exit 1)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const argRoot = process.argv.indexOf("--root");
const root = path.resolve(argRoot >= 0 ? process.argv[argRoot + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const read = (f) => readFileSync(path.join(root, f), "utf8");
const bad = [];

const viewDir = "src/views/unique";
const viewFiles = existsSync(path.join(root, viewDir)) ? readdirSync(path.join(root, viewDir)).map((f) => `${viewDir}/${f}`) : [];
if (!viewFiles.length) bad.push(`${viewDir} が無い`);
const views = viewFiles.map((f) => [f, read(f)]);
// ①
for (const [f, s] of views) {
  if (/poe\.ninja\/poe2\/api/.test(s)) bad.push(`① ${f} が poe.ninja の口を直に持つ (取るのはサーバーだけ)`);
  if (/\/api\/trade2/.test(s)) bad.push(`① ${f} が取引所の API を持つ (検索を開くだけ、Y-42b)`);
  if (/unique-watch/.test(s)) bad.push(`⑥ ${f} が見回り (unique-watch) を読む`);
}
// ②
const srv = read("server/live/src/market/uniques.ts");
if (!/\^Runemastered /.test(srv)) bad.push("② server の uniques.ts に Runemastered を落とす行が無い");
// ③
const srvTypes = srv.match(/UNIQUE_TYPES = \[([^\]]+)\]/)?.[1]?.match(/"(\w+)"/g)?.map((x) => x.slice(1, -1)) ?? [];
const tbl = read(`${viewDir}/unique-table.ts`);
const appTypes = [...tbl.matchAll(/\{ type: "(\w+)"/g)].map((m) => m[1]);
if (srvTypes.length !== 8 || srvTypes.join() !== appTypes.join()) bad.push(`③ 種類がそろわない: server ${srvTypes.join(",")} / 画面 ${appTypes.join(",")}`);
const partsOf = (s) => [...(s.match(/UNIQUE_PARTS[^=]*= \[([\s\S]*?)\n\];/)?.[1] ?? "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].match(/"(\w+)"/g).map((x) => x.slice(1, -1)));
const PART_RE_APP = (s) => [...(s.match(/PART_TYPES[^=]*= \[([\s\S]*?)\n\];/)?.[1] ?? "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].match(/"(\w+)"/g).map((x) => x.slice(1, -1)));
const sp = partsOf(srv), ap = PART_RE_APP(tbl);
if (JSON.stringify(sp) !== JSON.stringify(ap)) bad.push(`③ 半分の受け持ちがそろわない: server ${JSON.stringify(sp)} / 画面 ${JSON.stringify(ap)}`);
if (sp.flat().sort().join() !== [...srvTypes].sort().join()) bad.push(`③ 半分が 8 種を 1 回ずつ持たない: ${JSON.stringify(sp)}`);
// ⑦
if (sp.length < 2 || sp.some((p) => p.length > 4)) bad.push(`⑦ 1 回の cron に 5 種以上 (CPU の枠 10ms、12-24 の写しで 8 本 約 12ms): ${JSON.stringify(sp)}`);
if (!/export const UNIQUES_CRON = "[^"]+"/.test(srv)) bad.push("⑦ 専用の cron UNIQUES_CRON が無い");
if (!/\/uniques\.json/.test(tbl)) bad.push("③ 画面が /uniques.json を読んでいない");
// ④
const walk = (d) => readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
for (const f of walk("src/web").filter((f) => /\.(ts|vue)$/.test(f))) if (/(from\s+|import\()["'][^"']*views\/unique\//.test(read(f))) bad.push(`④ ${f} が views/unique/ を直に読む (CurrencyRanking.vue を通す)`);
const cr = read("src/views/CurrencyRanking.vue");
if (!/const uniqueTabOn = computed\(\(\) => !props\.embedded \|\| !!props\.uniqueOn\)/.test(cr)) bad.push("④ CurrencyRanking.vue の uniqueTabOn が「アプリ、または Web の uniqueOn」の形でない (A-19b)");
const mw = read("src/web/MarketWebPage.vue");
if (/unique-on|uniqueOn/.test(mw) && !/:unique-on="flag\('uniqueWeb'\)"/.test(mw)) bad.push("④ MarketWebPage.vue が uniqueOn をスイッチ uniqueWeb 以外で開いている (本番に出るのはスイッチで)");
// ⑤
const favMax = read(`${viewDir}/unique-fav.ts`).match(/UNIQUE_FAV_MAX = (\d+)/)?.[1];
const curMax = read("src/views/currency/currency-fav.ts").match(/CURRENCY_FAV_MAX = (\d+)/)?.[1];
if (!favMax || favMax !== curMax) bad.push(`⑤ ★ の数がカレンシーと違う: ユニーク ${favMax} / カレンシー ${curMax}`);

if (bad.length) {
  console.log(`check-app-unique: 落ち ${bad.length}`);
  for (const b of bad) console.log(`  ${b}`);
  process.exit(1);
}
console.log("check-app-unique: 0 (A-19b)");
