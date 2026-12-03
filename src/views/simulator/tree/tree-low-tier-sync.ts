/**
 * tree-low-tier-sync.ts — 「<狙い> 低ティア MOD」の箱 (S-33g) をそろえる。11-16 から木に低ティアの箱は作らず、低いティアで付いた人は
 * 回す時に「予期せぬ狙い MOD」の止まりになる (tree-low-tier の lowTierStopOf)。手を決めた時・外した時に、人の決め (手・人が付けた ↩・完成 / 失敗) の無い低ティアの箱を消す。
 * 11-28 に足した「<狙い> が低い段で付いた」の自動の箱 (鍵 lt:) は 11-29 にやめた (オーナー「必要のない所にもつけてるし…今まで通り低ティアつきました報告でおk」)。
 * 整理のたび・開いた時に、人の決めの無い低ティアの箱を全部消す (dropLowTierBoxes)。鍵の無い古い打てない箱 (打てず止まり、G10) も同じ。
 * (S-33g ⑤、スイッチ lowTierNet、12-03 要望 8ae7e05d) 前の手で低い段で付いた狙いを持ったまま、その狙いを ☑ した手へ着く人がいる手の下にだけ、
 * 未設定の低ティアの箱を出す (要るかの決めは tree-low-tier-net)。要らなくなった物は人の決めが無ければ消す
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { frameOfDoc } from "../../../services/simulator/tree/tree-frame";
import { isLowTierBox, lowTierNetOn } from "../../../services/simulator/tree/tree-low-tier";
import { lowTierNeeds } from "../../../services/simulator/tree/tree-low-tier-net";
import { holdDocSig } from "../../../services/simulator/tree/tree-sample";
import { flag, type Flag } from "../../../web/release-flags";

/** 箱 id の手の結果の低ティアの箱のうち、人の決めの無い物を消す (want にある鍵は残す)。消したら true */
function syncOne(d: TreeDoc, id: string, want?: ReadonlySet<string>): boolean {
  const b = d.boxes[id];
  if (!b) return false;
  let changed = false;
  for (const o of [...b.outs]) {
    const c = d.boxes[o];
    // 鍵の無い古い打てない箱 (前の版の「エッセンスと同じ MOD」= 打てず止まり、今は作らない) も同じ片付け (sim-rules-hand G10、12-03 朝)
    if (!c || !(isLowTierBox(c) || (c.out === "blocked" && !c.junkKey))) continue;
    if (want && isLowTierBox(c) && want.has(c.junkKey!)) continue;
    if (!c.hand && (!c.back || c.autoBack) && !c.done) { drop(d, subtree(d, c.id)); b.outs = b.outs.filter((x) => x !== c.id); changed = true; }
  }
  return changed;
}

/** 箱 at と、その上・下の手のある箱の低ティアの箱を片付ける (手を決めた後・外した後)。スイッチ lowTierNet の下は低ティアの箱を整理 (dropLowTierBoxes) に任せる */
export function syncLowTier(_data: PatchData, d: TreeDoc, at: string | null): void {
  if (!at || !d.boxes[at]) return;
  const keep = lowTierNetOn() ? new Set(Object.values(d.boxes).flatMap((c) => (isLowTierBox(c) ? [c.junkKey!] : []))) : undefined;
  for (let p = d.boxes[at]?.parent ? d.boxes[d.boxes[at]!.parent!] : undefined; p; p = p.parent ? d.boxes[p.parent] : undefined) if (p.hand) syncOne(d, p.id, keep);
  for (const id of subtree(d, at)) if (d.boxes[id]?.hand) syncOne(d, id, keep);
}

/**
 * 手のある箱ごとに、人の決めの無い低ティアの箱を消す (整理のたび・開いた時)。木を変えたら true。
 * data を渡し、スイッチ lowTierNet が入っている時は、要る手の下に未設定の低ティアの箱を足し、要る物は消さない (S-33g ⑤)
 */
export function dropLowTierBoxes(d: TreeDoc, data?: PatchData): boolean {
  const want = new Map<string, Set<string>>();
  if (data && lowTierNetOn()) {
    const fr = frameOfDoc(data, d), frameOf = (x: string) => { const g = fr.frames.get(x); return g && !g.note ? g : undefined; };
    const needs = (): void => { for (const b of Object.values(d.boxes)) if (b.hand) { const n = lowTierNeeds(data, d, b.id, frameOf); if (n.size) want.set(b.id, new Set(n.keys())); } };
    // (スイッチ tidyQuick) 決めるだけで木は変えないので、木が変わらない間 (holdDocSig) の中で回す = 狙いの一覧・見本の鍵を作り直さない (答えは同じ。12-04 r/s0hIXAlm)
    if (flag("tidyQuick" as Flag)) holdDocSig(d, needs, true); else needs();
  }
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    if (!b.hand) continue;
    const ks = want.get(b.id);
    if (syncOne(d, b.id, data && lowTierNetOn() ? ks ?? new Set() : undefined)) changed = true;
    for (const o of b.outs) { const c = d.boxes[o]; if (c && ks && isLowTierBox(c) && c.autoBack && !c.hand) { c.back = null; delete c.autoBack; delete c.merged; changed = true; } } // 自動の ↩ は付けない (人が手を置く未設定の箱)
    for (const k of ks ?? []) if (!b.outs.some((o) => isLowTierBox(d.boxes[o]) && d.boxes[o]!.junkKey === k)) { addOut(d, b.id, "blocked", k); changed = true; }
  }
  return changed;
}
