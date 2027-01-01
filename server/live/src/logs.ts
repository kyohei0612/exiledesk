/**
 * 分析用の記録 (2026-10-09 オーナー「ユーザーのデータを分析できるようにログはしっかり残そう。分析に使えるやつは全てログに。
 * サーバー重くならない仕組みで」「重くならないならサーバーで保管」)。
 *
 * 送る側 (src/services/telemetry/log-sender.ts) が 1 分おき・画面を離れる時にまとめて POST /log。サーバーは中身を解かずに
 * (CPU を使わない) D1 に 1 行ずつ置く (無料 10 万行/日・5 GB)。取り出しは GET /logs/day?day=YYYY-MM-DD + ヘッダー x-exiledesk-key (1 行 1 まとまりの JSONL)、
 * 手元には scripts/pull-logs.mjs。日報に昨日の件数を載せる。
 */
import type { Env } from "./types";
import { LIMITS } from "./gates";

/** 1 まとまりの上限 (これより大きい物は捨てる。送る側は本文 500,000 字で切る) */
export const MAX_BODY = LIMITS.logMaxBody.v; // Y-60 (gates.ts)

/** 日本時間の日付 */
export const jstDay = (d = new Date()): string => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);

/** まとまりを置く。中身は JSON の文字列のまま (頭の app と n だけ見る) */
export async function saveLog(env: Env, text: string, country: string, now = new Date()): Promise<"ok" | string> {
  if (!env.LOGS) return "置き場が無い";
  if (!text || text.length > MAX_BODY) return "大きすぎる";
  // 頭の 200 文字から app と n を拾う (送る側が先頭に置く。全体は解かない)
  const head = text.slice(0, 200);
  const app = /"app":"(web|app)"/.exec(head)?.[1];
  const n = Number(/"n":(\d{1,4})/.exec(head)?.[1] ?? NaN);
  if (!app || !Number.isFinite(n) || text[0] !== "{") return "形が違う";
  await env.LOGS.prepare("INSERT INTO logs (at, day, app, country, n, body) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(now.toISOString(), jstDay(now), app, country || null, n, text).run();
  return "ok";
}

/** その間に届いた訪問の数 (Y-61、画面の「本日の訪問者」)。visit の記録の件数 = 開くたびに 1 回、同じ人の 2 回目も数える (12-29 オーナー「同じ人2回でも2訪問」)。便は 1 時間分をまとめて来るので、便の sid では数えない。day の索引で日を絞ってから at で切る。読めなければ null */
export async function visitsBetween(env: Env, since: string, until: string): Promise<number | null> {
  if (!env.LOGS) return null;
  try {
    const r = await env.LOGS.prepare(`SELECT coalesce(sum((length(body) - length(replace(body, '"k":"visit"', ''))) / 11), 0) AS n FROM logs WHERE day >= ? AND day <= ? AND at >= ? AND at < ? AND app = 'web' AND body LIKE '%"k":"visit"%'`)
      .bind(jstDay(new Date(since)), jstDay(new Date(until)), since, until).first<{ n: number }>();
    return r ? Number(r.n) : null;
  } catch (e) { console.warn("visitsBetween:", String(e).slice(0, 160)); return null; }
}

/**
 * 訪問の数を 1 時間ごと (since から 24 本、UTC の時で切る。9:00 JST = 0:00 UTC なので日の境と揃う)。数え方は visitsBetween と同じ。
 * 訪問の急な減りの相手 (Y-44b、visit-watch.ts) に、日が変わった時に昨日と 7 日前の分を 1 回だけ数える。読めなければ null
 */
export async function visitsByHour(env: Env, since: string): Promise<number[] | null> {
  if (!env.LOGS) return null;
  const s = Date.parse(since), until = new Date(s + 86400e3).toISOString();
  try {
    const r = await env.LOGS.prepare(`SELECT substr(at, 1, 13) AS h, coalesce(sum((length(body) - length(replace(body, '"k":"visit"', ''))) / 11), 0) AS n FROM logs WHERE day >= ? AND day <= ? AND at >= ? AND at < ? AND app = 'web' AND body LIKE '%"k":"visit"%' GROUP BY h`)
      .bind(jstDay(new Date(since)), jstDay(new Date(until)), since, until).all<{ h: string; n: number }>();
    const out = Array.from({ length: 24 }, () => 0);
    for (const row of r.results ?? []) {
      const i = Math.floor((Date.parse(`${row.h}:00:00Z`) - s) / 3600e3);
      if (i >= 0 && i < 24) out[i] += Number(row.n);
    }
    return out;
  } catch (e) { console.warn("visitsByHour:", String(e).slice(0, 160)); return null; }
}

/** その日のまとまりを JSONL で (1 行 1 まとまり。受け取った時刻と国を頭に足す) */
export async function dayLogs(env: Env, day: string): Promise<string> {
  if (!env.LOGS) return "";
  const r = await env.LOGS.prepare("SELECT at, country, body FROM logs WHERE day = ? AND at >= ? ORDER BY id").bind(day, env.STATS_SINCE ?? "").all<{ at: string; country: string | null; body: string }>();
  return (r.results ?? []).map((x) => `{"at":"${x.at}","country":${JSON.stringify(x.country)},"b":${x.body}}`).join("\n");
}

/** その日の件数 (まとまりの数と記録の数) */
export async function dayCount(env: Env, day: string): Promise<{ batches: number; records: number } | null> {
  if (!env.LOGS) return null;
  const r = await env.LOGS.prepare("SELECT COUNT(*) AS b, COALESCE(SUM(n), 0) AS r FROM logs WHERE day = ? AND at >= ?").bind(day, env.STATS_SINCE ?? "").first<{ b: number; r: number }>();
  return r ? { batches: r.b, records: r.r } : null;
}
