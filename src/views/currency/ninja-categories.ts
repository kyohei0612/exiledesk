/**
 * カレンシーランキングの分類 = poe.ninja の economy の 15 分類 (並び・名前・代表の品)。2026-12-21 オーナー (足し 12、ブラック 272 経由)
 * 「分類を poe.ninja に合わせる」「フォージマークとかのタイトルの所は城塞カレンシーって名前にかえてくれ」。
 * 決まり: A-18 (分類と並び・代表の絵)。Web のランキングを作る時もこの表を使う (段 3 の案 B)。
 *
 * 相場がまだ poe2scout の間は、品の英名 → ゲームの取引所の分類 (currency-exchange.json の category/sub) で振り分ける。
 * 照らし: poe.ninja の Currency 53・Abyss 15・SoulCores 52・Essences 82・Forgemarks 17 の品を取引所の分類で数えた物 (12-21)。
 * poe.ninja の表に乗せ替えたら、分類は poe.ninja の種類をそのまま使う。
 */
import exchange from "../../i18n/currency-exchange.json";
import type { RankedItem } from "../../api/poe2scout";

const EX = (exchange as { items: Record<string, { category: string; sub: string | null }> }).items;
const PREFIX = "n:";

interface NinjaCategory {
  /** poe.ninja の種類の名前 (グループの ID は `n:<これ>`) */
  id: string;
  ja: string;
  /** 代表の品 (英名)。絵は画像の束 → 相場の品の絵 → その分類で一番高い品の絵 */
  rep: string;
  /** 取引所の `分類/小分類` (`分類/*` は分類まるごと) */
  from: string[];
  /** 名前で決める品 (取引所の分類と poe.ninja の分けが違う物・取引所に無い物) */
  names?: RegExp;
}

/** poe.ninja の左の一覧と同じ並び (オーナーが貼った 15 個) */
export const NINJA_CATEGORIES: readonly NinjaCategory[] = [
  { id: "Currency", ja: "カレンシー", rep: "Divine Orb", from: ["Currency/*", "Incursion/Currency"] },
  { id: "Fragments", ja: "フラグメント", rep: "Simulacrum", from: ["Fragments/*", "Delirium/Delirium", "Breach/Breach", "Abyss/FragmentsPinnacle", "Breach/FragmentsPinnacle", "Ritual/FragmentsPinnacle", "Ritual/Ritual", "Conquerors/Conquerors"] },
  { id: "Abyss", ja: "アビサルボーン", rep: "Preserved Cranium", from: ["Abyss/AbyssTickets", "Abyss/AbyssalEye"] },
  { id: "UncutGems", ja: "ジェムの原石", rep: "Uncut Skill Gem (Level 20)", from: ["UncutGems/*"] },
  { id: "LineageSupportGems", ja: "リネージュジェム", rep: "Atalui's Bloodletting", from: ["Gems/LineageSupports"] },
  { id: "Essences", ja: "エッセンス", rep: "Perfect Essence of Haste", from: ["Essences/*"] },
  { id: "SoulCores", ja: "ソウルコア", rep: "Soul Core of Tacati", from: ["SoulCore/*", "Incursion/SoulCore"], names: /^Raven-Touched Shard$/ },
  { id: "Idols", ja: "アイドル", rep: "Idol of the Martyr", from: ["Idol/*"] },
  { id: "Runes", ja: "ルーン", rep: "Iron Rune", from: ["Runes/*"] },
  { id: "Ritual", ja: "お告げ", rep: "Omen of Whittling", from: ["Ritual/Omens", "Ritual/OmensSpecial", "Abyss/Omens", "Expedition/Omens"] },
  { id: "Expedition", ja: "エクスペディション", rep: "Expedition Logbook", from: ["Expedition/Expedition", "Expedition/Fluxes", "Expedition/Alloys", "Expedition/StarlitOre"] },
  { id: "Delirium", ja: "液化した感情", rep: "Diluted Liquid Ire", from: ["Delirium/DeliriumInstill"] },
  { id: "Breach", ja: "カタリスト", rep: "Flesh Catalyst", from: ["Breach/BreachCatalyst"] },
  { id: "Verisium", ja: "ヴェリシウム", rep: "Verisium", from: ["Expedition/Verisium"] },
  // poe.ninja の「Forgemarks &…」。名前はオーナーの言葉で「城塞カレンシー」
  { id: "Forgemarks", ja: "城塞カレンシー", rep: "Bloodvial of Komaki", from: ["Conquerors/Currency"], names: /^Sanguar / },
];

const ORDER = new Map(NINJA_CATEGORIES.map((c, i) => [PREFIX + c.id, i]));
const JA = new Map(NINJA_CATEGORIES.map((c) => [PREFIX + c.id, c.ja]));
const BY_KEY = new Map<string, string>();
for (const c of NINJA_CATEGORIES) for (const k of c.from) BY_KEY.set(k, PREFIX + c.id);

/** 品の英名 → 分類の ID (`n:Currency` など)。15 分類に無い品は null */
export function ninjaGroupOf(textEn: string): string | null {
  for (const c of NINJA_CATEGORIES) if (c.names?.test(textEn)) return PREFIX + c.id;
  const e = EX[textEn];
  if (!e) return null;
  return BY_KEY.get(`${e.category}/${e.sub}`) ?? BY_KEY.get(`${e.category}/*`) ?? null;
}

/** 分類を poe.ninja の分けに付け替える (15 分類に無い品は元の分類のまま後ろに並ぶ) */
export function regroupNinja(ranking: RankedItem[]): RankedItem[] {
  return ranking.map((r) => {
    const g = ninjaGroupOf(r.text);
    return g && g !== r.groupId ? { ...r, groupId: g } : r;
  });
}

/** poe.ninja の並びの位置 (15 分類で無ければ -1) */
export function ninjaGroupOrder(groupId: string): number {
  return ORDER.get(groupId) ?? -1;
}

/** 分類の名前 (15 分類で無ければ null) */
export function jaNinjaGroup(groupId: string): string | null {
  return JA.get(groupId) ?? null;
}

/** 分類の代表の品の英名 (15 分類で無ければ null)。絵の引きは currency-ranking-cache の buildCategoryDisplayList */
export function ninjaGroupRep(groupId: string): string | null {
  return NINJA_CATEGORIES.find((x) => PREFIX + x.id === groupId)?.rep ?? null;
}
