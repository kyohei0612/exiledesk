/**
 * カレンシーランキングの 1 行の形 (poe2scout.ts から切り出し、2026-09-26)。
 * 12-21 に値は poe.ninja の表 (views/currency/ninja-economy.ts の ninjaRanked、engine.md E-07〜09) から作る形になり、
 * poe2scout の /Items・SnapshotPairs から組む道 (buildRankedItems・fetchSnapshotPairs・bestPayByApiId) は消した。型だけ残す
 */

/** 1 アイテム = 1 行。高貴 / 神 / カオスの 3 換算を持つ */
export interface RankedItem {
  apiId: string;
  /** 7 日の線を結ぶ番号 (表の中だけ) */
  itemId: number;
  text: string;
  icon: string;
  categoryApiId: string;
  /** 見せる分類 (A-18、ninja-categories.ts の shownGroupOf) */
  groupId: string;
  /** 取引所のサブカテゴリ (例 "グレータールーン")。無ければ null */
  subJa: string | null;
  /** 1 アイテム = ? 高貴(Exalted) */
  exaltedPrice: number;
  /** 1 アイテム = ? 神(Divine) */
  divinePrice: number;
  /** 1 アイテム = ? カオス(Chaos) */
  chaosPrice: number;
  /** 取引の推奨 = 一番よく取引される通貨 (A-13・E-09)。無ければ null */
  bestPay?: BestPay | null;
  /** 表示通貨「最安値」の時に出す通貨 (今は bestPay と同じ) */
  bestPayAny?: BestPay | null;
}

export interface BestPay {
  currency: "chaos" | "divine" | "exalted";
  /** 1 個 = ? その通貨 */
  perUnit: number;
  /** 1 個 = ? 高貴 (このペアでの値) */
  exalted: number;
}
