/**
 * hole-check.ts — 「最終チェック」の言葉と、合格まで「100 人回す」を止める理由 (S-70。どの画面・チュートリアルでも同じ文)。
 * オーナー 10-31「100人はそれまで灰色やね　ホバー時にテスト合格後みたいな感じでやればええやろ」。前の名前「穴チェック」は 11-29 にやめた (オーナー「穴チェックは削除では？」)
 */
import { tr } from "../../../i18n/lang";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";

/** 回している間 */
export const finalBusy = (): string => tr("最終チェック中…", "Final check running…");
/** 最終チェック (S-70。前の名前「穴チェック」は 11-29 にやめた、オーナー「穴チェックは削除では？」) */
export const finalName = (): string => tr("最終チェック", "Final check");
export const finalTitle = (): string => tr("最終チェック: ハズレを整理してから、人を回さずツリーの全部の枠を 2 周辿って未設定・止まり・行き先の無い結果・輪を探す。未設定が 0 で 100 人回せる", "Final check: sort the misses, then walk every frame of the tree twice without running anyone to find unset boxes, stops, results with nowhere to go and loops. Zero unset unlocks the 100-run");
/** 最終チェックの押せない訳 (未設定が残る間、S-192 ③、スイッチ finalLock。シミュとデイリーで同じ = オーナー 11-28「最終チェックは押せないよね仕様はそろえて絶対。」) */
export const finalUnsetWhy = (n: number): string => tr(`未設定が ${n} 個残っている`, `${n} unset left`);
export const finalLockedWhy = (): string => tr("最終チェックに合格すると回せる", "Pass the final check to run");
/**
 * 未設定の数 (左上の札・赤い札・一覧の見出し・下の帯・スマホで同じ文と同じ数、11-08 オーナー「足りない所と下の未設定の数字が合わない。未設定に合わせて」)。
 * 数は困り事の出た箱の数 (1 つの箱に 2 行あっても 1)。数えは issueGroups の長さ
 */
export const holesCount = (n: number): string => tr(`未設定 ${n} 個`, `${n} unset`); // 下の帯 (stopConfirm の「未設定 n 個・次へ」)・押せない訳「未設定が n 個残っている」と同じ数え方 (S-89b、12-02 に「つ」から揃えた)
/** 一覧の上の説明 (11-08 オーナー OK の文。12-02 に今の流れ = 未設定 0 → 最終チェック → 合格で回す に合わせた、S-89b ③) */
export const holesWhat = (): string => tr("!の付いた箱です。全部直すと最終チェックを押せます。行を押すとその箱へ移ります", "Boxes marked !. Fix them all to run the final check. Click a row to go to the box");
/** 箱ごとにまとめた困り事 (boxId "" = 箱の無い物、木の側の不具合など。1 つにまとめて最後に置く) */
export type IssueGroup<T extends { boxId: string }> = { boxId: string; rows: T[] };
/** 困り事を箱ごとにまとめる (上の段から、同じ段は左から)。今の木に無い箱の物は箱の無い組へ */
export function issueGroups<T extends { boxId: string }>(issues: readonly T[] | null | undefined, doc: TreeDoc): IssueGroup<T>[] {
  const by = new Map<string, T[]>();
  for (const x of issues ?? []) { const k = doc.boxes[x.boxId] ? x.boxId : ""; by.set(k, [...(by.get(k) ?? []), x]); }
  const at = (id: string): [number, number] => { const b = doc.boxes[id]; return b ? [b.y, b.x] : [Infinity, Infinity]; };
  return [...by].map(([boxId, rows]) => ({ boxId, rows })).sort((a, z) => at(a.boxId)[0] - at(z.boxId)[0] || at(a.boxId)[1] - at(z.boxId)[1]);
}
/** 走行の人数のまとめ (帯) */
export const driveSum = (n: number, done: number): string => tr(`最終チェック ${n} 人: 完成 ${done} 人`, `Final check ${n} runs: ${done} finished`);
/** 走行の結果のまとめの見出し */
export const driveHead = (n: number): string => tr(`最終チェック ${n} 人の結果`, `Final check: ${n} runs`);
/** 「100 人回す」を押せない理由 (PC は乗せた時、スマホは下の帯の上に文) */
export const runLockedWhy = (busy: boolean, holes: number, confirm = 0): string => (busy
  ? tr("最終チェック中。合格すると回せる", "Final check running. You can run once it passes")
  : holes ? tr(`最終チェックに合格すると回せる。未設定 ${holes} 個を直す`, `Pass the final check to run. Fix the ${holes} unset`)
  // 要確認 (S-201 ③): 直すか「このままでいい」を押すと回せる
  : confirm ? tr(`要確認 ${confirm} つを見て、直すか「このままでいい」を押すと回せる`, `Review the ${confirm} item(s): fix them or press Keep as is to run`)
  : tr("最終チェックに合格すると回せる", "Pass the final check to run"));
