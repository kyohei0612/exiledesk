/**
 * ジェムコラプト収支 — 状態 / 相場 / 経路評価 (2026-09-12)
 *
 *   ジェム一覧: i18n/gems-client.json (GGG クライアント SkillGems + BaseItemTypes + GemTags)
 *   素材価格:   poe2scout (ヴァール / プリズム / 宝飾職人 (完全) / コラプトの結晶 / 原石 Lv20)
 *   売値:       手入力、または trade2 で最安を 3 回検索 (レベル 21 / 品質 23% / 完成品)。
 *               「鑑定 ↗」は API を叩かず ?q= でトレードサイトを開く (レート制限に当たらない)。
 *   期待値:     gem-corrupt/model.ts (純粋関数)
 *
 * 2026-09-26: ジェム一覧は gem-list.ts、素材は use-gem-materials.ts、売値は use-gem-sale.ts へ分けた。
 * 呼ぶ側は今まで通りここから取れる (返す物の形も同じ)。
 * 2026-12-21 (案 F、A-31・A-33・A-34): アプリと Web で同じ計算。値の出どころだけ引数 (gem-sources.ts) で受ける:
 *   アプリ = useGemCorrupt({ sale: useGemSale, exchange: useGemExchange, record: recordHistory }) (GemCorrupt.vue)
 *   Web    = useGemCorrupt({ sale: useGemSaleManual }) (手で打つ売値・素材は相場ストアだけ・履歴は残さない)
 * ここは取引所・門番・Tauri を import しない (Web が読むので)。
 * 2026-12-21 (A-33・A-36): Web の ② で手で打った素材の単価 (setMaterialOverride、高貴) を、③ の道・最も得・内訳が使う
 *   materials に重ねる (相場は marketMaterials)。ジェムごとに vaal-memory の設定 (materials) に覚え、選び直すと戻る。
 *   覚え・戻しは Web (取引所のペアのレートを渡さない) だけ。アプリはこの口を呼ばないので相場のまま。
 */
import { computed, ref, watch } from "vue";
import { isEn, nameOf } from "../../i18n/lang";
import { marketStore } from "../../state/market-store";
import { setBaseSource as saveBaseSource, type BaseSource } from "../../state/gem-base-source";
import { bestRoute, DEFAULT_PARAMS, evaluateRoutes, withPays, type MaterialPick, vaalProbabilities, type CorruptParams, type MaterialPrices, type RouteResult, type SalePrices, type SocketPlan, type Unlisted } from "./model";
import { setSockets, socketsOf } from "./gem-sockets";
import { buy23Line, type Buy23Line } from "./buy23-line";
import { isMaterialKey, materialOverridesOf, saveMaterialOverrides, type MaterialOverrides, type TypedSale } from "./vaal-memory";
import { searchGems } from "./search";
import type { GemInfo } from "./gem-list";
import { useGemMaterials } from "./use-gem-materials";
import { materialPickFor } from "./materials";
import type { GemCorruptSources } from "./gem-sources";

export { GEMS, SALE_ROWS, type GemInfo, type SaleKey, type SaleRow } from "./gem-list";

