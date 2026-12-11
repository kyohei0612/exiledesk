/**
 * daily-clock.ts — 残りの時計の字 (D-32・D-39e)。1 時間を超える時 (初心者コースは 16:00 まで) は「1:23:45」、それより短い時は「23:45」。
 * pad = 分を 2 桁にそろえる (挑戦の帯の大きな時計)
 */
export function clockOf(ms: number, pad = false): string {
  // 時刻が読めない挑戦の控え (始めた時刻・終わりが数でない) は「残り NaN:NaN」と出さず、数の無い時計にする (12-10 一新 B の確かめで見た字)
  if (!Number.isFinite(ms)) return pad ? "--:--" : "-:--";
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
  return `${pad ? String(m).padStart(2, "0") : m}:${ss}`;
}
