/**
 * 品質 23% を買って結晶の「安い」の境目 (A-31b、オーナー 12-25「23％品質が安くてコラプト結晶も安い時の決まり事がシーズンが進むにつれて自動で判断したいよね」→「両方作る」の案 A)
 *
 * 境目 = 23% を 1 個買って結晶を打つ 1 回の期待の収支が 0 になる 23% の値段
 *      = 当たり (前提 A-32 の crystalHitLevel) × (完成品 − 原石) + 外れを売る分 − 結晶。
 * 当たりの率や外れの扱いは字で書かず、「品質 23% を買って結晶」の道の計算 (model-routes の buy23Route) から逆に出す:
 *   1 回の期待の収支 ev = 境目 − 23% の値段 なので、境目 = ev + 23% の値段。
 * 今の相場 (完成品・原石・結晶) と前提で決まるので、シーズンが進んでも決め直す数は無い。
 * 一番得な道の選び方は変えない (これは「なぜ得か」を読む字だけ)。
 */
import { evaluateRoutes, type CorruptParams, type MaterialPrices, type SalePrices, type SocketPlan, type Unlisted } from "./model";

/** 安い = 境目の 80% 以下・ほぼ境目 = 80〜100%・高い = 境目より上 (外れ・破壊のぶれと、買い増すと値が上がる分の余裕) */
export const CHEAP_RATIO = 0.8;
export type Buy23Kind = "cheap" | "near" | "high";

export interface Buy23Line {
  /** 境目の 23% の値段 (高貴)。0 以下 = いくらでも赤字 */
  line: number;
  /** 今の 23% の値段 (高貴) */
  price: number;
  /** 23% ÷ 境目 (境目が 0 以下なら Infinity) */
  ratio: number;
  kind: Buy23Kind;
}

/**
 * 境目を出す。23% か完成品の値段が空・出品なし (A-34) の時、道が計算できない時 (結晶・原石の相場が無い) は null = 出さない
 */
export function buy23Line(m: MaterialPrices, s: SalePrices, p: CorruptParams, sockets: SocketPlan = 5, no: Unlisted = {}): Buy23Line | null {
  const price = s.quality23;
  if (price == null || !(price > 0) || s.finished == null || !(s.finished > 0) || no.quality23 || no.finished) return null;
  const r = evaluateRoutes(m, s, p, undefined, sockets, no).find((x) => x.id === "buy23");
  if (!r?.ok) return null;
  const line = r.ev + price;
  const ratio = line > 0 ? price / line : Number.POSITIVE_INFINITY;
  const kind: Buy23Kind = ratio <= CHEAP_RATIO + 1e-9 ? "cheap" : ratio <= 1 + 1e-9 ? "near" : "high";
  return { line, price, ratio, kind };
}
