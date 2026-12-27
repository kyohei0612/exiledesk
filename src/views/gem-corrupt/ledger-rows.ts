/**
 * ledger-rows.ts — ジェムコラプト収支の行 (経路ごとの使う物 / 売れた物 / 合計) の組み立て
 *
 * ledger.ts から切り出し (2026-09-26)。帳簿 (ledger) と相場から画面の行を作る computed だけで、
 * 帳簿への書き込みはしない。
 */
import { computed, type ComputedRef } from "vue";
import { tr } from "../../i18n/lang";
import { roundMoney } from "../../state/display-currency";
import { materialName } from "./material-names";
import { atRun, expectedSales, MATERIAL_KEYS, type MaterialPrices, type PayPick, type RouteId, type SaleSlot } from "./model";
import { ledgerCounts } from "./ledger-stage";
import { fmtQty, type EachKey, type GemLedger, type LedgerRowDef, type SoldKey } from "./ledger-book";
import type { useGemCorrupt } from "./useGemCorrupt";

type Gem = ReturnType<typeof useGemCorrupt>;

/** その経路で使う物の行 (名前・相場・1 回の数) */
export function routeRows(g: Gem, id: RouteId, attempts?: number): LedgerRowDef[] {
  const m = g.materials.value;
  const s = g.calcSale.value; // 0 は未入力 (useGemCorrupt の calcSale)
  const r = g.routes.value.find((x) => x.id === id);
  // 名前と説明は英語の画面で英語に (U-60)。素材の名前はジンのデータから (material-names.ts、G-05)
  const crystal: LedgerRowDef = { key: "crystal", label: materialName("crystal", "コラプトの結晶"), market: m.crystal, buy: null, perAttempt: 1, hint: "" };
  const bought = tr("買った物", "Bought");
  /** 原石は結果次第なので 1 回の期待個数 (相場が揃うまでは埋めない) */
  const uncut = (hint: string): LedgerRowDef => {
    const n = r?.ok ? fmtQty(r.expectedUncut ?? 0) : "—";
    return {
      key: "uncut20",
      label: g.uncutLabel.value,
      market: m.uncut20,
      buy: null,
      perAttempt: r?.ok ? (r.expectedUncut ?? 0) : null,
      hint: tr(`${hint}。空欄は期待 ${n} 個 × 回数`, `${hint}. Blank = expected ${n} × tries`),
    };
  };
  switch (id) {
    case "craft":
    case "craftPlain":
    case "craftMix":
      return [
        // 名前と値段は素材表と同じ物 (原石から作る / トレードで現物を買う で変わる。
        // オーナー 2026-09-19「収支のところ、原石と現物で変わるところ一緒に変えて同期して」)
        {
          key: "baseGem",
          // 原石のレベルは n 回の個数で選んだ物 (A-33 12-27)
          label: attempts != null && r?.ok ? g.baseGemLabelAt(atRun(r, attempts).payUnits?.baseGem?.level ?? g.baseGemSource.value.level) : g.baseGemLabel.value,
          market: m.baseGem,
          buy: null,
          perAttempt: 1,
          hint: g.baseSource.value === "buy" ? tr("原石から作れないので、トレードで現物 (コラプト無し) を買う", "Can't be made from an uncut gem, so buy the gem itself on trade (not corrupted)") : "",
        },
        { key: "gcp", label: materialName("gcp", "宝石細工師のプリズム"), market: m.gcp, buy: null, perAttempt: 4, hint: "" },
        // 2 ソケットで売る時は使わない (A-31s、1 回の数 0 = 素材の行は「2 ソケットでは使わない」)
        { key: "perfectJeweller", label: materialName("perfectJeweller", "宝飾職人のオーブ (完全)"), market: m.perfectJeweller, buy: null, perAttempt: g.sockets.value === 2 ? 0 : 1, hint: g.sockets.value === 2 ? tr("2 ソケットで売るので使わない", "Not used when selling with 2 sockets") : "" },
        { key: "vaal", label: materialName("vaal", "ヴァールオーブ"), market: m.vaal, buy: null, perAttempt: 1, hint: "" },
        {
          ...crystal,
          perAttempt: r?.ok ? (r.expectedCrystals ?? 0) : null,
          // craftMix は品質 23% が出た時だけ (レベル +1 は売る、12-27)
          hint: ((n: string) => id === "craftMix"
            ? tr(`品質 23% が出た時だけ使う。空欄は期待 ${n} 本 × 回数`, `Only used on 23% quality. Blank = expected ${n} × tries`)
            : tr(`片方当たった時だけ使う。空欄は期待 ${n} 本 × 回数`, `Only used when one side hits. Blank = expected ${n} × tries`))(r?.ok ? fmtQty(r.expectedCrystals ?? 0) : "—"),
        },
        uncut(tr("売る物にだけ使う", "Only for gems to sell")),
      ];
    case "buy21":
      return [{ key: "buyLevel21", label: tr("レベル 21 (品質 20%) のジェム", "Level 21 gem (20% quality)"), market: s.level21, buy: "buyLevel21", perAttempt: 1, hint: bought }, crystal];
    case "buy23":
      return [
        { key: "buyQuality23", label: tr("品質 23% のジェム", "23% quality gem"), market: s.quality23, buy: "buyQuality23", perAttempt: 1, hint: bought },
        crystal,
        uncut(tr("結晶の後、残った物にだけ使う", "Only for gems that survive the crystal")),
      ];
    case "buyFinished":
      return [{ key: "buyFinished", label: tr("完成品 (21 · 23%)", "Finished (21 · 23%)"), market: s.finished, buy: "buyFinished", perAttempt: 1, hint: bought }];
  }
}

