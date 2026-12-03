/**
 * tree-junk-tidy.ts — ハズレ整理の流れの状態 (run A0〜S-198)。状態は木から決める。保存しない: 開いた時は組み直しが整理まで済ませる (S-196)
 */
import { nextCmp } from "./tree-ideal-first";
import { idealHidden } from "./tree-ideal-hide";
import type { OutKind, TreeBox, TreeDoc } from "./tree-model";

/** 外れの道 = 狙いを持って打って狙い通りにいかなかった結果 (外れ・狙いが消えた)。狙い無しの結果 (打った後・消去の外れが消えた) は入れない (end D1。消去もほかの手と同じ、11-04) */
const JUNK: ReadonlySet<OutKind | "start"> = new Set(["junk", "lost"]);
/** 外れの道の箱。自動の ↩ はほかの結果の箱と同じく付く (sim-rules-end D1)。同じ枠探し (tree-same-frame・tree-rebuild の linkLeftovers) が拾う箱 (end D1) */
export const junkPath = (b: TreeBox): boolean => JUNK.has(b.out);
const open = (b: TreeBox): boolean => !b.hand && !b.back && !b.done && !b.split;
/**
 * 手・↩・分かれ目・完成 / 失敗の無い箱 (隠す外れ end A3 は外す)。並べ方 (tree-place の出たばかりの子の順) だけが使う。
 * 未設定の数え (帯・最終チェックの鍵・合格) はこれでなく tree-unset の unsetIds (12-03 に 1 つにまとめた、辞書 F-01)
 */
export const bareBoxes = (d: TreeDoc): string[] => Object.values(d.boxes).filter((b) => open(b) && !idealHidden(d).has(b.id)).map((b) => b.id).sort(nextCmp(d)); // buildHitsFirst の ① は当たりの道を左の枝から深く (S-142r)
/** ボタンの状態 (end A7): unset = 未設定 n つ (押す物が無い)、check = 最終チェック。整理は木を変えるたびに走るので「ハズレ整理」の状態は無い (end A11 ①)。決めるのは use-junk-tidy (tree-unset の数え) */
export type TidyStep = "tidy" | "unset" | "check";
/**
 * 完成を押した後・整理を押した後は全部グレーにして、次に押す物だけ光らせる。合格まで保つ (S-198)。開いただけの木は出さない (S-196)。
 * 木を組める画面ではいつもこの流れ (run A11。窓の幅・端末で分けない。前の「見るだけの幅では出さない」tidyOn は 11-29 に消した)
 */
export const guideOn = (d: TreeDoc): boolean => Object.values(d.boxes).some((b) => b.done === "main" && b.doneNow);
