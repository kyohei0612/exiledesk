/**
 * use-vaal-web.ts — Web のヴァールの天秤 (ジェムコラプトの賭け) の画面の状態 (U-49g、12-21 デザイン部長)
 * 計算はジェム部長の部品をそのまま呼ぶだけ (app.md A-30〜A-35、案 F 13bc8cfa1)。ここは並べ方の手伝い:
 *   - 売値は手で打つ (useGemSaleManual)。取引所・門番には送らない
 *   - 道・回数 / 予算は左の 1 か所 (帳簿の道 = 選んだ道、回数 = g.attempts)
 *   - 右の札に出す 1 回の数と N 回の数 (やった場合の表の中身を札の中へ)
 *   - U1T (12-21): ジェムを開く 1 つの口 openGem (最近見た・回数・比べ方・前提・道を覚えた形で開く)、「この収支を履歴に残す」。
 *     覚える所はジェム部長の口 (gem-corrupt/vaal-memory.ts) だけを呼ぶ
 */
import { computed, nextTick, ref, watch } from "vue";
import { useGemCorrupt } from "../../views/gem-corrupt/useGemCorrupt";
import { useGemSaleManual } from "../../views/gem-corrupt/use-gem-sale-manual";
import { useGemLedger } from "../../views/gem-corrupt/ledger";
import { budgetRisk, DEFAULT_PARAMS, roi, type BudgetRisk, type RouteId, type RouteResult } from "../../views/gem-corrupt/model";
import type { GemInfo } from "../../views/gem-corrupt/gem-list";
import { loadSetup, pushHistory, recent, saveSetup, touchRecent } from "../../views/gem-corrupt/vaal-memory";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { pricesOpen, vaalTab } from "./vaal-tab";
import { displayCurrency, type DisplayCurrency } from "../../state/display-currency";

export type CompareMode = "attempts" | "budget";
/** 予算の選択肢 (表示通貨ごと)。アプリの経路の比較 (RoutesPanel) と同じ */
const BUDGET_OPTIONS: Record<DisplayCurrency, number[]> = {
  exalted: [1000, 2000, 5000, 10000, 20000, 50000],
  chaos: [50, 100, 200, 500, 1000, 2000],
  divine: [5, 10, 20, 50, 100],
};

/** 結果の行の色分け (札の細い帯と内訳の印)。hit = 完成品・lost = 破壊・mid = 売れて得・miss = 外れ */
export type OutcomeKind = "hit" | "mid" | "miss" | "lost";
export function outcomeKind(label: string, net: number): OutcomeKind {
  if (/破壊|destroy/i.test(label)) return "lost";
  if (/完成品|finished/i.test(label) && net >= 0) return "hit";
  return net > 0 ? "mid" : "miss";
}

export interface RouteView {
  r: RouteResult;
  per100: number | null;
  /** N 回 (回数で比べる) か予算でやった時。null = 計算できない・予算不足 */
  run: BudgetRisk | null;
  short: boolean;
  best: boolean;
  chosen: boolean;
}

