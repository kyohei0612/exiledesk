/**
 * ninja-economy.ts — アプリと Web のランキングの相場 (A-10・engine.md E-07)。出どころは poe.ninja の economy (取引所の値) 1 つ。
 *
 * 取るのはサーバーだけ (server/live/src/market/ninja.ts、毎時 15 分)。ここはその表 /ranking.json を読むだけ (services/market/ranking.ts。
 * 取れなければ Web は控え /ranking-fallback.json)。12-21 の次の出しでアプリの直の取り (index-state・種類 15 本) を消した
 * (段取り 4、notes/2026-12-21-market-handover.md の 8。オーナー 12-21「ウェブ相場はランキングを参照するから参照先がちがうね整理しようか」→「進めて」)。
 * - 値は神建て。高貴・カオスは表の exalted・chaos で換える。取引の本数が 10 未満の品はサーバーが入れない (A-13)
 * - 7 日の線: 表の spark をそのまま使う。1 品ずつ取りに行かない (A-17)
 * - 取引の推奨: 一番よく取引される通貨とレート (maxCurrency・maxRate)
 * - 取り直し: 表は 1 時間に 1 回動く。結果は 1 時間使い回し、ランキングと相場ストアが同じ物を読む (A-11)
 */
import { exchangeSubJaOf } from "../../i18n/currency-exchange";
import type { BestPay, ItemTrend, RankedItem } from "../../api/poe2scout";
import { marketArtOf, type NinjaEconomy } from "../../services/market/ninja-table";
// 表の形と相場ストアの形の関数は services/market/ninja-table.ts (Web と同じ物、E-07)
export { ninjaMarket, type NinjaEconomy, type NinjaRow } from "../../services/market/ninja-table";
import { shownGroupOf } from "./ninja-categories";
import { fetchRankingTable } from "../../services/market/ranking";

/** 同じ結果を使い回す間 (A-11) */
export const NINJA_TTL_MS = 60 * 60_000;

let last: NinjaEconomy | null = null;
let inFlight: Promise<NinjaEconomy | null> | null = null;

/** 相場の表 (サーバーの /ranking.json)。1 時間以内の結果は使い回す (force で読み直す)。取れなければ前の結果 (無ければ null) */
export function getNinjaEconomy(force = false): Promise<NinjaEconomy | null> {
  if (!force && last && Date.now() - last.at < NINJA_TTL_MS) return Promise.resolve(last);
  inFlight ??= fetchRankingTable().then((e) => (last = e ?? last)).finally(() => { inFlight = null; });
  return inFlight;
}

const RATE_OF = (e: NinjaEconomy, cur: string): number | null => (cur === "divine" ? 1 : cur === "exalted" ? 1 / e.exalted : cur === "chaos" ? 1 / e.chaos : null);

/** 表の行 (A-13)。itemId は 7 日の線を結ぶ番号 (この結果の中だけ) */
export function ninjaRanked(e: NinjaEconomy): RankedItem[] {
  return e.rows
    .filter((r) => r.id !== "divine" && r.id !== "exalted" && r.id !== "chaos")
    .map((r, i) => {
      const div = RATE_OF(e, r.maxCurrency ?? "");
      // maxVolumeRate = その通貨 1 個で買える数 → 1 個 = 1/rate その通貨
      const pay: BestPay | null = div != null && r.maxRate && r.maxRate > 0 && (r.maxCurrency === "chaos" || r.maxCurrency === "divine" || r.maxCurrency === "exalted")
        ? { currency: r.maxCurrency, perUnit: 1 / r.maxRate, exalted: (div / r.maxRate) * e.exalted }
        : null;
      return {
        apiId: r.id, itemId: i + 1, text: r.name, icon: marketArtOf(r.name, r.image), categoryApiId: r.type, groupId: shownGroupOf(r.name, r.type) ?? `n:${r.type}`, subJa: exchangeSubJaOf(r.name),
        exaltedPrice: r.divine * e.exalted, divinePrice: r.divine, chaosPrice: r.divine * e.chaos, bestPay: pay, bestPayAny: pay,
      };
    })
    .sort((a, b) => b.exaltedPrice - a.exaltedPrice);
}

/** 行の 7 日の線 (itemId → 線) */
export function ninjaTrends(e: NinjaEconomy, ranked: RankedItem[]): Map<number, ItemTrend> {
  const byId = new Map(e.rows.map((r) => [r.id, r]));
  const out = new Map<number, ItemTrend>();
  for (const p of ranked) {
    const r = byId.get(p.apiId);
    if (r && r.spark.length >= 2) out.set(p.itemId, { spark: r.spark, changePct: r.change });
  }
  return out;
}

/** 基準のレート 3 本の 7 日 (神→高貴 = 高貴の線の逆、神→カオス = カオスの線の逆、カオス→高貴 = カオス ÷ 高貴) */
export function ninjaBaseTrends(e: NinjaEconomy): { dve: ItemTrend | null; dvc: ItemTrend | null; cve: ItemTrend | null } {
  const sp = (id: string): number[] => e.rows.find((r) => r.id === id)?.spark ?? [];
  const ex = sp("exalted"), ch = sp("chaos");
  const mk = (s: number[]): ItemTrend | null => (s.length >= 2 ? { spark: s, changePct: (s[s.length - 1]! / s[0]! - 1) * 100 } : null);
  return {
    dve: mk(ex.map((v) => 1 / v)),
    dvc: mk(ch.map((v) => 1 / v)),
    cve: ex.length === ch.length ? mk(ch.map((v, i) => v / ex[i]!)) : null,
  };
}
