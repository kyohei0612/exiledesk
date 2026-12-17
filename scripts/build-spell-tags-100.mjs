#!/usr/bin/env node
/**
 * build-spell-tags-100.mjs — E-11i の札 (MOD が品に足すタグで別の MOD が付かなくなる組) を、クライアント 1.0.0.1 の Mods から MOD の id ごとに作る (12-17)。
 *
 * 訳 (監査 pre100 #7): spell-tags.json (0.4 の RePoE の Mods、MOD の型ごと) は 1.0 の重ね (db-100) の MOD に当たらない。
 * db-100 の group は poe2db の頁から作った名前 (DB100_IncreaseSocketedGemLevel など) で、トラップ・スペル・火のスペルが同じ group に入るので、
 * 型でなく **MOD の id ごと** に持つ。読み方は build-spell-tags-from-client.mjs と同じ規則:
 *   adds    … その MOD の Tags のうち、どこかの MOD の SpawnWeight で (最初の正の重みより前に) 重み 0 で出る no_*_mods
 *   blocked … その MOD の SpawnWeight で最初の正の重みより前に重み 0 で出る no_*_mods
 * エンジンの MOD とクライアントの MOD は、段の名前 + stat の組 (+ 同じ物が 2 つ以上なら段のレベル) で結ぶ。
 * 同じ MOD の段どうしで札が違う・同じ名前の物で札が違う時は書かずに数を出す (E-06)。
 *
 * 入力: <datamine>/tables/English/{Mods,Tags,Stats}.json、src/vendor/poe2htc/data/mods.json、src/services/htc/db-100.json
 * 出力: src/services/htc/spell-tags-100.json (spell-tags.ts の applySpellTags100 が client-100.ts で db-100 を重ねた後に当てる)
 * Usage: node scripts/build-spell-tags-100.mjs [datamine のある所]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DM = (process.argv[2] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11").replace(/\\/g, "/").replace(/\/$/, "");
const tbl = (n) => JSON.parse(readFileSync(`${DM}/tables/English/${n}.json`, "utf8"));
const M = tbl("Mods"), T = tbl("Tags"), ST = tbl("Stats");
const tn = (i) => T[i]?.Id;
const sn = (i) => (i == null ? null : ST[i]?.Id);
// Domain 1 = アイテム、GenerationType 1 = プレフィックス・2 = サフィックス
const item = M.filter((m) => m.Domain === 1 && (m.GenerationType === 1 || m.GenerationType === 2));
const zeroBefore = (m) => {
  const out = [];
  const tags = m.SpawnWeight_Tags ?? [];
  for (let k = 0; k < tags.length; k++) {
    if ((m.SpawnWeight_Values ?? [])[k] > 0) break;
    const t = tn(tags[k]);
    if (t !== "default") out.push(t);
  }
  return out;
};
const blocking = new Set(item.flatMap(zeroBefore).filter((t) => /^no_.*_mods$/.test(t)));
const tagsOf = (m) => [(m.Tags ?? []).map(tn).filter((t) => blocking.has(t)).sort(), zeroBefore(m).filter((t) => blocking.has(t)).sort()];
const sig = (stats) => [...stats].filter(Boolean).sort().join("+");
const byKey = new Map();
for (const m of item) {
  const k = `${m.Name}|${sig([m.Stat1, m.Stat2, m.Stat3, m.Stat4].map(sn))}`;
  if (!byKey.has(k)) byKey.set(k, []);
  byKey.get(k).push(m);
}

const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const H = read("src/vendor/poe2htc/data/mods.json").mods;
const DB = read("src/services/htc/db-100.json").mods;
const dbIds = new Set(DB.map((m) => m.id));
const mods = {};
let mixed = 0, sameName = 0;
for (const m of [...H.filter((x) => !dbIds.has(x.id)), ...DB]) {
  const seen = new Set();
  for (const t of m.tiers ?? []) {
    const c = byKey.get(`${t.name}|${sig(t.stats ?? [])}`);
    if (!c) continue;
    const cc = c.length > 1 && c.some((x) => x.Level === t.ilvl) ? c.filter((x) => x.Level === t.ilvl) : c;
    const vs = new Set(cc.map((x) => JSON.stringify(tagsOf(x))));
    if (vs.size > 1) sameName++;
    for (const v of vs) seen.add(v);
  }
  const real = [...seen].filter((v) => v !== "[[],[]]");
  if (!real.length) continue;
  if (seen.size > 1) { mixed++; console.log(`段で札が違う (書かない): ${m.id}`); continue; }
  const [adds, blocked] = JSON.parse(real[0]);
  mods[m.id] = { ...(adds.length ? { adds } : {}), ...(blocked.length ? { blocked } : {}) };
}
const sorted = Object.fromEntries(Object.entries(mods).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(resolve(ROOT, "src/services/htc/spell-tags-100.json"), JSON.stringify({
  generated: "2026-12-17",
  source: `クライアント 1.0.0.1 の Mods (${DM.replace(/^.*\/(datamine-[^/]+)$/, "$1")}) を段の名前 + stat で MOD に結んだ物。scripts/build-spell-tags-100.mjs が作る (手で書かない)`,
  mods: sorted,
}, null, 1) + "\n");
console.log(`spell-tags-100: ${Object.keys(sorted).length} MOD (うち db-100 ${Object.keys(sorted).filter((id) => dbIds.has(id)).length})、段で違う ${mixed}、同じ名前で違う ${sameName}`);
