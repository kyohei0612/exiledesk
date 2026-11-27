/**
 * tree-low-kind.ts — 狙い A の系統で A に当たらない MOD の見分け (S-33g ①④、スイッチ lowTierBranch)。
 * low = A と同じ MOD の低い段 (A が T3 なら T4 以下)、other = 同じ系統の別の MOD (例: 投射物スキルのレベルを狙うスピアに近接スキルのレベル S1。段は足りていて A を塞ぐ)。
 * 11-28 オーナー「題も直して…低いティアってわかりづらいから狙い以下でまずそこ表示」(b34 は other なのに「低い段で付いた」と出た)。判定は外れの式 (isMissMod) と系統 (E-11a)・当たりの式 (isAimMod) だけ
 */
import type { PatchData, StageItem, StageMod } from "../../../services/craft-stage/engine";
import { hasFamily } from "../../../services/mods/mod-rules";
import { isAimMod } from "../../../services/simulator/tree/tree-aim";
import { aimFams } from "../../../services/simulator/tree/tree-junk-frame";
import { isMissMod, missAims } from "../../../services/simulator/tree/tree-miss";
import type { Aim } from "../../../services/simulator/tree/tree-model";
import { aimOpts, targetsOf } from "../../../services/simulator/tree/tree-sample";

export type LowKind = "low" | "other";

/** MOD m が狙い a の系統で a に当たらない時の種類 (系統が違う・当たる・「いずれか」の狙いは null) */
export function lowKindOf(d: PatchData, m: StageMod, a: Aim): LowKind | null {
  const md = d.mods.get(m.modId);
  if (a.anyEle || !md || m.unrevealed || !aimFams(d, a).some((f) => hasFamily(md, f)) || !isMissMod(m, missAims(d, [a]))) return null;
  // 段を問わない同じ狙い (段 99 = どの段でも当たり) に当たれば、同じ MOD の低い段
  return isAimMod(m, targetsOf(d, [{ ...a, tier: 99 }]), aimOpts(d)) ? "low" : "other";
}

/** 品 it で狙い a の系統を塞いでいる MOD の種類 (無ければ null。low を先に見る) */
export function lowKindOn(d: PatchData, it: StageItem, a: Aim): LowKind | null {
  const ks = [...it.prefixes, ...it.suffixes].map((m) => lowKindOf(d, m, a));
  return ks.includes("low") ? "low" : ks.includes("other") ? "other" : null;
}
