/**
 * use-gem-materials.ts — ジェムコラプト収支の素材 (原石 / 現物 / 取引所の比較)
 * 決まり: A-33 (素材の値段 = 相場と取引所の安い方)
 *
 * useGemCorrupt.ts から切り出し (2026-09-26)。
 *   素材価格: poe2scout (ヴァール / プリズム / 宝飾職人 (完全) / コラプトの結晶 / 原石 Lv20)
 *             と公式取引所 (通貨ごとの実レート) の安い方
 * 2026-12-21 (案 F): 取引所のペアのレートは引数の exchangeSource (アプリ = use-gem-exchange.ts)。
 *   無ければ相場ストアの値だけ (Web)。ここは取引所を import しない
 */
import { computed, ref, type ComputedRef, type Ref } from "vue";
import { tr } from "../../i18n/lang";
import { marketStore } from "../../state/market-store";
import { isSpiritGem, spiritGemMeasured } from "../../state/gem-spirit";
import { baseBuyTotal, baseSourceOf, cachedBaseBuy, type BaseSource } from "../../state/gem-base-source";
import { marketOnlyExchange, type ExchangeSource } from "./gem-sources";
import type { MaterialPrices } from "./model";
import { baseGemSourceFor, finisherIsFlux, FINISHER_JA, materialPricesFor, MATERIAL_API, uncut20ApiId, type BaseGemSource } from "./materials";
import type { GemInfo } from "./gem-list";
import { dataName, FLUX20_KEY, uncutKey, withoutLevel } from "./material-names";

