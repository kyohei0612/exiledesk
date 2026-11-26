/**
 * 指輪はクラフト箱に投稿できない (D-14g、オーナー 11-27「指輪あまりにも樹海になるため」)。画面 (DailyPost) とサーバー (server/live/src/daily/api.ts の dailyBox) で同じ見分けを使う。
 * 見分けはベースの英語名 (エンジンの item.base・投稿の base)。表はデータの部位 Ring のベース全部 (src/data/pob-item-bases.json、11-27)。
 * 名前が「… Ring」で終わる新しいベースも指輪に数える (Abyssal Signet・Golden Hoop のように Ring で終わらない物は表で見る)
 */
const RING_BASES: ReadonlySet<string> = new Set([
  "Abyssal Signet", "Amethyst Ring", "Biostatic Ring", "Breach Ring", "Dusk Ring", "Emerald Ring", "Gloam Ring", "Gold Ring", "Golden Hoop", "Grasping Ring",
  "Iron Ring", "Kinetic Ring", "Lazuli Ring", "Mnemonic Ring", "Oneiric Ring", "Pearl Ring", "Penumbra Ring", "Prismatic Ring", "Refined Breach Ring", "Ring",
  "Ruby Ring", "Sapphire Ring", "Tenebrous Ring", "Topaz Ring", "Two-Stone Ring", "Unset Ring", "Vitalic Ring",
]);
/** そのベース (英語名) が指輪か */
export const isRingBase = (base: string | null | undefined): boolean => !!base && (RING_BASES.has(base) || / Ring$/.test(base));
