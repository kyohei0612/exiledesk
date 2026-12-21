/**
 * quick-best.ts — 1 つのジェムの最も得な道を出す口 (Web のお気に入りの札、A-36。形の案 docs/org/gem/notes/2026-12-21-vaal-web-memory.md ⑥)
 *
 * useGemCorrupt を開かず・Vue の ref を作らず、覚えた売値 (vaal-memory ④)・前提 (③)・今の相場ストアの素材の値で
 * evaluateRoutes / bestRoute を 1 回回す純な関数。素材の値の決め方は useGemCorrupt の Web と同じ
 * (取引所のペアのレートを引かず相場ストアだけ、A-33)。② で手で打って覚えた素材の単価 (vaal-memory ③ の materials) があればそれを重ねる。
 * 売値の 3 つか素材の 6 つのどれかが欠けていれば null (札は「値段を入れる」)。値段の古さは saleAge(en) で別に出す。
 */
import { isSpiritGem } from "../../state/gem-spirit";
import { displayCurrency } from "../../state/display-currency";
import { bestRoute, evaluateRoutes, roi, type RouteId } from "./model";
import { baseGemSourceFor, materialPricesFor } from "./materials";
import { loadSetup, manualSaleOf, setupParams } from "./vaal-memory";
import type { GemInfo } from "./gem-list";

export interface QuickBest {
  route: RouteId;
  /**
   * 表示通貨 100 あたりの損益を高貴で = roi (1 回の期待収支 ÷ 1 回の期待費用) × displayCurrency.fromDisplay(100)。
   * 単位は高貴 (画面は money() で表示通貨にする)。src/web/vaal/use-vaal-web.ts の per100 と同じ数え方
   */
  per100: number;
  /** 回数ぶんの期待収支 (高貴) = 1 回の期待収支 × 回数 */
  expected: number;
  /** その回数 (opts.attempts → 覚えた回数 → 10) */
  attempts: number;
}

export function quickBest(gem: GemInfo, opts?: { attempts?: number }): QuickBest | null {
  const s = manualSaleOf(gem.en);
  if (!s || s.level21 == null || s.quality23 == null || s.finished == null) return null;
  const sale = { level21: s.level21, quality23: s.quality23, finished: s.finished };
  const spirit = isSpiritGem(gem.en, gem.spirit);
  const setup = loadSetup(gem.en);
  const materials = { ...materialPricesFor(spirit, () => null, baseGemSourceFor(spirit, gem.en)), ...(setup?.materials ?? {}) };
  if (Object.values(materials).some((v) => v == null)) return null;
  const best = bestRoute(evaluateRoutes(materials, sale, setupParams(setup)));
  const v = best ? roi(best) : null;
  if (!best || v == null) return null;
  const attempts = Math.max(1, Math.round(opts?.attempts ?? setup?.attempts ?? 10));
  return { route: best.id, per100: v * (displayCurrency.fromDisplay(100) ?? 100), expected: best.ev * attempts, attempts };
}
