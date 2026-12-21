#!/usr/bin/env node
/**
 * _db-100-weights-1221.mjs — poe2db が 12-21 に公開した短剣 (Daggers) の一般の段の重みを、1.0 の重ね (src/services/htc/db-100.json) に入れる (2026-12-21、ジン)。
 * 照らし docs/org/emulator/notes/2026-12-21-poe2db-diff.md: 短剣の頁の一般の段 157 の DropChance が 1 (未公開) → 数 (us・jp 同じ)。
 * build-db-100.mjs で全部作り直すと、後から重ねた手の直し (fixes1215・tags1215・fixes1218 など) が戻るので、短剣の重みだけを当てる (E-10)。
 * 当てた段は db-100 の重みが 1 でなくなるので、重ね表 weights-100.json の仮の重み (12-11 の剣・短剣・トラップの仮) は使われなくなる。その行は表から外す (check-client-100 が使われない行を知らせるため)。
 * 当て方: poe2db の normal の段 (側・名前・レベル) = db-100 の Daggers/ の段 (側・名前・ilvl)。何度回しても同じ。--dry で数だけ
 *   node scripts/_db-100-weights-1221.mjs [--cache data-cache/poe2db-pages-us-2026-12-21] [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf, modsView } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const CACHE = resolve(ROOT, argOf("cache", "data-cache/poe2db-pages-us-2026-12-21"));
const DB_PATH = resolve(ROOT, "src/services/htc/db-100.json");
const W_PATH = resolve(ROOT, "src/services/htc/weights-100.json");
const db = JSON.parse(readFileSync(DB_PATH, "utf8"));
const wt = JSON.parse(readFileSync(W_PATH, "utf8"));
const mv = modsView(readFileSync(resolve(CACHE, "Daggers.html"), "utf8"));
if (!mv) throw new Error("Daggers.html に ModsView が無い");

const sideOf = (g) => (String(g) === "1" ? "prefix" : String(g) === "2" ? "suffix" : null);
const pub = new Map(); // 側|名前|レベル → 重み
for (const e of mv.normal ?? []) {
  const side = sideOf(e.ModGenerationTypeID), w = Number(e.DropChance);
  if (!side || !(w > 1)) continue;
  const k = `${side}|${e.Name}|${Number(e.Level)}`;
  if (pub.has(k) && pub.get(k) !== w) throw new Error(`同じ段に重みが 2 つ: ${k}`);
  pub.set(k, w);
}

const log = [], same = [], miss = [], dropped = [];
const hit = new Set();
for (const m of db.mods) {
  if (!m.id.startsWith("Daggers/") || m.source !== "normal") continue;
  for (const t of m.tiers) {
    const k = `${m.side ?? (m.id.includes("_suffix") ? "suffix" : m.id.includes("_prefix") ? "prefix" : "")}|${t.name}|${t.ilvl}`;
    const k2 = [...pub.keys()].find((x) => x.endsWith(`|${t.name}|${t.ilvl}`) && (!m.side || x.startsWith(m.side)));
    const key = pub.has(k) ? k : k2;
    if (!key) { if (t.weight === 1) miss.push(`${m.id} ${t.name} Lv${t.ilvl}`); continue; }
    hit.add(key);
    const w = pub.get(key);
    if (t.weight === w) { same.push(key); continue; }
    log.push(`${m.id} ${t.name} Lv${t.ilvl}: ${t.weight} → ${w}`);
    t.weight = w;
  }
}
// 使われなくなった仮の重みの行を外す (db-100 の重みが 1 でなくなった段)
const tierW = new Map();
for (const m of db.mods) for (const t of m.tiers) tierW.set(`${m.id}|${t.ilvl}|${t.name}`, t.weight);
for (const k of Object.keys(wt.rows)) {
  if (!k.startsWith("Daggers/") || !String(wt.rows[k].src).startsWith("仮")) continue;
  if ((tierW.get(k) ?? 1) !== 1) { dropped.push(`${k} 仮 ${wt.rows[k].w} → 公開 ${tierW.get(k)}`); delete wt.rows[k]; }
}
const unmatched = [...pub.keys()].filter((k) => !hit.has(k));

console.log(`短剣の重み: 当てた ${log.length}・前から同じ ${same.length}・poe2db の公開で当て先が無い ${unmatched.length}・重み 1 のまま残る段 ${miss.length}・外した仮の行 ${dropped.length}`);
const diffW = dropped.filter((s) => { const m = s.match(/仮 (\d+) → 公開 (\d+)/); return m && m[1] !== m[2]; });
console.log(`仮と公開が違った行 ${diffW.length}:`);
for (const s of diffW) console.log("  " + s);
for (const s of unmatched) console.log("  当て先が無い: " + s);
for (const s of miss) console.log("  1 のまま: " + s);

if (!DRY) {
  db.weights1221 = { source: "scripts/_db-100-weights-1221.mjs (poe2db us・jp 12-21 の短剣の頁で公開された一般の段の重み)", count: log.length };
  writeFileSync(DB_PATH, JSON.stringify(db));
  writeFileSync(W_PATH, JSON.stringify(wt, null, 1) + "\n");
}
