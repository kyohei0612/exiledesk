/**
 * apply-extra.ts — 今の相場にあるのにクラフトステージの棚に無かった物 (2026-09-29 オーナー「全部足して」)
 *
 * 効き目はクライアントの説明文 (src/i18n/currency-hover-ja.json)。**確率が公開されていない物は仮の値**で、*_CONFIRMED = false。
 * 動画の手順では、確率で分かれる物は手の outcome で結果を指定できる (可能性のオーブと同じ)。
 *   - ヴァールのインフューザー 4 種: 品質を上げる。上限を最大 10% 超えられるが、一定確率でコラプトする
 *   - 生贄のオーブ 3 種 (カマサ / コペック / ヤオマック): レアのコラプトエンチャントを上げ (CorruptionUpgrade…、vaal-upgrades.json)、ランダムな MOD を 1 つ消す
 *   - アーキテクトオーブ: コラプトした装備を予測できない形で変えるか、壊す
 *   - ヴァール培養のオーブ: コラプトしたユニークを、同じ種類の別のユニークに変える (ヴァールユニークの「MOD を 2 つ置き換える」は MOD の表が無いので扱わない)
 *   - ヴァールサイフォナー: コラプトしたレアの宝飾品にキル閾値を付ける (数値は非公開、付いたことだけ)
 *   - カランドラの鏡: ミラー化した写し (以後何も打てない)
 *   - ヒネコラの髪束: 次に打つ手の結果を予見できる (アイテムが変わると消える)
 *   - 抽出のオーブ: 装備を壊して、差してあるオーグメントを取り戻す
 * 噛み切られた骨 (アイテムレベル 64 以下) は apply-desecrate、秘術師の彫刻針は apply-act の品質。
 */
import { augmentRule } from "./augment-rules";
import type { StageApply, StageItem, StageMod } from "./types";
import { allMods, maxQualityOf, skip, without } from "./stage-core";
import { QUALITY_MAX, QUALITY_STEP } from "./apply-act";
import { INFUSER_OVER_QUALITY } from "../htc/quality";
import { inAny, inGroup, type ItemGroup } from "../mods/item-classes";
import { enchantPool, ENCHANTS, rollEnchantValues, rollText } from "./apply-vaal";
import { uniquesOfSameClass } from "./stage-bases";
import upgradesRaw from "./vaal-upgrades.json";
import { tr } from "../../i18n/lang";

const UPGRADES = upgradesRaw as Record<string, { id: string; en: string; ja: string; stats: Array<{ id: string; min: number; max: number }> }>;

const EXTRA_KEYS = [
  "vaal_infuser_jewellery", "vaal_infuser_armour", "vaal_infuser_martial", "vaal_infuser_caster",
  "sacrifice_jewellery", "sacrifice_armour", "sacrifice_weapon",
  "architect", "cultivation", "siphoner", "mirror", "hinekora", "extraction",
] as const;
export const isExtra = (key: string): boolean => (EXTRA_KEYS as readonly string[]).includes(key);
/** コラプトしたアイテムに打つ物 (普通のカレンシーと逆で、コラプトしていないと打てない) */
export const FOR_CORRUPTED = ["sacrifice_jewellery", "sacrifice_armour", "sacrifice_weapon", "architect", "cultivation", "siphoner"];
/** コラプト・聖別・ミラーの後でも打てる物 (アイテムを変えない / 壊すだけ) */
export const ANY_STATE = ["mirror", "extraction"];
/**
 * ヒネコラの予見 (土台に乗らない例外 1、2026-11-07 ジン jin-base): 結果を見てから使うかを選ぶ旗。「アイテムを変えると消える」(説明文) の決まりはここ 1 か所で、
 * 打った手がヒネコラ自身でなければ旗を下ろす。説明文で打つ手 (spec/run-spec.ts の applyBySpec) と振り分けの手 (apply-currency.ts) が同じ物を呼ぶ
 */
