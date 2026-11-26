/**
 * 初心者コース (D-39) のサーバーの所。狙いは台本が置いた `daily_topics.aims_easy` を読むだけ (Worker はエンジンを持たないので選ばない)。
 * 列 (migrations/0022) の無い D1 ではハードだけで今までどおり動く (列を当てる前に Worker を出しても壊さない)
 */
export type Course = "hard" | "easy";
/** 行のコース (空 = ハード) */
export const courseOf = (v: unknown): Course => (v === "easy" ? "easy" : "hard");

let has: boolean | null = null;
let checkedAt = 0;
/** 列 0022 が D1 にあるか。ある時は覚え、無い時は 1 分ごとに見直す (当てた後に Worker を出し直さなくても効く) */
export async function easyCols(db: D1Database): Promise<boolean> {
  if (has || (has === false && Date.now() - checkedAt < 60_000)) return has;
  checkedAt = Date.now();
  try {
    await db.prepare("SELECT t.aims_easy, r.course, p.aims_easy FROM daily_topics t, daily_tries r, daily_plan p LIMIT 0").all();
    has = true;
  } catch { has = false; }
  return has;
}

let two: boolean | null = null;
let twoAt = 0;
/**
 * 2 コースの挑戦 (D-39e・D-39f) の表 (migrations/0023 = daily_tries の主キーにコース) が D1 にあるか。
 * ある時は覚え、無い時は 1 分ごとに見直す。無い間は今までどおり 1 回だけ・1 時間・14:50
 */
export async function twoCols(db: D1Database): Promise<boolean> {
  if (two || (two === false && Date.now() - twoAt < 60_000)) return !!two;
  twoAt = Date.now();
  try {
    const { results } = await db.prepare("PRAGMA table_info(daily_tries)").all<{ name: string; pk: number }>();
    two = results.some((c) => c.name === "course" && c.pk > 0);
  } catch { two = false; }
  return !!two;
}
/** 行のコースの列の値 (2 コースの表は '' / 'easy'、主キーなので NULL にしない) */
export const courseCol = (c: Course): string => (c === "easy" ? "easy" : "");

/** お題の初心者の狙い (JSON の文)。無い・空の配列は null */
export const easyAimsOf = (t: { aims_easy?: string | null }): unknown[] | null => {
  if (!t.aims_easy) return null;
  try { const a = JSON.parse(t.aims_easy) as unknown; return Array.isArray(a) && a.length ? a : null; } catch { return null; }
};
