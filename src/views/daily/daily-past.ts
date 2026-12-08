/**
 * 過去のお題 (設計図 D-50m、スイッチ dailyPast。要望 fb-6f787b59)。読むだけ = 挑戦・提出はさせない。
 * 一覧 = GET /daily/past.json (締めた日、新しい順)。1 日分 = GET /daily/past.json?id= を pastDays に入れ、お題のページ (DailyHero) が今週の締めた日と同じ読み口 (topicOfId・rankOf・titleOfName) で読む
 */
import { reactive } from "vue";
import { call, daily, pastDays, todayId, type DailyRankRow, type DailyTopic } from "./daily-api";

/** 一覧の 1 行 (server/live/src/daily/past.ts の PastRow と同じ形) */
export type PastRow = { id: string; day: string; base: string; baseJa: string; slot: number; modCount: number; aims: Array<{ ja: string; en: string; tier: number }>; easyN?: number; fromBox?: true; tried: number; submitted: number; solved: number; top?: { name: string; cost: number; rate: number; score: number | null } };

export const past = reactive<{ list: PastRow[] | null; failed: boolean; more: boolean; busy: boolean; day: Record<string, "busy" | "none" | "fail"> }>({ list: null, failed: false, more: false, busy: false, day: {} });

/** お題の id の形 (dYYYY-MM-DD) */
export const isDayId = (q: string | null | undefined): q is string => !!q && /^d\d{4}-\d\d-\d\d$/.test(q);

/** 一覧を読む (開くたび。端で 1 時間覚える)。1 ページ 60 日、more = もっと前がある */
export async function loadPastList(): Promise<void> {
  const r = await call<{ days: PastRow[]; more?: boolean }>("/daily/past.json");
  past.failed = !r;
  if (r) { past.list = r.days; past.more = !!r.more; }
}
/** 次のページ (一番古い日より前) を後ろへ足す */
export async function loadPastMore(): Promise<void> {
  const last = past.list?.at(-1);
  if (!last || past.busy) return;
  past.busy = true;
  const r = await call<{ days: PastRow[]; more?: boolean }>(`/daily/past.json?before=${encodeURIComponent(last.id)}`);
  past.busy = false;
  if (r) { past.list = [...(past.list ?? []), ...r.days]; past.more = !!r.more; }
}

/** 今週の物差し (/daily.json) に無い締めた日を 1 日分読む。もう持っている・読んでいる時は読まない */
export async function loadPastDay(id: string): Promise<void> {
  if (pastDays[id] || past.day[id] === "busy") return;
  const r = daily.remote;
  if (r?.week.some((d) => d.id === id && d.t) || r?.yesterdayTopic?.id === id) return;
  // 今日・これからの日はサーバーが返さない (伏せ D-32b) ので聞かずに「無い」
  if (id >= todayId()) { past.day[id] = "none"; return; }
  past.day[id] = "busy";
  const x = await call<{ topic?: DailyTopic | null; ranks?: DailyRankRow[]; ranksEasy?: DailyRankRow[]; titles?: Record<string, { ja: string; en: string; rank: number }>; error?: string }>(`/daily/past.json?id=${encodeURIComponent(id)}`);
  if (!x) { past.day[id] = "fail"; return; }
  if (!x.topic) { past.day[id] = "none"; return; }
  pastDays[id] = { topic: x.topic, ranks: x.ranks ?? [], ...(x.ranksEasy ? { ranksEasy: x.ranksEasy } : {}), titles: x.titles ?? {} };
  delete past.day[id];
}

/** 今週の棚・昨日のお題の外 = 過去のお題の一覧から来た日か (戻る口の行き先) */
export const isPastDay = (id: string): boolean => !!pastDays[id] && !daily.remote?.week.some((d) => d.id === id && d.t) && daily.remote?.yesterdayTopic?.id !== id;
