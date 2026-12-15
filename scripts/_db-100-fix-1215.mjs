#!/usr/bin/env node
/**
 * _db-100-fix-1215.mjs — poe2db の控えの累積のずれ (12-15 解析君の紙 poe2dbaudit1215-findings.md の (b)) のうち、エミュのデータが本当にずれていた物を
 * 1.0 の重ね (src/services/htc/db-100.json) で直す (2026-12-15、ジン)。値はクライアント 1.0.0.1 の MOD の表 (<DM>/mods100/mods.en.json) から引く。
 * どれも poe2db us・jp 12-15 の部位の頁とクライアントが一致し、エミュだけ違った物 (照らしは docs/org/emulator/notes/2026-12-15-poe2db-diff.md の 5)。
 *   ① フォーカスの「スペルダメージが #% 上昇する (more)」Lv25・40・55 が 10 倍 (160–170 など → 16–17・18–19・20–21。build-db-100.mjs の倍率の当て推量 KS の 10)
 *   ② ベルトの「フラスコは毎秒 # チャージを獲得する」: stat が毎分なのに毎秒の値 0.3–0.35 のまま → 毎分の生の値 18–21 など (画面は 60 で割る)
 *   ③ 胴のソウルコア Medved の「最大ライフ / マナ / スピリットが #% 増加する」1–20 → 1–15 (胴 8 部位 × 3)
 *   ④ 完璧なブリーチのエッセンス「品質の最大値 +20%」(指輪・アミュレット) の段のレベル 1 → 72 (品の要求レベルだけに効く)
 *   ⑤ アビスのジュエルの冒涜「毒付与確率 + 毒の強度」をジュエル 4 部位の冒涜の置き場から外す (クライアント 1.0 で重み 0、poe2db の頁に無い。出血は前から外してある)
 *   ⑥ MOD のタグ 45 件 (冒涜の低ライフのアタック・インヴォケーションの more・完璧なエッセンスの命中 + クリティカル / ワード無しのアタックスピード・スペルの more の普通とエッセンス・トラップのレベル)
 *   ⑦ 矢筒の完璧なヒステリーのエッセンス 43–50 → 36–40
 * 何度回しても同じ。build-db-100.mjs で作り直した時は回し直す。--dry で数だけ
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/_db-100-fix-1215.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const DRY = process.argv.includes("--dry");
const DB_PATH = resolve(ROOT, "src/services/htc/db-100.json");
const db = JSON.parse(readFileSync(DB_PATH, "utf8"));
const cm = JSON.parse(readFileSync(`${DM}/mods100/mods.en.json`, "utf8"));
process.env.CLIENT100 = "1";
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync(); // 今の画面と同じ MOD (db-100 を当てた後)

const log = [];
const byId = new Map(db.mods.map((m, i) => [m.id, i]));
/** db-100 の MOD を返す (無ければ今の MOD を写して足す) */
const own = (id) => {
  if (byId.has(id)) return db.mods[byId.get(id)];
  const cur = data.mods.get(id);
  if (!cur) throw new Error(`MOD が無い: ${id}`);
  const m = JSON.parse(JSON.stringify(cur));
  byId.set(id, db.mods.push(m) - 1);
  return m;
};
/** クライアントの MOD (名前の頭が prefix) を required_level → 1 つ目の stat の [min, max] に */
const clientByLevel = (re) => {
  const out = new Map();
  for (const [k, v] of Object.entries(cm)) if (re.test(k) && v.domain === "item") out.set(v.required_level, [v.stats[0].min, v.stats[0].max]);
  return out;
};
const setRanges = (id, pick) => {
  const m = own(id);
  for (const t of m.tiers) {
    const r = pick(t);
    if (!r) continue;
    if (JSON.stringify(t.ranges) !== JSON.stringify([r])) { log.push(`${id} ${t.name} Lv${t.ilvl}: ${JSON.stringify(t.ranges)} → ${JSON.stringify([r])}`); t.ranges = [r]; }
  }
};

