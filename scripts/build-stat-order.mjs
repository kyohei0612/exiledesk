// アイテムの MOD の並び順 (2026-10-10 オーナー「MOD の並び順もゲーム内に合わせて」)。
// ゲーム (トレードサイトも) はプレ / サフィで分けず、説明文の表 (Data/StatDescriptions/stat_descriptions) の並びで MOD を並べる。
// その表の順番を stat id ごとに取り出す。出力: src/data/stat-order.json { stat id: 順番 } (エンジンの MOD が使う stat だけ)
// 12-17: 説明文の表はクライアント 1.0.0.1 (datamine-2026-12-11) の物を読み、使う stat に 1.0 の重ね (db-100・blood-mods-100・implicits-100) を足す
// (監査 pre100 #6「1.0 の stat 242 中 148 が無い」)。使い方: node scripts/build-stat-order.mjs [stat_descriptions.csd のパス]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeCsd, parseStatDescriptions } from "./parse-stat-descriptions.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSD = process.argv[2] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11/files/Data@StatDescriptions@stat_descriptions.csd";
const { descriptors } = parseStatDescriptions(decodeCsd(readFileSync(CSD)));
const order = new Map();
descriptors.forEach((d, i) => { for (const s of d.stats ?? []) if (!order.has(s)) order.set(s, i); });
// エンジンの MOD が使う stat だけ残す (小さくする)。0.5 の同梱 + 1.0 の重ね
const used = new Set();
const walk = (o) => {
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o.stats)) for (const s of o.stats) { const id = typeof s === "string" ? s : s?.id; if (id) used.add(id); }
  for (const v of Object.values(o)) if (v && typeof v === "object") walk(v);
};
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
walk(read("src/vendor/poe2htc/data/mods.json").mods);
for (const p of ["src/services/htc/db-100.json", "src/services/htc/implicits-100.json", "src/services/craft-stage/blood-mods-100.json"]) walk(read(p));
// 1.0 で名前が替わった stat (db-100 は poe2db の頁から前の名前のまま持つ)。並びは 1.0 の新しい名前の位置を使う
// (クライアント 1.0.0.1 の Mods: JewelStunThresholdfromEnergyShield ほかの Stat1)
const ALIAS = {
  "stun_threshold_+_from_%_maximum_energy_shield": "add_%_maximum_energy_shield_to_stun_threshold",
  "ailment_threshold_+_from_%_maximum_energy_shield": "add_%_maximum_energy_shield_to_ailment_threshold",
  // タリスマンの「近接アタックのトーテムの数」(12-18): 1.0 のクライアントの Mods (AbyssModAllMacesUlamanPrefixMaximumMeleeAttackTotems) は additional_melee_attacking_totems_allowed
  "melee_attack_skills_additional_totems_allowed": "additional_melee_attacking_totems_allowed",
};
for (const [o, n] of Object.entries(ALIAS)) if (!order.has(o) && order.has(n)) order.set(o, order.get(n));
const out = {};
for (const s of [...used].sort()) if (order.has(s)) out[s] = order.get(s);
const miss = [...used].filter((s) => !order.has(s));
writeFileSync(join(root, "src/data/stat-order.json"), JSON.stringify(out) + String.fromCharCode(10));
console.log(`stat-order: ${Object.keys(out).length} / ${used.size} (表の記述 ${descriptors.length})${miss.length ? ` 表に無い: ${miss.join(", ")}` : ""}`);
