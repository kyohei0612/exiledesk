/**
 * 相場の表 (ランキングの表) の形と、そこから相場ストアの形を作る関数 (engine.md E-07、2026-12-21 ジン部長)。
 *
 * 表はサーバー (server/live/src/market/ninja.ts) が毎時 15 分に poe.ninja から作り、/ranking.json で配る 1 つだけ。
 * アプリのランキング (views/currency/ninja-economy.ts)・Web のランキング・相場ストア (state/market-store.ts) はみなこの形を読む。
 * Tauri の物を読まない (Web の束にも入る。絵の読み先 asset-packs は Web では素の /<pack>/ を返すだけ)。形はサーバーの同じ名前の型と 1 対 1
 */
import type { CurrencyItem, League, PayOption } from "../../api/poe2scout";
import { baseArt } from "../../components/art/base-art";
import { runeArt } from "../../components/art/rune-art";

/**
 * 相場の品の絵 (E-07、オーナー 01-01 の OK)。棚と同じ順: ルーンの絵 → クライアントの絵 → どちらにも無い物だけ表の外の絵 (assets.poe.ninja)。
 * 自分のサイトの絵なので iPhone・4G でも届く (12-30 の「?」)。アプリで画像パックがまだ無い時は自前が null になり、外の絵で出す。
 * 相場の表・詳細・ヴァールの作り方 (IconUrl)・ランキング (icon)・神・カオス・高貴の絵はみなここを通る
 */
export const marketArtOf = (en: string, outer: string): string => runeArt(en) ?? baseArt(en) ?? outer;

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
  /**
   * 通貨別の今の値 (天秤の素材の行だけ、A-33 12-27。サーバーが poe.ninja の details から足す。取れない時・前の表には無い)。
   * c = 通貨、rate = その通貨で 1 個いくら、n = 取引された個数 (その通貨の取引の量 ÷ 1 個の神の値)
   */
  pays?: NinjaPay[];
}
export interface NinjaPay { c: "chaos" | "divine" | "exalted"; rate: number; n: number }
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
    BaseCurrencyApiId: "exalted", BaseCurrencyText: "Exalted Orb", BaseCurrencyIconUrl: marketArtOf("Exalted Orb", e.icons.exalted),
    ExaltedCurrencyText: "Exalted Orb", ExaltedCurrencyIconUrl: marketArtOf("Exalted Orb", e.icons.exalted),
    DivineCurrencyText: "Divine Orb", DivineCurrencyIconUrl: marketArtOf("Divine Orb", e.icons.divine),
    ChaosCurrencyText: "Chaos Orb", ChaosCurrencyIconUrl: marketArtOf("Chaos Orb", e.icons.chaos),
  };
  // ItemId は poe2scout の番号でないので 0 (取引所のペアのレートは引かない、services/trade2/exchange)
  const items: CurrencyItem[] = e.rows.map((r) => ({ ItemId: 0, CategoryApiId: r.type, Text: r.name, Name: null, Type: null, ApiId: r.id, CurrentPrice: r.divine * e.exalted, IconUrl: marketArtOf(r.name, r.image), ...paysOf(r, e) }));
  return { leagues: [league], items };
}

/** 通貨別の値 (高貴に直す。1 神 = e.exalted 高貴、1 カオス = e.exalted / e.chaos 高貴)。形の違う物は捨て、1 つも無ければ欄ごと出さない */
function paysOf(r: NinjaRow, e: NinjaEconomy): { Pays?: PayOption[] } {
  const exPer = { divine: e.exalted, exalted: 1, chaos: e.chaos > 0 ? e.exalted / e.chaos : 0 };
  const list = (Array.isArray(r.pays) ? r.pays : [])
    .filter((p) => (p?.c === "divine" || p?.c === "exalted" || p?.c === "chaos") && p.rate > 0 && Number.isFinite(p.rate) && p.n >= 0 && exPer[p.c] > 0)
    .map((p): PayOption => ({ currency: p.c, perUnit: p.rate, exalted: p.rate * exPer[p.c], traded: p.n }));
  return list.length ? { Pays: list } : {};
}
