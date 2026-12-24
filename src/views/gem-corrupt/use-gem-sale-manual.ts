/**
 * use-gem-sale-manual.ts — 売値の出どころ (Web = 手で打つ、案 F 2026-12-21、A-34)
 *
 * アプリの use-gem-sale.ts (取引所から自動・門番 trade-lock) の代わりに useGemCorrupt へ渡す:
 *   useGemCorrupt({ sale: useGemSaleManual })
 * レベル 21・品質 23%・完成品の 3 つの売値は g.sale.value に手で入れる。ジェムごとに localStorage に残し、
 * 選び直すと戻る。「トレードへ」の URL は今ある口 (buildGemQuery・originalGemQuery・trade2QueryUrl) で作るだけで、
 * 取引所へは何も送らない (A-40 の門番を通らない)。返す形はアプリと同じ (GemSaleApi) なので、経路・収支は変わらない。
 * 原石から作れないジェムの「低レベルのジェム本体」の値段も手で打つ口 (setManualBasePrice) を置く。
 * 2026-12-21 (A-36): 置き場の読み書きは vaal-memory.ts へ (打った時刻・リーグを足し、Web の札の古さ saleAge が読む)。
 * 2026-12-21 (A-34): 英語の画面 (isEn) では「トレードへ」を英語のサイト (www) と英名で開く (webTradeUrl)。
 *   日本語の画面は今まで通り trade2QueryUrl (サイトは localStorage `exiledesk.trade2.site` の設定)。
 */
import { computed, ref, watch } from "vue";
import { rateOf } from "../../state/display-currency";
import { isEn } from "../../i18n/lang";
import { buildGemQuery } from "../../services/trade2/query";
import { trade2QueryUrl } from "../../services/trade2/league";
import { noteBaseBuy } from "../../state/gem-base-source";
import { originalGemQuery, rowQueryOptions } from "./row-query";
import type { SalePrices, Unlisted } from "./model";
import { SALE_ROWS, type SaleKey } from "./gem-list";
import type { GemSaleApi, GemSaleDeps } from "./gem-sources";
import type { PriceResult } from "../../services/trade2/pricing";
import { cleanPrice, manualSaleOf, writeManualSale, type TypedSale } from "./vaal-memory";

// 売値の置き場 (localStorage `exiledesk.gem.manualSale`) の読み書きと打った時刻・リーグは vaal-memory.ts (A-34・A-36)
export { MANUAL_SALE_KEY } from "./vaal-memory";
const clean = cleanPrice;
const EMPTY = (): Record<SaleKey, null> => ({ level21: null, quality23: null, finished: null });

/**
 * Web の「トレードへ ↗」の URL。英語の画面は www + 英名 (名前を日本語に置き換えない)、日本語の画面は trade2QueryUrl のまま。
 * サイトの ?q= は type を文字列で読む (services/trade2/league.ts の toSiteQuery と同じ形にする。共通の物は直さない)
 */
