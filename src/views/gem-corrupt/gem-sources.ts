/**
 * gem-sources.ts — ジェムコラプトの賭けの「値の出どころ」の口 (A-31・A-33・A-34、案 F 2026-12-21)
 *
 * 経路・収支の計算 (useGemCorrupt) はアプリと Web で同じ。違うのは値の出どころだけなので、それを引数で受ける:
 *   - 売値 (SaleSource): アプリ = use-gem-sale.ts (取引所から自動、門番 trade-lock)、
 *                        Web = use-gem-sale-manual.ts (3 つの売値を手で打つ、取引所へは送らない)
 *   - 取引所のペアのレート (ExchangeSource): アプリ = use-gem-exchange.ts、
 *                        Web = 渡さない (= marketOnlyExchange、素材は相場ストアの値だけ)
 * ここは型と「ペアのレートが無い」口だけ。取引所・Tauri の物は import しない (Web が読むので。型だけの import は消える)。
 */
import { computed, ref, type ComputedRef, type Ref } from "vue";
import type { PriceResult } from "../../services/trade2/pricing";
import type { PayCurrency } from "../../services/trade2/exchange";
import type { SalePrices, SocketPlan, Unlisted } from "./model";
import type { TypedSale } from "./vaal-memory";
import type { GemInfo, SaleKey } from "./gem-list";

/** 売値の出どころに渡す物 (useGemCorrupt が持つ状態) */
export interface GemSaleDeps {
  selected: Ref<GemInfo | null>;
  tradeLeague: ComputedRef<string>;
  /** スピリット判定の作り直しの目印 (use-gem-materials.ts) */
  spiritBump: Ref<number>;
  /** 調達先・現物の値段の作り直しの目印 (use-gem-materials.ts) */
  baseBump: Ref<number>;
  fetchExchange: () => Promise<void>;
  /** 売るソケット (A-31s)。売値の条件・トレードの URL・覚えた売値の行はこれで決まる */
  sockets: Ref<SocketPlan>;
}

/** 売値の出どころが返す形 (アプリの自動・Web の手入力で同じ) */
export interface GemSaleApi {
  /** 3 つの売値 (高貴)。経路・収支はこれだけを読む */
  sale: Ref<SalePrices>;
  /**
   * Web だけ: 打った数と単位 (行ごと)。sale はこれを今のレートで高貴にした物で、読み直しでも打った数のまま戻る
   * (前は高貴に直して小数 2 桁で残し、0.37 神が 0.369993412 神に化けていた。12-22 2 回目の総当たり)。アプリは無し
   */
  typedSale?: Ref<Record<SaleKey, TypedSale | null>>;
  /** Web だけ: 出品なしの印 (A-34、行ごと)。値段を打つと外れる。setSaleNone(key, true) は打った値段を消して印を付ける */
  saleNone?: Readonly<Ref<Unlisted>>;
  setSaleNone?: (key: SaleKey, on: boolean) => void;
  /**
   * アプリだけ: 上 (① 売値) で手で直した売値 (高貴、行ごと)。直した行は取り直しでも上書きしない (A-35 12-23、値段は上 1 か所)。
   * setHandSale(key, null) で取引所の値へ戻す。Web は typedSale が同じ役なので無し
   */
  handSale?: Ref<Record<SaleKey, number | null>>;
  setHandSale?: (key: SaleKey, ex: number | null) => void;
  /** 取引所の検索の結果 (手入力では全部 null) */
  saleInfo: Ref<Record<SaleKey, PriceResult | null>>;
  /** 記録由来の売値の時刻 (unix 秒、手入力では全部 null) */
  saleRecordedAt: Ref<Record<SaleKey, number | null>>;
  pricing: Ref<boolean>;
  priceError: Ref<string | null>;
  retryWhenFree: Ref<boolean>;
  refreshFlow: () => void;
  /** 選んだ時に覚えてある売値を入れる (アプリ = 捌き速度の記録、Web = 手で打って残した値) */
  applyRecordedSale: (en: string, overwrite: boolean) => void;
  baseTradeUrl: () => string | null;
  tradeUrl: (key: SaleKey) => string | null;
  abandonFetch: () => void;
  measureOriginal: (gem: GemInfo, force?: boolean) => Promise<void>;
  fetchSalePrices: (force?: boolean, why?: string) => Promise<void>;
  /** 売るソケットを替えた後 (useGemCorrupt の setSocketPlan が呼ぶ): 売値をそのソケットの物に替える */
  onSocketsChanged: () => void;
}

export type SaleSource = (deps: GemSaleDeps) => GemSaleApi;

/** 素材を通貨ごとに買う時の 1 個の値段 */
export interface MaterialBuy {
  currency: PayCurrency;
  perUnit: number;
  rawPerUnit: number;
  exalted: number;
}

export interface GemExchangeDeps {
  materialApiIds: ComputedRef<{ key: string; apiId: string }[]>;
  tradeLeague: ComputedRef<string>;
  attempts: Ref<number>;
}

/** 取引所のペアのレートの口が返す形 */
export interface GemExchangeApi {
  exchangeLoading: Ref<boolean>;
  exchangeError: Ref<string | null>;
  exchangeDone: ComputedRef<number>;
  loadExchangeCache: () => void;
  fetchExchange: () => Promise<void>;
  /** その素材を一番安く買える通貨。取っていなければ null (= 相場ストアの値だけで計算) */
  bestBuy: (apiId: string | null | undefined) => MaterialBuy | null;
  roundCurrencyOf: (apiId: string | null | undefined, unit: number | null | undefined) => PayCurrency | undefined;
}

export type ExchangeSource = (deps: GemExchangeDeps) => GemExchangeApi;

/** ペアのレートが無い時 (Web) = 素材は相場ストアの値だけ (A-33) */
export const marketOnlyExchange: ExchangeSource = () => ({
  exchangeLoading: ref(false),
  exchangeError: ref<string | null>(null),
  exchangeDone: computed(() => 0),
  loadExchangeCache: () => {},
  fetchExchange: async () => {},
  bestBuy: () => null,
  roundCurrencyOf: () => undefined,
});

/** 経路の比べを残す口 (アプリ = services/history の recordHistory。Web は渡さない) */
export type RecordHistory = (feature: string, event: string, data: Record<string, unknown>) => void;

export interface GemCorruptSources {
  sale: SaleSource;
  /** 無ければ素材は相場ストアの値だけ */
  exchange?: ExchangeSource;
  record?: RecordHistory;
}
