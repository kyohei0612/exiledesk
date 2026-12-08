/**
 * tree-keep-held.ts — (スイッチ keepHeldMark、sim-rules-hand C2b) 残したい MOD の札で打った後も ☑ に残すのは、打つ前の品に付いていた物だけ。
 * 要望 e738844b (12-06 オーナー、100 人回しで 2 人止まり): 「カオスオーブ (雷耐性を残す)」の箱で、打つ前に雷耐性の無い人に雷耐性が新しく付くと、
 * 結果の分け (hand C2 = 打つ前の狙いとこの手の ☑ だけで分ける) は外れなのに、回す時の ☑ (tree-judge の nextAimed) は残したい MOD の札を
 * そのまま足して雷耐性を狙いに数え、外れの箱の見本 (外れ MOD) と中身が合わず「行き先と中身が違います」で止まった。
 * 新しく付いた同じ MOD は外れ (残したい MOD は「残す」物で、付ける狙いではない)
 */
import { flag } from "../../../web/release-flags";
import { markOf } from "./tree-ele-mark";
import { aimHeldOn } from "./tree-aim";
import { heldGoal } from "./tree-frac-dual";
import { frameOfDoc } from "./tree-frame";
import type { PatchData, StageItem } from "../../craft-stage/engine";
import type { Aim, TreeDoc } from "./tree-model";

/** 配置 (frameTree) を作っている途中か。途中は代表の品どうしで合わせる物が無いので、合流先の合わせ (keepAtBox) をしない (回り込まない) */
export const FRAMING = { n: 0 };

/** 残したい MOD の札 keep のうち、打つ前の品に付いていた札 (on = 打つ前の品に付いている狙いの印。無い・スイッチの外は keep のまま) */
export function keepHeld(doc: TreeDoc, keep: Aim[] | null | undefined, on: ReadonlySet<string> | null | undefined): Aim[] | null | undefined {
  if (!keep || !on || !flag("keepHeldMark")) return keep;
  return keep.filter((a) => on.has(markOf(doc, a)));
}
/**
 * (end D4b、スイッチ liftKeepTo) 合流した人の ☑ は合流先の箱に合わせる: 回す時の人の残したい MOD を、手の箱 boxId の代表の品に付いている札だけにする
 * (札ごとに品で見る = 完成形の狙いでない MOD も付いていれば残す。on = 完成形の狙いの印を品から引く口)。箱の手の ☑ (保存・画面) は書き換えない。
 * オーナー 12-08「合流箱があったら上書きしちゃったらダメだもんね合流した際に」「(合流した人の ☑ を合流先に合わせるだけ) にした方がバグりづらいのでは？」。
 * 前は箱の手の ☑ を整理のたびに絞り (keepToBox)、r/s0hIXAlm の 10 段目の消去の「火 / 冷 / 雷耐性を残す」を消して要確認 3 で回せなくなった (0.1.887 の見張り)。
 * 狙いが消えたの箱 (消えた狙いを見ずに人を受ける) は見ない
 */
export function keepAtBox(data: PatchData, doc: TreeDoc, keep: Aim[] | null | undefined, boxId: string | null | undefined, on: (it: StageItem) => ReadonlySet<string>): Aim[] | null | undefined {
  const b = boxId ? doc.boxes[boxId] : undefined;
  if (!keep?.length || !b || b.out === "lost" || FRAMING.n > 0 || !flag("liftKeepTo")) return keep;
  const f = frameOfDoc(data, doc).frames.get(b.id);
  if (!f) return keep;
  const g = on(f.item);
  return keep.filter((a) => g.has(markOf(doc, a)) || aimHeldOn(data, f.item, heldGoal(a, f.item), { sameText: true }));
}
