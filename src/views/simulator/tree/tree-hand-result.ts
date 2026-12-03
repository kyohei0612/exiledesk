/**
 * tree-hand-result.ts — 次に打つ手の窓の「結果の箱」の文 (手の種類ごと)。TreeHandShelf.vue から分けた (2026-10-27、500 行の決まり。中身は前のまま)
 */
import type { HandKind } from "../../../services/simulator/tree/tree-model";

export const RESULT: Record<HandKind, [string, string]> = {
  add: ["当たり + 外れ", "Hit + Miss"], remove: ["外れが消えた + 狙いが消えた", "Miss removed + Target lost"], swap: ["当たり + 狙いが消えた + 外れ", "Hit + Target lost + Miss"], spam: ["当たりだけ (当たるまでその手を 1 回ずつ)", "Hits only (the same craft, once at a time, until a hit)"], free: ["打った後 (何が付いても次へ。当たり / 外れに分けない)", "After (anything counts, no hit / miss split)"],
  quality: ["品質を上げた後 1 つ (品質を上限まで上げる)", "After quality (one box, quality raised to max)"], // sim-rules-hand E3・hand-table A16
  essence: ["付いた + 狙いが消えた (付く MOD は必ず付く)", "Added + Target lost (the essence mod always lands)"],
  fracture: ["印の狙いが ✦ になった (必ず印の狙いを固定)", "The marked target fractured (always fixes it)"],
};
/** 狙いを持って着く人がいない箱では「狙いが消えた」を作らない時の文 (tree-model の setHand、判定 holdsAim) */
export const RESULT_NO_LOST: Partial<Record<HandKind, [string, string]>> = { remove: ["外れが消えた", "Miss removed"], swap: ["当たり + 外れ", "Hit + Miss"], essence: ["付いた (付く MOD は必ず付く)", "Added (the essence mod always lands)"] };
