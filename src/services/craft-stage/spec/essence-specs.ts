/**
 * エッセンスを説明文の分解で書いた物 (2026-10-16、ADR-004 の 4 段目)
 *
 * クライアントの説明文は 2 つだけ (currency-hover-*.json、tests/currency-spec-essence.test.ts が全部のエッセンスで確かめる):
 *   - レッサー / 普通 / グレーター「Upgrades a Magic item to a Rare item, adding a guaranteed modifier」= レアにする + 保証の MOD
 *   - パーフェクト・特別な物 (ヒステリー・ブリーチ・深淵 …)「Removes a random modifier and augments a Rare item with a new guaranteed modifier」
 *     = 消す + 保証の MOD (ADR-004 の決めたこと 2: 付ける側が埋まっている時はその側から消す、2026-10-14 オーナーがゲームで確認)
 * 付く MOD (どの部位に何が付くか) はエンジンのエッセンスの置き場 (item.cls.pools.essence = クライアントの EssenceMods) から引く。
 * 深淵のエッセンスだけ、付くのが「アビサルロードの紋章」(消した後に空いている側から等しく 1 つに付く、次の骨が置き換える)。説明文は同じ。
 */
import type { PatchData } from "../../../vendor/poe2htc/engine/types";
import { familyBlocked, hasFamily } from "../../mods/mod-rules";
import { BREACH_FAMILY } from "../../htc/omens";
import { ESSENCE_KEYS } from "../../htc/essence-key-table";
import { ABYSS_FAMILY, essenceTarget, essenceTierIndex as tierIndexOf, isInfiniteEssence, normalTierOf, pickInfinite } from "../apply-essence";
import { makeStageMod, takenFamilies } from "../stage-core";
import type { StageItem, StageMod, StageSide } from "../types";
import type { CurrencySpec, OmenSpec, Source, Words } from "./types";
import { tr } from "../../../i18n/lang";
import deliriumNotables from "../../../data/delirium-notables.json";
import { parseKey } from "../key";
import { isAlloyName } from "../tier-rank";

const UPGRADE_TEXT = {
  en: ["Upgrades a [ItemRarity|Magic] item to a [ItemRarity|Rare] item, adding a guaranteed modifier"],
  ja: ["[ItemRarity|マジック]アイテムを、保証されたモッドを1個含む[ItemRarity|レア]アイテムにアップグレードする。"],
};
const PERFECT_TEXT = {
  en: ["Removes a random modifier and augments a [ItemRarity|Rare] item with a new guaranteed modifier"],
  ja: ["[ItemRarity|レア]アイテムからランダムなモッドを1個取り除き、新しい保証されたモッドを1個追加する。"],
};
const ESSENCE_SOURCE: Source = { // E-11b の例外 (エッセンス・合金はアイテムレベルを見ない)
  client: "currency-hover の説明文、EssenceMods (エンジンのエッセンスの置き場)、用語集 Crafted (クラフト MOD は 1 つ)",
  owner: "アイテムレベルの制限は無い (poe2wiki Essence、要望 ㉞-4)・クラフト MOD どうしの系統はぶつかる (2026-10-11)",
  coe: "付けられる候補が複数 (無限のエッセンス) なら等しく 1 つ (package_poe2.js poe2_essence、2026-10-16)",
};

