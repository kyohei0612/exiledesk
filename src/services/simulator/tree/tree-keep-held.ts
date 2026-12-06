/**
 * tree-keep-held.ts — (スイッチ keepHeldMark、sim-rules-hand C2b) 残したい MOD の札で打った後も ☑ に残すのは、打つ前の品に付いていた物だけ。
 * 要望 e738844b (12-06 オーナー、100 人回しで 2 人止まり): 「カオスオーブ (雷耐性を残す)」の箱で、打つ前に雷耐性の無い人に雷耐性が新しく付くと、
 * 結果の分け (hand C2 = 打つ前の狙いとこの手の ☑ だけで分ける) は外れなのに、回す時の ☑ (tree-judge の nextAimed) は残したい MOD の札を
 * そのまま足して雷耐性を狙いに数え、外れの箱の見本 (外れ MOD) と中身が合わず「行き先と中身が違います」で止まった。
 * 新しく付いた同じ MOD は外れ (残したい MOD は「残す」物で、付ける狙いではない)
 */
import { flag, type Flag } from "../../../web/release-flags";
import { markOf } from "./tree-ele-mark";
import type { Aim, TreeDoc } from "./tree-model";

/** 残したい MOD の札 keep のうち、打つ前の品に付いていた札 (on = 打つ前の品に付いている狙いの印。無い・スイッチの外は keep のまま) */
export function keepHeld(doc: TreeDoc, keep: Aim[] | null | undefined, on: ReadonlySet<string> | null | undefined): Aim[] | null | undefined {
  if (!keep || !on || !flag("keepHeldMark" as Flag)) return keep;
  return keep.filter((a) => on.has(markOf(doc, a)));
}
