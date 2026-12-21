/**
 * 開いた時に 1 回だけ読む物 (2026-10-10 問い合わせを減らす): サーバーの /boot.json = 配信の情報 + 本日の訪問者。
 * 相場はここでは読まない。/ranking.json (相場ストアの既定の読み口、engine.md の相場の節) で入る (12-21 に読み先を 1 つに)。
 * 前は開くたびに live.json と相場 2 本 (リーグ一覧・品目) の 3 回。ブラウザは 10 分覚える (開き直しはサーバーに来ない)。
 * (静的なファイルで配る案は GitHub に Cloudflare の鍵が要るのでやめた、2026-10-10)
 */
import { WEB_API_BASE } from "./config";

/** visitors: 本日 (9:00 から、1 時間おきに数え直す) と昨日の訪問者 (server/live の updateVisitors) */
export interface Boot { live: unknown; visitors?: { today: number; at: string; yesterday: number | null } | null }
let inFlight: Promise<Boot | null> | null = null;

/** 読む (同時に呼ばれても 1 回)。force なら読み直す (45 分放置で戻った時) */
export function loadBoot(force = false): Promise<Boot | null> {
  if (!inFlight || force) inFlight = load();
  return inFlight;
}

const get = <T,>(u: string): Promise<T | null> => fetch(u, { credentials: "omit" }).then((r) => (r.ok ? (r.json() as Promise<T>) : null)).catch(() => null);
async function load(): Promise<Boot | null> {
  return get<Boot>(`${WEB_API_BASE}/boot.json`);
}
