/**
 * サーバーの相場の表 (/ranking.json) を読む口 (engine.md E-07、2026-12-21 ジン部長)。
 *
 * 相場の読み先はこの表 1 つ (オーナー 12-21「ウェブ相場はランキングを参照するから参照先がちがうね整理しようか」→「進めて」)。
 * サーバー (server/live の market/ninja.ts) が毎時 15 分に poe.ninja から取って KV "ranking" に置いた表を、そのまま返す。
 * 形は services/market/ninja-table.ts の NinjaEconomy。Web のランキング・相場ストア (エミュ・シミュ・デイリー・天秤の素材) が読む。
 * 取れない (落ちた・枠を使い切った) 時は、ビルドで画面と一緒に置いた控え /ranking-fallback.json (Y-41)。それも無ければ null
 */
import { WEB_API_BASE } from "../../web/config";
import type { NinjaEconomy } from "./ninja-table";

/** 道がまだ無い間 (404) を何度も聞かないための覚え (開いている間だけ) */
let missing = false;

const okTable = (t: unknown): t is NinjaEconomy => !!t && typeof t === "object" && Array.isArray((t as NinjaEconomy).rows) && (t as NinjaEconomy).rows.length > 0;

async function get(url: string): Promise<NinjaEconomy | null> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (r.status === 404 && url.startsWith(WEB_API_BASE)) missing = true;
  if (!r.ok) return null;
  const t: unknown = await r.json();
  return okTable(t) ? t : null;
}

export async function fetchRankingTable(): Promise<NinjaEconomy | null> {
  if (!missing) {
    try {
      const t = await get(`${WEB_API_BASE}/ranking.json`);
      if (t) return t;
    } catch { /* 控えへ */ }
  }
  try {
    // 控えは Web の置き場 (同じ出どころ) だけにある。アプリ・開発版で無ければ null
    return await get("/ranking-fallback.json");
  } catch {
    return null;
  }
}