export function useVaalWeb() {
  const g = useGemCorrupt({ sale: useGemSaleManual });
  const attempts = g.attempts;
  const ledger = useGemLedger(g, attempts);

  const compareMode = ref<CompareMode>("attempts");
  const budgetOptions = computed(() => BUDGET_OPTIONS[displayCurrency.cur.value]);
  const budgetChosenEx = ref<number | null>(null);
  /** 選んだ予算 (表示通貨)。未選択は 20 神相当、通貨を替えたら一番近い選択肢へ */
  const budgetDisplay = computed<number>({
    get: () => {
      const ex = budgetChosenEx.value ?? 20 * (g.divineRate.value > 0 ? g.divineRate.value : 1);
      const d = displayCurrency.toDisplay(ex) ?? 0;
      return budgetOptions.value.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
    },
    set: (v) => {
      budgetChosenEx.value = displayCurrency.fromDisplay(v);
    },
  });
  const budgetExalted = computed(() => displayCurrency.fromDisplay(budgetDisplay.value) ?? 0);
  /** 表示通貨 100 を高貴にした額 (100 あたりの損益) */
  const hundredEx = computed(() => displayCurrency.fromDisplay(100) ?? 100);

  const views = computed<RouteView[]>(() =>
    [...g.routes.value]
      .sort((a, b) => (roi(b) ?? Number.NEGATIVE_INFINITY) - (roi(a) ?? Number.NEGATIVE_INFINITY))
      .map((r) => {
        const v = roi(r);
        const byBudget = compareMode.value === "budget";
        const short = byBudget && r.ok && r.expectedCost > budgetExalted.value;
        const run = !r.ok || short ? null : budgetRisk(r, byBudget ? budgetExalted.value : attempts.value * r.expectedCost);
        return { r, per100: v == null ? null : v * hundredEx.value, run, short, best: g.best.value?.id === r.id, chosen: ledger.ledgerRouteId.value === r.id };
      }),
  );
  const chosen = computed(() => views.value.find((v) => v.chosen) ?? views.value[0] ?? null);
  const others = computed(() => views.value.filter((v) => v !== chosen.value));

  /** 道を選ぶ (空 = 最も得に合わせる)。帳簿の道と同じ物 (A-35) */
  function chooseRoute(id: RouteId | ""): void {
    ledger.setRoute({ target: { value: id } } as unknown as Event);
  }

  /** 「売値を相場に戻す」(Web): 左で打った 3 つの売値を消す (A-35 の Web の意味) と、帳簿の売値の上書きも消す */
  function clearSale(): void {
    g.sale.value = { level21: null, quality23: null, finished: null };
    ledger.clearEach();
  }

  // ---- ジェムを開く (探し・お気に入り・履歴・前回のジェム、どこからでもここ 1 つ) ----
  let restoring = false;
  function openGem(gem: GemInfo): void {
    restoring = true;
    vaalTab.value = "calc";
    g.select(gem);
    touchRecent(gem.en);
    const s = loadSetup(gem.en);
    g.params.value = { ...DEFAULT_PARAMS, ...(s?.params ?? {}) };
    attempts.value = s?.attempts ?? attempts.value;
    compareMode.value = s?.mode === "budget" ? "budget" : "attempts";
    budgetChosenEx.value = s?.budget ?? null;
    chooseRoute(s?.route ?? "");
    kept.value = false;
    void nextTick(() => {
      const sv = g.sale.value;
      // 値段が 3 つそろっていれば ② は 1 行に畳む (2 回目以降)
      pricesOpen.value = !(sv.level21 != null && sv.quality23 != null && sv.finished != null);
      restoring = false;
    });
  }
  /** ページを開いた時、前回のジェムがあればそのまま開く (無ければ ① の探しから) */
  function openLast(): void {
    const en = recent.value[0]?.en;
    const gem = en ? GEMS.find((x) => x.en === en) : undefined;
    if (gem && !g.selected.value) openGem(gem);
  }
  // 回数・比べ方・予算・前提・道を変えたら、間を置いてジェムごとに覚える
  let timer: ReturnType<typeof setTimeout> | null = null;
  watch([attempts, compareMode, budgetChosenEx, g.params, () => ledger.ledger.value.route], () => {
    const gem = g.selected.value;
    if (!gem || restoring) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      saveSetup(gem.en, { attempts: attempts.value, mode: compareMode.value === "budget" ? "budget" : "count", budget: budgetChosenEx.value ?? undefined, params: g.params.value, route: ledger.ledger.value.route ?? undefined });
    }, 400);
  }, { deep: true });

  // ---- 「この収支を履歴に残す」(④) ----
  const kept = ref(false);
  function keepRecord(): void {
    const gem = g.selected.value;
    const c = chosen.value;
    if (!gem || !c) return;
    pushHistory({ en: gem.en, route: c.r.id, attempts: attempts.value, profit: ledger.ledgerTotals.value.profit ?? 0 });
    kept.value = true;
  }
  watch([attempts, () => ledger.ledgerTotals.value.profit], () => (kept.value = false));

  return { g, ledger, attempts, compareMode, budgetOptions, budgetDisplay, views, chosen, others, chooseRoute, clearSale, openGem, openLast, keepRecord, kept };
}
export type VaalWeb = ReturnType<typeof useVaalWeb>;
