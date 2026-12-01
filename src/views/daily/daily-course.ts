/**
 * daily-course.ts — 初心者コース (D-39) の画面の所。お題がコースを持つか・コースごとのお題の顔 (数・狙い・参加の数)・この端末で最後に選んだコース (D-39d)。
 */
import { flag } from "../../web/release-flags";
import type { DailyTopic, DailyTry } from "./daily-api";

export type Course = "hard" | "easy";
const LAST_KEY = "exiledesk.daily.lastCourse";

/** 初心者コースのあるお題か (サーバーが初心者の数を返したか) */
export const hasEasy = (t: Pick<DailyTopic, "easyN"> | null | undefined): boolean => !!t?.easyN;
/** 挑戦の控えのコース (無い = ハード) */
export const courseOfTry = (t: Pick<DailyTry, "course"> | null | undefined): Course => (t?.course === "easy" ? "easy" : "hard");

/** この端末で最後に選んだコース (窓の印・まだ始めていない日のタブの最初、D-39d) */
export function lastCourse(): Course {
  try { return localStorage.getItem(LAST_KEY) === "easy" ? "easy" : "hard"; } catch { return "hard"; }
}
/** 窓の「前回」の印 (D-39c): この端末で一度も選んでいなければ無し (lastCourse の既定のハードに印を付けない) */
export function pickedBefore(): Course | null {
  try { const v = localStorage.getItem(LAST_KEY); return v === "easy" || v === "hard" ? v : null; } catch { return null; }
}
/**
 * 前回見ていたコース (D-39k、スイッチ dailyCourseMemo): 順位のタブ・今週の棚のタブで押した物 (と、窓で選んで始めた物) を端末に覚え、次に開いた時の最初に使う。
 * 閉じている間・一度も選んでいない端末は null (今までの最初の決め方)
 */
const VIEW_KEY = "exiledesk.daily.viewCourse";
export function viewedCourse(): Course | null {
  if (!flag("dailyCourseMemo")) return null;
  try { const v = localStorage.getItem(VIEW_KEY); return v === "easy" || v === "hard" ? v : null; } catch { return null; }
}
export function rememberViewed(c: Course): void {
  if (!flag("dailyCourseMemo")) return;
  try { localStorage.setItem(VIEW_KEY, c); } catch { /* 覚えられない端末は今までどおり */ }
}
function setLastCourse(c: Course): void {
  rememberViewed(c);
  try { localStorage.setItem(LAST_KEY, c); } catch { /* 覚えられない端末はハードから */ }
}

/**
 * 窓で選んで、これから始めるコース (D-39c)。お題の id と組でタブの置き場 (sessionStorage) にも置き、サーバーが答えるまで捨てない
 * (前は画面の中の 1 か所だけに持ち、送る前に捨てていたので、1 回目の送りがつながらず送り直した時・途中で読み直した時はコース無し = ハードで始まった。11-28 最終チェック #7)
 */
const PICK_KEY = "exiledesk.daily.pick";
let picked: { id: string; c: Course } | null = null;
export function pickCourse(id: string, c: Course): void {
  picked = { id, c };
  try { sessionStorage.setItem(PICK_KEY, JSON.stringify(picked)); } catch { /* 置けない端末はこのページの中だけ */ }
  setLastCourse(c);
}
/** そのお題で選んだコース (無い = 続きから・選ばずに始める) */
export function pickedCourse(id: string): Course | null {
  let p = picked;
  if (!p) try { p = JSON.parse(sessionStorage.getItem(PICK_KEY) ?? "null") as typeof picked; } catch { p = null; }
  return p?.id === id && (p.c === "easy" || p.c === "hard") ? p.c : null;
}
/** 選んだコースを捨てる (サーバーが答えた時・選ばずに始める時) */
export function dropPick(): void {
  picked = null;
  try { sessionStorage.removeItem(PICK_KEY); } catch { /* 無くてよい */ }
}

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
