/**
 * ledger-exact.ts — ヴァールの天秤 (Web) の収支を、答えの「n 回の収支の期待値」と同じ数え方にする (U-49g・A-35、デザイン部長 12-23)
 * オーナー 12-23「収支と下の、期待値が一緒にならないとおかしくないか デフォで期待値通りの結果を表示」
 * 「収支の時の素材と期待値出す前の素材の乖離があるよね？」
 *
 * ジェム部長の帳簿 (gem-corrupt/ledger*.ts、アプリと一緒) は今のまま (売れた数は 0 から・単価は切り上げ・売値は切り下げ・固定した単価)。
 * Web はその行の名前・数・上書きだけを借り、ここで数え直す:
 *   - 使った数: 帳簿と同じ期待値 (手で直した欄はその数)
 *   - 売れた数: 回数 × 1 回の期待の数 を小数点で切り捨てた整数 (floorSales)。手で打った欄はその数
 *   - 原石の数: 売る数 × 1 個に使う原石 (売る物の数の切り捨てに合わせる。手で直した欄はその数)。
 *     オーナー 12-23「なら切り捨てで小数点。そしたら最低限の期待値出るやん」(A-31)
 *   - 単価: 手で直した値か、② の今の値 (g.materials = 相場 + 手で打った単価。答えの道と同じ。固定した単価は使わない)。丸めない
 *   - 売値: 結果の売値の平均 (答えの売上と同じ足し方)。丸めない。直すと ② のジェムの値段に書く (答えも動く)。「その他」だけ収支の中の上書き
 *   - 買うジェムの単価: ② のジェムの値段 (答えの買値と同じ)。直すと ② に書く (12-23 オーナー「期待値の計算と収支の期待値が合わんから抜けてそう」)
 * 何も触らなければ 収支 = 答えの大きな数字 (runProfit = 売る数を切り捨てた n 回の収支)。確かめは scripts/check-gem-math.mjs
 */
import { computed } from "vue";
import { floorSales } from "../../views/gem-corrupt/model";
import type { GemLedgerApi } from "../../views/gem-corrupt/ledger-book";
import type { useGemCorrupt } from "../../views/gem-corrupt/useGemCorrupt";

type Gem = ReturnType<typeof useGemCorrupt>;

export function useExactLedger(g: Gem, L: GemLedgerApi) {
  const route = computed(() => g.routes.value.find((x) => x.id === L.ledgerRouteId.value));

  /** 売る物の行ごとの切り捨ての数 (答えの runProfit と同じ数え方) */
  const floors = computed(() => (route.value?.ok ? floorSales(route.value, L.ledger.value.attempts) : null));
  const rows = computed(() =>
    L.ledgerRows.value.map((r0) => {
      // 原石は売る物の数 (切り捨て) × 1 個に使う原石。帳簿の期待値のままだと端数の分だけ答えとずれる
      const fl = floors.value;
      const uncutAuto = r0.key === "uncut20" && fl ? Object.values(fl).reduce((t, x) => t + x.qty * x.uncut, 0) : null;
      const r = uncutAuto == null ? r0 : { ...r0, auto: uncutAuto, qty: r0.override ?? uncutAuto };
      // 素材は答えと同じ置き場 (g.materials = 相場 + 手で打った単価) の値だけ。帳簿の単価 (each) を先にすると、
      // 帳簿にだけ前の手打ちが残った時に答えとずれる (12-23 の検算で踏んだ)。買うジェムの行 (buy…) も答えと同じ ② のジェムの値段
      // (r.market)。直すと ② に書く (setSalePrice)。前は収支の中の上書き (each) を使い、答えに効かずずれた (12-23 オーナー 品質 23% を買う道)
      const unit = r.market;
      const hand = r.buy == null && (g.materialOverrides.value as Record<string, number | undefined>)[r.key] != null;
      return { ...r, unit, hand, cost: unit == null ? null : unit * r.qty };
    }),
  );

  const sales = computed(() => {
    const exp = floors.value;
    return L.ledgerSales.value.map((s) => {
      const auto = exp ? exp[s.slot].qty : 0;
      const qty = s.override ?? auto;
      // 売値は答えと同じ (② のジェムの値段の平均)。直すと ② に書く (setSalePrice)。「その他」だけは ② に置き場が無いので収支の中の上書き
      const other = s.slot === "other";
      const price = (other ? s.each : null) ?? exp?.[s.slot].price ?? s.market;
      return { ...s, auto, qty, price, hand: other && s.each != null, revenue: price == null ? (qty > 0 ? null : 0) : price * qty };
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