const FORESIGHT_KEY = "hinekora";
// E-79 予見は品を変える手を 1 つ打つと消える
export const dropForesight = (item: StageItem, key: string): StageItem => (key !== FORESIGHT_KEY && item.foreseen ? { ...item, foreseen: false } : item);

/** インフューザーの対象 (説明文の言葉のまとまり、services/mods/item-classes.ts) */
const INFUSER: Record<string, { groups: ItemGroup[]; ja: string; en: string }> = {
  vaal_infuser_jewellery: { groups: ["ringAmulet"], ja: "指輪・アミュレット", en: "Rings and Amulets" },
  vaal_infuser_armour: { groups: ["armour"], ja: "防具", en: "Armour" },
  vaal_infuser_martial: { groups: ["martial"], ja: "マーシャル武器", en: "Martial Weapons" },
  vaal_infuser_caster: { groups: ["caster"], ja: "ワンド・スタッフ・セプター", en: "Wands, Staves and Sceptres" },
};
/** ヴァールの注入の鍵か (INFUSER の 4 つ。12-11 デザインの頼み、sfx の音の振り分け) */
export const isVaalInfuser = (key: string): boolean => Object.prototype.hasOwnProperty.call(INFUSER, key);
/** 上限を超えた時にコラプトする確率。公式の値は無く、コミュニティの報告の約 25% (2026-10-12 オーナー「25% と言われてる、説明でコミュニティの確率参照で」) */
export const INFUSER_CORRUPT_P = 0.25; // E-74
/** アーキテクトオーブで壊れる確率。説明文・poe2wiki の「50%」(有力、要望 ㉞-3) */
export const ARCHITECT_DESTROY_P = 0.5;

/** 生贄のオーブの対象 */
const SACRIFICE: Record<string, { groups: ItemGroup[]; ja: string; en: string }> = {
  sacrifice_jewellery: { groups: ["jewellery"], ja: "アミュレット・指輪・ベルト", en: "Amulets, Rings and Belts" },
  sacrifice_armour: { groups: ["armour"], ja: "防具", en: "Armour" },
  sacrifice_weapon: { groups: ["weapon", "quiver"], ja: "武器・矢筒", en: "Weapons and Quivers" },
};

const done = (item: StageItem, added: StageMod[] = [], removed: StageMod[] = []): StageApply => ({ applied: true, item, added, removed });

