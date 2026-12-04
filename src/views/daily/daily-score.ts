/**
 * daily-score.ts — 順位のスコア (D-02b、11-11 オーナー「スコア（費用÷完成率）を出して順位付けしようか」)。
 * スコア = 完成 1 個あたりの費用 ÷ 完成率 (割合)。SQUARE_FROM (12-01) の日からは ÷ 完成率² (11-30 オーナー案 C。28%・7.9 神 → 100.8、100% は費用のまま)。小さいほど上、同じスコア (0.1 で丸めた数) なら使った時間の短い人、時間も同じなら先に出した人
 * (11-11 オーナー「その場合かかった時間で優劣決めておk」)。
 * 画面の順位 (daily-api の rankOf)・サーバーの順位の並べ (server/live/src/daily/api.ts)・締めの台本 (scripts/_daily-roll-entry.ts)・シェアの順位 (daily-share) が同じここを呼ぶ。
 * 効くのは SCORE_FROM の日から。前の締めた日の順位・称号は費用の順 (同じなら先に出した人) のまま
 */
import { DAY_GATES, RANK_LINE } from "./daily-rules-table";

/** スコアで並べる最初の日 ("YYYY-MM-DD")。まだ締めていない 11-11 のお題から (11-11 オーナー「その仕組み採用でスコアも採用。出しておk」) */
export const SCORE_FROM: string | null = DAY_GATES.score.from;

/** その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) がスコアで並べる日か。dev = 開発版の画面 (前の日もスコアで見せる) */
export function byScore(day: string, dev = false): boolean {
  const d = day.replace(/^d/, "");
  return dev || (SCORE_FROM != null && d >= SCORE_FROM);
}

/**
 * 完成率 0% の提出も順位に載せる最初の日 (D-35g、11-24 オーナー「流石に提出したらランキング乘らせよ」)。
 * 載せる所は完成した人 (スコアの順) の下、0% どうしは先に出した人が上。前の日の表・称号 (daily_results の place) は変えない
 */
export const ZERO_RANK_FROM = DAY_GATES.zeroRank.from;

/** その日 ("YYYY-MM-DD"、お題の id も可) が 0% の提出も順位に載せる日か */
export function zeroRanked(day: string): boolean {
  return day.replace(/^d/, "") >= ZERO_RANK_FROM;
}

/** 解決 (完成率 1% 以上 = SOLVE_RATE) か。順位の表の 0% の行 (D-35g) を見分ける */
const solvedRate = (rate: number): boolean => rate >= RANK_LINE.solveRate;

/**
 * 完成率を 2 乗で割る (÷ 完成率²) 最初の日 ("YYYY-MM-DD"、11-30 オーナー「次のお題から」)。これより前の日は旧式 (÷ 完成率) のまま並べる。日の定数はここ 1 か所
 */
export const SQUARE_FROM = DAY_GATES.square.from;

/** その日 ("YYYY-MM-DD"、お題の id も可) が新式 (÷ 完成率²) で並べる日か */
export function squaredDay(day: string): boolean {
  return day.replace(/^d/, "") >= SQUARE_FROM;
}

/** スコア (0.1 で丸め)。sq = 新式 (÷ 完成率²、squaredDay)、false は旧式 (÷ 完成率)。完成率 0 は null (順位に載らない) */
export function scoreOf(cost: number, rate: number, sq = false): number | null {
  if (!(rate > 0)) return null;
  return Math.round(sq ? (cost * 100000) / (rate * rate) : (cost * 1000) / rate) / 10;
}

/** 並べの鍵 (小さいほど上)。スコアの日はスコア、前の日は費用 */
function rankKey(cost: number, rate: number, score: boolean, sq: boolean): number {
  return score ? (scoreOf(cost, rate, sq) ?? Infinity) : cost;
}

/** 並べ (小さいほど上)。ms = 使った時間 (始めてから提出まで)、at = 出した時刻。スコアの日は 鍵 → 時間 → 出した時刻、前の日は 鍵 → 出した時刻。
 * at が無い所 (画面の表 = サーバーの並びのまま) は 0 で同じ扱い = 安定の並べ替えで元の順 */
export function rankCmp(a: { cost: number; rate: number; ms?: number; at?: number }, b: { cost: number; rate: number; ms?: number; at?: number }, score: boolean, sq = false): number {
  // 完成 0% の行 (D-35g) は完成した人の下、0% どうしは先に出した人 (at が無い画面の表はサーバーの並びのまま)
  const za = !solvedRate(a.rate), zb = !solvedRate(b.rate);
  if (za || zb) return za === zb ? (a.at ?? 0) - (b.at ?? 0) : za ? 1 : -1;
  return rankKey(a.cost, a.rate, score, sq) - rankKey(b.cost, b.rate, score, sq) || (score ? (a.ms ?? 0) - (b.ms ?? 0) : 0) || (a.at ?? 0) - (b.at ?? 0);
}

/** サーバーの SQL の並べ (daily_tries の列 t.cost・t.rate・t.started_at・t.submitted_at)。スコアは scoreOf と同じ丸め (0.1) で比べる */
export function rankOrderSql(score: boolean, zero = false, sq = false): string {
  const S = RANK_LINE.solveRate, s = sq ? "ROUND(t.cost * 100000.0 / (t.rate * t.rate)) / 10" : "ROUND(t.cost * 1000.0 / t.rate) / 10";
  // 0% も載せる日 (D-35g): 0% の行を下へ、0% どうしは出した時刻だけで並べる (rate 0 の割り算は SQLite で NULL = 上に来てしまう)
  if (zero) return score ? `t.rate < ${S}, CASE WHEN t.rate >= ${S} THEN ` + s + ` END, CASE WHEN t.rate >= ${S} THEN t.submitted_at - t.started_at END, t.submitted_at` : `t.rate < ${S}, CASE WHEN t.rate >= ${S} THEN t.cost END, t.submitted_at`;
  return score ? s + ", t.submitted_at - t.started_at, t.submitted_at" : "t.cost, t.submitted_at";
}

/** 順位に載る行の条件 (サーバーの SQL、daily_tries t)。検算で外れた行は除く。0% も載せる日は提出した行すべて、前の日は解決 (1% 以上) だけ */
export function rankWhereSql(topicId: string): string {
  return `t.cost IS NOT NULL AND (t.checked IS NULL OR t.checked >= 0) AND ${zeroRanked(topicId) ? "t.submitted_at IS NOT NULL" : `t.rate >= ${RANK_LINE.solveRate}`}`;
}
