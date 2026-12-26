#!/usr/bin/env node
/**
 * build-htc-price-keys-from-client.mjs
 * --------------------------------------------------------------
 * クラフトエンジンが要求する**値段のキー**と、ゲーム内の**英語名**の対応表を作る (2026-09-22)。
 *
 * エンジン (`optimizer/cost.ts` の `currencyKey`) は `transmute_perfect` / `desecrate_ancient` /
 * `OmenofLight` のような自前のキーで値段を引く。相場は poe2scout から**英語名**で引く。
 * その間をつなぐ表がここ。
 *
 * **名前は手で書かない。**キーと「どのアイテムか」の対応だけ手で決めて、名前はクライアントの
 * `BaseItemTypes` から取る。1 つでも引けなければ落ちる (リーグでアイテム名が変わったら気づける)。
 * オーメンは規則があるので機械で作る: **id = 英語名から空白を抜いた物** (45 件で確認済み)。
 *
 * 英語名は相場の引き当て用、日本語名は画面用 (EN/JA は行が対応するので同じ index から取る)。
 * 出力: src/services/htc/price-keys.json
 * Usage: node scripts/build-htc-price-keys-from-client.mjs
 * --------------------------------------------------------------
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TABLES = resolve(ROOT, "data-cache/client-export/tables/English");
const TABLES_JA = resolve(ROOT, "data-cache/client-export/tables/Japanese");
const OUT = resolve(ROOT, "src/services/htc/price-keys.json");

const rows = async (name, dir = TABLES) => {
  const j = JSON.parse(await readFile(resolve(dir, `${name}.json`), "utf8"));
  return Array.isArray(j) ? j : j.rows || Object.values(j);
};

/**
 * エンジンのキー -> クライアントの `BaseItemTypes.Id`。
 * **Id で指す**のが肝心で、名前で指すとリーグで表記が変わった時に黙って外れる。
 */