/** レッサー / 普通 / グレーター */
export const ESSENCE_SPEC: CurrencySpec = { // E-55
  key: "essence:upgrade",
  stageKey: "essence:",
  kind: "essence",
  text: UPGRADE_TEXT,
  target: { rarity: ["magic"], rarityReason: { ja: "マジックのアイテムにだけ使える (レアにはパーフェクト)", en: "Magic items only (use a Perfect Essence on Rares)" } },
  actions: [{ setRarity: "rare" }, { addEssence: { side: "ofMod" } }],
  limits: [{ kind: "craftedSlot" }, { kind: "essenceFamilyFree" }],
  source: ESSENCE_SOURCE,
};
/** パーフェクト・ブリーチ・ヒステリーなど (深淵を除く) */
export const PERFECT_ESSENCE_SPEC: CurrencySpec = { // E-51
  key: "essence:perfect",
  stageKey: "essence:perfect:",
  kind: "essence_perfect",
  text: PERFECT_TEXT,
  target: { rarity: ["rare"] },
  // MOD が 0 のレアは消さずに付ける。付ける側が埋まっていればその側から消す
  actions: [{ remove: { n: 1, pick: "equal", ifAny: true, sideWhenFull: true } }, { addEssence: { side: "ofMod" } }],
  limits: [{ kind: "craftedSlot" }, { kind: "essenceFamilyFree" }],
  source: { ...ESSENCE_SOURCE, coe: "付ける側が埋まっている時はその側から消す (package.js の poe2_perfect_essence)" },
};
/** 深淵のエッセンス: 消した後に空いている側から等しく 1 つにアビサルロードの紋章 (消した側とは限らない)。消せる物が無ければお告げの側か空いている側 (E-52、2026-11-25 オーナー) */
export const ABYSS_ESSENCE_SPEC: CurrencySpec = { // E-52
  key: "essenceoftheabyss",
  stageKey: "essence:perfect:",
  kind: "essence_perfect",
  text: PERFECT_TEXT,
  target: { rarity: ["rare"] },
  actions: [{ remove: { n: 1, pick: "equal", optional: true } }, { addEssence: { side: "removedSide" } }],
  // 消すのは消せる MOD (固定以外、未発現の冒涜も含む) から等しく 1 つ。未発現を必ず選ぶのではない (説明文「Removes a random modifier」、
  // 2026-11-06 オーナー「いれかわんねぇよ」「冒涜後エッセンス打つと普通に付与されるって話」)。発現済みの冒涜 MOD があると打てない (10-16 のまま)
  limits: [{ kind: "craftedSlot" }, { kind: "noRevealedDesecrated" }, { kind: "noAbyssMark" }],
  source: { ...ESSENCE_SOURCE, owner: "印は先に消してから空いている側に等しく付く・お告げは消す側だけ決める (2026-11-25)・未発現の冒涜 MOD は残って印と並ぶ (2026-11-06 ゲームで確認)・発現済みがあると打てない (2026-10-16)" },
};
/**
 * 合金 (Adaptive Alloy など 13 種): 英語の説明文はパーフェクトエッセンスと同じ、日本語は別の文。
 * 結晶化のお告げの説明文は「Perfect or Corrupted Essence」だが、合金にも掛かってお告げが減る (2026-10-16 オーナーがゲームで確認「減るね」)
 * → パーフェクトエッセンスと同じ手の種類 (essence_perfect) にする
 */
export const ALLOY_SPEC: CurrencySpec = {
  ...PERFECT_ESSENCE_SPEC,
  key: "alloy", // E-51 合金はパーフェクトエッセンスと同じ手
  kind: "essence_perfect",
  text: { en: PERFECT_TEXT.en, ja: ["ランダムなモッドを1個取り除き、[Rarity|レア]アイテムに確定で新しいモッドを追加する"] },
};
/** 合金か (クライアントの名前の「Alloy」。エッセンスの鍵の表に一緒に入っている) */
export const isAlloyKey = (key: string): boolean => isAlloyName(ESSENCE_KEYS[key]?.en ?? "");

/** 手順の鍵 (essence:<段>:<MOD の id> / essence:breach) → 段 (アイテムを見ない) */
export function essenceLevelOfKey(key: string): string | null {
  const k = parseKey(key); // 鍵の読みは key.ts の 1 か所 (ブリーチは perfect)
  return k.type === "essence" ? k.tier : null;
}

interface EssenceResolved { spec: CurrencySpec; reason?: string }
/**
 * 手順の鍵 → どの説明文のエッセンスか。このベースに付く MOD が無い・段が無い時は reason (今の関数と同じ文)。
 * 深淵かどうかは付く MOD の系統で見る (説明文は同じ)
 */
export function resolveEssence(data: PatchData, item: StageItem, key: string): EssenceResolved | null {
  const level = essenceLevelOfKey(key);
  if (!level) return null;
  const spec = level !== "perfect" ? ESSENCE_SPEC : isAlloyKey(key) ? ALLOY_SPEC : PERFECT_ESSENCE_SPEC;
  const t = essenceTarget(data, item, key);
  if (!t) return { spec, reason: tr("このベースには使えないエッセンス", "This Essence can't be used on this base") };
  if (tierIndexOf(t.level, t.mod) < 0) return { spec, reason: tr("このエッセンスのティアが無い", "No tier for this Essence") };
  return { spec: hasFamily(t.mod, ABYSS_FAMILY) ? ABYSS_ESSENCE_SPEC : spec === PERFECT_ESSENCE_SPEC && hasFamily(t.mod, BREACH_FAMILY) ? BREACH_ESSENCE_SPEC : spec };
}
/**
 * ブリーチのエッセンス (E-70a の 1.0 の行): 付く MOD がフラクチャーなので、固定 (フラクチャー) がもうある品には打てない (E-40 の 1 つまでと同じ)。
 * 印 (E-43) はリフォージまで固定でないので、印を付けた後でも打てる (猫ごたつさん 12-14 のゲームでの確かめ、オーナー 12-14 の貼り付け)
 */
