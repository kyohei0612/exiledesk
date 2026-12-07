/**
 * tree-keep-held.ts — (スイッチ keepHeldMark、sim-rules-hand C2b) 残したい MOD の札で打った後も ☑ に残すのは、打つ前の品に付いていた物だけ。
 * 要望 e738844b (12-06 オーナー、100 人回しで 2 人止まり): 「カオスオーブ (雷耐性を残す)」の箱で、打つ前に雷耐性の無い人に雷耐性が新しく付くと、
 * 結果の分け (hand C2 = 打つ前の狙いとこの手の ☑ だけで分ける) は外れなのに、回す時の ☑ (tree-judge の nextAimed) は残したい MOD の札を
 * そのまま足して雷耐性を狙いに数え、外れの箱の見本 (外れ MOD) と中身が合わず「行き先と中身が違います」で止まった。
 * 新しく付いた同じ MOD は外れ (残したい MOD は「残す」物で、付ける狙いではない)
 * (スイッチ keepSwapMiss、C2c) 打つ前に ☑ の無かった (外れの) 同じ MOD が、手で消えて付き直した時も外れ: 付いていた物そのものが残った時だけ ☑ に上げる。
 * 要望 e738844b の残り 5 人 (17 段目 b170): 冒涜で付いた雷耐性 (印なし) をカオスが消し、普通の雷耐性が付き直した人が ☑ に上がり、どの箱とも中身が合わず止まった
 */
import { flag, type Flag } from "../../../web/release-flags";
import { markOf } from "./tree-ele-mark";
import { aimOpts, targetsOf } from "./tree-sample";
import { isAimMod } from "./tree-aim";
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import type { Aim, TreeDoc } from "./tree-model";

/** 打つ前と打った後 (C2c で見る物。prev = 打つ前の人の ☑) */
export type KeepSwap = { data: PatchData; prev: ReadonlySet<string>; before: StageItem; after: StageItem };

/** 残したい MOD の札 keep のうち、打つ前の品に付いていた札 (on = 打つ前の品に付いている狙いの印。無い・スイッチの外は keep のまま) */
export function keepHeld(doc: TreeDoc, keep: Aim[] | null | undefined, on: ReadonlySet<string> | null | undefined, sw?: KeepSwap): Aim[] | null | undefined {
  if (!keep || !on || !flag("keepHeldMark")) return keep;
  return keep.filter((a) => on.has(markOf(doc, a)) && (!sw || !flag("keepSwapMiss" as Flag) || sw.prev.has(markOf(doc, a)) || stayed(sw, a)));
}
/** 打つ前の品で札 a に当たる MOD のどれかが、打った後にそのまま (同じ側・段・冒涜・値) 残っているか */
function stayed(sw: KeepSwap, a: Aim): boolean {
  const ts = targetsOf(sw.data, [a]), o = aimOpts(sw.data), id = (m: StageMod): string => JSON.stringify([m.modId, m.side, m.tierIndex, !!m.desecrated, !!m.fractured, !!m.unrevealed, m.values]);
  const after = new Set([...sw.after.prefixes, ...sw.after.suffixes].map(id));
  return [...sw.before.prefixes, ...sw.before.suffixes].some((m) => isAimMod(m, ts, o) && after.has(id(m)));
}