export function useGemMaterials(
  selected: Ref<GemInfo | null>,
  tradeLeague: ComputedRef<string>,
  attempts: Ref<number>,
  exchangeSource: ExchangeSource = marketOnlyExchange,
) {
  /**
   * 低レベルのジェム本体 = 原石のうち一番安い物 (2026-09-16 オーナー指示「スキルジェムとスピリットジェムの 15 以上を対象に一番安いのを表示」)。
   * 以前は「相場が無いので手入力」で既定 1 高貴のままだったため、ジェムが高い今は自作の収支が良く出すぎていた。
   * 決め方は materials.ts (自動ジェム監視の期待値と共通)
   */
  /** 実測 (出品のリザーブ) が入ったら作り直すための目印 */
  const spiritBump = ref(0);
  /**
   * そのジェムがスピリットジェムの原石で作る物か。
   * 出品から読めていればそれを、まだならクライアントの推定 (gems-client.json) を使う。
   */
  const isSpirit = computed(() => {
    void spiritBump.value;
    const gem = selected.value;
    return gem ? isSpiritGem(gem.en, gem.spirit) : false;
  });
  /** その判定が実測か推定か (画面の説明に出す) */
  const spiritMeasured = computed(() => {
    void spiritBump.value;
    return spiritGemMeasured(selected.value?.en);
  });
  /** 調達先 (原石 / 現物) や現物の値段が変わった時に作り直すための目印 */
  const baseBump = ref(0);
  /** 低レベルのジェム本体の調達先 ("uncut" = 原石から作る / "buy" = トレードで現物を買う) */
  const baseSource = computed<BaseSource>(() => {
    void baseBump.value;
    return baseSourceOf(selected.value?.en);
  });
  const baseGemSource = computed<BaseGemSource>(() => {
    if (!selected.value) return { apiId: null, level: null, price: null, mode: "uncut" };
    void marketStore.items.value; // 相場が入ったら取り直す
    void baseBump.value;
    return baseGemSourceFor(isSpirit.value, selected.value.en);
  });
  /** 現物を N 個買う時の合計 (高貴)。最安から N 件を積む。現物でなければ null */
  function baseBuyTotalFor(n: number): { total: number; covered: number } | null {
    void baseBump.value;
    return baseSource.value === "buy" ? baseBuyTotal(selected.value?.en, n) : null;
  }
  /** 現物を買うジェムの、覚えている最安・件数・時刻 (素材表のホバー用) */
  const baseBuyInfo = computed(() => {
    void baseBump.value;
    return baseSource.value === "buy" ? cachedBaseBuy(selected.value?.en) : null;
  });
  /** 素材表に出す名前 (どのレベルの原石を使うか / 現物を買うか) */
  // 英語の画面では英語に (U-60)。原石の名前はジンのデータから (material-names.ts、G-05)
  const baseGemLabel = computed(() => baseGemLabelAt(baseGemSource.value.level));
  /** 原石のレベル lv の時の名前 (n 回の個数で選び直したレベルを素材の行・収支に出す、A-33 12-27) */
  function baseGemLabelAt(lv: number | null | undefined): string {
    if (baseGemSource.value.mode === "buy") return tr("低レベルのジェム本体 (トレードで現物を買う)", "Low-level gem (buy on trade)");
    const kind = isSpirit.value ? "スピリットジェムの原石" : "スキルジェムの原石";
    if (lv == null) return tr("低レベルのジェム本体", "Low-level gem");
    return tr(`低レベルのジェム本体 (${kind} レベル ${lv})`, `Low-level gem (${withoutLevel(dataName(uncutKey(isSpirit.value, lv), kind))}, Level ${lv})`);
  }
  /** 素材の単価 = 相場と取引所 (繰り上げ後) の安い方。自動ジェム監視の期待値と同じ決め方 */
  const materials = computed<MaterialPrices>(() => {
    void marketStore.items.value;
    void attempts.value; // bestBuy は中で取引所の値を読むので、取り直しでも作り直される
    return materialPricesFor(isSpirit.value, (apiId) => bestBuy(apiId)?.exalted ?? null, baseGemSource.value);
  });
  /** 取引所で通貨ごとに比べる素材 (use-gem-exchange.ts が読む) */
  const materialApiIds = computed<{ key: string; apiId: string }[]>(() => [
    ...(baseGemSource.value.apiId ? [{ key: "baseGem", apiId: baseGemSource.value.apiId }] : []),
    { key: "gcp", apiId: MATERIAL_API.gcp },
    { key: "perfectJeweller", apiId: MATERIAL_API.perfectJeweller },
    { key: "vaal", apiId: MATERIAL_API.vaal },
    { key: "crystal", apiId: MATERIAL_API.crystal },
    { key: "uncut20", apiId: uncut20ApiId(isSpirit.value, baseGemSource.value.mode) },
  ]);
  // 取引所のペアのレート (アプリ = use-gem-exchange.ts)。渡されなければ相場ストアの値だけ (Web、A-33)
  const { exchangeLoading, exchangeError, exchangeDone, loadExchangeCache, fetchExchange, bestBuy, roundCurrencyOf } =
    exchangeSource({ materialApiIds, tradeLeague, attempts });
  /**
   * 仕上げ (レベル 20 に上げる) に使う物の名前。
   * オーナー指摘 2026-09-19: 仕上げは ソーマタージ・フラックス (レベル 20)。
   * 相場一覧に無い時だけ、これまで通り原石の名前を出す。
   */
  const uncutLabel = computed(() => {
    void marketStore.items.value;
    if (finisherIsFlux(baseGemSource.value.mode)) return dataName(FLUX20_KEY, FINISHER_JA);
    return dataName(uncutKey(isSpirit.value, 20), isSpirit.value ? "スピリットジェムの原石 (レベル 20)" : "スキルジェムの原石 (レベル 20)");
  });

  return {
    spiritBump,
    isSpirit,
    spiritMeasured,
    baseBump,
    baseSource,
    baseGemSource,
    baseBuyTotalFor,
    baseBuyInfo,
    baseGemLabel,
    baseGemLabelAt,
    materials,
    materialApiIds,
    exchangeLoading,
    exchangeError,
    exchangeDone,
    loadExchangeCache,
    fetchExchange,
    bestBuy,
    roundCurrencyOf,
    uncutLabel,
  };
}
