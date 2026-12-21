/**
 * tree-search-ilvl.ts — 「取引所で探す」のアイテムレベルの下限 (run D18、オーナー 12-22「下限を入れる」)。
 * 白・＋ の始め方 = 木で狙う MOD (完成形の狙い・＋ の狙い) のうち一番高い段を付けられる Lv、✦ の始め方 (4 MOD・フラクチャー済み) = ✦ の MOD の段を付けられる Lv。
 * 狙いが無ければ下限なし (1)。木のアイテムレベルより上にはしない
 */
import type { PatchData } from "../../../vendor/poe2htc/engine/types";
import { freshItem, minIlvlFor } from "../../../services/craft-stage/engine";
import { fractureMarks, startOf, type TreeDoc } from "../../../services/simulator/tree/tree-model";

export type SearchIlvlKind = "white" | "plus" | "four" | "fractured";

export function searchIlvlMin(d: PatchData, doc: TreeDoc, kind: SearchIlvlKind): number {
  const aims = kind === "white" || kind === "plus" ? [...(doc.memoAims ?? []), ...startOf(doc).mods] : fractureMarks(doc);
  const known = aims.filter((m) => d.mods.get(m.modId)).map((m) => ({ modId: m.modId, tier: m.tier }));
  const lv = known.length ? minIlvlFor(d, known, freshItem(d, doc.base, doc.itemLevel, "rare").cls) ?? 0 : 0;
  return Math.min(Math.max(1, lv), doc.itemLevel);
}
