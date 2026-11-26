/**
 * tree-swap-mid.ts — パーフェクトエッセンス (アビスのエッセンスも) の途中の狙い (S-29、スイッチ無しの直し、オーナー 11-27「Ｃでしょうがない。」)。
 * パーフェクトエッセンスの手の後は、残したい MOD で選ばなかった元の MOD も名前の印のまま (消えた物だけ外れる、tree-judge の nextAimed)。
 * 完成形の狙いは消えると「狙いが消えた」に分かれるが、完成形に無い途中の狙い (単体で選んだ火・冷気・雷耐性 = 耐性フラックスの先など) は消えても外れが消えたと同じ枝だった。
 * それで残った人 (名前の印) と消えた人 (外れが残る) が 1 つの箱に着き、最終チェックの網 (S-201f) が止め、回すと 1 割ほどの人が下の手の行き先で止まった
 * (やふやふさんのツリー②・要望 c607952d、11-27 sim-abyss-full)。その途中の狙いを、打つ前の品に名前の印で付いている時だけ、結果の数え (tree-outcome の beforeCounts) の狙いに足す
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { aimHeldOn } from "./tree-aim";
import { sameAimMod } from "./tree-hand-core";
import { markOf } from "./tree-ele-mark";
import { isSwapEssence } from "./tree-keep";
import { singleEleAims } from "./tree-veil";
import type { Aim, Hand, TreeDoc } from "./tree-model";

/** 手 h (残したい MOD を決めたパーフェクトエッセンス) で、消えたら「狙いが消えた」に数える途中の狙い (完成形・残したい MOD に無く、打つ前の品に名前の印で付いている物) */
export function swapMidAims(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, aimed: ReadonlySet<string> | null | undefined): Aim[] {
  // 残したい MOD が無い (全部消えてよい) 手は消えた MOD ごとの e: の鍵 (S-29) のまま
  if (!aimed || !h?.keep?.length || !isSwapEssence(h)) return [];
  const goals = doc.memoAims ?? [], keep = h.keep;
  return singleEleAims(doc).filter((a) => aimed.has(markOf(doc, a)) && !goals.some((g) => !g.anyEle && sameAimMod(data, g, a)) && !keep.some((k) => sameAimMod(data, k, a)) && aimHeldOn(data, before, a, { sameText: true }));
}
