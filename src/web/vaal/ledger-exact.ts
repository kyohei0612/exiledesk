/**
 * ledger-exact.ts — ヴァールの天秤 (Web) の収支を、答えの「n 回の収支の期待値」と同じ数え方にする (U-49g・A-35、デザイン部長 12-23)
 * オーナー 12-23「収支と下の、期待値が一緒にならないとおかしくないか デフォで期待値通りの結果を表示」
 * 「収支の時の素材と期待値出す前の素材の乖離があるよね？」
 *
 * ジェム部長の帳簿 (gem-corrupt/ledger*.ts、アプリと一緒) は今のまま (売れた数は 0 から・単価は切り上げ・売値は切り下げ・固定した単価)。
 * Web はその行の名前・数・上書きだけを借り、ここで数え直す:
 *   - 使った数: 帳簿と同じ期待値 (手で直した欄はその数)
 *   - 売れた数: 回数 × 1 回の期待の数 (expectedSales)。手で打った欄はその数
 *   - 単価: 手で直した値か、② の今の値 (g.materials = 相場 + 手で打った単価。答えの道と同じ。固定した単価は使わない)。丸めない
 *   - 売値: 収支の中の上書きか、結果の売値の平均 (答えの売上と同じ足し方)。丸めない
 * 何も触らなければ 収支 = 回数 × 1 回の期待収支 (RouteCards の大きな数字)。確かめは scripts/check-gem-math.mjs (Web の収支 = n × ev)
 */
import { computed } from "vue";
import { expectedSales } from "../../views/gem-corrupt/model";
import type { GemLedgerApi } from "../../views/gem-corrupt/ledger-book";
import type { useGemCorrupt } from "../../views/gem-corrupt/useGemCorrupt";

type Gem = ReturnType<typeof useGemCorrupt>;

export function useExactLedger(g: Gem, L: GemLedgerApi) {
  const route = computed(() => g.routes.value.find((x) => x.id === L.ledgerRouteId.value));

  const rows = computed(() =>
    L.ledgerRows.value.map((r) => {
      // 素材は答えと同じ置き場 (g.materials = 相場 + 手で打った単価) の値だけ。帳簿の単価 (each) を先にすると、
      // 帳簿にだけ前の手打ちが残った時に答えとずれる (12-23 の検算で踏んだ)。買うジェムの行 (buy…) は収支の中の上書き (each) を使う
      const own = r.buy != null;
      const unit = own ? (r.each ?? r.market) : r.market;
      const hand = own ? r.each != null : (g.materialOverrides.value as Record<string, number | undefined>)[r.key] != null;
      return { ...r, unit, hand, cost: unit == null ? null : unit * r.qty };
    }),
  );

  const sales = computed(() => {
    const n = L.ledger.value.attempts;
    const exp = route.value?.ok ? expectedSales(route.value) : null;
    return L.ledgerSales.value.map((s) => {
      const auto = exp ? exp[s.slot].qty * n : 0;
      const qty = s.override ?? auto;
      const price = s.each ?? exp?.[s.slot].price ?? s.market;
      return { ...s, auto, qty, price, revenue: price == null ? (qty > 0 ? null : 0) : price * qty };
    });
  });

  const totals = computed(() => {
    const cost = rows.value.reduce((t, r) => t + (r.cost ?? 0), 0);
    const revenue = sales.value.reduce((t, s) => t + (s.revenue ?? 0), 0);
    const finished = sales.value.find((s) => s.slot === "finished")?.qty ?? 0;
    return { cost, revenue, profit: revenue - cost, perFinished: finished > 0 ? cost / finished : null };
  });

  /** 使った数も売れた数も期待値へ (手で直した欄を消す) */
  function toExpected(): void {
    L.clearCounts();
    for (const s of L.ledgerSales.value) if (s.override != null) L.setSoldValue(s.qtyKey, null);
  }
  /** 使った数も売れた数も 0 に (実際にやった数を打ち始める時。「数を期待値に戻す」で戻せる) */
  function zeroCounts(): void {
    for (const r of L.ledgerRows.value) L.setQtyValue(r.key, 0);
    for (const s of L.ledgerSales.value) L.setSoldValue(s.qtyKey, 0);
  }

  return { rows, sales, totals, toExpected, zeroCounts };
}
