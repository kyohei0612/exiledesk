/**
 * tree-low-tier-sync.ts — 「<狙い> 低ティア MOD」の箱 (S-33g) をそろえる。11-16 から木に低ティアの箱は作らず、低いティアで付いた人は
 * 回す時に「予期せぬ狙い MOD」の止まりになる (tree-low-tier の lowTierStopOf)。手を決めた時・外した時に、人の決め (手・人が付けた ↩・完成 / 失敗) の無い低ティアの箱を消す。
 * 11-28 に足した「<狙い> が低い段で付いた」の自動の箱 (鍵 lt:) は 11-29 にやめた (オーナー「必要のない所にもつけてるし…今まで通り低ティアつきました報告でおk」)。
 * 整理のたび・開いた時に、人の決めの無い低ティアの箱を全部消す (dropLowTierBoxes)。鍵の無い古い打てない箱 (打てず止まり、G10) も同じ
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { isLowTierBox } from "../../../services/simulator/tree/tree-low-tier";

/** 箱 id の手の結果の低ティアの箱のうち、人の決めの無い物を消す。消したら true */
function syncOne(d: TreeDoc, id: string): boolean {
  const b = d.boxes[id];
  if (!b) return false;
  let changed = false;
  for (const o of [...b.outs]) {
    const c = d.boxes[o];
    // 鍵の無い古い打てない箱 (前の版の「エッセンスと同じ MOD」= 打てず止まり、今は作らない) も同じ片付け (sim-rules-hand G10、12-03 朝)
    if (!c || !(isLowTierBox(c) || (c.out === "blocked" && !c.junkKey))) continue;
    if (!c.hand && (!c.back || c.autoBack) && !c.done) { drop(d, [c.id]); b.outs = b.outs.filter((x) => x !== c.id); changed = true; }
  }
  return changed;
}

/** 箱 at と、その上・下の手のある箱の低ティアの箱を片付ける (手を決めた後・外した後) */
export function syncLowTier(_data: PatchData, d: TreeDoc, at: string | null): void {
  if (!at || !d.boxes[at]) return;
  for (let p = d.boxes[at]?.parent ? d.boxes[d.boxes[at]!.parent!] : undefined; p; p = p.parent ? d.boxes[p.parent] : undefined) if (p.hand) syncOne(d, p.id);
  for (const id of subtree(d, at)) if (d.boxes[id]?.hand) syncOne(d, id);
}

/** 手のある箱ごとに、人の決めの無い低ティアの箱を消す (整理のたび・開いた時。11-28 の自動の箱の片付け)。木を変えたら true */
export function dropLowTierBoxes(d: TreeDoc): boolean {
  let changed = false;
  for (const b of Object.values(d.boxes)) if (b.hand && syncOne(d, b.id)) changed = true;
  return changed;
}
