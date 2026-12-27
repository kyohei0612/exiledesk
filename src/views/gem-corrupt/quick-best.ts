/**
 * quick-best.ts — Web のお気に入りの札の数字を出す口 (A-36。形の案 docs/org/gem/notes/2026-12-21-vaal-web-memory.md ⑥)
 *
 * 札の数字 = 札を押して開いた計算のタブの答えの数字 (オーナー 12-23「表示していいけどズレてるからたてて解析して」)。
 * useGemCorrupt を開かず・Vue の ref を作らず、覚えた売値 (vaal-memory ④)・設定 (③)・今の相場ストアの素材の値で、
 * 計算のタブと同じ道具で 1 回数える純な関数:
 *   - 開いた時の形 (比べ方・回数・予算・道・前提) = open-shape.ts の openShape (計算のタブの openGem と同じ口)
 *   - 道 = 選んだ道があればそれ、無ければ最も得 (bestByRun。1 回も回せない時は計算のタブと同じく bestRoute の道で予算不足)
 *   - 数 = その道の n 回の収支 (runProfit、n = runsOf)。素材の値は useGemCorrupt の Web と同じ (相場ストアだけ + 手で打った単価、A-33)
 * 売値の 3 つのどれかが欠けている時と、その道が素材の欠けで数えられない時 (計算のタブの「不足」) は null (札は「値段を入れる」)。値段の古さは saleAge(en) で別に出す。
 */
import { isSpiritGem } from "../../state/gem-spirit";
import { bestByRun, bestRoute, evaluateRoutes, withPays, runCost, runProfit, runsOf, unlistedNeed, type RouteId, type SalePrices, type SocketPlan, type UnlistedNeed } from "./model";
import { baseGemSourceFor, materialPickFor, materialPricesFor } from "./materials";
import { loadSetup, savedNoneOf, savedSaleOf } from "./vaal-memory";
import { amountOfShape, budgetExaltedOf, openShape, type BudgetTyped } from "./open-shape";
import type { GemInfo } from "./gem-list";

export interface QuickBest {
  route: RouteId;
  /** 手で選んだ道 (計算のタブの「選んだ道」)。false = 最も得 */
  chosen: boolean;
  /** n 回の収支の期待値 (高貴) = 計算のタブの答えの大きな数字。予算不足・予算が空の時は null */
  expected: number | null;
  /** n 回 (回数で比べる時はその回数、予算の時は予算で回せる最大の回数)。予算不足は null */
  attempts: number | null;
  /** 予算で比べる時の予算 (高貴、今のレート)。回数で比べる時は null */
  budget: number | null;
  /** 予算で比べる時の打った数と単位 (札の「予算 30 神」)。回数で比べる時は null */
  budgetTyped: BudgetTyped | null;
  /** 予算で 1 回も回せない (計算のタブの「予算不足」) */
  short: boolean;
  /** 札の数を 1 つの通貨で書く時に見る額 (計算のタブの答えと同じ = 1 回の期待費用・n 回の費用・n 回の収支、one-unit.ts の unitFor) */
  unitBasis: number[];
  /** 売るソケット (札の「2 ソケット」は 2 の時だけ、A-36) */
  sockets: SocketPlan;
  /** 出品なしの物の数と黒字の境目 (無い道は null、A-34) */
  unlisted: UnlistedNeed | null;
}

/** 売値の出どころ (アプリの札 = 自動ジェム監視の記録の一番安い値段、A-37)。渡さない時は Web の覚えた売値 */
export type FavSaleOf = (en: string, sockets: SocketPlan) => SalePrices | null;

export function quickBest(gem: GemInfo, saleOf?: FavSaleOf): QuickBest | null {
  const setup = loadSetup(gem.en);
  const shape = openShape(setup, 10, gem.en);
  const s = saleOf ? saleOf(gem.en, shape.sockets) : savedSaleOf(gem.en); // 打った数と単位を今のレートで
  const u = (v: number | null): number | null => (v != null && Number.isFinite(v) && v > 0 ? v : null); // 0 は未入力 (useGemCorrupt の calcSale と同じ)
  const sale = s ? { level21: u(s.level21), quality23: u(s.quality23), finished: u(s.finished) } : null;
  const no = savedNoneOf(gem.en); // 出品なしの印 (A-34)
  if (!sale || (["level21", "quality23", "finished"] as const).some((k) => sale[k] == null && !no[k])) return null;
  const spirit = isSpiritGem(gem.en, gem.spirit);
  // 素材が欠けていても打ち切らない (計算のタブは欠けた素材を使わない道 = 買う道で答えを出す。前は札だけ null で「値段を入れる」だった、12-23 総当たり)
  const materials = { ...materialPricesFor(spirit, () => null, baseGemSourceFor(spirit, gem.en)), ...(setup?.materials ?? {}) };
  const amount = amountOfShape(shape);
  // 売るソケットも計算のタブと同じ (A-31s・A-36)。素材の値も n 回の個数を買える一番安い通貨の値で同じ (手で打った単価はそのまま、A-33 12-27)
  const fixed = new Set(Object.keys(setup?.materials ?? {}));
  const base = baseGemSourceFor(spirit, gem.en);
  const routes = withPays(evaluateRoutes(materials, sale, shape.params, undefined, shape.sockets, no), { m: materials, s: sale, p: shape.params, sockets: shape.sockets, no, fixed, pick: materialPickFor(spirit, base) });
  // 道は計算のタブの ledgerRouteId と同じ順: 選んだ道 → 最も得 (bestByRun) → 費用あたりの最も得 (bestRoute) → 自作
  const id = shape.route ?? bestByRun(routes, amount)?.id ?? bestRoute(routes)?.id ?? "craft";
  const r = routes.find((x) => x.id === id);
  if (!r || !r.ok) return null;
  const byBudget = shape.mode === "budget";
  const n = runsOf(r, amount);
  const expected = n == null ? null : runProfit(r, n);
  return {
    route: r.id,
    chosen: shape.route != null,
    expected,
    attempts: n,
    budget: byBudget ? budgetExaltedOf(shape.budgetTyped) : null,
    budgetTyped: byBudget ? { ...shape.budgetTyped } : null,
    short: n == null,
    unitBasis: n == null ? [r.expectedCost] : [r.expectedCost, runCost(r, n), expected ?? 0],
    sockets: shape.sockets,
    unlisted: n == null ? null : unlistedNeed(r, n),
  };
}
