/**
 * quick-best.ts — 1 つのジェムの最も得な道を出す口 (Web のお気に入りの札、A-36。形の案 docs/org/gem/notes/2026-12-21-vaal-web-memory.md ⑥)
 *
 * useGemCorrupt を開かず・Vue の ref を作らず、覚えた売値 (vaal-memory ④)・前提 (③)・今の相場ストアの素材の値で
 * evaluateRoutes / bestByRun (覚えた回数か予算の収支の期待値が一番大きい道 = 計算のタブの最も得、12-22) を 1 回回す純な関数。素材の値の決め方は useGemCorrupt の Web と同じ
 * (取引所のペアのレートを引かず相場ストアだけ、A-33)。② で手で打って覚えた素材の単価 (vaal-memory ③ の materials) があればそれを重ねる。
 * 売値の 3 つか素材の 6 つのどれかが欠けていれば null (札は「値段を入れる」)。値段の古さは saleAge(en) で別に出す。
 */
import { isSpiritGem } from "../../state/gem-spirit";
import { displayCurrency } from "../../state/display-currency";
import { bestByRun, evaluateRoutes, roi, runProfit, runsOf, type RouteId, type RunAmount } from "./model";
import { baseGemSourceFor, materialPricesFor } from "./materials";
import { loadSetup, savedSaleOf, setupBudget, setupParams } from "./vaal-memory";
import type { GemInfo } from "./gem-list";

export interface QuickBest {
  route: RouteId;
  /**
   * 表示通貨 100 あたりの損益を高貴で = roi (1 回の期待収支 ÷ 1 回の期待費用) × displayCurrency.fromDisplay(100)。
   * 単位は高貴 (画面は money() で表示通貨にする)。src/web/vaal/use-vaal-web.ts の per100 と同じ数え方
   */
  per100: number;
  /** 回数ぶんの収支の期待値 (高貴) = 1 回の期待収支 × 回数。お気に入りの札の大きな数字・並び (12-22) */
  expected: number;
  /** その回数 (opts.attempts → 覚えた回数 → 10。予算で比べるジェムは予算で回せる回数) */
  attempts: number;
  /** 予算で比べるジェムの予算 (高貴)。回数で比べる時は null */
  budget: number | null;
}

export function quickBest(gem: GemInfo, opts?: { attempts?: number }): QuickBest | null {
  const s = savedSaleOf(gem.en); // 打った数と単位を今のレートで (12-22 2 回目の総当たり)
  if (!s || s.level21 == null || s.quality23 == null || s.finished == null) return null;
  const sale = { level21: s.level21, quality23: s.quality23, finished: s.finished };
  const spirit = isSpiritGem(gem.en, gem.spirit);
  const setup = loadSetup(gem.en);
  const materials = { ...materialPricesFor(spirit, () => null, baseGemSourceFor(spirit, gem.en)), ...(setup?.materials ?? {}) };
  if (Object.values(materials).some((v) => v == null)) return null;
  // 最も得は Web の計算のタブと同じ = 覚えた回数 (か予算) の収支の期待値が一番大きい道 (bestByRun、オーナー 12-22「おすすめで」)
  const budget = setupBudget(setup); // 打った数と単位を今のレートで (12-23)
  const byBudget = !opts?.attempts && setup?.mode === "budget" && budget != null && budget > 0;
  const amount: RunAmount = byBudget ? { budget: budget! } : { attempts: Math.max(1, Math.round(opts?.attempts ?? setup?.attempts ?? 10)) };
  const best = bestByRun(evaluateRoutes(materials, sale, setupParams(setup)), amount);
  const v = best ? roi(best) : null;
  const n = best ? runsOf(best, amount) : null;
  if (!best || v == null || n == null) return null;
  return { route: best.id, per100: v * (displayCurrency.fromDisplay(100) ?? 100), expected: runProfit(best, n), attempts: n, budget: byBudget ? budget : null };
}