const CURRENCY = {
  transmute: "Metadata/Items/Currency/CurrencyUpgradeToMagic",
  transmute_greater: "Metadata/Items/Currency/CurrencyUpgradeToMagic2",
  transmute_perfect: "Metadata/Items/Currency/CurrencyUpgradeToMagic3",
  augment: "Metadata/Items/Currency/CurrencyAddModToMagic",
  augment_greater: "Metadata/Items/Currency/CurrencyAddModToMagic2",
  augment_perfect: "Metadata/Items/Currency/CurrencyAddModToMagic3",
  regal: "Metadata/Items/Currency/CurrencyUpgradeMagicToRare",
  regal_greater: "Metadata/Items/Currency/CurrencyUpgradeMagicToRare2",
  regal_perfect: "Metadata/Items/Currency/CurrencyUpgradeMagicToRare3",
  exalt: "Metadata/Items/Currency/CurrencyAddModToRare",
  exalt_greater: "Metadata/Items/Currency/CurrencyAddModToRare2",
  exalt_perfect: "Metadata/Items/Currency/CurrencyAddModToRare3",
  chaos: "Metadata/Items/Currency/CurrencyRerollRare",
  chaos_greater: "Metadata/Items/Currency/CurrencyRerollRare2",
  chaos_perfect: "Metadata/Items/Currency/CurrencyRerollRare3",
  alchemy: "Metadata/Items/Currency/CurrencyUpgradeToRare",
  annul: "Metadata/Items/Currency/CurrencyRemoveMod",
  vaal: "Metadata/Items/Currency/CurrencyCorrupt",
  divine: "Metadata/Items/Currency/CurrencyModValues",
  // 2026-09-22: レアの MOD 1 個をランダムに固定する。エンジンの通貨ではないが
  // ([[tree-decide.ts]] / [[self-fracture.ts]] が自前で扱う)、値段は同じ表から引きたいのでここに置く
  fracture: "Metadata/Items/Currency/CurrencyFractureRare",
  // 2026-09-26: ソケットを 1 つ足す (アストリッドの創造性 / セールの凱旋を差す穴。オーナー「アストリッドやら追加しとこうか」)。
  // これもエンジンの通貨ではなく、ソケットに差す物の代 ([[sim-setup.ts]] の socketCost) で引く
  artificer: "Metadata/Items/Currency/CurrencyAddEquipmentSocket",
  // 2026-09-28 クラフトステージ (POE2Tube 要望 ⑧「アクト中に落ちるカレンシーの解説」)。キーは POE2Tube の contracts と同じ
  whetstone: "Metadata/Items/Currency/CurrencyWeaponQuality",
  scrap: "Metadata/Items/Currency/CurrencyArmourQuality",
  bauble: "Metadata/Items/Currency/CurrencyFlaskQuality",
  gemcutter: "Metadata/Items/Currency/CurrencyGemQuality",
  chance: "Metadata/Items/Currency/CurrencyUpgradeRandomly",
  wisdom: "Metadata/Items/Currency/CurrencyIdentification",
  transmute_shard: "Metadata/Items/Currency/CurrencyUpgradeToMagicShard",
  regal_shard: "Metadata/Items/Currency/CurrencyUpgradeMagicToRareShard",
  artificer_shard: "Metadata/Items/Currency/CurrencyAddEquipmentSocketShard",
  chance_shard: "Metadata/Items/Currency/CurrencyUpgradeRandomlyShard",
  jeweller_lesser: "Metadata/Items/Currency/CurrencyAddSkillGemSocket3",
  jeweller_greater: "Metadata/Items/Currency/CurrencyAddSkillGemSocket4",
  // 2026-09-29 オーナー「完全宝飾職人とかなくね?」: 完全 = サポート枠 5 (説明文「スキルジェムに5個のサポートジェムソケットをセットする」)
  jeweller_perfect: "Metadata/Items/Currency/CurrencyAddSkillGemSocket5",
  // 2026-09-29 オーナー「全部足して」: 今の相場に値段があるのにクラフトステージの棚に無かった物
  etcher: "Metadata/Items/Currency/CurrencyMagicQuality",
  vaal_infuser_jewellery: "Metadata/Items/Currency/CurrencyIncursionJewelleryQuality",
  vaal_infuser_armour: "Metadata/Items/Currency/CurrencyIncursionWeaponOrArmourQualityHigh",
  vaal_infuser_martial: "Metadata/Items/Currency/CurrencyIncursionMartialWeaponQuality",
  vaal_infuser_caster: "Metadata/Items/Currency/CurrencyIncursionCasterWeaponQuality",
  sacrifice_jewellery: "Metadata/Items/Currency/CurrencyIncursionMutateCorruptionEnchantJewellery",
  sacrifice_armour: "Metadata/Items/Currency/CurrencyIncursionMutateCorruptionEnchantArmour",
  sacrifice_weapon: "Metadata/Items/Currency/CurrencyIncursionMutateCorruptionEnchantWeapon",
  architect: "Metadata/Items/Currency/CurrencyIncursionDoubleCorrupt",
  cultivation: "Metadata/Items/Currency/CurrencyIncursionMutateUnique",
  siphoner: "Metadata/Items/Currency/CurrencyIncursionVaalIncubator",
  mirror: "Metadata/Items/Currency/CurrencyDuplicate",
  hinekora: "Metadata/Items/Currency/CurrencyHinekorasLock",
  extraction: "Metadata/Items/Currency/CurrencyIncursionExtractAllSocketablesCurrency",
  // 石板のコラプト (2026-12-25、E-18f、apply-tablet.ts)
  ancient_infuser: "Metadata/Items/Currency/CurrencyIncursionCorruptTablet",
  // 耐性のフラックス (2026-10-04 オーナー「カレンシーフルチェック」: 相場に値段があって棚に無かった物)
  flux_fire: "Metadata/Items/Currency/CurrencyArcaneFluxFire",
  flux_cold: "Metadata/Items/Currency/CurrencyArcaneFluxCold",
  flux_lightning: "Metadata/Items/Currency/CurrencyArcaneFluxLightning",
  flux_chaos: "Metadata/Items/Currency/CurrencyArcaneFluxChaos",
};

