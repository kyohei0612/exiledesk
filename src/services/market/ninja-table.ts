/**
 * 相場の表 (ランキングの表) の形と、そこから相場ストアの形を作る関数 (engine.md E-07、2026-12-21 ジン部長)。
 *
 * 表はサーバー (server/live/src/market/ninja.ts) が毎時 15 分に poe.ninja から作り、/ranking.json で配る 1 つだけ。
 * アプリのランキング (views/currency/ninja-economy.ts)・Web のランキング・相場ストア (state/market-store.ts) はみなこの形を読む。
 * Tauri の物を読まない (Web の束にも入る)。形はサーバーの同じ名前の型と 1 対 1
 */
import type { CurrencyItem, League } from "../../api/poe2scout";

export interface NinjaRow {
  id: string;
  name: string;
  image: string;
  /** poe.ninja の種類 (中。見せる分類は views/currency/ninja-categories の shownGroupOf、A-18) */
  type: string;
  /** 1 個 = ? 神 */
  divine: number;
  /** 一番よく取引される通貨とレート (その通貨 1 個で買える数、E-09) */
  maxCurrency: string | null;
  maxRate: number | null;
  /** 7 日の変化 (日ごと、最初の日の前 = 1 の倍率) */
  spark: number[];
  change: number;
}
export interface NinjaEconomy {
  league: string;
  /** 取った時刻 (ミリ秒) */
  at: number;
  /** 1 神 = ? 高貴 / カオス */
  exalted: number;
  chaos: number;
  rows: NinjaRow[];
  /** 取れなかった種類 (帯に出す、A-16) */
  failed: string[];
  icons: { divine: string; chaos: string; exalted: string };
}

/** 相場ストアの形 (品の id・英語名・高貴建ての値段とリーグ、読む側は触らない、A-10・E-09) */
export function ninjaMarket(e: NinjaEconomy): { leagues: League[]; items: CurrencyItem[] } {
  const league: League = {
    Value: e.league, IsCurrent: true, DivinePrice: e.exalted, ChaosDivinePrice: e.chaos,
    BaseCurrencyApiId: "exalted", BaseCurrencyText: "Exalted Orb", BaseCurrencyIconUrl: e.icons.exalted,
    ExaltedCurrencyText: "Exalted Orb", ExaltedCurrencyIconUrl: e.icons.exalted,
    DivineCurrencyText: "Divine Orb", DivineCurrencyIconUrl: e.icons.divine,
    ChaosCurrencyText: "Chaos Orb", ChaosCurrencyIconUrl: e.icons.chaos,
  };
  // ItemId は poe2scout の番号でないので 0 (取引所のペアのレートは引かない、services/trade2/exchange)
  const items: CurrencyItem[] = e.rows.map((r) => ({ ItemId: 0, CategoryApiId: r.type, Text: r.name, Name: null, Type: null, ApiId: r.id, CurrentPrice: r.divine * e.exalted, IconUrl: r.image }));
  return { leagues: [league], items };
}
