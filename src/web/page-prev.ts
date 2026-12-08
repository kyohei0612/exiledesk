/**
 * page-prev.ts — 履歴の番号 (history.state の edIdx、page.ts) ごとのページを覚え、1 つ前のページを返す (スイッチ dailyPhoneFix、U-53d5。後でやる 27 = 要望 fb-8921f13c)
 * 要望のページの「← ○○へ戻る」を戻る (history.back) で閉じて履歴を積まないため、と縦の案内の「← 前の画面に戻る」が要望へ戻らないため。
 * 読み直しても残るよう sessionStorage に持つ (タブごと)。page.ts は 500 行の上限なので分けた
 */
import { flag } from "./release-flags";

const KEY = "exiledesk.pagePrev";
let pages: Record<string, string> = {};
try { pages = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, string>; } catch { /* 覚えられない端末は前のページが分からないだけ */ }

/** 履歴の i 番目は p (積む・置き換える・戻る / 進む・最初に page.ts が呼ぶ) */
export function notePage(i: number, p: string): void {
  pages[i] = p;
  try { sessionStorage.setItem(KEY, JSON.stringify(pages)); } catch { /* 同上 */ }
}
const here = (): number => { const n = (history.state as { edIdx?: unknown } | null)?.edIdx; return typeof n === "number" ? n : 0; };
/** 1 つ前のページ (分からなければ null) */
export const prevPage = (): string | null => pages[here() - 1] ?? null;
/** 縦の案内の「前の画面に戻る」で戻らない (1 つ前が要望のページ = 戻ると要望へ行き来する) */
export const prevIsFeedback = (): boolean => flag("dailyPhoneFix") && prevPage() === "page=feedback";
/**
 * 要望のページを閉じる時、開いた時に積んだ履歴なら戻るで閉じる (積まない)。閉じたら true。
 * 今が要望で、1 つ前のページが分かっていて要望でない時だけ
 */
export function backFromFeedback(): boolean {
  if (!flag("dailyPhoneFix") || pages[here()] !== "page=feedback") return false;
  const prev = prevPage();
  if (prev === null || prev === "page=feedback") return false;
  history.back();
  return true;
}
