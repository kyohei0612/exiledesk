/**
 * 過去のお題 (D-50m、スイッチ dailyPast。要望 fb-6f787b59「過去のデイリーの記録を見れるように」・オーナー 12-08「過去のようはデータを一覧で見れるようにUI作って」)。読むだけで書かない。
 * GET /daily/past.json = 締めた日のお題の一覧 (新しい順)。GET /daily/past.json?id=dYYYY-MM-DD = その日 1 日分 (/daily.json の締めた日と同じ形 = 画面のお題のページがそのまま読む)
 */
import { topicsBundle, type TopicRow } from "./api";
import { easyAimsOf } from "./easy";
import { qualityOfSnap } from "../../../../src/views/daily/daily-quality";
import { byScore, rankCmp, scoreOf, squaredDay } from "../../../../src/views/daily/daily-score";
import { dayName, dayNoOf, noOfId, SOLVE_RATE } from "./time";

/** 一覧の 1 ページの日の数 (Worker の上限 Y-84 に響かないよう絞る。続きは before= で次のページ) */
export const PAST_PAGE = 60;

type Row = { topic_id: string; name: string | null; course?: string | null; started_at: number; submitted_at: number | null; gave_up_at: number | null; cost: number | null; rate: number | null; checked: number | null };
type Aim = { modId: string; tier: number; ja: string; en: string };

/** 一覧の 1 行: お題 (ベース・完成形の MOD の名前)・挑戦の数・完成の数・1 位 (ハード) の名前とスコア */
export type PastRow = { id: string; day: string; base: string; baseJa: string; slot: number; modCount: number; aims: Array<Pick<Aim, "ja" | "en" | "tier">>; easyN?: number; fromBox?: true; quality?: unknown; tried: number; submitted: number; solved: number; top?: { name: string; cost: number; rate: number; score: number | null } };

/** before = この日より前だけ (dYYYY-MM-DD、次のページ)。more = まだ前の日がある */
export async function dailyPastList(db: D1Database, now: number, before: string | null = null): Promise<{ days: PastRow[]; more?: true } | { error: string }> {
  const today = dayNoOf(now), b = before == null ? today : noOfId(before);
  if (b == null) return { error: "before" };
  const got = (await db.prepare("SELECT * FROM daily_topics WHERE day < ? ORDER BY day DESC LIMIT ?").bind(dayName(Math.min(b, today)), PAST_PAGE + 1).all<TopicRow>()).results;
  const more = got.length > PAST_PAGE, topics = got.slice(0, PAST_PAGE);
  if (!topics.length) return { days: [] };
  const ids = topics.map((t) => t.id);
  // 列 course の無い D1 (0022 の前) でも読めるように、まず course 付きで読み、落ちたら付けずに読む
  const sel = (withCourse: boolean): string => `SELECT t.topic_id, n.name, ${withCourse ? "t.course, " : ""}t.started_at, t.submitted_at, t.gave_up_at, t.cost, t.rate, t.checked FROM daily_tries t LEFT JOIN daily_nicks n ON n.id = t.nick_id WHERE t.topic_id IN (${ids.map(() => "?").join(",")})`;
  let rows: Row[];
  try { rows = (await db.prepare(sel(true)).bind(...ids).all<Row>()).results; } catch { rows = (await db.prepare(sel(false)).bind(...ids).all<Row>()).results; }
  const byTopic = new Map<string, Row[]>();
  for (const r of rows) byTopic.set(r.topic_id, [...(byTopic.get(r.topic_id) ?? []), r]);
  return {
    ...(more ? { more: true as const } : {}),
    days: topics.map((t) => {
      const rs = byTopic.get(t.id) ?? [];
      // 挑戦 = 始める前の諦め (D-50c) を除いた行。提出 = submitted_at のある行。完成 = 順位に載る行のうち完成率が線を越えた人 (D-50 と同じ条件)
      const tried = rs.filter((r) => !(r.gave_up_at && r.gave_up_at <= r.started_at));
      const sub = rs.filter((r) => r.submitted_at && r.cost != null && (r.checked == null || r.checked >= 0));
      const solved = sub.filter((r) => (r.rate ?? 0) >= SOLVE_RATE);
      // 1 位 = ハードの完成した人を D-02b の並べで (並べは daily-score の 1 か所)
      const sq = squaredDay(t.id), score = byScore(t.id);
      const hard = solved.filter((r) => r.course !== "easy").map((r) => ({ name: r.name ?? "?", cost: r.cost!, rate: r.rate!, ms: (r.submitted_at ?? 0) - r.started_at, at: r.submitted_at ?? 0 }));
      hard.sort((a, b) => rankCmp(a, b, score, sq));
      const top = hard[0];
      const aims = (JSON.parse(t.aims) as Aim[]).map(({ ja, en, tier }) => ({ ja, en, tier }));
      const easy = easyAimsOf(t), quality = qualityOfSnap(t.type_snap);
      return {
        id: t.id, day: t.day, base: t.base, baseJa: t.base_ja ?? t.base, slot: t.slot, modCount: aims.length, aims,
        ...(easy ? { easyN: easy.length } : {}), ...(t.box_id ? { fromBox: true as const } : {}), ...(quality ? { quality } : {}),
        tried: tried.length, submitted: sub.length, solved: solved.length,
        ...(top ? { top: { name: top.name, cost: top.cost, rate: top.rate, score: scoreOf(top.cost, top.rate, sq) } } : {}),
      };
    }),
  };
}

/** 1 日分。締めた日だけ (今日・これからの日は返さない = 伏せ D-32b を崩さない) */
export async function dailyPastDay(db: D1Database, id: string, now: number): Promise<Record<string, unknown>> {
  const no = noOfId(id), today = dayNoOf(now);
  if (no == null) return { error: "id" };
  if (no >= today) return { error: "open" };
  const t = await db.prepare("SELECT * FROM daily_topics WHERE id = ?").bind(id).first<TopicRow>();
  if (!t) return { error: "none" };
  const { out, ranks, ranksEasy, titles, two } = await topicsBundle(db, [t], now, today);
  return { ...(two ? { two: true } : {}), topic: out(no), ranks: ranks[id] ?? [], ...(ranksEasy[id] ? { ranksEasy: ranksEasy[id] } : {}), titles };
}
