/**
 * 1 個あたりの運の幅 (D-56c) のサーバーの所。幅は提出の時に端末が出して送る (Worker はエンジンも 1 人ずつの費用も持たないので作らない)。
 * 受け口の検査は画面と共有 (src/views/daily/daily-band.ts の bandOf)。ここは返りの欄と、列 (migrations/0025 の band_lo・band_hi) の有無の見分け。
 * 列の無い D1 では読まず書かず今までどおり動く
 */
export { bandOf } from "../../../../src/views/daily/daily-band";

/** 行の幅の欄 (両方の端がある時だけ `band: [lo, hi]`、無ければ欄なし) */
export const bandField = (r: { band_lo?: number | null; band_hi?: number | null }): { band?: [number, number] } =>
  r.band_lo != null && r.band_hi != null ? { band: [r.band_lo, r.band_hi] } : {};

let has: boolean | null = null;
let checkedAt = 0;
/** 列 0025 が D1 にあるか。ある時は覚え、無い時は 1 分ごとに見直す (当てた後に Worker を出し直さなくても効く、easyCols と同じ形) */
export async function bandCols(db: D1Database): Promise<boolean> {
  if (has || (has === false && Date.now() - checkedAt < 60_000)) return has;
  checkedAt = Date.now();
  try {
    await db.prepare("SELECT band_lo, band_hi FROM daily_tries LIMIT 0").all();
    has = true;
  } catch { has = false; }
  return has;
}