export function webTradeUrl(tradeLeague: string, query: unknown): string {
  if (!isEn.value) return trade2QueryUrl(tradeLeague, query);
  const q = JSON.parse(JSON.stringify(query)) as { query?: Record<string, unknown> };
  const inner = q.query;
  if (inner) {
    for (const k of ["type", "name"]) {
      const v = inner[k];
      if (v && typeof v === "object" && "option" in v) inner[k] = (v as { option: unknown }).option;
    }
  }
  return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(tradeLeague)}?q=${encodeURIComponent(JSON.stringify(q))}`;
}

/**
 * 原石から作れないジェムの「低レベルのジェム本体」の値段 (高貴) を手で入れる。
 * アプリが取引所から取った現物の値段と同じ置き場 (state/gem-base-source.ts) に入るので、素材の計算はそのまま動く
 */
export function setManualBasePrice(nameEn: string, exalted: number | null): void {
  const v = clean(exalted);
  if (v != null) noteBaseBuy(nameEn, v);
}

export function useGemSaleManual({ selected, tradeLeague, sockets }: GemSaleDeps): GemSaleApi {
  /**
   * 打った数と単位が正 (12-22 2 回目の総当たり: 高貴に直して小数 2 桁で残すと、0.37 神が読み直しで 0.369993412 神になっていた)。
   * sale (高貴) はこれを今のレートで直した物。画面は typedSale を書き、ほかの口 (消す・戻す) が sale に高貴で書いた時は高貴で打った扱い
   */
  const typedSale = ref<Record<SaleKey, TypedSale | null>>(EMPTY());
  const toEx = (t: TypedSale | null): number | null => (t == null ? null : t.v * rateOf(t.c));
  const sale = computed<SalePrices>({
    get: () => ({ level21: toEx(typedSale.value.level21), quality23: toEx(typedSale.value.quality23), finished: toEx(typedSale.value.finished) }),
    set: (s) => {
      const next = { ...typedSale.value };
      for (const row of SALE_ROWS) {
        const v = s[row.key];
        const cur = next[row.key];
        if (v == null || !Number.isFinite(v)) next[row.key] = null;
        else if (cur && Math.abs(toEx(cur)! - v) < 1e-9) continue;
        else next[row.key] = { v, c: "exalted" };
      }
      typedSale.value = next;
    },
  });
  /** 出品なしの印 (A-34、オーナー 12-25「トレードにないものはないとして扱いたいけど0神ではないから」)。値段を打った行は外れる */
  const saleNone = ref<Unlisted>({});
  function setSaleNone(key: SaleKey, on: boolean): void {
    if (on) typedSale.value = { ...typedSale.value, [key]: null };
    saleNone.value = { ...saleNone.value, [key]: on };
  }
  watch(typedSale, (t) => {
    if (SALE_ROWS.some((r) => saleNone.value[r.key] && t[r.key] != null)) saleNone.value = Object.fromEntries(SALE_ROWS.map((r) => [r.key, !!saleNone.value[r.key] && t[r.key] == null]));
  }, { deep: true, flush: "sync" });
  const saleInfo = ref<Record<SaleKey, PriceResult | null>>(EMPTY());
  const saleRecordedAt = ref<Record<SaleKey, number | null>>(EMPTY());
  const pricing = ref(false);
  const priceError = ref<string | null>(null);
  const retryWhenFree = ref(false);

  /** 選んだ時: そのジェムで前に打った売値を戻す (useGemCorrupt の select が呼ぶ) */
  function applyRecordedSale(en: string, overwrite: boolean): void {
    const saved = manualSaleOf(en);
    if (overwrite) saleNone.value = { ...(saved?.none ?? {}) };
    if (!saved) return;
    const next = { ...typedSale.value };
    for (const row of SALE_ROWS) {
      if (!overwrite && next[row.key] != null) continue;
      const t = saved.typed?.[row.key];
      const ex = clean(saved[row.key]);
      // 打った数と単位があればそのまま。前の形 (高貴だけ) は高貴で打った扱い
      next[row.key] = t ? { ...t } : ex == null ? null : { v: ex, c: "exalted" };
    }
    typedSale.value = next;
  }
  // 打った値をジェムごとに残す (全部空ならそのジェムの行を消す。値が替わった時だけ打った時刻とリーグを入れる、A-36)
  watch(
    [typedSale, saleNone],
    () => {
      const en = selected.value?.en;
      if (en) writeManualSale(en, sale.value, typedSale.value, saleNone.value);
    },
    { deep: true },
  );

  /** 「トレードへ ↗」: 3 つの条件 (A-34) の検索をトレードサイトで開く URL。API は使わない */
  function tradeUrl(key: SaleKey): string | null {
    const gem = selected.value;
    if (!gem) return null;
    return webTradeUrl(tradeLeague.value, buildGemQuery(gem.en, rowQueryOptions(key, gem.kind === "meta", sockets.value)));
  }
  /** 原石から作れないジェムの現物 (素のジェム) をトレードサイトで開く URL */
  function baseTradeUrl(): string | null {
    const gem = selected.value;
    if (!gem) return null;
    return webTradeUrl(tradeLeague.value, originalGemQuery(gem.en, gem.kind === "meta"));
  }

  return {
    sale,
    typedSale,
    saleNone,
    setSaleNone,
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
    // 売るソケットを替えた: そのソケットで前に打った売値に入れ替える (無い行は空 = 入れる印。置き場の行は vaal-memory の saleBookKey、A-31s)
    onSocketsChanged: () => {
      typedSale.value = EMPTY();
      saleNone.value = {};
      if (selected.value) applyRecordedSale(selected.value.en, true);
    },
  };
}
