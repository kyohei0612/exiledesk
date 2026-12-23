/**
 * run-amount.ts — アプリのジェムコラプトの賭けの「比べる量」(回数 / 予算) と、それで決める最も得 (A-31、12-22)
 *
 * オーナー 12-22「アプリも合わせてくれ」「予算と回数どっちもいけるようにしてくれ」: Web (web/vaal/use-vaal-web.ts) と同じ物差し。
 *   - 回数を選んだ時: n 回の収支の期待値が一番大きい道
 *   - 予算を選んだ時: その予算を入れた時の収支の期待値が一番大きい道 (費用の大きい道は回数が減る)
 * 選び (bestByRun)・回数 (runsOf)・n 回の数 (budgetRisk) はジェムの計算の口をそのまま呼ぶだけ。
 * 経路の比較 (RoutesPanel)・収支 (LedgerPanel と帳簿の道の既定) が同じ物を見るよう、親 (GemCorrupt.vue) で 1 つ作って渡す
 */
import { computed, ref, type Ref } from "vue";
import { displayCurrency, type DisplayCurrency } from "../../state/display-currency";
import { bestByRun, budgetRisk, runProfit, runsOf, type BudgetRisk, type RouteResult } from "./model";
import type { useGemCorrupt } from "./useGemCorrupt";

export type CompareMode = "attempts" | "budget";
/** 予算の選択肢 (表示通貨ごと)。Web の天秤と同じ */
const BUDGET_OPTIONS: Record<DisplayCurrency, number[]> = {
  exalted: [1000, 2000, 5000, 10000, 20000, 50000],
  chaos: [50, 100, 200, 500, 1000, 2000],
  divine: [5, 10, 20, 50, 100],
};

export function useRunAmount(g: ReturnType<typeof useGemCorrupt>, attempts: Ref<number>) {
  // 既定は「回数で比べる」(オーナー指示 2026-09-20:「デフォで期待値計算の選択は予算じゃなくて回数で」)
  const compareMode = ref<CompareMode>("attempts");
  const budgetOptions = computed(() => BUDGET_OPTIONS[displayCurrency.cur.value]);
  /** 選んだ予算 (高貴建て)。未選択は 20 神相当。通貨を切り替えたら一番近い選択肢に寄せる */
  const budgetChosenEx = ref<number | null>(null);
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
  const byBudget = computed(() => compareMode.value === "budget");
  const amount = computed(() => (byBudget.value ? { budget: budgetExalted.value } : { attempts: attempts.value }));

  /** 選んだ物差しで一番得な道 (どの道も損なら 完成品を買う = 0 の基準) */
  const best = computed<RouteResult | null>(() => bestByRun(g.routes.value, amount.value));
  const bestId = computed(() => best.value?.id ?? null);
  /** 予算が 1 回分の費用に届かない */
  const short = (r: RouteResult): boolean => byBudget.value && r.ok && runsOf(r, amount.value) == null;
  /** その道を選んだ物差しでやった時 (null = 計算できない・予算不足) */
  const runOf = (r: RouteResult): BudgetRisk | null =>
    !r.ok || short(r) ? null : budgetRisk(r, byBudget.value ? budgetExalted.value : attempts.value * r.expectedCost);
  /** n 回の収支 (売る物の数を切り捨てた runProfit = 答えの数。並べ替え用。計算できない・予算不足は一番後ろ) */
  const profitOf = (r: RouteResult): number => {
    const n = r.ok ? runsOf(r, amount.value) : null;
    return n == null ? Number.NEGATIVE_INFINITY : runProfit(r, n);
  };
  const sorted = computed(() => [...g.routes.value].sort((a, b) => profitOf(b) - profitOf(a)));

  return { compareMode, budgetOptions, budgetDisplay, budgetExalted, byBudget, amount, best, bestId, short, runOf, sorted };
}
export type RunAmountApi = ReturnType<typeof useRunAmount>;

/**
 * 答えの下の完成品の数の字 = 切り捨てた整数 (A-31 12-23、オーナー「なら切り捨てで小数点」)。0 個の時は 1 個になる回数を添える
 * (回数が少ないと完成品 0 個で必ず赤字に出るので、読み違えないように)
 */
export function finishedFloorText(k: number, runsForOne?: number | null): string {
  if (k > 0) return `完成品 ${k} 個 (切り捨て)`;
  return runsForOne != null ? `完成品 0 個 (切り捨て。1 個になるのは ${runsForOne} 回から)` : "完成品 0 個 (切り捨て)";
}

/** 自動ジェム監視のホバーの完成品の見込みの個数の字 (Web の route-text.ts finishedText と同じ線: 10 以上は整数・1 以上は小数 1 桁・1 未満は小数 2 桁・0.01 未満) */
export function finishedCountText(n: number): string {
  if (!(n > 0)) return "完成品 0 個";
  if (n < 0.01) return "完成品 0.01 個未満";
  return `完成品 約 ${n >= 10 ? String(Math.round(n)) : n >= 1 ? n.toFixed(1) : n.toFixed(2)} 個`;
}
