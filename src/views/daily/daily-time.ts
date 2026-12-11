/**
 * daily-time.ts — デイリーの時計の式 (D-01・D-32・D-39e)。server/live/src/daily/time.ts と同じ決まり (数は同じ表 COURSE_CLOCK から): 日は 16:00 JST 区切り、
 * 1 コースの時はスタート 14:50 まで・1 時間、2 コースの時 (2 コースの表のサーバー) はハード 75 分・14:45 まで、初心者は 16:00 まで・15:00 まで。
 * 時刻と 1 日 1 回の正はサーバー (D-32)。ここは純粋な式だけ (2 コースかは呼ぶ側が渡す)。時間と締め切りの数は表 COURSE_CLOCK (daily-rules-table.ts) が正で、サーバーも同じ表を読む
 */
import { COURSE_CLOCK, closeMsOf } from "./daily-rules-table";

export const TIME_LIMIT_MS = COURSE_CLOCK.one.limitMin * 60_000;
export const JST = 9 * 3600_000, H16 = 16 * 3600_000, DAY = 24 * 3600_000;
/** スタートの締め切り = 16:00 から 22 時間 50 分 = 14:50 (D-01) */
const START_CLOSE = closeMsOf(COURSE_CLOCK.one.closeAt);
/** 16:00 JST 区切りの日の番号。その日の 16:00 の日付で呼ぶ */
export const dayNoOf = (now: number): number => Math.floor((now + JST - H16) / DAY);
export const idOf = (no: number): string => `d${new Date(no * DAY).toISOString().slice(0, 10)}`;
/** 今スタートできる時間か (16:00〜14:50) */
export const canStartAt = (now: number): boolean => (now + JST - H16) % DAY < START_CLOSE;
/** 次の切り替え (16:00) と今日のスタートの締め切り (14:50) までの ms。締め切りを過ぎたら close は 0 */
export function untilRefresh(now: number, closeAt = START_CLOSE): { next: number; close: number } {
  const into = (now + JST - H16) % DAY;
  return { next: DAY - into, close: Math.max(0, closeAt - into) };
}
export const todayId = (now = Date.now()): string => idOf(dayNoOf(now));

/** ハードの時間 (D-39e)。HARD_MIN は画面の字に使う分の数 */
export const HARD_MIN = COURSE_CLOCK.hard.limitMin;
export const HARD_LIMIT_MS = HARD_MIN * 60_000;
/** コースごとの始めの締め切り = 16:00 からの ms (ハード 14:45・初心者 15:00) */
export const CLOSE_OF = { hard: closeMsOf(COURSE_CLOCK.hard.closeAt), easy: closeMsOf(COURSE_CLOCK.easy.closeAt) } as const;
/** 締め切りの字 (D-39e)。one = 1 コースの日 */
export const CLOSE_TEXT = { one: COURSE_CLOCK.one.closeAt, hard: COURSE_CLOCK.hard.closeAt, easy: COURSE_CLOCK.easy.closeAt } as const;
/** 両方 (1 コースの日はその 1 つ) を締めた後の字 (D-39e)。数は COURSE_CLOCK の 1 か所から作る */
export function closedText(two: boolean): { ja: string; en: string } {
  return two
    ? { ja: `今日のスタートは締めた (ハード ${CLOSE_TEXT.hard}・初心者 ${CLOSE_TEXT.easy})。次のお題は 16:00。`, en: `Today's start has closed (Hard ${CLOSE_TEXT.hard}, Beginner ${CLOSE_TEXT.easy}). The next challenge opens at 16:00.` }
    : { ja: `今日のスタートは ${CLOSE_TEXT.one} で締めた。次のお題は 16:00。`, en: `Today's start closed at ${CLOSE_TEXT.one}. The next challenge opens at 16:00.` };
}
/** そのコースを今始められるか (two = 2 コース。でなければ今までの 14:50) */
export const startOk = (now: number, course: "hard" | "easy", two: boolean): boolean => (two ? (now + JST - H16) % DAY < CLOSE_OF[course] : canStartAt(now));
/** 挑戦の時間の終わり: サーバーの endsAt、無ければ 2 コースの式 (初心者は次の 16:00・ハードは 75 分)、それも無ければ 1 時間 */
export function endOf(t: { startedAt: number; course?: "easy"; endsAt?: number }, two: boolean): number {
  if (t.endsAt) return t.endsAt;
  if (!two) return t.startedAt + TIME_LIMIT_MS;
  return t.course === "easy" ? (dayNoOf(t.startedAt) + 1) * DAY + H16 - JST : t.startedAt + HARD_LIMIT_MS;
}
