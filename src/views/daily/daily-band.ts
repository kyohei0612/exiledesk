/**
 * 提出の 1 個あたりの運の幅 (D-56c) の決まりで、画面とサーバーが共有する物 (daily-recipe-size.ts と同じ置き方)。
 * 幅そのものの出し方 (100 人の引き直し) はシミュの 1 か所の関数。ここは「出すか」と「受けるか」の線だけ
 */

/** 幅を出す完成率の下限 (%)。これ未満は画面も幅を出さず (順位の吹き出し D-50l の「完成が低いので幅は出しません」)、提出でも送らず、サーバーも受けない (オーナー 12-05 夜「ア」) */
export const BAND_RATE_MIN = 80;
/** 上の端の上限 = 送った 1 個あたりの何倍まで */
export const BAND_HI_MAX = 3;

const r1 = (x: number): number => Math.round(x * 10) / 10;

/**
 * 幅 `[下の端, 上の端]` を検査して (lo, hi) にする (0.1 の丸め)。合わない・無い時は null (提出は受けて、幅だけ空)。
 * 0 ≤ 下の端 ≤ 1 個あたり ≤ 上の端 ≤ 1 個あたりの 3 倍 (比べは 0.1 の丸めの後)・完成率 80% 以上
 */
export function bandOf(v: unknown, cost: number, rate: number): { lo: number; hi: number } | null {
  if (!Array.isArray(v) || v.length !== 2 || !(rate >= BAND_RATE_MIN)) return null;
  const [a, b] = v.map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(cost)) return null;
  const lo = r1(a), hi = r1(b), c = r1(cost);
  return lo >= 0 && lo <= c && c <= hi && hi <= r1(c * BAND_HI_MAX) ? { lo, hi } : null;
}
