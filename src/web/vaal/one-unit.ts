/**
 * one-unit.ts — ヴァールの天秤 (Web) の 1 つの札・表の中を 1 つの通貨で書く (U-49g、12-21 ジェム部長の確かめ ③ UX の 6)
 * 表示通貨「適正」は額ごとに 神 → カオス → 高貴 と段を下げるので、同じ札に「18.8 カオス」と「7.62 神」が並んでいた。
 * 札の中で一番大きい額に合う通貨を 1 つ選び、札の中の額はみなその通貨で書く (神・カオス・高貴を選んでいる時はその通貨のまま)
 */
import { currencyJa, displayCurrency, fmtNum, rateOf, type DisplayCurrency } from "../../state/display-currency";
import { tidyMoney } from "../../views/gem-corrupt/ui";
import { vaalCur } from "./vaal-cur";

/** 額の並びに合う通貨 1 つ (一番大きい額で決める。額が無ければ表示通貨) */
export function unitFor(vals: readonly (number | null | undefined)[]): DisplayCurrency {
  const big = Math.max(0, ...vals.filter((x): x is number => x != null && Number.isFinite(x)).map(Math.abs));
  // 天秤では高貴を使わない (カオスか神、1 カオスより安い物はカオスの小数。オーナー 12-27、vaal-cur.ts)
  return vaalCur(big > 0 ? displayCurrency.unit(big).cur : displayCurrency.cur.value);
}

/** 決めた通貨で書く ("+12.5 神")。signed で + を付ける */
export function inUnit(n: number | null | undefined, c0: DisplayCurrency, signed = false): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const c = vaalCur(c0);
  const v = n / rateOf(c);
  // 千の区切り・末尾の 0・全角の「−」はジェム部長の tidyMoney にそろえる (12-22 総当たり I)
  return tidyMoney(`${signed && v > 0 ? "+" : ""}${fmtNum(v)} ${currencyJa(c)}`);
}
