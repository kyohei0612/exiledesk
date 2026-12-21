/**
 * use-gem-exchange.ts — 素材の取引所のペアのレート (アプリだけ、A-33)
 *
 * use-gem-materials.ts から切り出し (2026-12-21、案 F)。Web はこれを読まず、素材は相場ストアの値だけ
 * (gem-sources.ts の marketOnlyExchange)。アプリは GemCorrupt.vue が useGemCorrupt に渡す。
 * 取引所 (exchange) で素材を通貨ごとに比べる (2026-09-16 オーナー指示「たまにカオスで買った方が安い」)。
 * 相場は高貴建て 1 本なので通貨差が出ない。実レートはボタンで手動、30 分キャッシュ。
 */
import { computed, ref } from "vue";
import { bestFor, cachedBuy, fetchBuy, payable, type BestBuy, type PayCurrency } from "../../services/trade2/exchange";
import { MATERIAL_API } from "./materials";
import type { GemExchangeApi, GemExchangeDeps, MaterialBuy } from "./gem-sources";

export function useGemExchange({ materialApiIds, tradeLeague, attempts }: GemExchangeDeps): GemExchangeApi {
  const exchange = ref<Record<string, BestBuy>>({});
  const exchangeLoading = ref(false);
  const exchangeError = ref<string | null>(null);
  const exchangeDone = computed(() => materialApiIds.value.filter((m) => exchange.value[m.apiId]).length);
  function loadExchangeCache(): void {
    const next = { ...exchange.value };
    for (const m of materialApiIds.value) {
      const c = cachedBuy(m.apiId);
      if (c) next[m.apiId] = c;
    }
    exchange.value = next;
  }
  async function fetchExchange(): Promise<void> {
    if (exchangeLoading.value) return;
    exchangeLoading.value = true;
    exchangeError.value = null;
    try {
      for (const m of materialApiIds.value) {
        try {
          const b = await fetchBuy(tradeLeague.value, m.apiId);
          if (b) exchange.value = { ...exchange.value, [m.apiId]: b };
        } catch (e) {
          exchangeError.value = e instanceof Error ? e.message : String(e);
          break;
        }
      }
    } finally {
      exchangeLoading.value = false;
    }
  }
  /**
   * その素材を一番安く買える通貨 (高貴換算つき)。取っていなければ null。
   * 回数分 (1 回の数 × 回数) の在庫がある通貨から選ぶ (2026-10-04 オーナー「60 回なら在庫が高貴であって安いなら高貴で」)。
   * 1 回の数はプリズムが 4、他は 1 (結晶・原石は 1 回あたり 1 個未満なので多めに見る)
   */
  function needOf(apiId: string): number {
    const n = Math.max(1, attempts.value || 1);
    return apiId === MATERIAL_API.gcp ? 4 * n : n;
  }
  function bestBuy(apiId: string | null | undefined): MaterialBuy | null {
    if (!apiId) return null;
    const e = exchange.value[apiId];
    const b = bestFor(e, needOf(apiId));
    if (!b) return null;
    // 単価は「実際に払う額」に繰り上げる (rawPerUnit は繰り上げ前の取引所レート)
    const p = payable(b);
    return { currency: b.currency, perUnit: p.payPerUnit, rawPerUnit: b.perUnit, exalted: p.payExalted };
  }
  /**
   * 費用を切り上げる通貨 (2026-10-04): 取引所で買う素材は**買う通貨の単位**で切り上げる。
   * 表示通貨の段 (神 → カオス → 高貴) で切り上げると、高貴で 81 の素材が 2 カオス (136 高貴) になり、行 (高貴) と合計が合わなかった。
   * unit (使っている単価) が今の取引所の値と同じ時だけ (相場の方が安い / 手で入れた / 固定した単価が違う時は表示通貨の段のまま)
   */
  function roundCurrencyOf(apiId: string | null | undefined, unit: number | null | undefined): PayCurrency | undefined {
    const buy = bestBuy(apiId);
    if (!buy || unit == null || buy.exalted <= 0) return undefined;
    return Math.abs(unit - buy.exalted) <= buy.exalted * 0.02 ? buy.currency : undefined;
  }
  return { exchangeLoading, exchangeError, exchangeDone, loadExchangeCache, fetchExchange, bestBuy, roundCurrencyOf };
}

/**
 * 取引所の繰り上げ単価 (30 分キャッシュ)。画面を開いていなくても localStorage から読める (自動ジェム監視の期待値に渡す)。
 * cachedBuy / cachedBaseBuy は中で版 (exchangeCacheVersion / baseBookVersion) を読むので、
 * これを呼ぶ computed は取り直し・期限切れで計算し直される (2026-09-26 監査)
 */
export function cachedPayable(apiId: string | null | undefined): number | null {
  if (!apiId) return null;
  // 表示通貨が最安値なら高貴も (payWithExalted を読むので切り替えで計算し直される)
  const b = bestFor(cachedBuy(apiId));
  return b ? payable(b).payExalted : null;
}
