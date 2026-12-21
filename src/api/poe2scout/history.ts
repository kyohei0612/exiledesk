/**
 * 7 日の線の形 (poe2scout.ts から切り出し)。
 * 12-21 に 7 日の線は poe.ninja の表の sparkline から作る形になり (A-17・engine.md E-09、views/currency/ninja-economy.ts の ninjaTrends)、
 * poe2scout の PriceHistory から取る道 (fetchItemTrend7d・fetchPriceTrends) は消した。型だけ残す
 */

/** 1 アイテムのトレンド。spark は古→新の倍率の列、changePct は期間内変化率(%)。 */
export interface ItemTrend {
  spark: number[];
  changePct: number;
}
