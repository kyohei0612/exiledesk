/**
 * tree-unset.ts — 未設定の数え 1 つ (辞書「未設定」・F-01、sim-rules-end 原則 2・A3・A4・A8)。
 * 下の帯の「未設定 n 個」・最終チェックの鍵 (TreeRunBar の unsetLock = ハズレ整理の step "unset")・最終チェックの合格・一覧の見出しはみなこれで数える。
 * 数えるのは未設定の知らせ (isUnset) の出た描いた箱 (畳み・重ねの裏・隠した外れは数えない)。
 * 箱の無い知らせ (要確認の札がスタートに落ちた orphan、boxId "") は数えない (数えると直す箱が無く二度と合格できない。12-03 朝に聞く)
 */
import type { TreeDoc } from "./tree-model";
import { unsetIssues, type CheckIssue } from "./tree-check";
import { isUnset } from "./tree-confirm";
import { stripHidden } from "./tree-strip-fold";
import { nextCmp } from "./tree-ideal-first";

/** 未設定の箱 (上の段から、同じ段は左から = 帯の「次へ」の順) */
export function unsetIds(d: TreeDoc, issues: readonly CheckIssue[] | null | undefined): string[] {
  const hid = stripHidden(d);
  return [...new Set((issues ?? []).filter((x) => isUnset(x) && d.boxes[x.boxId] && !hid.has(x.boxId)).map((x) => x.boxId))].sort(nextCmp(d)); // buildHitsFirst の ① は当たりの道を左の枝から深く (S-142r)
}
/** 見本を使わず形だけで数えた未設定の箱 (台本の比べ用。画面は最終チェックの結果も入れた unsetIds) */
export const unsetBoxes = (d: TreeDoc): string[] => unsetIds(d, unsetIssues(d));