export function useGemCorrupt(sources: GemCorruptSources) {
  /**
   * 「N 回やった場合」の N。**素材・経路・収支のどこで変えても全部が動く**
   * (オーナー指示 2026-09-20:「回数はどこ動かしてもどれも一緒に変化させて欲しい、収支も含めて」)。
   * 素材をどの通貨で買うかも、回数分の在庫があるかで決める (2026-10-04) ので、ここで持つ
   */
  const attempts = ref(10);
  /** 売るソケット (A-31s、12-24)。ジェムを選ぶとそのジェムで覚えた物 (無ければ 5)。変えるのは setSocketPlan だけ */
  const sockets = ref<SocketPlan>(5);
  // ---- ジェム選択 ----
  const query = ref("");
  const selected = ref<GemInfo | null>(null);
  // 自動ジェム監視と同じ検索 (正規表現も使える。2026-09-18 に共通化)
  const matches = computed<GemInfo[]>(() => searchGems(query.value).hits);
  function nextTickLoadExchange(): void {
    queueMicrotask(() => loadExchangeCache());
  }
  function select(g: GemInfo): void {
    // 2026-09-14: 別のジェムの取得中に選び直したら、その取得は捨てて新しいジェムで取り直す
    // (以前は取得中フラグで新しい取得が始まらず、前のジェムの売値が新しいジェムに書き込まれていた)
    if (selected.value?.en !== g.en) {
      abandonFetch();
    }
    selected.value = g;
    sockets.value = socketsOf(g.en); // 売値の記録・取引所の条件より先に (A-31s)
    query.value = nameOf(g); // 英語の画面では英語名 (U-60)。アプリは日本語だけ
    // 取ってあった取引所レート (30 分以内) はそのまま使う
    void nextTickLoadExchange();
    sale.value = { level21: null, quality23: null, finished: null };
    saleInfo.value = { level21: null, quality23: null, finished: null };
    saleRecordedAt.value = { level21: null, quality23: null, finished: null };
    priceError.value = null;
    // 取得が通らなくても計算できるように、まず記録の最安値を入れる
    applyRecordedSale(g.en, true);
    // 手で打った素材の単価 (Web だけ覚える)。アプリは相場のまま
    materialOverrides.value = remember ? materialOverridesOf(g.en) : {};
    refreshFlow();
  }

  // ---- 相場 (poe2scout、アプリ共通の相場ストア。カレンシーランキングが取った物を流用) ----
  const league = marketStore.league;
  const marketError = marketStore.error;
  // 英語の画面だけ英語に (U-61)。日本語の画面とアプリは相場ストアの字のまま
  const marketLabel = computed<string>(() => {
    if (!isEn.value) return marketStore.fetchedLabel.value;
    const t = marketStore.fetchedAt.value;
    if (!t) return "not fetched";
    const d = new Date(t);
    return `fetched ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  });
  const loadMarket = (): Promise<void> => marketStore.ensureMarket();
  const rates = marketStore.rates;
  const tradeLeague = marketStore.tradeLeague;

  // ---- 素材 (原石 / 現物 / 取引所の比較) は use-gem-materials.ts ----
  const {
    spiritBump,
    isSpirit,
    spiritMeasured,
    baseBump,
    baseSource,
    baseGemSource,
    baseBuyTotalFor,
    baseBuyInfo,
    baseGemLabel,
    materials: marketMaterials,
    materialApiIds,
    exchangeLoading,
    exchangeError,
    exchangeDone,
    loadExchangeCache,
    fetchExchange,
    bestBuy,
    roundCurrencyOf,
    uncutLabel,
    baseGemLabelAt,
  } = useGemMaterials(selected, tradeLeague, attempts, sources.exchange);

  // ---- 売値はアプリ = use-gem-sale.ts (取引所から自動)、Web = use-gem-sale-manual.ts (手で打つ) ----
  const {
    sale,
    typedSale,
    saleNone,
    setSaleNone,
    handSale,
    setHandSale,
    saleInfo,
    saleRecordedAt,
    pricing,
    priceError,
    retryWhenFree,
    refreshFlow,
    applyRecordedSale,
    baseTradeUrl,
    tradeUrl,
    abandonFetch,
    measureOriginal,
    fetchSalePrices,
    onSocketsChanged,
  } = sources.sale({ selected, tradeLeague, spiritBump, baseBump, fetchExchange, sockets });

  /**
   * 売るソケットを替える (A-31s、アプリと Web)。ジェムごとに覚え、売値はそのソケットの物に替える
   * (Web = そのソケットで打った値、アプリ = そのソケットの条件で取り直す。両方は取らない)。
   * 上の変わり目なので収支の手入力は既定に戻る (A-35、画面の見張りが sockets を見る)
   */
  function setSocketPlan(v: SocketPlan): void {
    const g = selected.value;
    if (!g || sockets.value === v) return;
    setSockets(g.en, v);
    sockets.value = v;
    onSocketsChanged();
  }

  /** 素材表の切替 (カルグール系は既定で「現物を買う」。手で変えたら覚える) */
  function setBaseSource(v: BaseSource): void {
    const en = selected.value?.en;
    if (!en) return;
    saveBaseSource(en, v);
    baseBump.value++;
    // 現物を買うに切り替えて、まだ値段が無ければ取りに行く (売値と同じ門を通る)
    if (v === "buy" && !pricing.value) void measureOriginal(selected.value!, true);
  }

  // ---- 手で打った素材の単価 (Web の ②、A-33) ----
  /** Web だけ覚える (取引所のペアのレートを渡さない = Web、gem-sources.ts) */
  const remember = !sources.exchange;
  /** 鍵 (MaterialPrices の鍵 = baseGem・gcp・perfectJeweller・vaal・crystal・uncut20) → 手で打った単価 (高貴) */
  const materialOverrides = ref<MaterialOverrides>({});
  /** 素材の単価を手で上書きする (price は高貴、null か 0 以下で相場に戻す)。知らない鍵は何もしない */
  function setMaterialOverride(key: string, price: number | null): void {
    if (!isMaterialKey(key)) return;
    const next = { ...materialOverrides.value };
    if (price != null && Number.isFinite(price) && price > 0) next[key] = price;
    else delete next[key];
    materialOverrides.value = next;
    const en = selected.value?.en;
    if (remember && en) saveMaterialOverrides(en, next);
  }
  /**
   * ジェムの値段 (②) を 1 つ直す。Web の収支の売値・買値の「直す」の口 (A-35 12-23: 収支の中だけの上書きは答えに効かず、
   * オーナーの 品質 23% を買う道 15 回で答え 17.4 神・収支 19.9 神と食い違った)。答えの道も収支もこの 1 つの値を読む。
   * typed (打った数と単位) があればそのまま覚える (A-34)、無ければ高貴で。null・0 以下は何もしない (② を収支から消さない)
   */
  function setSalePrice(key: keyof SalePrices, ex: number | null, typed?: TypedSale): void {
    if (ex == null || !Number.isFinite(ex) || ex <= 0) return;
    if (setHandSale) setHandSale(key, ex); // アプリ: 上 (① 売値) の手直し。取り直しでも上書きしない (A-35 12-23)
    else if (typedSale && typed && typed.v > 0) typedSale.value = { ...typedSale.value, [key]: { ...typed } };
    else sale.value = { ...sale.value, [key]: ex };
  }
  /** ③ の道・最も得・内訳が使う素材の単価 = 相場 (marketMaterials) に手で打った単価を重ねた物 */
  const materials = computed<MaterialPrices>(() => ({ ...marketMaterials.value, ...materialOverrides.value }));

  // ---- 前提 (確率) ----
  const params = ref<CorruptParams>({ ...DEFAULT_PARAMS });
  function resetParams(): void {
    params.value = { ...DEFAULT_PARAMS };
  }
  const vaalP = computed(() => vaalProbabilities(params.value));

  // ---- 評価 ----
  /**
   * 計算に使う売値。0 以下は空と同じ未入力 (画面の「0 は使えません」と同じ。前は 0 を「売れない」として使い、
   * 23% を空にすると基準が最も得なのに 0 を打つと賭けない自作が得に出ていた。12-22 2 回目の総当たり)
   */
  const calcSale = computed<SalePrices>(() => {
    const u = (v: number | null): number | null => (v != null && Number.isFinite(v) && v > 0 ? v : null);
    const s = sale.value;
    return { level21: u(s.level21), quality23: u(s.quality23), finished: u(s.finished) };
  });
  /** 出品なしの印 (A-34、Web だけ)。値段のある行は値段が正 */
  const unlisted = computed<Unlisted>(() => {
    const s = calcSale.value;
    const on = (k: keyof SalePrices): boolean => !!saleNone?.value[k] && s[k] == null;
    return { level21: on("level21"), quality23: on("quality23"), finished: on("finished") };
  });
  /** 素材を count 個買う時の値 (取引の個数が足りる通貨で一番安い物、A-33 12-27)。n 回の道と収支の行が読む */
  const materialPick = computed<MaterialPick>(() => {
    void marketStore.items.value;
    return materialPickFor(isSpirit.value, baseGemSource.value);
  });
  // 道ごとに n 回の道 (r.at = 素材ごとに n 回の個数を買える一番安い通貨の値) を付ける。手で打った単価はそのまま (A-33 12-27、model-pay.ts)
  const routes = computed<RouteResult[]>(() => {
    const m = materials.value, s = calcSale.value, p = params.value;
    return withPays(evaluateRoutes(m, s, p, undefined, sockets.value, unlisted.value), { m, s, p, sockets: sockets.value, no: unlisted.value, fixed: new Set(Object.keys(materialOverrides.value)), pick: materialPick.value });
  });
  const best = computed<RouteResult | null>(() => bestRoute(routes.value));
  /** 品質 23% を買って結晶の「安い」の境目 (A-31b、無い時は null) */
  const buy23 = computed<Buy23Line | null>(() => buy23Line(materials.value, calcSale.value, params.value, sockets.value, unlisted.value));
  const divineRate = computed(() => rates.value.divine);
  // 履歴 (2026-09-30): 経路の比べ (素材・売値・前提 → 経路ごとの結果と最も得)。同じ中身は書かない (recordHistory が弾く)
  watch(best, () => {
    if (!selected.value || !sources.record) return;
    sources.record("gem-corrupt", "routes", { gem: selected.value.en, params: params.value, materials: materials.value, sale: sale.value, routes: routes.value, best: best.value });
  });

  return {
    attempts,
    sockets,
    setSocketPlan,
    query,
    selected,
    matches,
    select,
    league,
    marketError,
    marketLabel,
    loadMarket,
    baseGemSource,
    baseGemLabel,
    baseSource,
    setBaseSource,
    baseBuyInfo,
    baseBuyTotalFor,
    baseTradeUrl,
    materialApiIds,
    exchangeLoading,
    exchangeError,
    exchangeDone,
    fetchExchange,
    bestBuy,
    roundCurrencyOf,
    materials,
    marketMaterials,
    materialOverrides,
    setMaterialOverride,
    materialPick,
    baseGemLabelAt,
    uncutLabel,
    isSpirit,
    spiritMeasured,
    sale,
    calcSale,
    unlisted,
    buy23,
    setSaleNone,
    typedSale,
    handSale,
    setHandSale,
    setSalePrice,
    saleInfo,
    saleRecordedAt,
    pricing,
    priceError,
    retryWhenFree,
    tradeUrl,
    fetchSalePrices,
    params,
    resetParams,
    vaalP,
    routes,
    best,
    divineRate,
  };
}
