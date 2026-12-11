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
const out = { same: 0, differ: [], dbUnchanged: [], dbDropped: [] };
for (const [id, rows] of Object.entries(client)) for (const [name, ilvl, from, to, toIlvl] of rows) {
  const m = db.get(id);
  if (!m) { out.dbUnchanged.push(`${id} ${name} Lv${ilvl}: クライアント ${JSON.stringify(to)} / poe2db は前のまま ${JSON.stringify(from)}`); continue; }
  const t = m.tiers.find((x) => x.name === name);
  if (!t) { out.dbDropped.push(`${id} ${name} Lv${ilvl}`); continue; }
  if (eq(t.ranges, to) && (!toIlvl || t.ilvl === toIlvl)) out.same++;
  else out.differ.push(`${id} ${name}: クライアント ${JSON.stringify(to)}${toIlvl ? ` Lv${toIlvl}` : ""} / poe2db ${JSON.stringify(t.ranges)} Lv${t.ilvl}`);
}
console.log(`同じ ${out.same}・違う ${out.differ.length}・poe2db は前のまま ${out.dbUnchanged.length}・poe2db で無くなった段 ${out.dbDropped.length}`);
for (const l of [...out.differ.slice(0, 8), ...out.dbUnchanged.slice(0, 8)]) console.log("  " + l);
const o = argOf("out", "");
if (o) writeFileSync(o, JSON.stringify(out, null, 1));
// 見張り (check-all、監査部長 12-11 の案): クライアントの値と poe2db 1.0 の値が違う段が 1 つでもあれば落ちる (今は 0。poe2db が前のまま・無くなった段は知らせだけ)
if (out.differ.length) { console.log(`NG: クライアントと poe2db 1.0 で値の違う段 ${out.differ.length}`); process.exit(1); }
