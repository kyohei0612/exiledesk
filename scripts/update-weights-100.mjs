#!/usr/bin/env node
/**
 * update-weights-100.mjs — 1.0 の重みの重ね表 (weights-100.json) に、GGG・有志の測った重みを小さな差で入れ、何が変わったかを出す (ジン部長 12-11)
 *
 * オーナー 12-11「有志といってもまぁ出来たら更新差分でしていけばよさそうだけどね」(ブラック経由)。
 * 入れる物: CSV (見出し行 id,ilvl,weight[,name]) か JSON ([{ id, ilvl, weight, name? }])。name を省くと id と MOD レベルで段を決める (同じレベルの段が 2 つあれば落ちる)。
 * 入れた行は src = --src の出どころ (例「GGG 1.0.1 のパッチノート」「有志の測り 2027-01」)。build-weights-100.mjs が仮を作り直しても残る。
 * 出す物: 変わった段 (前 → 今・前の出どころ)・新しく入った段・db-100.json に無い段 (鍵の書き違い)。--dry なら書かない。
 *   node scripts/update-weights-100.mjs <weights.csv|json> --src "<出どころ>" [--dry]
 * 入れた後は check-client-100 (表の鍵が全部 db-100 の未公開の段を引くか) を回す。poe2db が重みを出した段は build-db-100 で poe2db の値になり、表の行は使われなくなる (check-client-100 が知らせる)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(ROOT, "src/services/htc/weights-100.json");
const file = process.argv[2];
const SRC = argOf("src", "");
const DRY = process.argv.includes("--dry");
if (!file || file.startsWith("--") || !SRC) { console.log('使い方: node scripts/update-weights-100.mjs <weights.csv|json> --src "<出どころ>" [--dry]'); process.exit(1); }

const raw = readFileSync(resolve(file), "utf8");
const input = file.endsWith(".json") ? JSON.parse(raw) : (() => {
  const [head, ...lines] = raw.split(/\r?\n/).filter((l) => l.trim());
  const cols = head.split(",").map((c) => c.trim());
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i], v.trim()])));
})();
const db = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/db-100.json"), "utf8"));
const byId = new Map(db.mods.map((m) => [m.id, m]));
const table = JSON.parse(readFileSync(OUT, "utf8"));
const rows = { ...table.rows };
const changed = [], added = [], unknown = [], same = [];
for (const r of input) {
  const m = byId.get(r.id);
  const ts = m?.tiers.filter((t) => t.ilvl === Number(r.ilvl) && (!r.name || t.name === r.name)) ?? [];
  if (ts.length !== 1) { unknown.push(`${r.id} L${r.ilvl}${r.name ? ` ${r.name}` : ""} (${ts.length ? "段が 2 つ以上、name を付ける" : "db-100.json に無い"})`); continue; }
  const w = Number(r.weight);
  if (!Number.isFinite(w) || w < 0) { unknown.push(`${r.id} L${r.ilvl}: 重み「${r.weight}」が数でない`); continue; }
  const k = `${r.id}|${ts[0].ilvl}|${ts[0].name}`;
  const old = rows[k];
  if (old && old.w === w) { same.push(k); rows[k] = { ...old, src: SRC }; continue; }
  (old ? changed : added).push(old ? `${k}: ${old.w} (${old.src}) → ${w}` : `${k}: ${w}${ts[0].weight > 1 ? ` (poe2db は ${ts[0].weight} を出している = 表は使われない)` : ""}`);
  rows[k] = { w, src: SRC };
}
console.log(`変わった ${changed.length}・新しく入った ${added.length}・同じ ${same.length}・引けない ${unknown.length}`);
for (const l of [...changed.map((x) => "変わった " + x), ...added.map((x) => "入った " + x), ...unknown.map((x) => "引けない " + x)]) console.log("  " + l);
if (DRY) { console.log("--dry: 書かない"); process.exit(unknown.length ? 1 : 0); }
writeFileSync(OUT, JSON.stringify({ ...table, rows: Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b))) }, null, 1) + "\n");
console.log(`→ ${OUT}`);
process.exit(unknown.length ? 1 : 0);
