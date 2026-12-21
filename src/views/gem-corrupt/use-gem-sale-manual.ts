/**
 * use-gem-sale-manual.ts — 売値の出どころ (Web = 手で打つ、案 F 2026-12-21、A-34)
 *
 * アプリの use-gem-sale.ts (取引所から自動・門番 trade-lock) の代わりに useGemCorrupt へ渡す:
 *   useGemCorrupt({ sale: useGemSaleManual })
 * レベル 21・品質 23%・完成品の 3 つの売値は g.sale.value に手で入れる。ジェムごとに localStorage に残し、
 * 選び直すと戻る。「トレードへ」の URL は今ある口 (buildGemQuery・originalGemQuery・trade2QueryUrl) で作るだけで、
 * 取引所へは何も送らない (A-40 の門番を通らない)。返す形はアプリと同じ (GemSaleApi) なので、経路・収支は変わらない。
 * 原石から作れないジェムの「低レベルのジェム本体」の値段も手で打つ口 (setManualBasePrice) を置く。
 */
import { ref, watch } from "vue";
import { buildGemQuery } from "../../services/trade2/query";
import { trade2QueryUrl } from "../../services/trade2/league";
import { noteBaseBuy } from "../../state/gem-base-source";
import { originalGemQuery, rowQueryOptions } from "./row-query";
import type { SalePrices } from "./model";
import { SALE_ROWS, type SaleKey } from "./gem-list";
import type { GemSaleApi, GemSaleDeps } from "./gem-sources";
import type { PriceResult } from "../../services/trade2/pricing";

/** 手で打った売値 (ジェムの英名 → 3 つの売値、高貴) */
export const MANUAL_SALE_KEY = "exiledesk.gem.manualSale";

type ManualBook = Record<string, SalePrices>;

function loadBook(): ManualBook {
  try {
    const v = JSON.parse(localStorage.getItem(MANUAL_SALE_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as ManualBook) : {};
  } catch {
    return {};
  }
}
function saveBook(b: ManualBook): void {
  try {
    localStorage.setItem(MANUAL_SALE_KEY, JSON.stringify(b));
  } catch {
    /* 保存できなくてもその場では使える */
  }
}
/** 正の数だけ残す (空欄・0 以下・数でない物は null = 売値なし) */
function clean(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
}
const EMPTY = (): Record<SaleKey, null> => ({ level21: null, quality23: null, finished: null });

/**
 * 原石から作れないジェムの「低レベルのジェム本体」の値段 (高貴) を手で入れる。
 * アプリが取引所から取った現物の値段と同じ置き場 (state/gem-base-source.ts) に入るので、素材の計算はそのまま動く
 */
export function setManualBasePrice(nameEn: string, exalted: number | null): void {
  const v = clean(exalted);
  if (v != null) noteBaseBuy(nameEn, v);
}

export function useGemSaleManual({ selected, tradeLeague }: GemSaleDeps): GemSaleApi {
  const sale = ref<SalePrices>({ level21: null, quality23: null, finished: null });
  const saleInfo = ref<Record<SaleKey, PriceResult | null>>(EMPTY());
  const saleRecordedAt = ref<Record<SaleKey, number | null>>(EMPTY());
  const pricing = ref(false);
  const priceError = ref<string | null>(null);
  const retryWhenFree = ref(false);

  /** 選んだ時: そのジェムで前に打った売値を戻す (useGemCorrupt の select が呼ぶ) */
  function applyRecordedSale(en: string, overwrite: boolean): void {
    const saved = loadBook()[en];
    if (!saved) return;
    const next = { ...sale.value };
    for (const row of SALE_ROWS) {
      if (!overwrite && next[row.key] != null) continue;
      next[row.key] = clean(saved[row.key]);
    }
    sale.value = next;
  }
  // 打った値をジェムごとに残す (全部空ならそのジェムの行を消す)
  watch(
    sale,
    (v) => {
      const en = selected.value?.en;
      if (!en) return;
      const book = loadBook();
      const row: SalePrices = { level21: clean(v.level21), quality23: clean(v.quality23), finished: clean(v.finished) };
      if (row.level21 == null && row.quality23 == null && row.finished == null) delete book[en];
      else book[en] = row;
      saveBook(book);
    },
    { deep: true },
  );

  /** 「トレードへ ↗」: 3 つの条件 (A-34) の検索をトレードサイトで開く URL。API は使わない */
  function tradeUrl(key: SaleKey): string | null {
    const gem = selected.value;
    if (!gem) return null;
    return trade2QueryUrl(tradeLeague.value, buildGemQuery(gem.en, rowQueryOptions(key, gem.kind === "meta")));
  }
  /** 原石から作れないジェムの現物 (素のジェム) をトレードサイトで開く URL */
  function baseTradeUrl(): string | null {
    const gem = selected.value;
    if (!gem) return null;
    return trade2QueryUrl(tradeLeague.value, originalGemQuery(gem.en, gem.kind === "meta"));
  }

  return {
    sale,
    saleInfo,
    saleRecordedAt,
    pricing,
    priceError,
    retryWhenFree,
    refreshFlow: () => {},
    applyRecordedSale,
    baseTradeUrl,
    tradeUrl,
    abandonFetch: () => {},
    measureOriginal: async () => {},
    fetchSalePrices: async () => {},
  };
}
