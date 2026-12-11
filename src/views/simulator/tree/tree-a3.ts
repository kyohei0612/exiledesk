/**
 * tree-a3.ts — 案 3「人が流れる」の見た目 (スイッチ treeFx、view G9。オーナー 12-11「これはツリー作成からこの形ね」) の木の中の印。
 * 見た目は src/styles/tree-a3.css (デザイン、部品 .a3-*。web/tree-fx.ts が読む)。ここは箱の種類・札の色の名前を決めるだけ。中身の欄は今のまま全部出す (オーナーの厳守)。
 * デイリーの中の木は今のまま (treeFx() がデイリーで null)。
 */
import { tr } from "../../../i18n/lang";
import type { TreeBox } from "../../../services/simulator/tree/tree-model";
import { treeFx } from "./use-tree-fx";

/** 案 3 の見た目か (描き面を作る時に 1 回読む。開発版のスイッチの時だけ) */
export const a3On = (): boolean => !!treeFx();
/** 箱の種類 (data-a3)。2 つ狙いの片方だけ当たりは外れ (題の札と同じ) */
export function a3Type(b: TreeBox, half: boolean): "start" | "hit" | "junk" | "any" | "branch" {
  if (b.out === "start") return "start";
  if (half) return "junk";
  if (b.out === "hit" || b.out === "junkGone" || b.out === "pass") return "hit";
  if (b.out === "any") return "any";
  if (b.out === "branch") return "branch";
  return "junk";
}
/** 箱の中の 1 行目の種類の名前 (当たりの箱・外れの箱・打った後の箱・スタート・分かれ目の先…) */
export const a3Kind = (b: TreeBox, look: { ja: string; en: string }): string => tr(b.out === "start" || b.out === "branch" ? look.ja : `${look.ja}の箱`, look.en);
