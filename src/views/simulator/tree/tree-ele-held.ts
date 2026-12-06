/**
 * tree-ele-held.ts — 手の窓の棚の灰色を、エッセンスは「持ったら始まりの『いずれか』の元素を借り直した見本」で見る (sim-rules-start H9b、スイッチ eleStartFree)。
 * 要望 5e473b5c (猫ごたつさん)「いずれか耐性が付いた状態だと、火耐性のグレーターエッセンスが打てない」: 見本の「いずれか」が借りた火耐性で付いていて、
 * 棚の判定 (画面の決まり shelfBlock と、その後のエンジンの useReason) が両方その見本で見て灰色にしていた
 */
import { parseKey, type PatchData, type StageItem } from "../../../services/craft-stage/engine";
import { shelfBlock } from "../../../services/simulator/tree/tree-copy-block";
import { withEleHeld } from "../../../services/simulator/tree/tree-ele-start";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape";
import { flag } from "../../../web/release-flags";

/** この鍵を持った時の見本 (借り直しが要らない・スイッチが閉じている時は null = 今の見本のまま) */
export function eleItemOf(data: PatchData | null | undefined, doc: TreeDoc, id: string, key: string): StageItem | null {
  if (!data || !flag("eleStartFree")) return null;
  const d2 = withEleHeld(data, doc, key);
  if (d2 === doc) return null;
  try { return shapeSampleWithNote(data, d2, id).item ?? null; } catch { return null; }
}

/** 棚のこの鍵が打てない訳 (打てるなら null)。エッセンスは持った形の見本で見る */
export function eleShelfBlock(data: PatchData | null | undefined, doc: TreeDoc, id: string, item: StageItem | null | undefined, key: string): string | null {
  const it2 = parseKey(key).type === "essence" ? eleItemOf(data, doc, id, key) : null;
  return it2 ? shelfBlock(data, withEleHeld(data, doc, key), id, it2, key) : shelfBlock(data, doc, id, item, key);
}
