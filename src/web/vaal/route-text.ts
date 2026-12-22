/**
 * route-text.ts — ヴァールの天秤 (Web) の ③ の札 (RouteCards) と「他の結果」(RouteMore) で一緒に使う字 (U-49g、12-22 練り直し デザイン部長)
 * 計算はしない (数はジェム部長の budgetRisk・roi の結果を use-vaal-web の RouteView で受けるだけ)
 */
import { tr } from "../../i18n/lang";
import { tidyMoney, unit } from "../../views/gem-corrupt/ui";
import type { RouteView, VaalWeb } from "./use-vaal-web";

/** 完成品を買う道 = 0 の基準 (札は出さない、12-22) */
export const isBase = (x: RouteView): boolean => x.r.id === "buyFinished";
/** 予算が 1 回分に届かない時の言い方 (英語は "Not enough budget"、12-22 3 回目の確かめ) */
export const overBudget = (): string => tr("予算不足", "Not enough budget");
/** 英語の回数の単数・複数 ("1 try" / "2 tries") */
export const triesEn = (n: number): string => (n === 1 ? "try" : "tries");
const byBudget = (v: VaalWeb): boolean => v.compareMode.value === "budget";
/** 回数・個数も千の区切り (予算が大きく単価が小さいと「約 32938 回」と出ていた、12-22 総当たり2) */
const cnt = (n: number): string => tidyMoney(String(n));
/** 「2,000 高貴」(千の区切りは tidyMoney、12-22 総当たり2 = I と同じ) */
export const budgetText = (v: VaalWeb): string => tidyMoney(`${v.budgetDisplay.value} ${unit.value}`);
/**
 * 「10 回やると」「100 神 入れると 約 6 回」(比べる量は回数と予算のどちらも選べる。予算は道ごとに回せる回数が違うので札ごとに出す。
 * オーナー 12-22「予算と回数どっちもいけるようにしてくれ」)
 */
export function runLabel(v: VaalWeb, x?: RouteView | null): string {
  if (!byBudget(v)) return `${v.attempts.value} ${tr("回やると", triesEn(v.attempts.value))}`;
  // 道を渡したのに回数が無い = 予算が 1 回分に届かない (「… 入れると」で切れていた、12-22 4 回目の確かめ)
  const n = x?.run
    ? tr(` 約 ${cnt(x.run.attempts)} 回`, ` (~${cnt(x.run.attempts)} ${triesEn(x.run.attempts)})`)
    : x
      ? tr(` · ${overBudget()}`, ` · ${overBudget()}`)
      : "";
  return tr(`${budgetText(v)} 入れると${n}`, `Putting in ${budgetText(v)}${n}`);
}
/**
 * n 回 (か予算の回数) でできる完成品の見込みの個数 = 回数 × 完成の率 (budgetRisk の expectedFinished)。
 * 10 以上は整数・1 以上は小数 1 桁・0.01 以上は小数 2 桁 (約 0.09 個)・それより少なければ「0.01 個未満」・できない道は「0 個」
 */
export function finishedText(x: RouteView): string {
  const n = x.run?.expectedFinished ?? 0;
  if (!(n > 0)) return tr("完成品 0 個", "0 finished");
  if (n < 0.01) return tr("完成品 0.01 個未満", "<0.01 finished");
  const s = n >= 10 ? cnt(Math.round(n)) : n >= 1 ? n.toFixed(1) : n.toFixed(2);
  return tr(`完成品 約 ${s} 個`, `~${s} finished`);
}
/** 「10 回の費用」(予算の時は予算で回せる回数 = 「約 6 回の費用」) */
export function costLabel(x: RouteView, v?: VaalWeb): string {
  const n = x.run?.attempts ?? 0;
  const about = v && byBudget(v) ? tr("約 ", "~") : "";
  return tr(`${about}${cnt(n)} 回の費用`, `Cost of ${about}${cnt(n)} ${triesEn(n)}`);
}
/**
 * 答えの大きな数字の下の「10 回やると完成品 約 2.5 個 · 収支の期待値」「100 神 入れると 約 6 回 · 完成品 約 1.5 個 · 収支の期待値」
 * (オーナー 12-22「10回やって完成１つなのか２つなのかもわからんし」。1 回あたりの数は出さない)
 */
export function expLabel(v: VaalWeb, x: RouteView): string {
  const sep = byBudget(v) ? " · " : tr("", ": ");
  return `${runLabel(v, x)}${sep}${finishedText(x)} · ${tr("収支の期待値", "expected profit")}`;
}
/** 大きな数字の横の「/ 10 回」「/ 100 神 (約 6 回)」 */
export function perLabel(v: VaalWeb, x: RouteView): string {
  if (!byBudget(v)) return `/ ${v.attempts.value} ${tr("回", triesEn(v.attempts.value))}`;
  return `/ ${budgetText(v)}${x.run ? tr(` (約 ${cnt(x.run.attempts)} 回)`, ` (~${cnt(x.run.attempts)} ${triesEn(x.run.attempts)})`) : ""}`;
}
/**
 * 予算不足の理由の 1 行「予算 5 神 では レベル 21 のジェム 1 個 (…) も買えない」(買う道は買う物、自作は 1 回分の素材)。
 * 額は 1 回の期待費用 (買う物 + 結晶など)。完成品の道だけでなく全部の道で出す (12-22 3 回目の確かめ)
 */
export function shortReason(v: VaalWeb, x: RouteView, cost: string): string {
  const what: Record<string, [string, string]> = {
    buyFinished: ["完成品 1 個", "one finished gem"],
    buy21: ["レベル 21 のジェム 1 個と結晶", "one level 21 gem and a crystal"],
    buy23: ["品質 23% のジェム 1 個と結晶", "one 23% quality gem and a crystal"],
  };
  const [ja, en] = what[x.r.id] ?? ["1 回分の素材", "one try's materials"];
  return tr(`予算 ${budgetText(v)} では${ja} (${cost}) も買えない。予算を上げてください`, `A budget of ${budgetText(v)} can't buy ${en} (${cost}). Raise the budget`);
}
