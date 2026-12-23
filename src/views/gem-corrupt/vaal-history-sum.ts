/**
 * vaal-history-sum.ts — 残した収支 (vaal-memory ⑤) の合計とジェムごとのまとめ (純な関数)
 *
 * 12-24 に vaal-memory.ts (500 行) から切り出した。中身は変えていない。画面は今まで通り vaal-memory から読む。
 */
import type { HistoryRow } from "./vaal-memory";

export interface HistorySummary {
  /** 行の数・回数の合計・収支の合計 (高貴) */
  count: number;
  attempts: number;
  profit: number;
  /** ジェムごと (最後に残した順) */
  byGem: { en: string; count: number; attempts: number; profit: number; lastAt: number }[];
}
/** 収支の合計とジェムごとのまとめ (純な関数) */
export function summarizeHistory(rows: readonly HistoryRow[]): HistorySummary {
  const by = new Map<string, HistorySummary["byGem"][number]>();
  let attempts = 0;
  let profit = 0;
  for (const r of rows) {
    attempts += r.attempts;
    profit += r.profit;
    const g = by.get(r.en) ?? { en: r.en, count: 0, attempts: 0, profit: 0, lastAt: 0 };
    g.count++;
    g.attempts += r.attempts;
    g.profit += r.profit;
    g.lastAt = Math.max(g.lastAt, r.at);
    by.set(r.en, g);
  }
  return { count: rows.length, attempts, profit, byGem: [...by.values()].sort((a, b) => b.lastAt - a.lastAt) };
}
