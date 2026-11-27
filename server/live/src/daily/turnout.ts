/**
 * お題ごとの参加の数と諦めた人の並び (D-50f・D-50g)。`daily_tries` の今の列 (started_at・submitted_at・gave_up_at) を数えるだけ。
 * 名前は返さない (諦めた人の一覧は匿名 = 画面が「失敗エグザイルA」… と振る、オーナー 11-14「匿名性がいいから失敗エグザイルA で表示」)。
 * 始める前の諦め (今日のレシピを見るために諦めた人 = 始めた時刻と諦めた時刻が同じ、D-50c) は挑戦に数えない。
 */
import { SUBMIT_GRACE_MS, TIME_LIMIT_MS } from "./time";

export type TurnRow = { topic_id: string; started_at: number; submitted_at: number | null; gave_up_at: number | null; /** 挑戦中の控えを最後に受けた時刻 (daily_live.at、D-57b)。控えの無い人は無し */ last_at?: number | null };
/** tried = 挑戦した人 (始める前の諦めを除く) = submitted + gaveUp + timeout + playing。away = playing のうち離席の人 (D-50g2、away を付けて数えた時だけ。tried・playing には入ったまま = 引くのは画面) */
export type Turnout = { tried: number; submitted: number; gaveUp: number; timeout: number; playing: number; away?: number };
/** 離席 (D-50g2): 最後のデイリーの手 (控えを最後に受けた時刻、無ければ始めた時刻) からこれだけ何もしていない人 */
export const AWAY_MS = 3600e3;
/** 諦めた人の 1 行: ms = 始めてから諦めまで (時間切れは 1 時間)、timeout = 時間切れ */
export type OutRow = { ms: number; timeout?: true };

/** end = 行の時間の終わり (D-39e、2 コースの時はコースごと。無ければ始めてから 1 時間)。away = 離席を数える (初心者だけ、D-50g2) */
export function turnoutOf(rows: TurnRow[], now: number, end: (r: TurnRow) => number = (r) => r.started_at + TIME_LIMIT_MS, away = false): { counts: Turnout; out: OutRow[] } {
  const counts: Turnout = { tried: 0, submitted: 0, gaveUp: 0, timeout: 0, playing: 0, ...(away ? { away: 0 } : {}) };
  const out: OutRow[] = [];
  for (const r of rows) {
    if (r.submitted_at) { counts.tried++; counts.submitted++; continue; }
    if (r.gave_up_at) {
      if (r.gave_up_at <= r.started_at) continue; // 始める前の諦め
      counts.tried++; counts.gaveUp++;
      out.push({ ms: Math.min(r.gave_up_at - r.started_at, end(r) - r.started_at) });
      continue;
    }
    counts.tried++;
    if (now > end(r) + SUBMIT_GRACE_MS) { counts.timeout++; out.push({ ms: end(r) - r.started_at, timeout: true }); }
    else {
      counts.playing++;
      if (away && now - Math.max(r.started_at, r.last_at ?? 0) > AWAY_MS) counts.away!++;
    }
  }
  // 粘った時間の長い順 (同じなら時間切れが先)
  out.sort((a, b) => b.ms - a.ms || Number(!!b.timeout) - Number(!!a.timeout));
  return { counts, out };
}
