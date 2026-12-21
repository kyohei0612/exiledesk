/**
 * カレンシーランキングの分類 (A-18)。中 (poe.ninja から取る種類) と、見せる分類 (コンテンツごと) を分ける。
 * 2026-12-21 オーナー (足し 13、ブラック 272 経由)「カタリストとかはブリーチってやればいいし、お告げとかはリチュアル、アビサルボーンはアビスとかの名前でだせばいい」
 * 「内部の奴はそのままで液化したはデリリウム、それぞれそのコンテンツで落ちるものを全て並べればいい感じ」。決めてほしい事はおすすめで
 * (ヴェリシウムのルーンはエクスペディション・アイドルは種類のまま・「アッツィリ神殿」・エッセンスはコンテンツの側)。
 *
 * 品 → コンテンツの照らし: ゲームの取引所の分類 (currency-exchange.json の category/sub、クライアントの物) と、poe2db の品のページの
 * 絵の置き場 `Art/2DItems/Currency/<コンテンツ>/…` (data-cache の毎朝の写し、12-21)。両方が合う。ルーンだけは絵の置き場で分ける (expedition-runes.json)。
 * Web のランキングもこの表を使う (段 3 の案 B)。
 */
import exchange from "../../i18n/currency-exchange.json";
import expeditionRunes from "./expedition-runes.json";
import type { RankedItem } from "../../api/poe2scout";

const EX = (exchange as { items: Record<string, { category: string; sub: string | null }> }).items;
const EXP_RUNES = new Set((expeditionRunes as { names: string[] }).names);
const PREFIX = "c:";

/** poe.ninja から取る種類 (中、A-10)。見せる分類とは別 */
export const NINJA_TYPES = ["Currency", "Fragments", "Abyss", "UncutGems", "LineageSupportGems", "Essences", "SoulCores", "Idols", "Runes", "Ritual", "Expedition", "Delirium", "Breach", "Verisium", "Forgemarks"] as const;

interface ShownCategory {
  key: string;
  ja: string;
  /** コンテンツか (false = 下の「種類」) */
  content: boolean;
  /** 代表の品 (英名)。絵は画像の束 → 相場の品の絵 → その分類で一番高い品の絵 */
  rep: string;
  /** 取引所の `分類/小分類` (`分類/*` は分類まるごと) */
  from: string[];
  /** 取引所に無い品を poe.ninja の種類で入れる */
  types: string[];
}

/** 見せる並び: カレンシー → コンテンツ (ゲームの取引所の並び) → 種類 */
export const SHOWN_CATEGORIES: readonly ShownCategory[] = [
  { key: "Currency", ja: "カレンシー", content: true, rep: "Divine Orb", from: ["Currency/*"], types: ["Currency"] },
  { key: "Essence", ja: "エッセンス", content: true, rep: "Perfect Essence of Haste", from: ["Essences/*"], types: ["Essences"] },
  { key: "Delirium", ja: "デリリウム", content: true, rep: "Diluted Liquid Ire", from: ["Delirium/*"], types: ["Delirium"] },
  { key: "Breach", ja: "ブリーチ", content: true, rep: "Flesh Catalyst", from: ["Breach/*"], types: ["Breach"] },
  { key: "Abyss", ja: "アビス", content: true, rep: "Preserved Cranium", from: ["Abyss/*"], types: ["Abyss"] },
  { key: "Temple", ja: "アッツィリ神殿", content: true, rep: "Architect's Orb", from: ["Incursion/*"], types: [] },
  { key: "Ritual", ja: "リチュアル", content: true, rep: "Omen of Whittling", from: ["Ritual/*", "Idol/Ritual"], types: ["Ritual"] },
  { key: "Expedition", ja: "エクスペディション", content: true, rep: "Expedition Logbook", from: ["Expedition/*"], types: ["Expedition", "Verisium"] },
  // poe.ninja の「Forgemarks &…」。名前はオーナーの言葉で「城塞カレンシー」(足し 12)
  { key: "Fortress", ja: "城塞カレンシー", content: true, rep: "Bloodvial of Komaki", from: ["Conquerors/*"], types: ["Forgemarks"] },
  { key: "UncutGems", ja: "ジェムの原石", content: false, rep: "Uncut Skill Gem (Level 20)", from: ["UncutGems/*"], types: ["UncutGems"] },
  { key: "Lineage", ja: "リネージュジェム", content: false, rep: "Atalui's Bloodletting", from: ["Gems/*"], types: ["LineageSupportGems"] },
  { key: "Runes", ja: "ルーン", content: false, rep: "Iron Rune", from: ["Runes/*"], types: ["Runes"] },
  { key: "SoulCores", ja: "ソウルコア", content: false, rep: "Soul Core of Tacati", from: ["SoulCore/*"], types: ["SoulCores"] },
  { key: "Idols", ja: "アイドル", content: false, rep: "Idol of the Martyr", from: ["Idol/Idol"], types: ["Idols"] },
  { key: "Fragments", ja: "フラグメント", content: false, rep: "Cowardly Fate", from: ["Fragments/*"], types: ["Fragments"] },
];

