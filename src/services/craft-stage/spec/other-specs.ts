/**
 * 品質のカレンシー・カタリスト・ルーン (とアーティフィサー) を説明文の分解で書いた物 (2026-10-16、ADR-004 の 4 段目)
 *
 * 説明文はクライアントの currency-hover-*.json の写し (tests/currency-spec-other.test.ts が同じか確かめる)。
 *   - 品質: 「Improves the quality of a martial weapon / an armour / a flask / a Skill Gem / a wand, staff or sceptre」。
 *     上限は用語集 Quality「up to a default maximum of 20%」。1 回で上がる量は説明文に無い (2026-10-06・10-07 オーナーがゲームで確認)
 *   - カタリスト: 「Adds quality that enhances … modifiers on a ring or amulet / on a jewel」「Replaces other quality types」
 *   - アーティフィサー: 「Adds an Augment Socket to a Martial Weapon, wand, staff or Armour」
 *   - ルーン: はめ方は説明文から作った表 (augment-rules.json、2026-10-03) が元から正なので、その表に通す今の関数を部品にした
 */
import { QUALITY_MAX, QUALITY_STEP, QUALITY_STEP_ITEM_ROLLS, QUALITY_TARGET } from "../apply-act";
import { CATALYSTS } from "../../htc/quality";
import type { CurrencySpec, Source, Words } from "./types";
import { FLUX } from "../apply-flux";

const QUALITY_SOURCE: Source = {
  client: "currency-hover の説明文、用語集 Quality (既定の上限 20%)",
  owner: "1 回で上がる量: 装備は 1 か 2 の等分 (2026-10-17「1〜2 の完全ランダム」、engine.md E-70)・フラスコ 1・ジェム 5 (2026-10-06 ゲームで確認)",
};
interface QualityDef { stageKey: string; hover: string; text: { en: string[]; ja: string[] }; steps: number[] }
const QUALITY_DEFS: readonly QualityDef[] = [
  { stageKey: "whetstone", hover: "blacksmithswhetstone", text: { en: ["Improves the [Quality|quality] of a [MartialWeapon|martial weapon]"], ja: ["[MartialWeapon|マーシャル武器]の[Quality|品質]を向上させる。"] }, steps: [...QUALITY_STEP_ITEM_ROLLS] },
  { stageKey: "scrap", hover: "armourersscrap", text: { en: ["Improves the [Quality|quality] of an armour"], ja: ["防具の[Quality|品質]を向上させる。"] }, steps: [...QUALITY_STEP_ITEM_ROLLS] },
  { stageKey: "bauble", hover: "glassblowersbauble", text: { en: ["Improves the [Quality|quality] of a [Flask|flask]"], ja: ["[Flask|フラスコ]の[Quality|品質]を向上させる。"] }, steps: [QUALITY_STEP.item] },
  { stageKey: "gemcutter", hover: "gemcuttersprism", text: { en: ["Improves the [Quality|quality] of a Skill Gem"], ja: ["スキルジェムの[Quality|品質]を向上させる。"] }, steps: [QUALITY_STEP.gem] },
  { stageKey: "etcher", hover: "arcanistsetcher", text: { en: ["Improves the [Quality|quality] of a wand, staff or sceptre"], ja: ["ワンド、スタッフまたはセプターの[Quality|品質]を向上させる。"] }, steps: [...QUALITY_STEP_ITEM_ROLLS] },
];
/** 品質のカレンシー。部位のまとまりと打てない時の一言は QUALITY_TARGET (説明文の言葉) から */
export const QUALITY_SPECS: readonly CurrencySpec[] = QUALITY_DEFS.map((d) => {
  const t = QUALITY_TARGET[d.stageKey]!;
  return {
    key: d.hover,
    stageKey: d.stageKey,
    kind: "quality",
    text: d.text,
    target: { groups: [t.group], groupsReason: { ja: `${t.ja}にだけ使える`, en: `${t.en} only` } },
    actions: [{ quality: { steps: d.steps, max: QUALITY_MAX } }],
    limits: [{ kind: "qualityBelow", max: QUALITY_MAX }],
    modless: true,
    source: QUALITY_SOURCE,
  };
});

