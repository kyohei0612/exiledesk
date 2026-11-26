/**
 * デイリーの時計 (D-01・D-32)。src/views/daily/daily-api.ts と同じ決まり: 日は 16:00 JST 区切り、スタートは 14:50 まで、挑戦は実際の時計で 1 時間。
 * 時刻は全部サーバーの時計 (端末の報告に頼らない、D-32)
 */
const JST = 9 * 3600_000, H16 = 16 * 3600_000, DAY = 24 * 3600_000;
const START_CLOSE = 22 * 3600_000 + 50 * 60_000;
export const TIME_LIMIT_MS = 60 * 60 * 1000;
/** 提出はサーバーの始めた時刻から 1 時間 + 30 秒まで (D-56) */
export const SUBMIT_GRACE_MS = 30_000;
/** 順位に載る完成率の下限 (%、D-02)。11-09 から 1 人でも完成すれば載る (100 人回しなので 1%、前は 90) */
export const SOLVE_RATE = 1;

export const dayNoOf = (now: number): number => Math.floor((now + JST - H16) / DAY);
export const dayName = (no: number): string => new Date(no * DAY).toISOString().slice(0, 10);
export const dayNoOfName = (s: string): number => Math.round(Date.parse(`${s}T00:00:00Z`) / DAY);
/** 0 = 月 */
export const weekdayOf = (no: number): number => (new Date(no * DAY).getUTCDay() + 6) % 7;
/** その日が始まる時刻 (16:00 JST) */
export const startAt = (no: number): number => no * DAY + H16 - JST;
export const idOf = (no: number): string => `d${dayName(no)}`;
export const noOfId = (id: string): number | null => (/^d\d{4}-\d\d-\d\d$/.test(id) ? dayNoOfName(id.slice(1)) : null);
export const canStartAt = (now: number): boolean => (now + JST - H16) % DAY < START_CLOSE;

/** 2 コースの時 (D-39e、列 0023 の D1): ハード = 75 分・14:45 まで、初心者 = 時間の上限なし (16:00 で時間切れ)・15:00 まで。画面の daily-api.ts と同じ式 */
export const HARD_LIMIT_MS = 75 * 60_000;
const CLOSE_OF = { hard: 22 * 3600_000 + 45 * 60_000, easy: 23 * 3600_000 } as const;
/** そのコースを今始められるか (two = 2 コースの時。でなければ今までの 14:50) */
export const canStartCourse = (now: number, course: "hard" | "easy", two: boolean): boolean => (two ? (now + JST - H16) % DAY < CLOSE_OF[course] : canStartAt(now));
/** 挑戦の時間の終わり (この時刻 + SUBMIT_GRACE_MS まで提出を受ける)。初心者は始めた日の次の 16:00 */
export const endOf = (startedAt: number, course: "hard" | "easy", two: boolean): number =>
  !two ? startedAt + TIME_LIMIT_MS : course === "easy" ? startAt(dayNoOf(startedAt) + 1) : startedAt + HARD_LIMIT_MS;
/** その日の週 (月曜の day) */
export const weekOf = (no: number): string => dayName(no - weekdayOf(no));

/** 回す種 (D-34)。同じ日なら同じ種 */
export function seedOfDay(day: string): number {
  let h = 2166136261;
  for (const c of `seed:${day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