const ORDER = new Map(SHOWN_CATEGORIES.map((c, i) => [PREFIX + c.key, i]));
const BY_ID = new Map(SHOWN_CATEGORIES.map((c) => [PREFIX + c.key, c]));
const BY_EX = new Map<string, string>();
for (const c of SHOWN_CATEGORIES) for (const k of c.from) BY_EX.set(k, PREFIX + c.key);
const BY_TYPE = new Map<string, string>();
for (const c of SHOWN_CATEGORIES) for (const t of c.types) BY_TYPE.set(t, PREFIX + c.key);

/** 品の英名 (と poe.ninja の種類) → 見せる分類の ID (`c:Currency` など)。どこにも入らなければ null */
export function shownGroupOf(textEn: string, ninjaType?: string): string | null {
  if (/^Sanguar /.test(textEn)) return PREFIX + "Fortress"; // 城塞の素材 (取引所の表に無い)
  if (EXP_RUNES.has(textEn)) return PREFIX + "Expedition"; // ヴェリシウムのルーン (オーナー「おすすめで」①)
  const e = EX[textEn];
  if (e) {
    const g = BY_EX.get(`${e.category}/${e.sub}`) ?? BY_EX.get(`${e.category}/*`);
    if (g) return g;
  }
  return ninjaType ? (BY_TYPE.get(ninjaType) ?? null) : null;
}

/** 分類を見せる分類に付け替える (前回の写しを読む時。どこにも入らない品は元のまま後ろに並ぶ) */
export function regroupShown(ranking: RankedItem[]): RankedItem[] {
  return ranking.map((r) => {
    const g = shownGroupOf(r.text, r.categoryApiId);
    return g && g !== r.groupId ? { ...r, groupId: g } : r;
  });
}

/** 見せる並びの位置 (見せる分類で無ければ -1) */
export function shownGroupOrder(groupId: string): number {
  return ORDER.get(groupId) ?? -1;
}

/** 分類の名前 (見せる分類で無ければ null) */
export function jaShownGroup(groupId: string): string | null {
  return BY_ID.get(groupId)?.ja ?? null;
}

/** コンテンツか (false = 下の「種類」の見出し) */
export function isContentGroup(groupId: string): boolean {
  return BY_ID.get(groupId)?.content ?? false;
}

/** 分類の代表の品の英名 (見せる分類で無ければ null)。絵の引きは currency-ranking-cache の buildCategoryDisplayList */
export function shownGroupRep(groupId: string): string | null {
  return BY_ID.get(groupId)?.rep ?? null;
}

/** poe.ninja の種類の日本語 (取れなかった種類の帯) */
export function jaNinjaType(type: string): string {
  return jaShownGroup(BY_TYPE.get(type) ?? "") ?? type;
}
