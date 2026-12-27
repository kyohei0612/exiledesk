/**
 * model-pay.ts — 素材の費用 = 取引で買える通貨のうち一番安い今の値 × 個数 (A-33、ジェム部長 12-27)
 *
 * オーナー 12-27「60個も買うのに最安値とかで表示するのはどうかと思う」「トレードの安い通貨を表示させるべき高貴で買うのがとくなら高貴で表示して」
 * →「個数はまぁ取れんと思うから現状やすい取引であるもので経費計算してくれ」(ブラック 274 経由。まとめ買いの上乗せの % はやめた)。
 * 値は poe.ninja の通貨別 (高貴・カオス・神) の今の値 (サーバーの /ranking.json の行の pays、無ければ今の相場の値 = 前と同じ)。
 * 選び方は state の materials.ts (payPick): 高貴に直して一番安い通貨。ただし取引の個数 (量 ÷ 値) が要る個数より少ない通貨は選ばない。
 * 要る個数は n 回で使う数 (結晶・原石は runMaterialCounts の整数、ほかは 1 回の数 × n = 収支の使った物の行の既定) なので、
 * n で選ぶ通貨が替わる。ここは n 回の道 (r.at(n)) を付けるだけで、値の選びは呼ぶ側の pick に任せる (計算は相場ストアを読まない)。
 * 手で打った単価 (Web の ② の setMaterialOverride) はそのまま使う。
 *
 * 輪にならないように: 個数は 1 個で選んだ値の道 (呼ぶ側の materials) の n 回の数で決め、その値で道を 1 度だけ計算し直す。
 * 予算の時は model-counts の runsOf が、1 個の値の回数から始めて、n 回の費用が予算を超えたら 1 ずつ減らす。
 * 自動ジェム監視 (expected-value.ts) は 1 回あたりの利回りで並べるだけで回数が無いので、ここを通さない (1 個の値)。
 */
import { evaluateRoutes } from "./model-routes";
import { runMaterialCountsRaw } from "./model-counts";
import type { CorruptParams, MaterialPrices, PayPick, RouteResult, SalePrices, SocketPlan, Unlisted } from "./model-types";

type MatKey = keyof MaterialPrices;
export const MATERIAL_KEYS: readonly MatKey[] = ["baseGem", "gcp", "perfectJeweller", "vaal", "crystal", "uncut20"];

/** その道を n 回やった時に素材ごとに使う個数 (収支の使った物の行の既定と同じ数。使わない素材は入れない) */
export function routeMaterialCounts(r: RouteResult, attempts: number, sockets: SocketPlan): Partial<Record<MatKey, number>> {
  const n = Math.max(0, Math.floor(attempts));
  if (!r.ok) return {};
  const w = runMaterialCountsRaw(r, n);
  switch (r.id) {
    case "craft":
    case "craftPlain":
    case "craftMix":
      return { baseGem: n, gcp: 4 * n, perfectJeweller: sockets === 2 ? 0 : n, vaal: n, crystal: w.crystals, uncut20: w.uncut20 };
    case "buy21":
      return { crystal: w.crystals };
    case "buy23":
      return { crystal: w.crystals, uncut20: w.uncut20 };
    default:
      return {};
  }
}

/** 素材 key を count 個買う時の値 (無ければ null = 1 個の値のまま) */
export type MaterialPick = (key: MatKey, count: number) => PayPick | null;

export interface PayContext {
  m: MaterialPrices;
  s: SalePrices;
  p: CorruptParams;
  buy?: SalePrices;
  sockets: SocketPlan;
  no: Unlisted;
  /** 手で打った単価の鍵 (選ばずにそのまま) */
  fixed: ReadonlySet<string>;
  /** 値の選び (無ければ n 回の道を付けない = 前と同じ) */
  pick?: MaterialPick;
}

/**
 * 道ごとに n 回の道 (r.at) を付ける。at(n) は 1 個の値の道の n 回の個数で素材ごとに値を選び、値が替わった時だけ同じ道を計算し直す (n ごとに覚える)
 */
export function withPays(routes: RouteResult[], ctx: PayContext): RouteResult[] {
  const pick = ctx.pick;
  if (!pick) return routes;
  return routes.map((r) => {
    if (!r.ok) return r;
    const memo = new Map<number, RouteResult>();
    const at = (attempts: number): RouteResult => {
      const n = Math.max(0, Math.floor(attempts));
      const hit = memo.get(n);
      if (hit) return hit;
      const counts = routeMaterialCounts(r, n, ctx.sockets);
      const prices: MaterialPrices = { ...ctx.m };
      const units: Partial<Record<MatKey, PayPick>> = {};
      let changed = false;
      for (const k of MATERIAL_KEYS) {
        const base = ctx.m[k];
        const c = counts[k];
        if (base == null || c == null) continue;
        if (ctx.fixed.has(k)) { units[k] = { exalted: base, currency: null, perUnit: null, hand: true }; continue; }
        const got = pick(k, Math.max(1, c));
        if (!got) continue;
        units[k] = got;
        if (Math.abs(got.exalted - base) > 1e-9) { prices[k] = got.exalted; changed = true; }
      }
      const x = changed ? evaluateRoutes(prices, ctx.s, ctx.p, ctx.buy, ctx.sockets, ctx.no).find((y) => y.id === r.id) : r;
      const out: RouteResult = { ...(x?.ok ? x : r), payUnits: units };
      delete out.at;
      memo.set(n, out);
      return out;
    };
    return { ...r, at };
  });
}
