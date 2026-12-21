/**
 * 相場をサーバーで 1 時間に 1 回だけ取って、全員に同じ物を配る (2026-10-10、Y-51・engine.md E-07)。
 *
 * オーナー「相場の取得も 1 時間に 1 回で再取得ならええんやない、固定値で決める。開くたびにやなくて、今だと 1 人毎回取得するやろ」。
 * 1 時間おきの cron が取って KV に置き、開いた時は /boot.json (配信の情報と一緒) を 1 回読むだけ。
 * 12-21 に出どころを poe2scout から poe.ninja の 1 つにした (オーナー「アプリ版この際忍者で統一」「おすすめで」、持ち主はジン部長)。
 * 取り方と表の形は market/ninja.ts。KV は "ranking" (ランキングの表 = /ranking.json) 1 つ。12-21 の次の出しで KV "market" と /boot.json の相場の欄を止めた
 * (相場の読み先はこの表 1 つ、engine.md E-07。今の相場の形が要る所 = デイリーのお題の写しは marketJsonOf で表から作る)
 */
import { alert } from "./monitor";
import type { Env, Fetch } from "./types";
import { fetchNinjaEconomy, marketOf, type MarketItem, type MarketLeague, type NinjaEconomy } from "./market/ninja";
import { recordHistory } from "./market/history";

export { NINJA_MIN_UNITS } from "./market/ninja";
/** ランキングの表 (NinjaEconomy の JSON)。/ranking.json がそのまま返す */
export const RANKING_KEY = "ranking";

/**
 * 相場を取る cron (wrangler.jsonc の crons と同じ文字)。12-15 オーナー「A」で毎時 0 分 → 15 分:
 * 元は GGG の取引所の 1 時間の写しなので、時間の頭より少し後に取る (poe.ninja も 1 時間に 1 回くらいしか動かない、12-21 に 46 分で 0/53)
 */
export const MARKET_CRON = "15 * * * *";
export const MARKET_MINUTE = 15;

/**
 * /boot.json・/ranking.json をブラウザが覚える秒: 次の相場の取り直し (毎時 MARKET_MINUTE 分) の 7 分後まで、最低 60 秒。
 * 7 分 = cron が書き終わるまで + KV の読みの cacheTtl 300 秒 + 余り。
 */
export function secondsUntilNextMarket(now: Date): number {
  const sec = now.getUTCMinutes() * 60 + now.getUTCSeconds();
  const target = MARKET_MINUTE * 60 + 420;
  return Math.max(60, (target - sec + 3600) % 3600);
}

/** 今の相場の形 (相場ストアの形と同じ。デイリーのお題の写し prices が持つ) */
export interface MarketRow { at: string; leagues: MarketLeague[]; league: string | null; items: MarketItem[] }

/**
 * 今の相場の形 (相場ストアの形と同じ JSON) を KV "ranking" から作る (デイリーのお題の相場の写し = daily/routes.ts が読む)。
 * 相場の読み先はランキングの表 1 つ (12-21 オーナー「参照先がちがうね整理しようか」)。表が無ければ null
 */
export async function marketJsonOf(env: Env): Promise<string | null> {
  const raw = await env.LIVE.get(RANKING_KEY, { cacheTtl: 300 });
  if (!raw) return null;
  try {
    const e = JSON.parse(raw) as NinjaEconomy;
    const m = marketOf(e);
    const row: MarketRow = { at: new Date(e.at).toISOString(), leagues: m.leagues, league: e.league, items: m.items };
    return JSON.stringify(row);
  } catch {
    return null;
  }
}

/**
 * poe.ninja から取り直して KV "ranking" に置き、値段の推移 (market/history.ts) に 1 点足して、表を返す。一部の種類が取れない時は前の表の行を残して控え (異常) に 1 行、
 * 全部取れない・リーグが無い時は投げる (前の値は残る)
 */
export async function refreshMarket(env: Env, fetchFn: Fetch = fetch, now = new Date()): Promise<NinjaEconomy> {
  const prevRaw = await env.LIVE.get(RANKING_KEY);
  let prev: NinjaEconomy | null = null;
  try { prev = prevRaw ? (JSON.parse(prevRaw) as NinjaEconomy) : null; } catch { prev = null; }
  const e = await fetchNinjaEconomy(fetchFn, prev, now);
  if (e.failed.length) await alert(env, "相場の取得 (ninja)", `取れなかった種類 (前の値のまま): ${e.failed.join(", ").slice(0, 200)}`, fetchFn, now);
  await env.LIVE.put(RANKING_KEY, JSON.stringify(e));
  // 値段の推移 (KV ranking-hourly・ranking-daily、market/history.ts)。外へは行かない。落ちても表はそのまま
  try { await recordHistory(env, e, now); } catch (err) { await alert(env, "相場の推移", `貯められない: ${String(err).slice(0, 200)}`, fetchFn, now); }
  return e;
}
