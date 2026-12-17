/**
 * mod-row-of.ts — まとめた行 (同じ系統の MOD の束、エンジンの mergeFamilies) の 1 つの MOD だけの行 (12-17、シミュ部長の気づき・オーナー「たてて」)。
 * 「付いている」「完成形」の札を束の最後ではなく、その MOD の文の後ろに出すため (ModTable → ModText の slot mod-end)。
 * 行の作り・段・文はエンジンの答えのまま、段を modId で絞るだけ (rowTiersByMod)。on = 今の品にその MOD があるか (エンジンの allMods・modIdSet)
 */
import { allMods, modIdSet, rowTiersByMod, type ListRow, type StageItem } from "../../../services/craft-stage/engine";

export function modRowOf(r: ListRow, modId: string, item: StageItem | null | undefined): ListRow {
  return { ...r, id: modId, tiers: rowTiersByMod(r).get(modId) ?? [], on: !!item && modIdSet(allMods(item).map((m) => m.modId)).holds(modId) };
}
