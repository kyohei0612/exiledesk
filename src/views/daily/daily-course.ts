/**
 * daily-course.ts — 初心者コース (D-39) の画面の所。お題がコースを持つか・コースごとのお題の顔 (数・狙い・参加の数)・この端末で最後に選んだコース (D-39d)。
 * スイッチ dailyEasy が閉じている間は全部ハードだけ (今のまま)
 */
import { flag } from "../../web/release-flags";
import type { DailyTopic, DailyTry } from "./daily-api";

export type Course = "hard" | "easy";
const LAST_KEY = "exiledesk.daily.lastCourse";

/** 初心者コースのあるお題か (スイッチと、サーバーが初心者の数を返したか) */
export const hasEasy = (t: Pick<DailyTopic, "easyN"> | null | undefined): boolean => flag("dailyEasy") && !!t?.easyN;
/** 挑戦の控えのコース (無い = ハード) */
export const courseOfTry = (t: Pick<DailyTry, "course"> | null | undefined): Course => (t?.course === "easy" ? "easy" : "hard");

/** この端末で最後に選んだコース (窓の印・まだ始めていない日のタブの最初、D-39d) */
export function lastCourse(): Course {
  try { return localStorage.getItem(LAST_KEY) === "easy" ? "easy" : "hard"; } catch { return "hard"; }
}
export function setLastCourse(c: Course): void {
  try { localStorage.setItem(LAST_KEY, c); } catch { /* 覚えられない端末はハードから */ }
}

/** 窓で選んで、これから始めるコース (D-39c)。startTry が 1 回だけ取る */
let picked: Course | null = null;
export function pickCourse(c: Course): void { picked = c; setLastCourse(c); }
export function takeCourse(): Course | null { const c = picked; picked = null; return c; }

type Turnout = NonNullable<DailyTopic["turnout"]>;
/** 離席の人 (D-50g2、サーバーが turnoutEasy に載せる away) を挑戦中と合計から引く。スイッチ dailyIdle が閉じている間・away の無いサーバーは今のまま */
const seen = (c: Turnout | undefined): Turnout | undefined => {
  const n = c?.away ?? 0;
  return c && n > 0 ? { ...c, tried: Math.max(0, c.tried - n), playing: Math.max(0, c.playing - n), away: 0 } : c;
};
/** GET /daily.json を読んだ直後に 1 回 (帯・順位のタブ・今週の棚が同じ数を読む) */
export function awayOff<R extends { week: Array<{ t: DailyTopic | null }>; yesterdayTopic: DailyTopic | null }>(r: R): R {
  if (!flag("dailyIdle")) return r;
  const one = (t: DailyTopic | null): DailyTopic | null => (t?.turnoutEasy ? { ...t, turnoutEasy: seen(t.turnoutEasy) } : t);
  return { ...r, week: r.week.map((d) => ({ ...d, t: one(d.t) })), yesterdayTopic: one(r.yesterdayTopic) };
}

/** コースごとのお題の顔 (D-50k): 初心者は数・狙い・参加の数・諦めた人を初心者の物に。id は同じ (順位とレシピはコースを別に渡す) */
export function courseTopic(t: DailyTopic, c: Course): DailyTopic {
  if (c === "hard" || !t.easyN) return t;
  return { ...t, modCount: t.easyN, ...(t.aimsEasy ? { aims: t.aimsEasy } : { aims: undefined }), turnout: t.turnoutEasy, out: t.outEasy };
}
