/**
 * poe2scout の /Items と /Leagues の応答の型
 *
 * poe2scout.ts から切り出し (2026-09-26)。
 */

// =================== 型定義 ===================

/**
 * poe2scout の /Items 1 件。CurrentPrice が poe2scout 公式の確定価格(高貴=Exalted建て)。
 * 通貨交換アイテムは ApiId を持ち、装備/ユニーク(armour/weapon等)は ApiId=null で区別できる。
 */
export interface CurrencyItem {
  ItemId: number;
  CategoryApiId: string;
  Text: string;
  Name: string | null;
  Type: string | null;
  ApiId: string | null;
  CurrentPrice: number | null;
  IconUrl: string;
  /** 通貨別の今の値と取引の個数 (相場の表の pays、天秤の素材の行だけ。無い / 取れない時は無い)。天秤の素材の値はこの中の一番安い物 (A-33 12-27) */
  Pays?: PayOption[];
}

/** 1 つの通貨で買う時の値 (A-33 12-27) */
export interface PayOption {
  currency: "chaos" | "divine" | "exalted";
  /** その通貨で 1 個いくら */
  perUnit: number;
  /** 高貴に直した 1 個の値 (同じ表の 1 神 = ? 高貴 / カオスで換える) */
  exalted: number;
  /** 取引された個数 (取引の量 ÷ 1 個の値)。要る個数より少ない通貨は選ばない */
  traded: number;
}

export interface League {
  Value: string;
  IsCurrent: boolean;
  DivinePrice: number;
  ChaosDivinePrice: number;
  BaseCurrencyApiId: string;
  BaseCurrencyText: string;
  BaseCurrencyIconUrl: string;
  ExaltedCurrencyText: string;
  ExaltedCurrencyIconUrl: string;
  DivineCurrencyText: string;
  DivineCurrencyIconUrl: string;
  ChaosCurrencyText: string;
  ChaosCurrencyIconUrl: string;
}
