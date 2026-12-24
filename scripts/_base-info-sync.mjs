#!/usr/bin/env node
/**
 * _base-info-sync.mjs — ベースのホバーの表 src/data/base-info.json を、エンジンが持つ要求とスキルに合わせる / 照らす (2026-12-24 ジン部長、ブラック 272 の頼み)。
 * エンジンの正 = 要求は stage-bases.ts の reqOfItem (1.0 の表 client-100-bases.json → stage-bases-pob.json の順)、スキルは 1.0 の表の grants (E-10)。
 * ホバーは base-info.json の lv / str / dex / int / skills を読むので、パッチ 1.0.1 の直し (胴の要求・タージの Parry・トラップの Shrapnel Trap) が届いていなかった。
 *   node scripts/_base-info-sync.mjs          照らすだけ。食い違いがあれば NG で exit 1 (check-client-100.mjs から呼ぶ)
 *   node scripts/_base-info-sync.mjs --write  base-info.json を直す (エンジンに無いベース・ジュエルは触らない。エンジンにあってホバーに無いベースは足す)
 * スキルはエンジンの表に grants がある時だけ比べる (grants の無いベースは base-info の skills が正のまま = build-base-info.mjs の物)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
// --file <道> = 別の写しを照らす (見張りが赤くなるかの試し用。--write とは使わない)
const FILE_I = process.argv.indexOf("--file");
const BI = FILE_I > 0 ? resolve(process.argv[FILE_I + 1]) : resolve(ROOT, "src/data/base-info.json");
if (FILE_I > 0 && process.argv.includes("--write")) { console.log("--file と --write は一緒に使わない"); process.exit(1); }
const WRITE = process.argv.includes("--write");
const { engineBases } = await bundleEntry("scripts/_base-info-sync-entry.ts");
const eng = engineBases();
const raw = readFileSync(BI, "utf8");
const bi = JSON.parse(raw);
const diffs = [];
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
for (const [en, e] of Object.entries(eng)) {
  if (/\[DNT/.test(en) || /jewel/i.test(e.cls)) continue;
  const cur = bi[en];
  const r = e.req ?? {};
  const want = { lv: r.level, str: r.str, dex: r.dex, int: r.int };
  const next = { ...(cur ?? {}) };
  // レベルはホバーが 1.0 の表の lvl を先に読むので、エンジンに要求レベルがある時だけ。能力値はエンジンに要求がある時だけ合わせる (無ければ触らない)
  if (want.lv) next.lv = want.lv;
  if (e.req) for (const k of ["str", "dex", "int"]) { if (want[k]) next[k] = want[k]; else delete next[k]; }
  if (e.grants) { if (e.grants.length) next.skills = e.grants; else delete next.skills; }
  // ホバーの表に無いベースは、能力値かスキルがある時だけ足す (レベルだけの物は 1.0 の表の lvl でホバーに出る)
  if (!cur && !(want.str || want.dex || want.int || e.grants?.length)) continue;
  const keys = ["lv", "str", "dex", "int", "skills"];
  const bad = keys.filter((k) => !same(cur?.[k], next[k]));
  if (!bad.length) continue;
  diffs.push(`${en}: ${cur ? bad.map((k) => `${k} ${JSON.stringify(cur[k] ?? null)} → ${JSON.stringify(next[k] ?? null)}`).join("・") : "ホバーの表に無い"}`);
  bi[en] = next;
}
if (WRITE && diffs.length) writeFileSync(BI, JSON.stringify(bi) + (raw.endsWith("\n") ? "\n" : ""));
console.log(`ホバーの表とエンジンの表 (要求・スキル): 食い違い ${diffs.length}${WRITE && diffs.length ? " (直した)" : ""}`);
for (const d of diffs.slice(0, 200)) console.log("  " + d);
if (diffs.length > 200) console.log(`  ほか ${diffs.length - 200}`);
if (!WRITE && diffs.length) { console.log("NG: node scripts/_base-info-sync.mjs --write で直す"); process.exit(1); }
