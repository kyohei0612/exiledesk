/**
 * tree-hand-bulk.ts — 手の窓の「同じ手の箱 n 個もまとめて替える」(sim-rules-hand A8、スイッチ handBulk。オーナー 12-06 夜「まとめて変えれる手の札」→ 案 ア)。
 * ☑ の入切は窓 (TreeHandPage) が持ち、決めた時に SimTreePage の pickHand が同じ edit の中で pickBulk を呼ぶ = 1 つ戻すで全部戻る。
 * 置き方は手の窓の決定と同じ applyPick (tree-chaos-skip と同じ)。それぞれの箱の ☑ の狙いはその箱のまま
 */
import { ref } from "vue";
import type { PatchData } from "../../../services/craft-stage/engine";
import { sameHand, type Aim, type Hand, type HandKind, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { sampleOf } from "../../../services/simulator/tree/tree-sample";
import { applyPick, holdLinks, onlyOf, problemOf } from "./tree-hand-plan";

/** 窓の ☑ (開くたびに外す、TreeHandPage が戻す) */
export const bulkOn = ref(false);

/** 同じ手のほかの箱 (自分・↩ の箱を除く) */
export function bulkMatesOf(d: TreeDoc, id: string): string[] {
  const cur = d.boxes[id]?.hand;
  if (!cur) return [];
  return Object.values(d.boxes).filter((b) => b.id !== id && !!b.hand && !b.back && sameHand(b.hand, cur)).map((b) => b.id);
}

/** その箱の今の ☑ の狙い (当たりの箱の狙い。狙い無しの手は空。TreeHandShelf の checked の既定と同じ読み) */
function aimsOfBox(d: TreeDoc, id: string): Aim[] {
  const b = d.boxes[id];
  if (!b?.hand || b.hand.free) return [];
  return b.outs.flatMap((o) => { const x = d.boxes[o]; return x?.out === "hit" && x.aim ? [x.aim] : []; });
}

/**
 * ほかの同じ手の箱にも同じ手を置く (呼ぶ側の edit の中で)。old = 替える前の手 (途中で替わった・消えた箱は飛ばす)。
 * 返すのは 替えた数・打てなくて残した数
 */
export function pickBulk(data: PatchData, d: TreeDoc, ids: readonly string[], old: Hand, h: Hand, kind: HandKind, pre: string | null): { done: number; skipped: number } {
  let done = 0, skipped = 0;
  for (const id of ids) {
    const b = d.boxes[id];
    if (!b?.hand || b.back || !sameHand(b.hand, old)) continue;
    const aims = aimsOfBox(d, id);
    if (problemOf(data, sampleOf(data, d, id, 1).item, h, aims)) { skipped++; continue; }
    holdLinks(() => applyPick(d, id, h, kind, aims, pre, onlyOf(data, d, id, h, pre, aims)));
    done++;
  }
  return { done, skipped };
}
