#!/usr/bin/env node
/**
 * fix-runeforged-100.mjs — ルーンフォージ版 (Runeforged / Runemastered / Runefather's) のレベルと要求をクライアント 1.0.0.1 の値にする (2026-12-15)
 *
 * client-100-bases.json (build-client-100-bases.mjs) はルーンフォージ版を入れないので、ベースのレベル (extra-bases.json の baseInfo.lvl =
 * 札・ベース選びの Lv) とエンジンの要求 (stage-bases-pob.json の reqs = E-11c の品の要求) が 0.4 の値のままだった
 * (Runeforged Mosaic Targe Lv52 → 1.0 は 54 など。2026-12-15-poe2db-diff.md の 4)。外の正解 poe2db (us 12-15) の要求と 1.0 の表は合う。
 * 同じ英語名の行の選び方は _base-row-100.mjs (札の表 build-base-info.mjs と同じ)。エミュのレベルには今の extra-bases の lvl を使う。
 * 何度回しても同じ (1.0 の値に合っている物は触らない)。build-htc-bases-from-client.mjs・build-stage-bases-pob で作り直した後はこれを回し直す。
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/fix-runeforged-100.mjs [--dry]
 * MOD の出方・段は変えない (lvl と要求はクラフトの結果に入らない。要求は札と発現の候補の注意だけ)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pickRows } from "./_base-row-100.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const DRY = process.argv.includes("--dry");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const T = (t) => J(`${DM}/bases100/tables/English/${t}.json`);
const bit = T("BaseItemTypes");
const attr = new Map(T("AttributeRequirements").map((r) => [r.BaseItemType, r]));
const RUNE = /^(Runeforged|Runemastered|Runefather's) /;

const EXTRA = resolve(ROOT, "src/services/htc/extra-bases.json");
const POB = resolve(ROOT, "src/services/craft-stage/stage-bases-pob.json");
const extraText = readFileSync(EXTRA, "utf8"), pobText = readFileSync(POB, "utf8");
const extra = JSON.parse(extraText), pob = JSON.parse(pobText);
// 書き戻しの形 (extra は字下げ 1・CRLF、pob は 1 行)。今の形と同じに書けるかを先に見る (違えば止める = 差分が全体に広がるのを防ぐ)
const fmtExtra = (o) => JSON.stringify(o, null, 1).replace(/\n/g, "\r\n") + "\r\n";
const fmtPob = (o) => JSON.stringify(o) + (pobText.endsWith("\r\n") ? "\r\n" : pobText.endsWith("\n") ? "\n" : "");
if (fmtExtra(extra) !== extraText) throw new Error("extra-bases.json の書き方が想定と違う (字下げ 1・CRLF)");
if (fmtPob(pob) !== pobText) throw new Error("stage-bases-pob.json の書き方が想定と違う (1 行)");

const info = extra.baseInfo;
const pick = pickRows(bit, (n) => info[n]?.lvl);
const lvlFix = [], reqFix = [], noRow = [];
for (const n of new Set([...Object.keys(info), ...Object.keys(pob.reqs)])) {
  if (!RUNE.test(n)) continue;
  const i = pick.get(n);
  if (i == null) { noRow.push(n); continue; }
  const lv = bit[i].DropLevel ?? 0;
  if (info[n] && info[n].lvl !== lv) { lvlFix.push(`${n}: ${info[n].lvl} → ${lv}`); info[n].lvl = lv; }
  if (pob.reqs[n]) {
    const a = attr.get(i);
    const next = { level: lv };
    if (a?.ReqStr) next.str = a.ReqStr;
    if (a?.ReqDex) next.dex = a.ReqDex;
    if (a?.ReqInt) next.int = a.ReqInt;
    const cur = pob.reqs[n];
    const same = (cur.level ?? 0) === next.level && (cur.str ?? 0) === (next.str ?? 0) && (cur.dex ?? 0) === (next.dex ?? 0) && (cur.int ?? 0) === (next.int ?? 0);
    if (!same) { reqFix.push(`${n}: ${JSON.stringify(cur)} → ${JSON.stringify(next)}`); pob.reqs[n] = next; }
  }
}
console.log(`レベル (extra-bases) ${lvlFix.length}、要求 (stage-bases-pob) ${reqFix.length}、1.0 に無い名前 ${noRow.length}${DRY ? " (--dry、書かない)" : ""}`);
for (const l of lvlFix) console.log("  lvl " + l);
for (const l of reqFix) console.log("  req " + l);
if (noRow.length) console.log("  1.0 に無い: " + noRow.join(", "));
if (!DRY) {
  if (lvlFix.length) writeFileSync(EXTRA, fmtExtra(extra));
  if (reqFix.length) writeFileSync(POB, fmtPob(pob));
}
