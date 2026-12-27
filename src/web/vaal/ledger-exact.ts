/**
 * ledger-exact.ts — ヴァールの天秤 (Web) の収支を、答えの「n 回の収支の期待値」と同じ数え方にする (U-49g・A-35、デザイン部長 12-23)
 * オーナー 12-23「収支と下の、期待値が一緒にならないとおかしくないか デフォで期待値通りの結果を表示」
 * 「収支の時の素材と期待値出す前の素材の乖離があるよね？」
 *
 * アプリの収支も 12-23 からこの数え方を使う (オーナー「アプリもウェブに合わせて同じ仕組みで」、A-35)。
 * 帳簿 (gem-corrupt/ledger*.ts) からは行の名前・数・上書きだけを借り、ここで数え直す:
 *   - 使った数: 帳簿と同じ数 (結晶・原石も整数 = runMaterialCounts。手で直した欄はその数)
 *   - 売れた数: 回数 × 1 回の期待の数 を小数点で切り捨てた整数 (floorSales)。手で打った欄はその数
 *     オーナー 12-23「なら切り捨てで小数点。そしたら最低限の期待値出るやん」「個数に小数点入らないって話やなデフォルトで」(A-31)
 *   - 単価: 手で直した値か、② の今の値 (g.materials = 相場 + 手で打った単価。答えの道と同じ。固定した単価は使わない)。丸めない
 *   - 売値: 結果の売値の平均 (答えの売上と同じ足し方)。丸めない。直すと ② のジェムの値段に書く (答えも動く)。「その他」だけ収支の中の上書き
 *   - 買うジェムの単価: ② のジェムの値段 (答えの買値と同じ)。直すと ② に書く (12-23 オーナー「期待値の計算と収支の期待値が合わんから抜けてそう」)
 * 何も触らなければ 収支 = 答えの大きな数字 (runProfit = 売る数を切り捨てた n 回の収支)。確かめは scripts/check-gem-math.mjs
 */
import { computed, ref, watch } from "vue";
import { atRun, floorSales, outcomeCounts, type SaleSlot } from "../../views/gem-corrupt/model";
import type { GemLedgerApi } from "../../views/gem-corrupt/ledger-book";
import type { useGemCorrupt } from "../../views/gem-corrupt/useGemCorrupt";
import { otherCostEx } from "../../views/gem-corrupt/other-cost";

type Gem = ReturnType<typeof useGemCorrupt>;

