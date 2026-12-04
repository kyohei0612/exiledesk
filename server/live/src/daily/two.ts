/**
 * 2 コースの挑戦 (D-39e・D-39f・D-39g) のサーバーの所。表 (migrations/0023) のある D1 では、挑戦はお題ごと・コースごとに 1 回 (行の主キーにコース)。
 * 行を選ぶ・終わったかを見る・師範代 / 見習いの印を決めるのはここ 1 か所。表の無い D1 (two = false) は今までどおり 1 行だけ
 */
import { courseOf, type Course } from "./easy";
import { endOf, SUBMIT_GRACE_MS } from "./time";
import { markOfCourse } from "../../../../src/views/daily/daily-rows-table";

export type TwoRow = { course?: string | null; started_at: number; submitted_at: number | null; gave_up_at?: number | null };

/** 体の course (付けない = null = 続きから・今の行) */
export const wantOf = (v: unknown): Course | null => (v === "easy" || v === "hard" ? v : null);
/** 行の時間の終わり (D-39e) */
export const rowEnd = (r: TwoRow, two: boolean): number => endOf(r.started_at, courseOf(r.course), two);
/** 終わった行 (提出・諦め・時間切れ + 30 秒) */
export const rowEnded = (r: TwoRow, now: number, two: boolean): boolean => !!r.submitted_at || !!r.gave_up_at || now > rowEnd(r, two) + SUBMIT_GRACE_MS;
/** 始める前の諦め (今日のレシピを見るために諦めた印、D-50c)。挑戦に数えない */
export const preGiveUp = (r: TwoRow): boolean => !!r.gave_up_at && r.gave_up_at <= r.started_at;

/**
 * 行を選ぶ: コースを言われたらそのコースの行、言われなければ終わっていない行、無ければ最後に始めた行。rows は始めた順
 */
export function pickRow<T extends TwoRow>(rows: T[], want: Course | null, now: number, two: boolean): T | null {
  if (want) return rows.find((r) => courseOf(r.course) === want) ?? null;
  return rows.find((r) => !rowEnded(r, now, two)) ?? rows[rows.length - 1] ?? null;
}

/** 諦める時のコース (D-39f ⑤): 言われたコース → 終わっていない行 → まだ始めていないコース (ハードが先) → 最後に始めた行 */
export function giveUpCourse(rows: TwoRow[], want: Course | null, hasEasy: boolean, now: number, two: boolean): Course {
  if (want) return want;
  const open = rows.find((r) => !rowEnded(r, now, two));
  if (open) return courseOf(open.course);
  const have = new Set(rows.map((r) => courseOf(r.course)));
  if (!have.has("hard")) return "hard";
  if (hasEasy && !have.has("easy")) return "easy";
  return courseOf(rows[rows.length - 1]?.course);
}

/**
 * 師範代 / 見習い (D-39g): 同じお題で同じ人のもう片方のコースの行が先に始まっていれば、初心者の行は mentor・ハードの行は apprentice。
 * 始める前の諦めの行は数えない
 */
export function markOf(row: { course?: string | null; started_at: number }, mine: TwoRow[]): "mentor" | "apprentice" | null {
  const c = courseOf(row.course);
  const before = mine.some((r) => courseOf(r.course) !== c && !preGiveUp(r) && r.started_at < row.started_at);
  return before ? markOfCourse(c) : null; // 印の表は daily-rows-table.ts の COURSE_MARKS (初心者の行 = mentor・ハードの行 = apprentice)
}
