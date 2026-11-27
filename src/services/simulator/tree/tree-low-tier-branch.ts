/**
 * tree-low-tier-branch.ts — 「<狙い> が低い段で付いた」の箱が要るか (S-33g ①、スイッチ lowTierBranch、オーナー 11-28「要確認てか未設定でだすでしょそれは最終チェックで
 * 判明した奴なんだから。理想は予測不可が100人回しででないことだね」)。狙い A を ☑ した付け足す / 入れ替える手で A が低い段で付いた人は、外れの箱へ進むと
 * 以後 A が付かないまま後の A を ☑ した付け足す手 (高貴・冒涜・エッセンス) で輪になる (やふやふさんの木 b73 → b86/b98 の冒涜、957 回)。
 * その手の外れの道から、A の系統を消せる手 (カオス・消去・無効化など) を通らずに A を ☑ した付け足す手へ着く時だけ、その手の結果に 3 本目の未設定の箱を出す。
 * 消せるかはエンジン (stepOutcomes) で、低い段の A を持つ見本の品に手を当てて A の系統が消える結果があるかだけ (お告げ込み。光のお告げの消去は冒涜の MOD しか消さない等)。
 * 道の途中で品のほかの MOD は変わるが、見るのは A が残るかだけなので最初の見本の品のまま当てる
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { stepOutcomes } from "../../simulator/sim-engine";
import { boxAims, type Aim, type TreeBox, type TreeDoc } from "./tree-model";
import { sameAim, sameAimMod } from "./tree-hand-core";
import { effectOf, engineOmens, PICK_EFFECTS } from "./tree-hands";
import { holdsLowTier } from "./tree-low-tier";
import { sampleOf } from "./tree-sample";

/** 箱 b の手の当たりの箱の狙い (☑)。「いずれかの元素耐性」(S-10h) は 1 元素の低い段でほかの元素が塞がらないので見ない */
const pickedOf = (doc: TreeDoc, b: TreeBox): Aim[] => b.outs.flatMap((id) => { const c = doc.boxes[id]; return c?.out === "hit" ? boxAims(c) : []; }).filter((a) => !a.anyEle);
/**
 * 手 h が低い段の A を消せる手か: 入れ替える・消す手 (カオス・消去・無効化。手の種類 swap / remove) で、低い段の A を持つ品に当てると A の系統が消える結果がある時
 * (打てない品は消せない側)。付け足す手 (高貴・冒涜) とエッセンスは数えない: 満杯の品の古代の骨の冒涜は MOD を 1 つ入れ替えるが、空きができた後の冒涜は消さず輪になる
 * (やふやふさんの木 b86 は消せて b98 は消せない)。これらは道の終わりの「A を ☑ した付け足す手」の側
 */
function removes(data: PatchData, low: StageItem, h: NonNullable<TreeBox["hand"]>, a: Aim): boolean {
  const e = effectOf(h.currency);
  if (e !== "swap" && e !== "remove") return false;
  return (stepOutcomes(data, low, h.currency, engineOmens(h)) ?? []).some((o) => !o.void && !holdsLowTier(data, o.item, a));
}
/** 箱 bId の代表の品に手を当てた結果のうち、打つ前は持たない低い段の A を持つ品 (無ければ null = その手で低い段は付かない) */
function lowItemOf(data: PatchData, doc: TreeDoc, bId: string, a: Aim): StageItem | null {
  const b = doc.boxes[bId], s = sampleOf(data, doc, bId, 1);
  if (!b?.hand || s.note === "none" || s.note?.startsWith("cant:") || holdsLowTier(data, s.item, a)) return null;
  return (stepOutcomes(data, s.item, b.hand.currency, engineOmens(b.hand)) ?? []).find((o) => !o.void && holdsLowTier(data, o.item, a))?.item ?? null;
}
/** 箱 b の外れの道 (当たり・狙いが消えた・塞がったを除く結果の箱の下、↩ も辿る) から、A を消せる手を通らずに A を ☑ した付け足す手へ着くか */
function reachesAimHand(data: PatchData, doc: TreeDoc, b: TreeBox, a: Aim, low: StageItem): boolean {
  const seen = new Set<string>();
  const todo = b.outs.filter((id) => { const o = doc.boxes[id]?.out; return o !== "hit" && o !== "lost" && o !== "blocked"; });
  while (todo.length && seen.size < 400) {
    const id = todo.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const x = doc.boxes[id];
    if (!x) continue;
    if (!x.hand) { if (x.back) todo.push(x.back); continue; }
    const e = effectOf(x.hand.currency);
    if (removes(data, low, x.hand, a)) continue;
    if ((e === "add" || e === "essence") && pickedOf(doc, x).some((y) => sameAimMod(data, y, a))) return true; // 段は問わない (同じ系統は 1 つ)
    todo.push(...x.outs);
  }
  return false;
}
/** 箱 bId の手で ☑ した狙いのうち「<A> が低い段で付いた」の箱が要る物 (付け足す / 入れ替える手だけ。エッセンス / 合金は S-33e ⑧ が受ける) */
export function lowTierBranchAims(data: PatchData, doc: TreeDoc, bId: string): Aim[] {
  const b = doc.boxes[bId];
  if (!b?.hand || !PICK_EFFECTS.includes(effectOf(b.hand.currency))) return [];
  const out: Aim[] = [];
  for (const a of pickedOf(doc, b)) {
    if (out.some((x) => sameAim(data, x, a))) continue;
    const low = lowItemOf(data, doc, bId, a);
    if (low && reachesAimHand(data, doc, b, a, low)) out.push(a);
  }
  return out;
}