/** 帳簿の使った物 / 売れた物 / 合計の行 */
export function useLedgerTotals(g: Gem, ledger: ComputedRef<GemLedger>, ledgerRouteId: ComputedRef<RouteId>) {
  /**
   * N 回やった時の個数 (段ごとに切り下げ)。結晶・原石・売れた数の既定はこれ
   * (オーナー指示 2026-09-20:「コラプト結晶、ジェム 20、完成品の割合は期待値のデフォを必ず記載」)。
   */
  const counts = computed(() => {
    // 相場が欠けて経路が計算できない間も前提の確率から数える (A-35、オーナー 12-21「期待値でデフォで入力しといてくれ」)
    const route = g.routes.value.find((x) => x.id === ledgerRouteId.value);
    return ledgerCounts(ledgerRouteId.value, route, g.params.value, ledger.value.attempts);
  });

  /** n 回の道 (答えと同じ値・通貨・原石のレベルを読む、A-33 12-27) */
  const runRoute = computed(() => {
    const route = g.routes.value.find((x) => x.id === ledgerRouteId.value);
    return route?.ok ? atRun(route, ledger.value.attempts) : null;
  });
  /**
   * 素材の行の値の選び (A-33 12-27): 数が既定のままなら答えの道が選んだ物そのもの、手で直した数ならその個数で選び直す。
   * 買うジェムの行・手で打った単価は選ばない (null = 上の値のまま)
   */
  function pickOf(key: string, qty: number, auto: number, hand: boolean): PayPick | null {
    if (hand || !(MATERIAL_KEYS as readonly string[]).includes(key)) return null;
    const k = key as keyof MaterialPrices;
    const fromRoute = runRoute.value?.payUnits?.[k];
    if (qty === auto && fromRoute) return fromRoute;
    return qty > 0 ? g.materialPick.value(k, qty) : null;
  }

  const ledgerRows = computed(() => {
    const l = ledger.value;
    const c = counts.value;
    return routeRows(g, ledgerRouteId.value, l.attempts).map((r) => {
      // 結晶と原石は「できた個数」から連鎖で数える (期待値 × 回数 ではない)
      const auto =
        r.key === "crystal" ? c.crystals : r.key === "uncut20" ? c.uncut20 : r.perAttempt == null ? 0 : r.perAttempt * l.attempts;
      const override = l.qty[r.key] ?? null;
      const qty = override ?? auto;
      // 単価は上の値段だけ (② 素材 = 相場か上で直した値、買うジェム = ① 売値)。収支の中の上書き (l.unit) と 09-16 の固定 (l.prices) は
      // 12-23 から読まない (A-35、オーナー「アプリもウェブに合わせて同じ仕組みで」)。each は「上で直した」の印 (素材の手直し) にだけ使う
      const each = r.buy == null ? ((g.materialOverrides.value as Record<string, number | undefined>)[r.key] ?? null) : null;
      // 素材は使う個数を買える一番安い通貨の値 (A-33 12-27、手で打った単価はそのまま)。数が既定のままなら答えの道の値そのもの
      const pick = pickOf(r.key, qty, auto, each != null);
      const unit = pick?.exalted ?? r.market;
      // 費用は**切り上げた単価**で数え直す (オーナー指示 2026-09-20:「丸めた単価で計算し直す」
      // 「基本経費は多く、収入は厳しくのスタンス」)。画面の縦の掛け算が必ず合う
      // 取引所で買う素材は買う通貨の単位で切り上げる (高貴で買う物を 2 カオスに切り上げない)
      const apiId = g.materialApiIds.value.find((m) => m.key === r.key)?.apiId;
      const from = each == null ? g.roundCurrencyOf(apiId, unit) : undefined;
      const unitUp = unit == null ? null : (roundMoney(unit, "up", from)?.exalted ?? unit);
      // avg = 丸める前の単価 (Web の収支 ledger-exact.ts が読む)、pick = 選んだ通貨 (素材の行の「払い カオス 607 個」)
      return { ...r, auto, override, qty, each, avg: unit, pick, unit: unitUp, cost: unitUp == null ? null : unitUp * qty };
    });
  });

  const ledgerSales = computed(() => {
    const l = ledger.value;
    const s = g.calcSale.value; // 0 は未入力 (useGemCorrupt の calcSale)
    const route = g.routes.value.find((x) => x.id === ledgerRouteId.value);
    // 経路の内訳から 1 回あたりの売れた数の期待値 (相場が揃うまでは自動で埋めない)
    const exp = route?.ok ? expectedSales(route) : null;
    const rows: { slot: SaleSlot; qtyKey: SoldKey; eachKey: EachKey; label: string; market: number | null; each: number | null }[] = [
      { slot: "level21", qtyKey: "soldLevel21", eachKey: "eachLevel21", label: tr("レベル 21 (品質 20%)", "Level 21 (20% quality)"), market: s.level21, each: null },
      { slot: "quality23", qtyKey: "soldQuality23", eachKey: "eachQuality23", label: tr("品質 23%", "23% quality"), market: s.quality23, each: null },
      { slot: "finished", qtyKey: "soldFinished", eachKey: "eachFinished", label: tr("完成品 (21 · 23%)", "Finished (21 · 23%)"), market: s.finished, each: null },
      // 外れの生存品は相場が無いので、前提の割合 × 元の値段の平均を空欄時の売値にする
      { slot: "other", qtyKey: "soldOther", eachKey: "eachOther", label: tr("その他 (外れの生存品など)", "Other (surviving misses, etc.)"), market: exp?.other.price ?? null, each: l.eachOther },
    ];
    return rows.map((r) => {
      // 売れた数は期待値で埋めず 0 (売上はオーナーが自分で打つ。オーナー 12-21「売り上げはこっちでやるからなしでおk」、A-35)
      const auto = 0;
      const override = l.sold[r.qtyKey] ?? null;
      const qty = override ?? auto;
      // 売値は上 (① 売値) の値だけ。収支の中の上書きは上に欄の無い「その他」だけ (A-35 12-23)
      const price = (r.slot === "other" ? r.each : null) ?? r.market;
      // 売上は**切り下げた売値**で数え直す (収入は厳しく見る)
      const priceDown = price == null ? null : (roundMoney(price, "down")?.exalted ?? price);
      return { ...r, auto, override, qty, price: priceDown, revenue: priceDown == null ? (qty > 0 ? null : 0) : priceDown * qty };
    });
  });

  const ledgerTotals = computed(() => {
    const rows = ledgerRows.value;
    const sales = ledgerSales.value;
    const missingCost = rows.some((r) => r.qty > 0 && r.cost == null);
    const missingSale = sales.some((r) => r.qty > 0 && r.revenue == null);
    const cost = rows.reduce((s, r) => s + (r.cost ?? 0), 0);
    const revenue = sales.reduce((s, r) => s + (r.revenue ?? 0), 0);
    const n = ledger.value.attempts;
    const finished = sales.find((r) => r.slot === "finished")?.qty ?? 0;
    return {
      cost,
      revenue,
      profit: revenue - cost,
      missingCost,
      missingSale,
      /** 1 回あたりの損益 */
      perAttempt: n > 0 ? (revenue - cost) / n : null,
      /** 完成品 1 個あたりの実コスト */
      perFinished: finished > 0 ? cost / finished : null,
    };
  });

  return { ledgerRows, ledgerSales, ledgerTotals };
}
