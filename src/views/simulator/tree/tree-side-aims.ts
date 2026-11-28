/**
 * tree-side-aims.ts — 当たりの箱の横の ＋ (当たりを横に足す) で足せる狙い (10-26 夜オーナー: 本番で ＋ を押しただけで箱ができ、
 * もう付いている MOD しか無い箱が足された)。完成の狙いのうち、前の箱 (親) でもう付いていない・親の手で付きうる・横の箱でまだ選んでいない物。
 * 横の箱でもう選んでいる狙い (takenBeside) を TreeModPick が読む
 */
import { aimKey, boxAims, type TreeDoc } from "../../../services/simulator/tree/tree-model";

/** 横の箱 (同じ親の結果の当たり) でもう選んでいる狙いの鍵。except = 選び直している箱 (自分の狙いは選べる) */
export function takenBeside(doc: TreeDoc, boxId: string, except: string | null): Set<string> {
  const p = doc.boxes[doc.boxes[boxId]?.parent ?? ""];
  return new Set((p?.outs ?? []).filter((o) => o !== except).flatMap((o) => { const c = doc.boxes[o]; return c?.out === "hit" ? boxAims(c) : []; }).map(aimKey));
}