// ① フォーカスの more スペル
const focus = clientByLevel(/^MoreSpellDamageOnFocus\d+$/);
setRanges("Foci/WeaponSpellDamage", (t) => focus.get(t.ilvl));
// ② ベルトのフラスコのチャージ (毎分の生の値)
const belt = clientByLevel(/^BeltFlaskChargeGeneration\d+$/);
setRanges("Belts/DB100_FlaskChargeGeneration_prefix", (t) => belt.get(t.ilvl));
// ③ Medved (胴のソウルコア)
for (const [kind, ck] of [["Life", "SoulInfluenceIncreasedLifePercent"], ["Mana", "SoulInfluenceIncreasedManaPercent"], ["Spirit", "SoulInfluenceIncreasedSpiritPercent"]]) {
  const s = cm[ck].stats[0];
  for (const id of data.mods.keys()) if (id.endsWith(`/Rune_soul_Maximum${kind}IncreasePercent`) && id.startsWith("Body_Armours")) {
    setRanges(id, () => [s.min, s.max]);
    const m = own(id);
    if (/\(1-20\)/.test(m.text ?? "")) m.text = m.text.replace("(1-20)", `(${s.min}-${s.max})`);
  }
}
// ④ 完璧なブリーチのエッセンスの段のレベル
const breachLv = cm.EssenceBreach.required_level;
for (const id of ["Rings/PerfectEssence_LocalMaximumQuality", "Amulets/PerfectEssence_LocalMaximumQuality"]) {
  const m = own(id);
  for (const t of m.tiers) if (t.ilvl !== breachLv) { log.push(`${id} ${t.name}: Lv${t.ilvl} → Lv${breachLv}`); t.ilvl = breachLv; }
}
// ⑤ アビスのジュエルの毒 (クライアントの重みが全部 0 の時だけ)
if (cm.AbyssModJewelPrefixPoisonChanceAndMagnitude.spawn_weights.every((w) => w.weight === 0)) {
  for (const cls of ["Jewels_str", "Jewels_dex", "Jewels_int", "Jewels_diamond"]) {
    const id = `${cls}/AbyssModJewelPrefixPoisonChanceAndMagnitude`;
    const g = ((db.pools[cls] ??= {}).desecrated ??= { add: { prefixes: [], suffixes: [] }, remove: [] });
    if (!g.remove.includes(id)) { g.remove.push(id); log.push(`置き場 ${cls} desecrated から外す: ${id}`); }
  }
}
// ⑥ MOD のタグ 45 件 (10 系統、1.0 の前のまま)。poe2db us 12-15 の頁とクライアントの implicit_tags (unveiled_mod は冒涜の印なので入れない) が一致する物
const TAGS = [
  [/^(Amulets|Rings)\/Desecrated_AttackDamage$|^Body_Armours_ring_str_dex_int\/AttackDamage$/, ["attack", "damage", "ulaman_mod"], "AbyssModRingAmuletUlamanPrefixAttackDamageWhileLowLife"],
  [/^(Foci\/Desecrated_WeaponCasterDamagePrefix|Wands(_\w+)?\/Desecrated_WeaponCasterDamagePrefix_2)$/, ["kurgal_mod"], "AbyssModWandKurgalPrefixInvocatedMoreSpellDamage"],
  [/\/PerfectEssence_IncreasedAccuracy$/, [], "AlloyAccuracyCritChanceHybrid1"],
  [/^(Foci|Staves(_\w+)?|Wands(_\w+)?)\/Essence_WeaponCasterDamagePrefix$/, [], "MoreSpellDamageOnWeapon1"],
  [/^Gloves_\w+\/PerfectEssence_IncreasedAttackSpeed$/, ["attack", "speed"], "AlloyAttackSpeedIfMissingWardRecently1"],
  [/^(Foci|Staves|Wands)\/WeaponSpellDamage$/, [], "MoreSpellDamageOnFocus1"],
  [/^(Staves|Wands)\/WeaponSpellDamageAndMana$/, [], "MoreSpellDamageAndManaOnWeapon1"],
  [/^Traps\/GlobalIncreaseMeleeSkillGemLevelWeapon$/, [], "GlobalTrapSkillGemLevelWeapon1"],
];
// 置き換えるのは札に出すタグ (TAG_STYLE) と陣営だけ、内部のタグ (ring など) は残す = poe2db-tag-fixes.ts と同じ決め方。tags と displayTags の両方
const { TAG_STYLE } = await bundleEntry("src/services/mods/tag-ja.ts");
const isFaction = (t) => /^(ulaman|amanamu|kurgal)_mod$/.test(t);
const replaceable = (t) => !!TAG_STYLE[t] || isFaction(t);
const keep = (xs) => (xs ?? []).filter((t) => !replaceable(t));
const same = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());
for (const [re, want, ck] of TAGS) {
  const client = (cm[ck]?.implicit_tags ?? []).filter((t) => t !== "unveiled_mod");
  if (!same(client, want)) throw new Error(`クライアントのタグが違う: ${ck} ${client}`);
  for (const id of [...data.mods.keys()].filter((i) => re.test(i))) {
    const m = own(id);
    const tags = [...new Set([...keep(m.tags), ...want])];
    const disp = m.displayTags ? [...new Set([...keep(m.displayTags), ...want.filter((t) => !isFaction(t))])] : undefined;
    if (!same(m.tags, tags) || (disp && !same(m.displayTags, disp))) {
      log.push(`タグ ${id}: ${(m.tags ?? []).join(",") || "無し"} / 札 ${(m.displayTags ?? []).join(",") || "無し"} → ${tags.join(",") || "無し"} / 札 ${(disp ?? []).join(",") || "無し"}`);
      m.tags = tags;
      if (disp) m.displayTags = disp;
    }
  }
}
// ⑦ 矢筒のヒステリーのエッセンス 43–50 → 36–40 (クライアントの EssenceMods で矢筒 → DamageWithBows5、poe2db us・jp の頁も Code DamageWithBows5 Lv60、説明の重ね表 currency-hover-100 も 36–40)
const bows5 = cm.DamageWithBows5.stats[0];
setRanges("Quivers/PerfectEssence_DamageWithWeaponTypeSkill", (t) => (/Hysteria/.test(t.name) ? [bows5.min, bows5.max] : null));
db.fixes1215 = { source: "scripts/_db-100-fix-1215.mjs (poe2db us・jp 12-15 とクライアント 1.0.0.1 が一致、エミュだけ違った物)", count: log.length || db.fixes1215?.count || 0 };
console.log(`直し ${log.length}${DRY ? " (--dry、書かない)" : ""}`);
for (const l of log) console.log("  " + l);
if (!DRY && log.length) writeFileSync(DB_PATH, JSON.stringify(db) + "\n"); // db-100.json は build-db-100.mjs と同じ 1 行の形