export function applyExtra(item: StageItem, key: string, rng: () => number, outcome?: string): StageApply {
  if (FOR_CORRUPTED.includes(key) && !item.corrupted) return skip(item, tr("コラプトしたアイテムにだけ使える", "Corrupted items only"));
  const inf = INFUSER[key];
  if (inf) {
    if (!inAny(item.cls.category, inf.groups)) return skip(item, tr(`${inf.ja}にだけ使える`, `${inf.en} only`));
    const base = inGroup(item.cls.category, "jewellery") ? maxQualityOf(item) : QUALITY_MAX;
    const cap = base + INFUSER_OVER_QUALITY; // E-70a
    if (item.quality >= cap) return skip(item, tr(`品質が上限 (${cap}%)`, `Quality is maxed (${cap}%)`));
    const quality = Math.min(cap, item.quality + QUALITY_STEP.item);
    // 上限を超えた分だけコラプトの危険 (outcome "corrupted" / "safe" で指定できる)
    const over = quality > base;
    const corrupt = over && (outcome === "corrupted" ? true : outcome === "safe" ? false : rng() < INFUSER_CORRUPT_P);
    return done({ ...item, quality, ...(corrupt ? { corrupted: true } : {}) });
  }
  const sac = SACRIFICE[key];
  if (sac) {
    if (!inAny(item.cls.category, sac.groups)) return skip(item, tr(`${sac.ja}にだけ使える`, `${sac.en} only`));
    if (item.rarity !== "rare") return skip(item, tr("レアのアイテムにだけ使える", "Rare items only"));
    if (!item.enchant) return skip(item, tr("コラプトエンチャントが無い", "No Corruption Enchantment"));
    const up = UPGRADES[item.enchant.id];
    if (!up) return skip(item, tr("このエンチャントは上がらない", "This Corruption Enchantment can't be upgraded"));
    const vals = rollEnchantValues(up.stats, rng);
    const pool = allMods(item).filter((m) => !m.fractured);
    const gone = pool.length ? pool[Math.floor(rng() * pool.length)]! : null;
    const next = { ...(gone ? without(item, gone) : item), enchant: { id: up.id, textJa: rollText(up.ja, vals), textEn: rollText(up.en, vals) } };
    return done(next, [], gone ? [gone] : []);
  }
  switch (key) {
    case "architect": {
      // 説明文「コラプト状態の装備品またはジュエル」(レアリティの制限なし。ユニーク・ノーマルにも使える: 2026-10-06 オーナーがゲームで確認)。
      // 50% で壊れ、50% で **2 つ目のエンチャントを足す** (今のは残る、同じグループは出ない。poe2wiki Architect's Orb、要望 ㉞-3。前は差し替えていた)
      if (item.enchant2) return skip(item, tr("エンチャントはもう 2 つ付いている", "Already has 2 enchantments"));
      const destroy = outcome === "destroyed" ? true : outcome === "changed" ? false : rng() < ARCHITECT_DESTROY_P;
      if (destroy) return done({ ...item, destroyed: true });
      const have = item.enchant ? ENCHANTS[item.enchant.id]?.group : undefined;
      const ids = enchantPool(item).filter((id) => id !== item.enchant?.id && (!have || ENCHANTS[id]?.group !== have));
      const id = ids[Math.floor(rng() * ids.length)];
      const e = id ? ENCHANTS[id] : undefined;
      if (!id || !e) return done(item);
      const vals = rollEnchantValues(e.stats, rng);
      const ench = { id, textJa: rollText(e.ja, vals), textEn: rollText(e.en, vals) };
      return done(item.enchant ? { ...item, enchant2: ench } : { ...item, enchant: ench });
    }
    case "cultivation": {
      if (item.rarity !== "unique" || !item.unique) return skip(item, tr("ユニークにだけ使える", "Unique items only"));
      const list = uniquesOfSameClass(item.unique.en);
      if (!list.length) return skip(item, tr("同じ種類の別のユニークが無い", "No other Unique of the same Item Class"));
      const u = list[Math.floor(rng() * list.length)]!;
      return done({ ...item, unique: u, uniqueScale: undefined });
    }
    case "siphoner":
      if (item.rarity !== "rare" || !inGroup(item.cls.category, "jewellery")) return skip(item, tr("レアの宝飾品にだけ使える", "Rare jewellery only"));
      if (item.siphoner) return skip(item, tr("もうキル閾値が付いている", "Already has a kill threshold"));
      return done({ ...item, siphoner: true });
    case "mirror":
      // 説明文「アイテムのミラー化コピーを生成する」: 元のアイテムは変わらない (ミラー化されるのはコピー)。要望 ㉝ の 7
      if (item.mirrored) return skip(item, tr("ミラーしたアイテムには使えない", "Can't modify a Mirrored item"));
      return { ...done(item), note: tr("ミラー化したコピーを作った (元のアイテムはそのまま。コピーは変更できない)", "Created a Mirrored copy (the original is unchanged; the copy can't be modified)") };
    case "hinekora":
      if (item.foreseen) return skip(item, tr("もう予見できる", "Already foreseen"));
      return done({ ...item, foreseen: true });
    case "extraction": {
      // 説明文「装備品アイテムを破壊し、それにソケットされているソケットバウンドでないオーグメントを取り戻す」(要望 ㉝ の 13)
      const back = (item.augments ?? []).filter((a) => augmentRule(a.en)?.bound !== true);
      return { ...done({ ...item, destroyed: true }), ...(back.length ? { returned: back, note: tr(`取り戻した: ${back.map((a) => a.ja).join("・")}`, `Recovered: ${back.map((a) => a.en).join(", ")}`) } : {}) };
    }
  }
  return skip(item, tr("このカレンシーはまだ入れていない", "This currency isn't supported yet"));
}
