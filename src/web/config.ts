/**
 * Web 版の接続先 (2026-10-07)。サーバーは server/live (Cloudflare Workers): 相場のランキングの表 (/ranking.json、取れない時は画面と一緒に置いた控え /ranking-fallback.json。読むのは services/market/ranking.ts)・開いた時の配信の情報と本日の訪問者 (/boot.json、相場は入れない)。
 * 相場の読み先は 12-21 にこの表 1 つにした (前の poe2scout の中継と /boot.json の相場は使わない)。
 * 変える時は .env の VITE_WEB_API (ビルド時に入る)。アプリ版 (Tauri) はここを使わない
 */
export const WEB_API_BASE: string = ((import.meta.env.VITE_WEB_API as string | undefined) ?? "https://exiledesk-live.exiledesk.workers.dev").replace(/\/$/, "");
