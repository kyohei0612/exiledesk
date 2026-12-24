#!/usr/bin/env node
/**
 * check-client-vs-db-100.mjs — MOD の 1.0 の値で、クライアントの表 (client-100.json) と poe2db の表 (db-100.json) の違いを数える (スイッチ client100 の紙用)
 * オーナー 12-11「dbに全て形合わせてくれ」= 正は poe2db。違いは差の紙 (docs/org/emulator/notes/2026-12-11-client-100-diff.md) に数と例を書く。
 *   node scripts/check-client-vs-db-100.mjs [--out <json>]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf } from "./_poe2db-common.mjs";
const ROOT = resolve(import.meta.dirname, "..");
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const client = J("src/services/htc/client-100.json").mods, db = new Map(J("src/services/htc/db-100.json").mods.map((m) => [m.id, m]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// パッチ 1.0.1 (12-23) で値の変わった段 (Lv → poe2db 12-24 の値)。クライアントの表は 1.0.0.1 のまま。グラスピングメイルの指輪の分も同じ。値がここから動けばまた落ちる
const PATCH_101 = {
  "Amulets/SpellDamage": { 1: "[[14,18]]", 16: "[[19,23]]", 33: "[[24,28]]", 46: "[[29,34]]", 60: "[[35,41]]", 75: "[[42,48]]" },
  "Rings/FireDamagePercentage": { 8: "[[12,14]]", 16: "[[15,18]]", 33: "[[19,23]]", 46: "[[24,28]]", 65: "[[29,34]]", 75: "[[35,40]]" },
  "Rings/ColdDamagePercentage": { 8: "[[12,14]]", 16: "[[15,18]]", 33: "[[19,23]]", 46: "[[24,28]]", 65: "[[29,34]]", 75: "[[35,40]]" },
  "Rings/LightningDamagePercentage": { 8: "[[12,14]]", 16: "[[15,18]]", 33: "[[19,23]]", 46: "[[24,28]]", 65: "[[29,34]]", 75: "[[35,40]]" },
  "Rings/IncreasedChaosDamage": { 8: "[[12,14]]", 16: "[[15,18]]", 33: "[[19,23]]", 46: "[[24,28]]", 65: "[[29,34]]", 75: "[[35,40]]" },
};
const out = { same: 0, patched: 0, differ: [], dbUnchanged: [], dbDropped: [] };
for (const [id, rows] of Object.entries(client)) for (const [name, ilvl, from, to, toIlvl] of rows) {
  const m = db.get(id);
  if (!m) { out.dbUnchanged.push(`${id} ${name} Lv${ilvl}: クライアント ${JSON.stringify(to)} / poe2db は前のまま ${JSON.stringify(from)}`); continue; }
  const t = m.tiers.find((x) => x.name === name);
  if (!t) { out.dbDropped.push(`${id} ${name} Lv${ilvl}`); continue; }
  if (eq(t.ranges, to) && (!toIlvl || t.ilvl === toIlvl)) out.same++;
  else if (PATCH_101[id.replace("Body_Armours_ring_str_dex_int/", "Rings/")]?.[t.ilvl] === JSON.stringify(t.ranges)) out.patched++;
  else out.differ.push(`${id} ${name}: クライアント ${JSON.stringify(to)}${toIlvl ? ` Lv${toIlvl}` : ""} / poe2db ${JSON.stringify(t.ranges)} Lv${t.ilvl}`);
}
console.log(`同じ ${out.same}・パッチで変わった段 ${out.patched}・違う ${out.differ.length}・poe2db は前のまま ${out.dbUnchanged.length}・poe2db で無くなった段 ${out.dbDropped.length}`);
for (const l of [...out.differ.slice(0, 8), ...out.dbUnchanged.slice(0, 8)]) console.log("  " + l);
const o = argOf("out", "");
if (o) writeFileSync(o, JSON.stringify(out, null, 1));
// 見張り (check-all、監査部長 12-11 の案): クライアントの値と poe2db 1.0 の値が違う段が 1 つでもあれば落ちる (今は 0。poe2db が前のまま・無くなった段は知らせだけ)
if (out.differ.length) { console.log(`NG: クライアントと poe2db 1.0 で値の違う段 ${out.differ.length}`); process.exit(1); }
