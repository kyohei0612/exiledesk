/**
 * vaal-cur.ts — ヴァールの天秤の画面では高貴を使わない (カオスと神だけ、A-33・U-49g、ジェム部長 12-27)
 *
 * オーナー 12-27 (結晶 60 個で「高貴 7,548 個」と出たのを見て)「そーなるのか、現実的やないな、高貴は捨ててカオス以上にしようか
 * 指標ジェムでは高貴は表示させなくていいや」(ブラック 274 経由)。
 *   - 単位はカオスか神。1 カオスより安い物はカオスの小数 (0.32 カオス)。中の計算は高貴建てのまま
 *   - 前に高貴で打って覚えた値は消さず、今のレートでカオスに直して出す (額は変えない)
 *   - 表示通貨 (アプリ全体で共通の displayCurrency) で高貴を選んでいても、天秤の中ではカオスで書く
 * 単位を決める所 (one-unit.ts の unitFor・inUnit、素材・値段・予算・収支の欄の単位) はみなここを通す。自動ジェム監視の画面は通さない (今回は触らない)
 */
import { rateOf, type DisplayCurrency } from "../../state/display-currency";

/** 天秤で使う単位 (高貴はカオスに) */
export type VaalCur = Exclude<DisplayCurrency, "exalted">;
export const VAAL_CURS: readonly VaalCur[] = ["chaos", "divine"];

export function vaalCur(c: DisplayCurrency | null | undefined): VaalCur {
  return c === "divine" ? "divine" : "chaos";
}

/** 1 以上になる一番大きい単位 (神 → カオス)。1 カオスより安い物もカオス (額が無ければ神) */
export function vaalFair(exalted: number | null | undefined): VaalCur {
  if (exalted == null || !Number.isFinite(exalted) || exalted === 0) return "divine";
  return Math.abs(exalted) >= rateOf("divine") ? "divine" : "chaos";
}

/** 打って覚えた数と単位を天秤の単位に (高貴で打った物は今のレートでカオスに直す。額は変えない) */
export function vaalTyped<T extends { v: number | null; c: DisplayCurrency }>(t: T): T {
  if (t.c !== "exalted") return t;
  return { ...t, v: t.v == null ? null : (t.v * rateOf("exalted")) / rateOf("chaos"), c: "chaos" };
}
