/**
 * open-shape.ts — Web のヴァールの天秤でジェムを開いた時の形 (比べ方・回数・予算・道・前提) を、覚えた設定から決める 1 つの口 (A-36、12-23 ジェム部長)
 *
 * 計算のタブ (src/web/vaal/use-vaal-web.ts の openGem) とお気に入りの札 (quick-best.ts) が同じこの関数で形を決める
 * (オーナー 12-23「お気に入りの期待値の計算がちょっとおかしいかも　ずれてるのか？」: 札は覚えの無いジェムを 10 回で、
 *  計算のタブは予算 100 神 / 前に打った予算で数えていた。札は最も得の道、計算のタブは選んだ道。回数のプルダウンに無い数も札だけ使っていた)。
 * 札の数字 = 札を押して開いた計算のタブの答えの数字、にするため、形の決め方はここ 1 か所に置く。
 */
import { displayCurrency, rateOf, type DisplayCurrency } from "../../state/display-currency";
import { type CorruptParams, type RouteId, type RunAmount, type SocketPlan } from "./model";
import { socketsOf } from "./gem-sockets";
import { lastBudgetTyped, setupParams, type GemSetup } from "./vaal-memory";

export type CompareMode = "attempts" | "budget";
/** 予算 = 打った数と単位 (数が空・0 = 未入力)。オーナー 12-23「予算は入力と単位さってできるようにかな」 */
export interface BudgetTyped { v: number | null; c: DisplayCurrency }

/** 回数のプルダウンにある数か (5〜100 の 5 刻み = ui.ts の回数の組) */
export const inPick = (n: number): boolean => Number.isInteger(n) && n >= 5 && n <= 100 && n % 5 === 0;

/**
 * 予算の既定 = 100 神 (オーナー 12-23「デフォは予算だろうな」)。表示通貨が 高貴 / カオス ならその単位で同じくらいの額
 * (今のレートで上 2 桁に丸める、例 31,000 高貴)。相場が無い時は 100 神のまま
 */
export function defaultBudget(): BudgetTyped {
  const ch = displayCurrency.choice.value;
  const c: DisplayCurrency = ch === "chaos" || ch === "exalted" ? ch : "divine";
  const div = rateOf("divine");
  if (c === "divine" || !(div > 1)) return { v: 100, c: "divine" };
  const x = (100 * div) / rateOf(c);
  const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1);
  return { v: Math.round(x / p) * p, c };
}

/** 覚えた予算 (打った数と単位。前の版が残した高貴の額だけの時は神に直す。覚えの無いジェムは前に別のジェムで打った予算 = lastBudgetTyped、無ければ既定 100 神) */
export function budgetOfSetup(s: GemSetup | null | undefined): BudgetTyped {
  if (s?.budgetTyped && s.budgetTyped.v > 0) return { v: s.budgetTyped.v, c: s.budgetTyped.c };
  if (s?.budget != null && s.budget > 0) return { v: Math.round((s.budget / rateOf("divine")) * 100) / 100, c: "divine" };
  const last = lastBudgetTyped();
  if (last && last.v > 0) return { v: last.v, c: last.c };
  return defaultBudget();
}

/** 打った予算を今のレートで高貴に (空・0 は 0 = 「予算を入れてください」) */
export const budgetExaltedOf = (t: BudgetTyped): number => (t.v != null && t.v > 0 ? t.v * rateOf(t.c) : 0);

/** ジェムを開いた時の形 */
export interface OpenShape {
  mode: CompareMode;
  /** 回数 (プルダウンにある数だけ。前の版が残した 299 などは 10 回) */
  attempts: number;
  budgetTyped: BudgetTyped;
  /** 予算を前に打った (欄の入れる印を出さない、U-31) */
  budgetTouched: boolean;
  /** 選んだ道 (null = 最も得に合わせる) */
  route: RouteId | null;
  params: CorruptParams;
  /** 売るソケット (A-31s、ジェムごとに覚えた物。en を渡さなければ 5) */
  sockets: SocketPlan;
}

/**
 * 覚えた設定 s から、ジェムを開いた時の形。覚えが無ければ予算で計算 (前に打った予算か 100 神)。
 * fallbackAttempts = 覚えが無い時の回数 (計算のタブは今の回数を引き継ぐ。数字には効かない = 覚えの無いジェムは予算で比べる)
 */
export function openShape(s: GemSetup | null | undefined, fallbackAttempts = 10, en?: string): OpenShape {
  const n = s?.attempts ?? fallbackAttempts;
  return {
    mode: !s || s.mode === "budget" ? "budget" : "attempts",
    attempts: inPick(n) ? n : 10,
    budgetTyped: budgetOfSetup(s),
    budgetTouched: !!s?.budgetTyped || !!lastBudgetTyped(),
    route: s?.route ?? null,
    params: setupParams(s),
    sockets: socketsOf(en),
  };
}

/** その形で比べる量 (予算は今のレートで高貴に) */
export const amountOfShape = (x: Pick<OpenShape, "mode" | "attempts" | "budgetTyped">): RunAmount =>
  x.mode === "budget" ? { budget: budgetExaltedOf(x.budgetTyped) } : { attempts: x.attempts };