/**
 * 冒涜 (Desecration) が食う骨。エンジンは装備の種別ごとに骨を選ぶ (`pricesForBase`)。
 * 武器 = 顎の骨 / 防具 = 肋骨 / 装飾品 = 鎖骨。`_ancient` は「MOD レベル 40 以上」の上位版。
 */
const BONES = {
  jawbone: "Metadata/Items/Currency/AbyssalBenchTicketWeapon",
  jawbone_ancient: "Metadata/Items/Currency/AbyssalBenchTicketWeaponHigh",
  rib: "Metadata/Items/Currency/AbyssalBenchTicketArmour",
  rib_ancient: "Metadata/Items/Currency/AbyssalBenchTicketArmourHigh",
  collarbone: "Metadata/Items/Currency/AbyssalBenchTicketJewellery",
  collarbone_ancient: "Metadata/Items/Currency/AbyssalBenchTicketJewelleryHigh",
  // 噛み切られた骨: アイテムレベル 64 以下にだけ使える (AbyssBenchTicketTypes.MaximumItemLevel、2026-09-29)
  jawbone_gnawed: "Metadata/Items/Currency/AbyssalBenchTicketWeaponLow",
  rib_gnawed: "Metadata/Items/Currency/AbyssalBenchTicketArmourLow",
  collarbone_gnawed: "Metadata/Items/Currency/AbyssalBenchTicketJewelleryLow",
  // 変質した鎖骨: 冒涜に「異界の MOD」も混ざる (2026-09-27)。装飾品だけ
  collarbone_altered: "Metadata/Items/Currency/AbyssalBenchTicketBreach",
  // 保存された頭蓋骨: ジュエルだけ (2026-10-11)。噛み切られた・古代の頭蓋骨はクライアントに無い
  cranium: "Metadata/Items/Currency/AbyssalBenchTicketJewel",
  // 保存された背骨: レアのウェイストーンだけ (1.0、2026-12-26 ジン、E-63)
  vertebrae: "Metadata/Items/Currency/AbyssalBenchTicketWaystone",
};

/**
 * カタリスト (指輪 / 首飾りの品質)。キーは `catalyst_<タグ>` で、タグは
 * `src/services/htc/catalysts.json` (これもクライアント由来) から引く。
 *
 * **BaseItemTypes の Id とタグを直に結べない**ので (Id は `...QualityDefences` 複数形、タグは
 * `defences` だが `...QualityDefence` の物もある)、英語名で突き合わせる。どちらもクライアントから
 * 出ているので、手で名前を書いていることにはならない。宝石用の `CurrencyJewelQuality*` は別物なので
 * 拾わない (指輪には使えない)。
 */
const catalystKeys = (B, catalysts) => {
  const byName = new Map(catalysts.map((c) => [c.en, c.tag]));
  const out = {};
  const unmatched = [];
  for (const r of B) {
    if (!/^Metadata\/Items\/Currency\/CurrencyJewelleryQuality/.test(String(r.Id || ""))) continue;
    const tag = byName.get(r.Name);
    if (!tag) { unmatched.push(r.Name); continue; }
    out[`catalyst_${tag}`] = r.Id;
  }
  return { out, unmatched };
};

/**
 * ジュエル用の触媒 (精錬された…のカタリスト、`CurrencyJewelQuality*`。説明文「on a jewel」)。キーは `jcatalyst_<タグ>`。
 * タグは「Refined 」を外した名前で指輪用の触媒と突き合わせる (2026-10-13 総点検: 普通の触媒はジュエルに使えない、poe2db の jewel_catalyst)
 */
