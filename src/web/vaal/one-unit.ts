/**
 * one-unit.ts — ヴァールの天秤 (Web) の額の単位 (U-49g)
 * 表示通貨「適正」の額は、どこでもその額だけで単位を決める = 1 以上の一番大きい単位 (神 → カオス、1 カオスより安い物はカオスの小数)。
 * 答えの「+0.936 神」を「+23.2 カオス」と書く (オーナー 12-27「期待値のとこ0.9とかなってるけど適正やないの？ならカオスのはず」)。
 * 12-21 の「札の中を一番大きい額の 1 つの通貨にそろえる」は置き換えた。表示通貨で神・カオスを選んでいる時はその通貨のまま
 */
import { currencyJa, displayCurrency, fmtNum, rateOf, type DisplayCurrency } from "../../state/display-currency";
import { tidyMoney } from "../../views/gem-corrupt/ui";
import { vaalCur } from "./vaal-cur";

/** 額に合う通貨 (並びを渡すと一番大きい額で決める。額が無ければ表示通貨)。額を書く所は fair を使い、1 つの額だけで決める */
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

/** その額だけで単位を決めて書く (適正 = 1 以上の一番大きい単位、12-27)。signed で + を付ける */
export function fair(n: number | null | undefined, signed = false): string {
  return inUnit(n, unitFor([n]), signed);
}