/** カタリストの「Adds quality that enhances ◯◯ modifiers」の ◯◯ (クライアントの説明文のまま。タグは catalysts.json) */
const CATALYST_WORDS: Readonly<Record<string, Words>> = {
  life: { en: "Life", ja: "ライフ" },
  mana: { en: "Mana", ja: "マナ" },
  defences: { en: "[Armour], [Evasion] and [EnergyShield|Energy Shield]", ja: "[Armour|アーマー]、[Evasion|回避力]および[EnergyShield|エナジーシールド]" },
  physical: { en: "[Physical]", ja: "[Physical|物理]" },
  fire: { en: "[Fire]", ja: "[Fire|火]" },
  cold: { en: "[Cold]", ja: "[Cold|冷気]" },
  lightning: { en: "[Lightning]", ja: "[Lightning|雷]" },
  chaos: { en: "[Chaos]", ja: "[Chaos|混沌]" },
  attack: { en: "[Attack]", ja: "[Attack|アタック]" },
  caster: { en: "[Spell|Caster]", ja: "[Spell|キャスター]" },
  speed: { en: "Speed", ja: "スピード" },
  attribute: { en: "[Attributes|Attribute]", ja: "[Attributes|能力値]" },
  minion: { en: "[Minion]", ja: "[Minion|ミニオン]" },
};
const CATALYST_SOURCE: Source = {
  client: "currency-hover の説明文 (指輪またはアミュレット / ジュエル、他の品質の種類を置き換える)",
  owner: "手で打つと 1 個で +1% か +2% (等分、2026-10-17 オーナー「1% から 2% の完全ランダムで手動で」)、手順の再生は 1 手 1 個 +1%",
  coe: "種類が変わると品質は 0 から (package_poe2.js Item.addQuality、2026-10-16)",
};
const squash = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** カタリスト (指輪・アミュレット) と精製されたカタリスト (ジュエル)。手順の鍵は catalyst_<タグ> / jcatalyst_<タグ> */
export const CATALYST_SPECS: readonly CurrencySpec[] = CATALYSTS.flatMap((c) => { // E-71
  const w = CATALYST_WORDS[c.tag];
  if (!w) return [];
  const one = (refined: boolean): CurrencySpec => ({
    key: `${refined ? "refined" : ""}${squash(c.en)}`,
    stageKey: `${refined ? "jcatalyst" : "catalyst"}_${c.tag}`,
    kind: "catalyst",
    text: {
      en: [`Adds [Quality|quality] that enhances ${w.en} modifiers on ${refined ? "a jewel" : "a ring or amulet"}`, "Replaces other quality types"],
      ja: [`${w.ja}モッドを強化する[Quality|品質]を${refined ? "ジュエル" : "指輪またはアミュレット"}に追加する。`, "他の品質タイプを置き換える。"],
    },
    target: refined
      ? { groups: ["jewel"], groupsReason: { ja: "精製されたカタリストはジュエルだけ", en: "Refined Catalysts: Jewels only" } }
      : { groups: ["ringAmulet"], orImplicitCatalyst: true, groupsReason: { ja: "カタリストは指輪・アミュレットだけ (ジュエルは精製されたカタリスト)", en: "Catalysts: Rings and Amulets only (Jewels use Refined Catalysts)" } },
    actions: [{ catalyst: true }],
    limits: [{ kind: "qualityBelow", max: "catalyst" }],
    source: CATALYST_SOURCE,
  });
  return [one(false), one(true)];
});
export const CATALYST_SPEC_BY_KEY: ReadonlyMap<string, CurrencySpec> = new Map(CATALYST_SPECS.map((s) => [s.stageKey, s]));

/** アーティフィサー。セプターは説明文に無い (今の関数は武器・防具の全部に使える = docs/archive/2026-10-16-adr-004-orbs-diff.md) */
export const ARTIFICER_SPEC: CurrencySpec = { // E-76
  key: "artificersorb",
  stageKey: "artificer",
  kind: "artificer",
  text: {
    en: ["Adds an [Augment] Socket to a [MartialWeapon|Martial Weapon], wand, staff or Armour"],
    ja: ["[MartialWeapon|マーシャル武器]、ワンド、スタッフまたは防具に[Augment|オーグメント]ソケットを1個追加する"],
  },
  target: { groups: ["martial", "wandStaff", "armour"], groupsReason: { ja: "マーシャル武器・ワンド・スタッフ・防具にだけ使える", en: "Martial Weapons, Wands, Staves and Armour only" } },
  actions: [{ addSocket: true }],
  limits: [{ kind: "socketsBelowCap" }],
  source: { client: "currency-hover の説明文", community: "上限はベースごと (PoB の socketLimit − 2)" },
};

/**
 * ルーン・ソウルコア・アイドル (はめる手)。部位・はめられる数・置き換え・コラプトや聖別の後でもはめられるかは、
 * 説明文から作った augment-rules.json と SoulCores の表で決まる (stage-runes.ts の applyRune)。用語集 Augment の文が根拠
 */
export const RUNE_SPEC: CurrencySpec = { // E-77
  key: "keyword:Augment",
  stageKey: "rune:",
  kind: "rune",
  text: {
    en: ["Augments are items which can be placed into Augment sockets, usually on [Equipment] items. Once socketed, they can be replaced by other Augments, but cannot be removed by normal means."],
    ja: ["オーグメントはオーグメントソケットにはめることができるアイテムである。オーグメントソケットは通常[Equipment|装備品]が持つ。一度ソケットしてしまうと、他のオーグメントで置き換えることはできるが、通常の方法で取り外すことはできない。"],
  },
  target: {},
  actions: [{ socketAugment: true }],
  limits: [],
  allowCorrupted: true,
  // 聖別の後ははめられない (2026-10-22 オーナーのゲームでの確認「聖別の後は本当に何もできない」。クライアントの CanSocketInCorruptedSanctified より優先)
  modless: true,
  source: { client: "用語集 Augment、SoulCores (Limit・CanSocketInCorruptedSanctified)・SoulCoreStats、augment-rules.json (説明文から作った表)" },
};

