/**
 * tree-low-tier-sync.ts — 「<狙い> 低ティア MOD」の箱 (S-33g) をそろえる。11-16 から木に低ティアの箱は作らず、低いティアで付いた人は
 * 回す時に「予期せぬ狙い MOD」の止まりになる (tree-low-tier の lowTierStopOf)。手を決めた時・外した時に、人の決め (手・人が付けた ↩・完成 / 失敗) の無い低ティアの箱を消す。
 * スイッチ lowTierBranch の間は、整理 (S-201 ①) のたびに要る箱 (services の tree-low-tier-branch が決める) を未設定で足し、要らない物を消す (S-33g ①、オーナー 11-28)
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { isLowTierBox, lowTierKey } from "../../../services/simulator/tree/tree-low-tier";
import { lowTierBranchAims } from "../../../services/simulator/tree/tree-low-tier-branch";
import { flag } from "../../../web/release-flags";

/** 箱 id の手の結果の低ティアの箱のうち、鍵が keep に無く人の決めの無い物を消す。消したら true */
function syncOne(d: TreeDoc, id: string, keep: ReadonlySet<string> = new Set()): boolean {
  const b = d.boxes[id];
  if (!b) return false;
  let changed = false;
  for (const o of [...b.outs]) {
    const c = d.boxes[o];
    if (!c || !isLowTierBox(c) || keep.has(c.junkKey!)) continue;
    if (!c.hand && (!c.back || c.autoBack) && !c.done) { drop(d, [c.id]); b.outs = b.outs.filter((x) => x !== c.id); changed = true; }
  }
  return changed;
}

/** 箱 at と、その上・下の手のある箱の低ティアの箱を片付ける (手を決めた後・外した後)。スイッチ lowTierBranch の間は整理の syncLowTierBranch がそろえる */
export function syncLowTier(_data: PatchData, d: TreeDoc, at: string | null): void {
  if (!at || !d.boxes[at] || flag("lowTierBranch")) return;
  for (let p = d.boxes[at]?.parent ? d.boxes[d.boxes[at]!.parent!] : undefined; p; p = p.parent ? d.boxes[p.parent] : undefined) if (p.hand) syncOne(d, p.id);
  for (const id of subtree(d, at)) if (d.boxes[id]?.hand) syncOne(d, id);
}

/** (スイッチ lowTierBranch) 手のある箱ごとに「<狙い> が低い段で付いた」の箱を要る物は未設定で足し、要らない物は人の決めが無ければ消す。木を変えたら true */
export function syncLowTierBranch(data: PatchData, d: TreeDoc): boolean {
  if (!flag("lowTierBranch")) return false;
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    if (!b.hand) continue;
    const keys = new Set(lowTierBranchAims(data, d, b.id).map(lowTierKey));
    if (syncOne(d, b.id, keys)) changed = true;
    for (const k of keys) if (!b.outs.some((o) => d.boxes[o]?.junkKey === k && isLowTierBox(d.boxes[o]))) { addOut(d, b.id, "blocked", k); changed = true; }
  }
  return changed;
}
