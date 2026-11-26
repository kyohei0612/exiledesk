/**
 * tree-hand-done.ts — 次に打つ手の窓の「完成」(S-145i、スイッチ handDone) を出すかの決め。
 * 出す条件は箱の「完成」と同じ (setDone が付けられる箱 = 手・戻り・分かれ目が無い当たり・分かれ目・いずれかの結果の箱、まだ完成でない)。
 * デイリーの挑戦の木は口 setHandDoneOk で物差し (完成を押した時の精査 D-35b ③ と同じ) を渡し、満たす箱だけ出す。シミュは物差しを持たない
 */
import { shallowRef } from "vue";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";

type DoneOk = (doc: TreeDoc, boxId: string) => boolean;
const gate = shallowRef<DoneOk | null>(null);
/** デイリーの挑戦の木が置く (外す時は null) */
export const setHandDoneOk = (fn: DoneOk | null): void => { gate.value = fn; };

/** その箱に窓の「完成」を出すか */
export function handDoneShown(doc: TreeDoc, boxId: string): boolean {
  const b = doc.boxes[boxId];
  if (!b || b.hand || b.back || b.split || b.done === "main") return false;
  if (b.out !== "hit" && b.out !== "branch" && b.out !== "any") return false; // setDone (tree-model) と同じ箱だけ
  const ok = gate.value;
  return !ok || ok(doc, boxId);
}