export const BREACH_ESSENCE_SPEC: CurrencySpec = { ...PERFECT_ESSENCE_SPEC, limits: [...PERFECT_ESSENCE_SPEC.limits!, { kind: "noFractured" }] };

/**
 * 付く MOD を作る (打つ直前。乱数は今の関数と同じ順: 無限のエッセンスの能力値 → 値)。
 * 無限のエッセンス: 筋力・器用さ・知性のどれか (付いていない系統から等しく。2026-10-09 オーナーがゲームの説明で確認)
 */
export function prepareEssence(data: PatchData, item: StageItem, key: string, rng: () => number): { mod: StageMod; side: StageSide; clash: (it: StageItem) => boolean } | null {
  const t = isInfiniteEssence(key) ? pickInfinite(data, item, key, rng) ?? essenceTarget(data, item, key) : essenceTarget(data, item, key);
  if (!t) return null;
  const i = tierIndexOf(t.level, t.mod);
  const tier = t.mod.tiers[i];
  if (!tier) return null;
  // E-70a: 1.0.0 のブリーチのエッセンスは「品質の最大値 +20%」を固定 (フラクチャー) の MOD で付ける ("applies +20% to Maximum Quality as a Fractured Modifier")
  // 鍵の形 (essence:breach・essence:perfect:<部位>/PerfectEssence_LocalMaximumQuality) によらず、付く MOD がブリーチの系統 (品質の最大値) なら固定
  const fractured = hasFamily(t.mod, BREACH_FAMILY);
  const base: StageMod = { ...makeStageMod(t.mod, t.side, i, rng), ...normalTierOf(data, item, t.mod, tier), crafted: true, ...(fractured ? { fractured: true } : {}) };
  const mod = withNotable(base, rng);
  return { mod, side: t.side, clash: (it) => familyBlocked(t.mod, takenFamilies(data, it)) };
}

/**
 * 錯乱のエッセンスの「ランダムなノータブルパッシブスキルを割り当てる」: 付いた時にノータブルを 1 つ選んで「○○を割り当てる」にする
 * (ゲームと同じくノード名が出る。2026-10-17 オーナー「ノータブルパッシブもランダムで出さないと何も付かんってなる」)。
 * 候補は poe2db のノータブルのうちアセンダンシー以外でアノイントのレシピがある物 (src/data/delirium-notables.json)。選ばれ方は poe2db にも無いので等しく 1 つ (仮)
 */
function withNotable(m: StageMod, rng: () => number): StageMod {
  if (!/ランダムなノータブルパッシブスキルを割り当てる|Allocates a random Notable Passive Skill/i.test(`${m.textJa} ${m.textEn}`)) return m;
  const n = DELIRIUM_NOTABLES[Math.floor(rng() * DELIRIUM_NOTABLES.length)];
  return n ? { ...m, textJa: `${n.ja}を割り当てる`, textEn: `Allocates ${n.en}` } : m;
}
const DELIRIUM_NOTABLES: ReadonlyArray<{ en: string; ja: string }> = deliriumNotables.list;

const crystal = (key: string, hover: string, side: "prefix" | "suffix", word: Words): OmenSpec => ({ // E-11g
  key, hover, appliesTo: "essence_perfect",
  text: {
    en: ["While this item is active in your inventory your next", `Perfect or Corrupted Essence will remove only ${word.en} modifiers`],
    ja: ["インベントリ内でアクティブ状態の時", `次回使用するパーフェクトまたはコラプトエッセンスは${word.ja}モッドだけを取り除く`],
  },
  effect: { removeSide: side }, exclusive: "crystallisationSide",
  source: { client: "currency-hover の説明文", owner: "付ける側が埋まっていて反対側を指すと打てない (2026-10-10、CoE も同じ)" },
});
export const ESSENCE_OMEN_SPECS: readonly OmenSpec[] = [
  crystal("OmenofSinistralCrystallisation", "omenofsinistralcrystallisation", "prefix", { en: "Prefix", ja: "プレフィックス" }),
  crystal("OmenofDextralCrystallisation", "omenofdextralcrystallisation", "suffix", { en: "Suffix", ja: "サフィックス" }),
];
