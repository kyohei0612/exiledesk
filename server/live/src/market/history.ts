/**
 * 相場の値段の推移 (ランキングの行を押すと横の欄に線、12-21 オーナー「カレンシーランキングはクリックで忍者よろしく値段の推移見ようか」→ 案 1、engine.md E-07)。
 *
 * 外へは取りに行かない: cron が毎時作るランキングの表 (market/ninja.ts) の値 (神建て) を KV に貯めるだけ (Y-42・Y-52)。
 * 無料枠 (KV の書き 1,000/日・cron の CPU 10ms) に収めるため、鍵を 2 つに分け、列の形で持つ (アプリ部長と決めた形、notes/2026-12-21-market-handover.md の 11):
 *   ranking-hourly = 直近 48 時間の毎時の点。毎時書き直す (24 回/日)
 *   ranking-daily  = 日ごと 1 点 (その日の最後の値 = 23 時台 UTC の cron の値)、直近 7 日。1 日 1 回足す。鍵が無い・リーグが変わった時はその場で作る
 *   (12-21 オーナー「7日までの推移にしようか負荷的に負荷なかったらずっとで良さそうやが」→ まず 7 日。ずっとにする時は DAILY_POINTS を変える)
 * 値は有効 4 桁。リーグが変わったら作り直す。点が無い所は null。並びは古い → 新しい。
 * 配り口は /ranking-history.json?id=<品の id> (historyResponse) で、1 品ずつ端のキャッシュ (Cache API) に次の取り直しの 7 分後まで置く。
 */
import type { Env } from "../types";
import type { NinjaEconomy } from "./ninja";

export const HOURLY_KEY = "ranking-hourly";
export const DAILY_KEY = "ranking-daily";
export const HOURLY_POINTS = 48;
/** 日ごとの点の数 (直近 7 日) */
export const DAILY_POINTS = 7;
const HOUR = 3_600_000;
const DAY = 86_400_000;
/** その日の最後の値を取る cron の時 (UTC)。毎時 15 分の cron のうち 23:15 */
export const DAILY_HOUR_UTC = 23;

/** 列の形の推移。v[i] = ids[i] の点の並び (t0 から step ごと) */
export interface Series { league: string; t0: number; step: number; ids: string[]; v: (number | null)[][] }

const round4 = (x: number): number => Number(x.toPrecision(4));

/**
 * 推移に 1 点足す。時刻 t (step の頭にそろえた物) の点を表の値で置き、max 点より古い分を前から落とす。
 * リーグが違う・前が無い・前より古い時刻の時は作り直す。点が全部 null になった品は外す
 */
export function addPoint(prev: Series | null, e: NinjaEconomy, t: number, step: number, max: number): Series {
  const val = new Map(e.rows.map((r) => [r.id, round4(r.divine)]));
  if (!prev || prev.league !== e.league || prev.step !== step || t < prev.t0) {
    const ids = [...val.keys()];
    return { league: e.league, t0: t, step, ids, v: ids.map((id) => [val.get(id)!]) };
  }
  const slot = Math.round((t - prev.t0) / step);
  const len = Math.max(slot + 1, prev.v[0]?.length ?? 0);
  const ids = [...prev.ids];
  const v = prev.v.map((s) => [...s]);
  for (const id of val.keys()) if (!ids.includes(id)) { ids.push(id); v.push([]); }
  for (let i = 0; i < ids.length; i++) {
    const s = v[i];
    while (s.length < len) s.push(null);
    s[slot] = val.get(ids[i]) ?? s[slot] ?? null;
  }
  const drop = Math.max(0, len - max);
  const out: Series = { league: e.league, t0: prev.t0 + drop * step, step, ids: [], v: [] };
  for (let i = 0; i < ids.length; i++) {
    const s = drop ? v[i].slice(drop) : v[i];
    if (s.some((x) => x != null)) { out.ids.push(ids[i]); out.v.push(s); }
  }
  return out;
}

const parse = (raw: string | null): Series | null => {
  if (!raw) return null;
  try { return JSON.parse(raw) as Series; } catch { return null; }
};

/** cron (refreshMarket) から: 毎時の点を書き直し、日ごとの点は 23 時台 UTC・鍵が無い・リーグが変わった時だけ足す */
export async function recordHistory(env: Env, e: NinjaEconomy, now: Date): Promise<void> {
  const ms = now.getTime();
  const hourly = addPoint(parse(await env.LIVE.get(HOURLY_KEY)), e, Math.floor(ms / HOUR) * HOUR, HOUR, HOURLY_POINTS);
  await env.LIVE.put(HOURLY_KEY, JSON.stringify(hourly));
  const dailyRaw = await env.LIVE.get(DAILY_KEY);
  const daily = parse(dailyRaw);
  if (now.getUTCHours() !== DAILY_HOUR_UTC && daily && daily.league === e.league) return;
  await env.LIVE.put(DAILY_KEY, JSON.stringify(addPoint(daily, e, Math.floor(ms / DAY) * DAY, DAY, DAILY_POINTS)));
}

/** 1 品の推移 (画面が読む形)。無ければ null */
export function pick(s: Series | null, id: string): { t0: number; step: number; v: (number | null)[] } | null {
  const i = s ? s.ids.indexOf(id) : -1;
  return s && i >= 0 ? { t0: s.t0, step: s.step, v: s.v[i] } : null;
}

/**
 * GET /ranking-history.json?id=<品の id> → { league, id, hourly: {t0, step, v}, daily: {t0, step, v} } (アプリ部長と決めた形)。
 * 片方に品が無ければその側は v が空。両方に無ければ 404 (画面は今の表の 7 日の線で埋める)。
 * 1 品ずつ端のキャッシュに maxAge 秒置く (404 も。押されるたびに KV を読まない)。id が無ければ 400
 */
export async function historyResponse(url: URL, env: Env, ctx: ExecutionContext, maxAge: number, headers: Record<string, string>): Promise<Response> {
  const id = url.searchParams.get("id") ?? "";
  const h = { "content-type": "application/json; charset=utf-8", ...headers };
  if (!id || id.length > 120) return new Response(JSON.stringify({ error: "id が要る" }), { status: 400, headers: { ...h, "cache-control": "no-store" } });
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const key = new Request(`${url.origin}/ranking-history.json?id=${encodeURIComponent(id)}`, { method: "GET" });
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return hit;
  const [hourly, daily] = await Promise.all([env.LIVE.get(HOURLY_KEY, { cacheTtl: 300 }), env.LIVE.get(DAILY_KEY, { cacheTtl: 300 })]).then((r) => r.map(parse));
  const ph = pick(hourly, id), pd = pick(daily, id);
  const body = ph || pd
    ? { league: hourly?.league ?? daily?.league ?? null, id, hourly: ph ?? { t0: 0, step: HOUR, v: [] }, daily: pd ?? { t0: 0, step: DAY, v: [] } }
    : { error: "まだ無い", id };
  const res = new Response(JSON.stringify(body), { status: ph || pd ? 200 : 404, headers: { ...h, "cache-control": `public, max-age=${maxAge}` } });
  if (cache) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
