/**
 * price-history.ts — カレンシー相場の品の値段の推移を、サーバーの貯めから読む (A-17b、2026-12-21)。
 *
 * サーバー (ジン部長の market) が毎時の表から品ごとの値を 2 つの鍵に貯める:
 *   KV ranking-hourly = 直近 48 時間 (毎時 1 点、毎時書き直し) / KV ranking-daily = 日ごと 1 点 (リーグの間ずっと)
 * 画面はそれを `/ranking-history.json?id=<品の id>` で 1 品ずつ読む (押した時だけ。poe.ninja へは取りに行かない)。
 * 形: { league, id, hourly: { t0, step, v }, daily: { t0, step, v } }。値は神建て、並びは古い → 新しい、値の無い点は null。
 * 道がまだ無い・品が無い (404)・落ちた時は null で、画面は表の 7 日の線 (A-17) で埋める。
 */
import { WEB_API_BASE } from "../../web/config";

export interface HistoryRun { t0: number; step: number; v: Array<number | null> }
export interface PriceHistory { league: string; id: string; hourly: HistoryRun | null; daily: HistoryRun | null }
export type Point = { t: number; v: number };

/** 期間 (48 時間 = 毎時の点、ほかは日ごとの点) */
export type Span = "48h" | "7d" | "30d" | "league";

/** 札が効く点の数 (48 時間は毎時 2 点から、30 日・リーグは日ごと 8 点から = 7 日の線より長くなってから) */
export const MIN_HOURLY = 2;
export const MIN_DAILY = 8;

const okRun = (x: unknown): x is HistoryRun =>
  !!x && typeof x === "object" && typeof (x as HistoryRun).t0 === "number" && typeof (x as HistoryRun).step === "number" && Array.isArray((x as HistoryRun).v);

/** 同じ品は 10 分使い回す (サーバーの端のキャッシュも次の取りまで) */
const TTL = 10 * 60_000;
const cache = new Map<string, { at: number; h: PriceHistory | null }>();

export async function fetchPriceHistory(id: string): Promise<PriceHistory | null> {
  const c = cache.get(id);
  if (c && Date.now() - c.at < TTL) return c.h;
  let h: PriceHistory | null = null;
  try {
    const r = await fetch(`${WEB_API_BASE}/ranking-history.json?id=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(10_000) });
    if (r.ok) {
      const j = (await r.json()) as Partial<PriceHistory>;
      h = { league: String(j.league ?? ""), id, hourly: okRun(j.hourly) ? j.hourly : null, daily: okRun(j.daily) ? j.daily : null };
    }
  } catch {
    /* 落ちた時は 7 日の線で埋める */
  }
  cache.set(id, { at: Date.now(), h });
  return h;
}

/** 列を点に (値の無い点は飛ばす)。scale = 神建て → 表示の通貨 */
export function runPoints(run: HistoryRun | null, scale: number, last?: number): Point[] {
  if (!run) return [];
  const pts: Point[] = [];
  run.v.forEach((x, i) => {
    if (x !== null && Number.isFinite(x)) pts.push({ t: run.t0 + i * run.step, v: x * scale });
  });
  return last ? pts.slice(-last) : pts;
}

/** 表の 7 日の線 (今を 1 とした日ごとの倍率) × 今の値段 → 日ごとの点 (サーバーに貯まるまでの埋め、A-17) */
export function sparkPoints(spark: number[] | undefined, price: number, now = Date.now()): Point[] {
  if (!spark || spark.length < 2) return [];
  const last = spark[spark.length - 1]!;
  if (!last) return [];
  const day = 86_400_000;
  return spark.map((x, i) => ({ t: now - (spark.length - 1 - i) * day, v: (price * x) / last }));
}

/** 期間ごとの点。null = その札はまだ効かない */
export function spanPoints(h: PriceHistory | null, scale: number, spark7: Point[]): Record<Span, Point[] | null> {
  const hourly = runPoints(h?.hourly ?? null, scale);
  const daily = runPoints(h?.daily ?? null, scale);
  const enoughDaily = daily.length >= MIN_DAILY;
  return {
    "48h": hourly.length >= MIN_HOURLY ? hourly.slice(-48) : null,
    "7d": enoughDaily ? daily.slice(-8) : spark7,
    "30d": enoughDaily ? daily.slice(-31) : null,
    league: enoughDaily ? daily : null,
  };
}
