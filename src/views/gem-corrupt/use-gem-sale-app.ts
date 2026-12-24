/**
 * use-gem-sale-app.ts — アプリの売値の出どころ = 取引所から自動 (use-gem-sale.ts) の上に、Web と同じ形の「手で打った値」を重ねる (A-34・A-35・A-37、12-25 アプリの統一)
 *
 * オーナー 12-25「アプリ版もUIウェブ版に統一して」「違うのはトレードの検索が自動なところ以外は一緒なはず」:
 * アプリの画面は Web の部品 (src/web/vaal/) をそのまま使う。Web の値段の欄は typedSale (打った数と単位) を読み書きするので、
 * アプリもその形で持つ。違いは「打っていない行は取引所の値が入っている」ことだけ。
 *   - sale = 手で打った値 (今のレートで高貴に) ?? 取引所の値 (取った最安 → 捌き速度の記録)
 *   - 手で打った値は覚えない (今まで通り。ジェム・売るソケットを替えると消える = 取引所の値に戻る)。
 *     覚えると古い手の値が新しい取引所の値をずっと隠すため (Web は手の値しか無いので覚える)
 *   - 出品なし (A-34): 取引所の検索が 0 件の行は自動で印。手でも押せる (押すと手の値を消す、手の値を打つと外れる)
 * 取引所の門番・間隔 (A-40) は use-gem-sale.ts のまま (ここは触らない)。
 */
import { computed, ref, watch } from "vue";
import { rateOf } from "../../state/display-currency";
import type { SalePrices, Unlisted } from "./model";
import { SALE_ROWS, type SaleKey } from "./gem-list";
import type { TypedSale } from "./vaal-memory";
import type { GemSaleApi, GemSaleDeps } from "./gem-sources";
import { useGemSale } from "./use-gem-sale";

const EMPTY = (): Record<SaleKey, TypedSale | null> => ({ level21: null, quality23: null, finished: null });
const KEYS = SALE_ROWS.map((r) => r.key);

export function useGemSaleApp(deps: GemSaleDeps): GemSaleApi {
  const auto = useGemSale(deps);
  /** 手で打った値 (行ごと、覚えない) */
  const typed = ref<Record<SaleKey, TypedSale | null>>(EMPTY());
  /** 手で押した出品なし */
  const handNone = ref<Unlisted>({});
  const typedEx = (k: SaleKey): number | null => {
    const t = typed.value[k];
    return t && t.v > 0 ? t.v * rateOf(t.c) : null;
  };
  /** 取引所の検索が 0 件だった行 (取った結果がある時だけ) */
  const autoNone = (k: SaleKey): boolean => auto.saleInfo.value[k]?.total === 0;
  const saleNone = computed<Unlisted>(() =>
    Object.fromEntries(KEYS.map((k) => [k, typedEx(k) == null && (!!handNone.value[k] || (autoNone(k) && auto.sale.value[k] == null))])) as Unlisted,
  );
  const sale = computed<SalePrices>({
    get: () => {
      const out = { level21: null, quality23: null, finished: null } as SalePrices;
      for (const k of KEYS) out[k] = typedEx(k) ?? (handNone.value[k] ? null : auto.sale.value[k]);
      return out;
    },
    // Web の「売値を相場に戻す」(全部 null) = 手の値を消して取引所の値へ。数が来た行は高貴で打った手の値にする
    set: (next) => {
      const t = { ...typed.value };
      for (const k of KEYS) {
        const x = next[k];
        if (x == null || !(x > 0)) t[k] = null;
        else if (x !== auto.sale.value[k]) t[k] = { v: x, c: "exalted" };
      }
      typed.value = t;
      if (KEYS.every((k) => next[k] == null)) handNone.value = {};
    },
  });
  const typedSale = computed<Record<SaleKey, TypedSale | null>>({
    get: () => typed.value,
    set: (next) => {
      typed.value = { ...EMPTY(), ...next };
      // 値段を打った行は出品なしの印を外す (Web の use-gem-sale-manual と同じ)
      const on = KEYS.filter((k) => handNone.value[k] && next[k] != null);
      if (on.length) handNone.value = Object.fromEntries(KEYS.map((k) => [k, !!handNone.value[k] && !on.includes(k)]));
    },
  });
  function setSaleNone(key: SaleKey, on: boolean): void {
    if (on) typed.value = { ...typed.value, [key]: null };
    handNone.value = { ...handNone.value, [key]: on };
  }
  const reset = (): void => {
    typed.value = EMPTY();
    handNone.value = {};
  };
  watch(deps.selected, (now, prev) => {
    if (now?.en !== prev?.en) reset();
  });
  return {
    ...auto,
    sale,
    typedSale,
    saleNone,
    setSaleNone,
    // 手直しは typedSale の 1 つの形に (handSale の口は使わない)
    handSale: undefined,
    setHandSale: undefined,
    onSocketsChanged: () => {
      reset();
      auto.onSocketsChanged();
    },
  };
}