const jewelCatalystKeys = (B, catalysts) => {
  const byName = new Map(catalysts.map((c) => [c.en, c.tag]));
  const out = {};
  const unmatched = [];
  for (const r of B) {
    if (!/^Metadata\/Items\/Currency\/CurrencyJewelQuality/.test(String(r.Id || "")) || !r.Name) continue;
    const tag = byName.get(String(r.Name).replace(/^Refined /, ""));
    if (!tag) { unmatched.push(r.Name); continue; }
    out[`jcatalyst_${tag}`] = r.Id;
  }
  return { out, unmatched };
};

/** 最大品質を上げるエッセンス。指輪 / アミュレット専用 */
const EXTRA = {
  "essence:breach": "Metadata/Items/Currency/CurrencyCorruptedEssenceBreach",
};

const main = async () => {
  // EN / JA は行が対応する (同じ index)。公式の日本語名はここから取る
  const [B, BJa] = await Promise.all([rows("BaseItemTypes"), rows("BaseItemTypes", TABLES_JA)]);
  if (B.length !== BJa.length) {
    console.log(`NG: EN ${B.length} 行 / JA ${BJa.length} 行で行数が合わない (書き出し直しが要る)`);
    process.exit(1);
  }
  const byId = new Map(B.map((r, i) => [r.Id, { ...r, NameJa: BJa[i]?.Name ?? null }]));

  const missing = [];
  const resolveAll = (table) => {
    const out = {};
    for (const [key, id] of Object.entries(table)) {
      const row = byId.get(id);
      if (!row?.Name) {
        missing.push(`${key} -> ${id}`);
        continue;
      }
      out[key] = { en: row.Name, ja: row.NameJa ?? row.Name };
    }
    return out;
  };

  const catalystsJson = JSON.parse(await readFile(resolve(ROOT, "src/services/htc/catalysts.json"), "utf8"));
  const { out: CATALYSTS, unmatched } = catalystKeys(B, catalystsJson.catalysts);
  if (unmatched.length) {
    console.log(`NG: カタリスト ${unmatched.length} 件がタグに結べない (catalysts.json を作り直す)`);
    for (const u of unmatched) console.log(`   ${u}`);
    process.exit(1);
  }
  const { out: JEWEL_CATALYSTS, unmatched: jUnmatched } = jewelCatalystKeys(B, catalystsJson.catalysts);
  if (jUnmatched.length) {
    console.log(`NG: ジュエルのカタリスト ${jUnmatched.length} 件がタグに結べない`);
    for (const u of jUnmatched) console.log(`   ${u}`);
    process.exit(1);
  }
  const currency = resolveAll({ ...CURRENCY, ...EXTRA, ...CATALYSTS, ...JEWEL_CATALYSTS });
  const bones = resolveAll(BONES);

  // オーメンは規則で作る: id = 英語名から空白を抜いた物
  const omens = {};
  for (let i = 0; i < B.length; i++) {
    const r = B[i];
    if (!r.Name || !/^Omen of /.test(r.Name)) continue;
    omens[r.Name.replace(/\s+/g, "")] = { en: r.Name, ja: BJa[i]?.Name ?? r.Name };
    continue;
  }

  if (missing.length) {
    console.log(`NG: クライアントで引けなかったアイテム ${missing.length} 件`);
    for (const m of missing) console.log(`   ${m}`);
    process.exit(1);
  }

  const payload = {
    generated: new Date().toISOString().slice(0, 10),
    source: "GGG クライアント BaseItemTypes (data-cache/client-export)。キーは poe2htc の optimizer/cost.ts",
    currency,
    bones,
    omens,
  };
  await writeFile(OUT, JSON.stringify(payload, null, 1) + "\n", "utf8");
  console.log(`通貨 ${Object.keys(currency).length} (うちカタリスト ${Object.keys(CATALYSTS).length}) / 骨 ${Object.keys(bones).length} / オーメン ${Object.keys(omens).length}`);
  console.log(`-> ${OUT}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
