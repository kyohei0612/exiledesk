/**
 * サーバーの相場の表 (/ranking.json) を読む口 (engine.md E-07、2026-12-21 ジン部長。案 C)。
 *
 * サーバー (server/live の market/ninja.ts) が毎時 15 分に poe.ninja から取って KV "ranking" に置いた表を、そのまま返す。
 * 形は views/currency/ninja-economy.ts の NinjaEconomy と同じ (サーバーの同じ名前の型と 1 対 1)。
 * Web のランキング・素のブラウザで開いたアプリの画面はこれを読む (poe.ninja は CORS で直に取れない・取るのはサーバーだけ = Y-42)。
 * 取れない (道がまだ無い・落ちた) 時は null。読む側は今の取り方のまま動く
 */
import { WEB_API_BASE } from "../../web/config";

/** 道がまだ無い間 (404) を何度も聞かないための覚え (開いている間だけ) */
let missing = false;

export async function fetchRankingTable<T>(): Promise<T | null> {
  if (missing) return null;
  try {
    const r = await fetch(`${WEB_API_BASE}/ranking.json`, { signal: AbortSignal.timeout(15_000) });
    if (r.status === 404) { missing = true; return null; }
    if (!r.ok) return null;
    const t = (await r.json()) as (T & { rows?: unknown[] }) | null;
    return t && Array.isArray(t.rows) && t.rows.length ? t : null;
  } catch {
    return null;
  }
}