/**
 * 液化した感情 (デリリウム、2026-10-17 ADR-004 の残り)。説明文「ランダムなモッドを 1 個取り除き、レアの基本ジュエルに確定でクラフトモッドを追加する」。
 * 消すのは固定以外から等しく (上限を超えた側に当たると不成立)、付けるのはジュエルごとの表 (jewel-bases.json の emotions)。
 * 古代の版は時を失ったジュエル用 (どの感情が使えるかは resolveSpec が部位の表で見る)
 */
export const EMOTION_SPEC: CurrencySpec = { // E-73
  key: "liquidenvy",
  stageKey: "emotion:",
  kind: "emotion",
  text: {
    en: ["Removes a random modifer and Augments a [Rarity|Rare] [BasicJewel|Basic Jewel] with a", "new guaranteed [Crafted] modifier"],
    ja: ["ランダムなモッドを1個取り除き、[Rarity|レア][BasicJewel|基本ジュエル]に確定で", "[Crafted|クラフト]モッドを追加する"],
  },
  target: { groups: ["jewel"], rarity: ["rare"], groupsReason: { ja: "ジュエルにだけ使える", en: "Jewels only" }, rarityReason: { ja: "レアのジュエルにだけ使える", en: "Rare jewels only" } },
  actions: [{ remove: { n: 1, pick: "equal", overLimitVoids: true } }, { addEmotion: true }],
  limits: [{ kind: "noCrafted" }],
  source: { client: "currency-hover の説明文", poe2db: "感情ごとに付く MOD (jewel-bases.json)", owner: "作った MOD がある間は使えない (2026-10-12)・2 つの版は等しく (2026-10-16)・上限を超えた側に当たると不成立 (2026-10-14)" },
};

/**
 * 耐性のフラックス (2026-10-17 ADR-004 の残り)。説明文「アイテム上の全ての◯◯耐性モッドを同等な◯◯耐性モッドに変換する」。変え方はクライアントの変換表。
 * この文はクライアント原本 (0.4) の写しのまま。1.0 の動き (1 つだけ変える・同じ属性があれば打てない) は E-73 の 1.0 の行で、文は 1.0 のクライアントの文が取れたら差し替える (12-09)
 */
const FLUX_TEXT: Record<string, { hover: string; en: string; ja: string }> = {
  flux_fire: { hover: "blazingflux", en: "Transforms all [Cold] and [Lightning] Resistance modifiers on an item to equivalent [Fire] Resistance modifiers", ja: "アイテム上の全ての[Cold|冷気]および[Lightning|雷]耐性モッドを同等な[Fire|火]耐性モッドに変換する" },
  flux_cold: { hover: "chillingflux", en: "Transforms all [Fire] and [Lightning] Resistance modifiers on an item to equivalent [Cold] Resistance modifiers", ja: "アイテム上の全ての[Fire|火]および[Lightning|雷]耐性モッドを同等な[Cold|冷気]耐性モッドに変換する" },
  flux_lightning: { hover: "cracklingflux", en: "Transforms all [Fire] and [Cold] Resistance modifiers on an item to equivalent [Lightning] Resistance modifiers", ja: "アイテム上の全ての[Fire|火]および[Cold|冷気]耐性モッドを同等な[Lightning|雷]耐性モッドに変換する" },
  flux_chaos: { hover: "voidflux", en: "Transforms all [Fire], [Cold] and [Lightning] Resistance modifiers on an item to equivalent [Chaos] resistance modifiers", ja: "アイテム上の全ての[Fire|火]、[Cold|冷気]および[Lightning|雷]耐性モッドを同等な[Chaos|混沌]耐性モッドに変換する" },
};
export const FLUX_SPECS: readonly CurrencySpec[] = Object.entries(FLUX_TEXT).map(([stageKey, t]) => ({ // E-73・E-73a
  key: t.hover, stageKey, kind: "flux",
  text: { en: [t.en], ja: [t.ja] },
  target: {},
  actions: [{ convertElements: { res: true } }],
  // E-73 の 1.0 の行: 同じ属性の耐性がもう付いている品には打てない (オーナー 12-16 本決まり)
  limits: [{ kind: "noSameRes", element: FLUX[stageKey]!.element }],
  // フラスコ・ジェムにも打てる (変える物が無いので「変換できる耐性モッドが無い」で弾かれる、今の関数と同じ)
  modless: true,
  source: { client: "currency-hover の説明文・Expedition2ElementalModConversions (element-convert.ts)", owner: "表に無い MOD も一般 MOD と同じに変わる (2026-10-17)" },
}));
