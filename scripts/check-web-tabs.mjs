#!/usr/bin/env node
// check-web-tabs.mjs — Y-116 止めるスイッチは Web のタブの数だけ、の見張り (2026-12-21、サーバー管理人。オーナー 12-21「タブの数だけスイッチがあるように」)。
//   正 = src/web/web-tabs.json (タブの一覧。並び = 上のタブの並び)。ここから外れたら止める:
//   ① 表の形: stop・tab・word が重ならない、daily がある、ja・en・sub が空でない、flag は release-flags にある名か null
//   ② ModeTabs.vue の data-mode-tab が表の tab と同じ物・同じ並び (slot のタブは数えない)。flag('X') の付いたタブは表の flag と同じ
//   ③ 止めた時の出し分け: デイリーは daily-maint.ts の pageStopped("daily")、ほかは WebApp.vue が pageStopped("<stop>") で PageMaint を出す
//   ④ 手書きの残りが無い: maint.ts・PageMaint.vue・scripts/admin/switch.mjs が表を読む、管理画面 PageSwitch.vue に ページの id の手書きの並びが無い
// 使い方: node scripts/check-web-tabs.mjs   (落ちたら exit 1)
import { readFileSync } from "node:fs";
import path from "node:path";

const R = process.cwd();
const bad = [];
const read = (p) => readFileSync(path.join(R, p), "utf8");
const stripVue = (t) => t.replace(/<!--[\s\S]*?-->/g, "");
const stripTs = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

// ①
const tabs = JSON.parse(read("src/web/web-tabs.json")).tabs;
for (const k of ["stop", "tab", "word"]) {
  const seen = new Set();
  for (const t of tabs) {
    if (!t[k] || typeof t[k] !== "string") bad.push(`① ${JSON.stringify(t.stop)} の ${k} が空`);
    else if (seen.has(t[k])) bad.push(`① ${k} = ${t[k]} が 2 つある`);
    seen.add(t[k]);
  }
}
for (const t of tabs) for (const k of ["ja", "en", "sub"]) if (!String(t[k] ?? "").trim()) bad.push(`① ${t.stop} の ${k} が空`);
for (const t of tabs) if (t.stop && !/^[a-z]+$/.test(t.stop)) bad.push(`① stop = ${t.stop} は英小文字だけ (maint.txt・URL の見本 ?maint= で使う)`);
for (const t of tabs) if (t.word && /[\s,、]/.test(t.word)) bad.push(`① word = ${t.word} に空白・, が入る (maint.txt の「止める」の行の区切り)`);
if (!tabs.some((t) => t.stop === "daily")) bad.push("① daily が無い (maint.txt の 1 行目「メンテ 1/0」)");
const flagsSrc = read("src/web/release-flags-list.ts");
for (const t of tabs) if (t.flag != null && !new RegExp(`\\b${t.flag}\\b`).test(flagsSrc)) bad.push(`① ${t.stop} の flag = ${t.flag} が release-flags-list.ts に無い`);

// ②
const mode = stripVue(read("src/components/for-share/ModeTabs.vue"));
const tpl = mode.slice(mode.indexOf("<template>"));
const btns = [...tpl.matchAll(/<button\b[^>]*\bdata-mode-tab="([^"]+)"[^>]*>/g)].map((m) => ({ tab: m[1], flag: m[0].match(/flag\('([^']+)'\)/)?.[1] ?? null }));
const want = tabs.map((t) => t.tab);
const got = btns.map((b) => b.tab);
if (want.join(",") !== got.join(",")) bad.push(`② ModeTabs.vue のタブ [${got.join(",")}] と web-tabs.json [${want.join(",")}] がずれている (タブを足したら表に 1 行)`);
for (const b of btns) {
  const t = tabs.find((x) => x.tab === b.tab);
  if (t && (t.flag ?? null) !== b.flag) bad.push(`② ${b.tab} のスイッチ: ModeTabs は ${b.flag ?? "無し"}、表は ${t.flag ?? "null"}`);
}

// ③
const dailyMaint = stripTs(read("src/views/daily/daily-maint.ts"));
if (!/pageStopped\("daily"\)/.test(dailyMaint)) bad.push('③ daily-maint.ts に pageStopped("daily") が無い');
const app = read("src/web/WebApp.vue");
const appCode = stripTs(stripVue(app));
const generic = /pageStopped\(\s*[a-zA-Z_.]+\s*\)/.test(appCode) && /web-tabs\.json/.test(app);
for (const t of tabs) {
  if (t.stop === "daily") continue;
  if (!generic && !new RegExp(`pageStopped\\("${t.stop}"\\)`).test(appCode)) bad.push(`③ WebApp.vue に ${t.stop} (${t.ja}) を止めた時の出し分けが無い (pageStopped("${t.stop}") で PageMaint)`);
}

// ④
const usesTable = (p) => /web-tabs\.json/.test(read(p));
for (const p of ["src/web/maint.ts", "src/components/for-share/PageMaint.vue", "scripts/admin/switch.mjs"]) if (!usesTable(p)) bad.push(`④ ${p} が web-tabs.json を読んでいない (ページの一覧を手で書かない)`);
const ps = stripTs(stripVue(read("admin/src/components/pages/PageSwitch.vue")));
const ids = tabs.map((t) => t.stop).filter((s) => s !== "daily");
for (const s of ids) if (new RegExp(`["']${s}["']`).test(ps)) bad.push(`④ PageSwitch.vue にページの id "${s}" の手書きがある (サーバーの tabs から並べる)`);
if (/sw(?:\.value)?\??\.tabs/.test(ps) === false) bad.push("④ PageSwitch.vue がサーバーの tabs を使っていない");

if (bad.length) {
  console.error(`check-web-tabs: ${bad.length} 件\n  ` + bad.join("\n  "));
  process.exit(1);
}
console.log(`check-web-tabs: OK (タブ ${tabs.length} = スイッチ ${tabs.length}: ${tabs.map((t) => t.ja).join("・")})`);
