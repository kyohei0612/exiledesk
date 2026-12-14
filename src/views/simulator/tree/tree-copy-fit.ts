/**
 * tree-copy-fit.ts — 兄弟枠で写す手の設定が、写した先の品で意味を持つか (S-190d、11-17、係 f の #7・#8・#9)。
 * 打てるか (tree-copy-block の handBlockAt) とは別: 打てても、残したい MOD・☑ の狙い・神の目標が写した先の品に合わなければ写さず空のまま。
 * 見本は箱の代表の品 (sampleOf seed 1、handBlockAt と同じ)。見本が作れない箱は写さない
 */
import type { PatchData, StageItem } from "../../../services/craft-stage/engine";
import { aimHeldOn } from "../../../services/simulator/tree/tree-aim";
import { sampleOf } from "../../../services/simulator/tree/tree-sample";
import type { Hand, TreeDoc } from "../../../services/simulator/tree/tree-model";

/** 段を問わない狙い (T の数が大きいほど下の段、aimHeldOn は「この段以上」) */
const ANY_TIER = 99;
const itemOf = (data: PatchData, d: TreeDoc, id: string): StageItem | null => { try { return sampleOf(data, d, id, 1)?.item ?? null; } catch { return null; } };

/**
 * 手 h を id の箱へ写してよいか: 神の目標は写す先の品に目標の MOD が全部ある時だけ (#9)。
 * 前の ① 残したい MOD (#7)・③ ☑ の候補 (#8) の比べは次の箱の比べ (run E6、copyToMates) に含まれるので 12-14 にスイッチ sibNext の古い道と一緒に消した (G-56)
 */
export function fitsAt(data: PatchData, d: TreeDoc, id: string, h: Hand): boolean {
  const it = itemOf(data, d, id);
  if (!it) return false;
  // 神の目標の MOD が付いているか (段は問わない = 一番下の段まで、エンジンの aimHeldOn)
  if (h.targets?.length && !h.targets.every((t) => aimHeldOn(data, it, { modId: t.modId, tier: ANY_TIER }))) return false;
  return true;
}