export function useExactLedger(g: Gem, L: GemLedgerApi) {
  const route = computed(() => g.routes.value.find((x) => x.id === L.ledgerRouteId.value));

  /** 売る物の行ごとの切り捨ての数 (答えの runProfit と同じ数え方) */
  const floors = computed(() => (route.value?.ok ? floorSales(route.value, L.ledger.value.attempts) : null));
  const rows = computed(() =>
    L.ledgerRows.value.map((r) => {
      // 使った数は帳簿の数のまま (結晶・原石はジェム部長の runMaterialCounts の整数 = 答えの runCost と同じ数、12-23)
      // 素材は答えと同じ置き場 (g.materials = 相場 + 手で打った単価) の値だけ。帳簿の単価 (each) を先にすると、
      // 帳簿にだけ前の手打ちが残った時に答えとずれる (12-23 の検算で踏んだ)。買うジェムの行 (buy…) も答えと同じ ② のジェムの値段
      // (r.market)。直すと ② に書く (setSalePrice)。前は収支の中の上書き (each) を使い、答えに効かずずれた (12-23 オーナー 品質 23% を買う道)
      // 素材は使う個数を買える一番安い通貨の値 (帳簿の avg = 答えの道が n 回で使った値、A-33 12-27)
      const unit = r.avg;
      const hand = r.buy == null && (g.materialOverrides.value as Record<string, number | undefined>)[r.key] != null;
      return { ...r, unit, hand, cost: unit == null ? null : unit * r.qty };
    }),
  );

  /**
   * 出来るのに売らない数 (行ごと)。原石で上げる代が売値より高い物は売らない (leveledSaleLine、A-31) ので売れた数が 0 に見える訳を行の下に書く。
   * 数は内訳の表と同じ整数の回数 (outcomeCounts)。オーナー 12-27「その品質23％が出来る期待値で収支に入って無くない」(ブラック 274 経由)。計算は変えない
   */
  const unsoldMade = computed(() => {
    const r0 = route.value;
    const out: Partial<Record<SaleSlot, { qty: number; unlisted: boolean }>> = {};
    if (!r0?.ok) return out;
    const n = L.ledger.value.attempts;
    const r = atRun(r0, n);
    const k = outcomeCounts(r, n);
    r.outcomes.forEach((o, i) => {
      const slot = o.made;
      if (o.sale != null || !slot || slot === "other" || !(k[i] > 0)) return;
      // 出品なし (A-34 12-27) は「売れない」、原石代の方が高いのは「売らない」の字
      const x = out[slot] ?? { qty: 0, unlisted: !!o.unlisted };
      x.qty += k[i];
      out[slot] = x;
    });
    return out;
  });

  const sales = computed(() => {
    const exp = floors.value;
    return L.ledgerSales.value.map((s) => {
      const auto = exp ? exp[s.slot].qty : 0;
      const qty = s.override ?? auto;
      // 売値は答えと同じ (② のジェムの値段の平均)。直すと ② に書く (setSalePrice)。「その他」だけは ② に置き場が無いので収支の中の上書き
      const other = s.slot === "other";
      const price = (other ? s.each : null) ?? exp?.[s.slot].price ?? s.market;
      return { ...s, auto, qty, price, hand: other && s.each != null, revenue: price == null ? (qty > 0 ? null : 0) : price * qty, unsold: unsoldMade.value[s.slot] ?? null };
    });
  });

  /** その他経費 (高貴、無い = 0)。実際の収支と費用合計にだけ入れる (答え・最も得・回数は変えない、A-35 12-28) */
  const other = computed(() => otherCostEx(L.ledger.value.otherCost));
  const totals = computed(() => {
    const cost = rows.value.reduce((t, r) => t + (r.cost ?? 0), 0) + other.value;
    const revenue = sales.value.reduce((t, s) => t + (s.revenue ?? 0), 0);
    const finished = sales.value.find((s) => s.slot === "finished")?.qty ?? 0;
    return { cost, revenue, profit: revenue - cost, perFinished: finished > 0 ? cost / finished : null };
  });

  /**
   * 「全部 0 に」の後、まだ実際の数を打っていない欄 (行の鍵)。入れる印を付け、打つか × で外す (U-31、オーナー 12-23「記載しないといけないデフォで入力ないものは目立たせる」)。
   * 期待値で入っている欄は付けない。ページの中だけ (読み直すと打った数は覚えていて普通の見た目)
   */
  const pending = ref<Set<string>>(new Set());
  // 予算・回数・道が変わって帳簿が手入力を消したら、入れる印も消す (A-35 12-23)
  watch(L.resetTick, () => (pending.value = new Set()));
  function touch(key: string): void {
    if (!pending.value.has(key)) return;
    const next = new Set(pending.value);
    next.delete(key);
    pending.value = next;
  }
  /** 使った数も売れた数も期待値へ (手で直した欄を消す) */
  function toExpected(): void {
    pending.value = new Set();
    L.clearCounts();
    for (const s of L.ledgerSales.value) if (s.override != null) L.setSoldValue(s.qtyKey, null);
  }
  /** 使った数も売れた数も 0 に (実際にやった数を打ち始める時。「数を期待値に戻す」で戻せる) */
  function zeroCounts(): void {
    for (const r of L.ledgerRows.value) L.setQtyValue(r.key, 0);
    for (const s of L.ledgerSales.value) L.setSoldValue(s.qtyKey, 0);
    if (L.ledger.value.otherCost) L.setOtherCost(null, L.ledger.value.otherCost.c); // その他経費も 0 に (単位は残す)
    pending.value = new Set([...L.ledgerRows.value.map((r) => r.key as string), ...L.ledgerSales.value.map((s) => s.qtyKey as string)]);
  }

  return { rows, sales, other, totals, toExpected, zeroCounts, pending, touch };
}
