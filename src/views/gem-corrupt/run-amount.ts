/**
 * run-amount.ts — アプリのジェムコラプトの賭けの「比べる量」(回数 / 予算) と、それで決める最も得 (A-31、12-22)
 *
 * オーナー 12-22「アプリも合わせてくれ」「予算と回数どっちもいけるようにしてくれ」: Web (web/vaal/use-vaal-web.ts) と同じ物差し。
 *   - 回数を選んだ時: n 回の収支の期待値が一番大きい道
 *   - 予算を選んだ時: 道ごとに予算で回せる一番多い回数 (n 回の費用 ≤ 予算、runsOf) でやった時の収支の期待値が一番大きい道 (費用の大きい道は回数が減る。
 *     オーナー 12-23「期待値にはマックス回せる回数での期待値」「30神だと一番期待値のいいやつが表示」)
 * 選び (bestByRun)・回数 (runsOf)・n 回の数 (budgetRisk) はジェムの計算の口をそのまま呼ぶだけ。
 * 経路の比較 (RoutesPanel)・収支 (LedgerPanel と帳簿の道の既定) が同じ物を見るよう、親 (GemCorrupt.vue) で 1 つ作って渡す
 */
import { computed, ref, watch, type Ref } from "vue";
import type { DisplayCurrency } from "../../state/display-currency";
import { budgetExaltedOf, capBudget } from "./open-shape";
import { bestByRun, budgetRisk, runProfit, runsOf, type BudgetRisk, type RouteResult } from "./model";
import type { useGemCorrupt } from "./useGemCorrupt";

export type CompareMode = "attempts" | "budget";

/** アプリの予算の覚え (打った数と単位、全ジェムで 1 つ。12-23 オーナー「前のやつ覚えておくよーにな」)。Web はジェムごとに vaal-memory の setup */
const APP_BUDGET_KEY = "exiledesk.gem.appBudget";
type TypedBudget = { v: number; c: DisplayCurrency };
export function loadAppBudget(): TypedBudget | null {
  try {
    const x = JSON.parse(localStorage.getItem(APP_BUDGET_KEY) ?? "null") as Partial<TypedBudget> | null;
    return x && typeof x.v === "number" && Number.isFinite(x.v) && x.v > 0 && (x.c === "exalted" || x.c === "chaos" || x.c === "divine") ? { v: x.v, c: x.c } : null;
  } catch {
    return null;
  }
}
/** 打った予算を覚える (空・0 は覚えず前の値のまま) */
export function saveAppBudget(t: { v: number | null; c: DisplayCurrency }): boolean {
  if (t.v == null || !Number.isFinite(t.v) || !(t.v > 0)) return false;
  try {
    localStorage.setItem(APP_BUDGET_KEY, JSON.stringify({ v: t.v, c: t.c }));
    return true;
  } catch {
    return false;
  }
}

export function useRunAmount(g: ReturnType<typeof useGemCorrupt>, attempts: Ref<number>) {
  // 既定は「予算で比べる」(オーナー 12-23「デフォは予算だろうな」。09-20 の「デフォは回数で」から替えた、Web と同じ)
  const compareMode = ref<CompareMode>("budget");
  /**
   * 予算は数を打つ欄 + 単位 (高貴 / カオス / 神)。打った数と単位のまま持ち、計算は今のレートで高貴に直す
   * (12-23 オーナー「予算は入力と単位さってできるようにかな」。前の決まった組から選ぶ形 BUDGET_OPTIONS はやめた。Web と同じ、A-31)。
   * 前に打った数と単位を覚えて入れる (loadAppBudget)。一度も打っていない時は既定の 100 神 (Web の覚えの無いジェムと同じ) で、
   * 欄を目立たせる (budgetUntyped。12-23 オーナー「デフォで入力ないものは目立たせる必要ある」)。空・0 は予算なし (どの道も予算不足、画面は「予算を入れてください」)
   */
  const saved = loadAppBudget();
  const budgetTyped = ref<{ v: number | null; c: DisplayCurrency }>(capBudget(saved ?? { v: 100, c: "divine" }));
  const budgetUntyped = ref(saved == null);
  watch(budgetTyped, (t) => {
    const capped = capBudget(t); // 上限 500 神 (単位を替えて超えた時も、オーナー 12-25)
    if (capped !== t) {
      budgetTyped.value = capped;
      return;
    }
    if (saveAppBudget(t)) budgetUntyped.value = false;
  }, { deep: true });
  const budgetExalted = computed(() => budgetExaltedOf(budgetTyped.value));
  const byBudget = computed(() => compareMode.value === "budget");
  const amount = computed(() => (byBudget.value ? { budget: budgetExalted.value } : { attempts: attempts.value }));

  /** 選んだ物差しで一番得な道 (どの道も損なら 完成品を買う = 0 の基準) */
  const best = computed<RouteResult | null>(() => bestByRun(g.routes.value, amount.value));
  const bestId = computed(() => best.value?.id ?? null);
  /** 予算で 1 回も回せない (1 回の費用が予算を超える) */
  const short = (r: RouteResult): boolean => byBudget.value && r.ok && runsOf(r, amount.value) == null;
  /** その道を選んだ物差しでやった時 (null = 計算できない・予算不足) */
  const runOf = (r: RouteResult): BudgetRisk | null =>
    !r.ok || short(r) ? null : budgetRisk(r, amount.value);
  /** n 回の収支 (売る物の数を切り捨てた runProfit = 答えの数。並べ替え用。計算できない・予算不足は一番後ろ) */
  const profitOf = (r: RouteResult): number => {
    const n = r.ok ? runsOf(r, amount.value) : null;
    return n == null ? Number.NEGATIVE_INFINITY : runProfit(r, n);
  };
  const sorted = computed(() => [...g.routes.value].sort((a, b) => profitOf(b) - profitOf(a)));

  return { compareMode, budgetTyped, budgetUntyped, budgetExalted, byBudget, amount, best, bestId, short, runOf, sorted };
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
