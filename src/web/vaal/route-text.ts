/**
 * route-text.ts — ヴァールの天秤 (Web) の ③ の札 (RouteCards) と「他の結果」(RouteMore) で一緒に使う字 (U-49g、12-22 練り直し デザイン部長)
 * 計算はしない (数はジェム部長の budgetRisk・roi の結果を use-vaal-web の RouteView で受けるだけ)
 */
import { tr } from "../../i18n/lang";
import { unit } from "../../views/gem-corrupt/ui";
import type { RouteView, VaalWeb } from "./use-vaal-web";

/** 完成品を買う道 = 0 の基準 (札は出さない、12-22) */
export const isBase = (x: RouteView): boolean => x.r.id === "buyFinished";
const byBudget = (v: VaalWeb): boolean => v.compareMode.value === "budget";
const budgetText = (v: VaalWeb): string => `${v.budgetDisplay.value} ${unit.value}`;
/** 「20 回やると」「予算 20 神 (19 回) でやると」 */
export function runLabel(v: VaalWeb, x?: RouteView | null): string {
  if (!byBudget(v)) return `${v.attempts.value} ${tr("回やると", "attempts")}`;
  const n = x?.run ? ` (${x.run.attempts} ${tr("回", "tries")})` : "";
  return tr(`予算 ${budgetText(v)}${n} でやると`, `With ${budgetText(v)}${n}`);
}
/** 答えの大きな数字の下の「20 回やった時の期待値」「予算 20 神 (19 回) でやった時の期待値」 */
export function expLabel(v: VaalWeb, x: RouteView): string {
  if (!byBudget(v)) return tr(`${v.attempts.value} 回やった時の期待値`, `Expected over ${v.attempts.value} tries`);
  const n = x.run ? ` (${x.run.attempts} ${tr("回", "tries")})` : "";
  return tr(`予算 ${budgetText(v)}${n} でやった時の期待値`, `Expected with ${budgetText(v)}${n}`);
}
/** 大きな数字の横の「/ 20 回」「/ 予算 20 神 (19 回)」 */
export function perLabel(v: VaalWeb, x: RouteView): string {
  if (!byBudget(v)) return `/ ${v.attempts.value} ${tr("回", "tries")}`;
  return `/ ${tr("予算", "budget")} ${budgetText(v)}${x.run ? ` (${x.run.attempts} ${tr("回", "tries")})` : ""}`;
}
