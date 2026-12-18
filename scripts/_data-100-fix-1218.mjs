#!/usr/bin/env node
/**
 * _data-100-fix-1218.mjs — poe2db 12-18 の毎朝の照らし (紙 docs/org/emulator/notes/2026-12-18-poe2db-diff.md の 13〜15 行) でジン部長へ回った 3 件を、
 * 1.0 のクライアント 12-18 の書き出し (<DM>/client-export-mods・client-export-essences) で確かめて直す (2026-12-18、ジン)。
 * どれもクライアント 12-11 (1.0.0.1) から 12-18 の間に替わった物で、poe2db us 12-18 の頁とクライアント 12-18 が一致し、エミュだけ前のままだった。
 *   ① アミュレットのブラッド MOD「of Blood」ConquerorsAmuletOpeningStrikeLeech1: permyriad 100 → 3000 (1% → 30%)。blood-mods-100.json の ranges
 *      (build-blood-mods-100.mjs で作り直すと日本語の文が当たらなくなる = 文の型をクライアント 12-11 の値で引くため。作り直した時はこの台本を回し直す)
 *   ② 片手剣・両手剣の冒涜「of Ulaman」ReadyStanceMovementPenalty: 14〜22 / 20〜30 → -22〜-14 / -30〜-20。文を reduced に
 *      (クライアントの文の定義は #|-1 で reduced・negate。値は負のまま持つ = 他の reduced の行 LocalAttributeRequirements と同じ形)
 *   ③ トラップ (Traps) に、クライアント 12-18 の EssenceMods でトラップ (TrapTool) が入る部類 (Weapons・AllWeapons・RangedMartialWeapon) の
 *      エッセンス 8 行が無かった → 足す: 戦闘・探求 (各 3 段)、完璧な迅速、合金 5 種 (保護・プリズム・王権・天体・超越)。
 *      中身は弩 (Crossbows) の同じ行の写し (poe2db us 12-18 のトラップの頁の値と同じ)。置き場 (rows.Traps.pools.essence) とエッセンスの鍵 (essenceKeys) も。
 * 何度回しても同じ。build-db-100.mjs で作り直した時は回し直す。--dry で数だけ
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-18 node scripts/_data-100-fix-1218.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-18";
const DRY = process.argv.includes("--dry");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const DB_PATH = resolve(ROOT, "src/services/htc/db-100.json");
const BLOOD_PATH = resolve(ROOT, "src/services/craft-stage/blood-mods-100.json");
const db = J(DB_PATH);
const blood = J(BLOOD_PATH);
const MD = `${DM}/client-export-mods/tables/English`;
const cMods = J(`${MD}/Mods.json`), cStats = J(`${MD}/Stats.json`);
const cById = new Map(cMods.map((m) => [m.Id, m]));
/** クライアント 12-18 の MOD の 1 つ目の stat の値 [min, max] */
const stat1 = (id) => {
  const m = cById.get(id);
  if (!m) throw new Error(`クライアント 12-18 に MOD が無い: ${id}`);
  return { stat: cStats[m.Stat1]?.Id, range: m.Stat1Value };
};
const log = [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ① ブラッド MOD の Opening Blows Leech (permyriad を % に)
{
  const { stat, range } = stat1("ConquerorsAmuletOpeningStrikeLeech1");
  const m = blood.mods.find((x) => x.id === "ConquerorsAmuletOpeningStrikeLeech1");
  if (!m || m.stats[0] !== stat) throw new Error("ブラッド MOD の stat が違う");
  const r = [[range[0] / 100, range[1] / 100]];
  if (!same(m.ranges, r)) { log.push(`ブラッド ${m.id}: ${JSON.stringify(m.ranges)} → ${JSON.stringify(r)}`); m.ranges = r; }
}

// ② 冒涜の ReadyStanceMovementPenalty (向きが reduced に)
const READY = { "OneHand_Swords": "AbyssMod1HSwordUlamanSuffixReadyStanceMovementPenaltyReduction", "TwoHand_Swords": "AbyssMod2HSwordUlamanSuffixReadyStanceMovementPenaltyReduction" };
for (const [cls, cid] of Object.entries(READY)) {
  const { stat, range } = stat1(cid);
  const m = db.mods.find((x) => x.id === `${cls}/DB100_ReadyStanceMovementPenalty_suffix_des`);
  if (!m || m.tiers.length !== 1 || m.tiers[0].stats[0] !== stat) throw new Error(`冒涜の行が無い / 形が違う: ${cls}`);
  const want = { text: "#% reduced Movement Speed Penalty while Readied", textJa: "移動中にレディスタンス状態で使用することによる移動スピードペナルティが#%減少する" };
  for (const k of ["text", "textJa"]) if (m[k] !== want[k]) { log.push(`${m.id} ${k}: ${m[k]} → ${want[k]}`); m[k] = want[k]; }
  const r = [[range[0], range[1]]];
  if (!same(m.tiers[0].ranges, r)) { log.push(`${m.id}: ${JSON.stringify(m.tiers[0].ranges)} → ${JSON.stringify(r)}`); m.tiers[0].ranges = r; }
}

// ③ トラップのエッセンス 8 行 (弩の行の写し)。クライアントでトラップに効くかを先に確かめる
const ED = `${DM}/client-export-essences/tables/English`;
const EM = J(`${ED}/EssenceMods.json`), ECat = J(`${ED}/EssenceTargetItemCategories.json`), IC = J(`${ED}/ItemClasses.json`);
const Ess = J(`${ED}/Essences.json`), EB = J(`${ED}/BaseItemTypes.json`);
const trapCats = new Set(ECat.map((c, i) => ((c.ItemClasses ?? []).some((k) => IC[k]?.Id === "TrapTool") ? i : -1)).filter((i) => i >= 0));
const onTrap = new Set(EM.filter((e) => trapCats.has(e.TargetItemCategory)).map((e) => EB[Ess[e.Essence].BaseItemType].Name));
const TRAP_ESS = [
  ["Essence_IncreasedAccuracy", "prefixes", ["Lesser Essence of Battle", "Essence of Battle", "Greater Essence of Battle"]],
  ["Essence_CriticalStrikeChanceIncrease", "suffixes", ["Lesser Essence of Seeking", "Essence of Seeking", "Greater Essence of Seeking"]],
  ["PerfectEssence_Onslaught", "suffixes", ["Perfect Essence of Haste"]],
  ["PerfectEssence_BaseRunicWard", "suffixes", ["Protective Alloy"]],
  ["PerfectEssence_AilmentEffect", "suffixes", ["Prismatic Alloy"]],
  ["PerfectEssence_SoulCore", "suffixes", ["Sovereign Alloy"]],
  ["PerfectEssence_IncreasedAccuracy", "prefixes", ["Celestial Alloy"]],
  ["PerfectEssence_Strength", "suffixes", ["Transcendent Alloy"]],
];
process.env.CLIENT100 = "1";
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();
const keysSrc = J(resolve(ROOT, "src/services/htc/essence-keys.json")).keys; // 弩の鍵はここにある (essence-key-table.ts の元)
const trapPool = db.rows.Traps.pools.essence;
for (const [field, side, names] of TRAP_ESS) {
  for (const n of names) if (!onTrap.has(n)) throw new Error(`クライアント 12-18 でトラップに効かない: ${n}`);
  const src = data.mods.get(`Crossbows/${field}`);
  if (!src || !same(src.tiers.map((t) => t.name), names)) throw new Error(`弩の行が無い / 段が違う: ${field}`);
  const id = `Traps/${field}`;
  const copy = { ...JSON.parse(JSON.stringify(src)), id, db100: true };
  const at = db.mods.findIndex((x) => x.id === id);
  if (at < 0) { db.mods.push(copy); log.push(`トラップに足す: ${id} (${names.join("・")})`); }
  else if (!same(db.mods[at], copy)) { db.mods[at] = copy; log.push(`トラップの行を写し直す: ${id}`); }
  if (!trapPool[side].includes(id)) trapPool[side].push(id);
  for (const [k, v] of Object.entries(keysSrc)) {
    if (!k.endsWith(`:Crossbows/${field}`)) continue;
    const tk = k.replace(":Crossbows/", ":Traps/");
    if (!same(db.essenceKeys[tk], v)) db.essenceKeys[tk] = v;
  }
}

db.fixes1218 = { source: "scripts/_data-100-fix-1218.mjs (poe2db us 12-18 とクライアント 12-18 が一致、エミュだけ前のまま)", count: log.length || db.fixes1218?.count || 0 };
console.log(log.length ? log.join("\n") : "直す物 無し");
if (!DRY && log.length) {
  writeFileSync(DB_PATH, JSON.stringify(db) + "\n"); // db-100.json は build-db-100.mjs と同じ 1 行の形
  // blood-mods-100.json は 1 MOD 1 行の形 (build-blood-mods-100.mjs) なので、その行だけ差し替える
  const raw = readFileSync(BLOOD_PATH, "utf8").split("\n").map((line) => {
    const m = blood.mods.find((x) => line.startsWith(`  {"id":${JSON.stringify(x.id)},`));
    return m ? `  ${JSON.stringify(m)}${line.endsWith(",") ? "," : ""}` : line;
  }).join("\n");
  JSON.parse(raw);
  writeFileSync(BLOOD_PATH, raw);
}
