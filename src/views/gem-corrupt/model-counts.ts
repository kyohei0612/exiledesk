/**
 * model-counts.ts — N 回やった時の個数 (段ごとに切り下げ) と、利回り・損益の分布
 *
 * 2026-09-21 に model.ts (601 行) から切り出した。中身は変えていない。
 * 外から使う時は今まで通り `./model` から読む (model.ts がまとめて出している)。
 */
import { type CorruptParams, type RouteResult, type SaleSlot } from "./model-types";
import { normalizedVaal } from "./model-probs";


/** N 回やった時の個数 (段ごとに切り下げ) */
export interface ExpectedCounts {
  /** 売る物 */
  level21: number;
  quality23: number;
  finished: number;
  other: number;
  /** 使う物 */
  crystals: number;
  /** 原石 (レベル 20)。売る物 (完成品 / レベル 21 / 品質 23%) の個数だけ使う */
  uncut20: number;
}

/**
 * N 回やった時の個数を、段ごとに切り下げながら数える (オーナー指示 2026-09-20)。
 *
 * 「期待値 × N」を項目ごとに独立して出すと、23% が 7.4 個できて結晶を 7.4 本使い
 * 完成品が 1.85 個…と小数のまま話が進む。実際は **7 個できて 7 本使い 1 個できる**。
 * 出来上がった個数を切り下げてから次の段に渡すので、ここで順に数える。
 *
 *   1. できた レベル 21 の素体 = floor(N × pLevel21)
 *   2. できた 品質 23%        = floor(N × pQuality23)
 *   3. 賭ける方に結晶を 1 本ずつ  → 当たりは floor(個数 × 当たり確率)
 *   4. 原石は売る物 (完成品・21・23%・原石代より高く売れる外れ) の個数だけ (12-22 に外れを足した)
 *
 * 切り下げは「収入は厳しく」の方針どおり (オーナー:「ジェムの期待値も切り下げ」)。
 */
export function expectedCounts(r: RouteResult, attempts: number, opts: { exact?: boolean } = {}): ExpectedCounts {
  const zero: ExpectedCounts = { level21: 0, quality23: 0, finished: 0, other: 0, crystals: 0, uncut20: 0 };
  const n = Math.max(0, Math.floor(attempts));
  const st = r.stage;
  if (!r.ok || n <= 0 || !st) return zero;
  // exact: 切り下げずに期待値そのまま (収支と素材の既定。オーナー 2026-09-26:「期待値でそのまま個数に出して」。
  // 切り下げだと回数が少ないうちは結晶や当たりが 0 のまま動かず、経路を変えても固定に見えた)
  const fl = (x: number): number => (!Number.isFinite(x) || x <= 0 ? 0 : opts.exact ? x : Math.floor(x + 1e-9));

  // 1-2. 賭ける前に出来上がった個数
  const made21 = fl(n * st.pLevel21);
  const made23 = fl(n * st.pQuality23);
  const junk = fl(n * st.pJunk);
  let other = junk;

  // 3. 結晶を使う方は、できた個数ぶん 1 本ずつ賭ける
  let crystals = 0;
  let finished = 0;
  let level21 = made21;
  let quality23 = made23;
  let miss21 = 0;
  let miss23 = 0;
  if (st.gambleLevel21 && made21 > 0) {
    crystals += made21;
    finished += fl(made21 * st.hitFromLevel21);
    miss21 = fl(made21 * (st.survive - st.hitFromLevel21));
    other += miss21;
    level21 = 0; // 全部賭けたので 21 のままでは残らない
  }
  if (st.gambleQuality23 && made23 > 0) {
    crystals += made23;
    finished += fl(made23 * st.hitFromQuality23);
    miss23 = fl(made23 * (st.survive - st.hitFromQuality23));
    other += miss23;
    quality23 = 0;
  }

  // 4. 原石は売る物にだけ (完成品・21・23%・原石代より高く売れる外れ。経路によっては要らない)。
  // 外れの分は期待値 (model-routes の leveledSaleLine) と同じ (12-22 照らし: 前は外れの原石を数えず、収支の原石の数が期待値より少なかった)
  const uncut20 =
    (st.uncutForFinished ? finished : 0) + (st.uncutForLevel21 ? level21 : 0) + (st.uncutForQuality23 ? quality23 : 0) +
    (st.uncutForMiss21 ? miss21 : 0) + (st.uncutForMiss23 ? miss23 : 0) + (st.uncutForJunk ? junk : 0);
  return { level21, quality23, finished, other, crystals, uncut20 };
}

export function expectedSales(r: RouteResult): Record<SaleSlot, { qty: number; price: number | null }> {
  const acc: Record<SaleSlot, { qty: number; value: number }> = {
    level21: { qty: 0, value: 0 },
    quality23: { qty: 0, value: 0 },
    finished: { qty: 0, value: 0 },
    other: { qty: 0, value: 0 },
  };
  // 売らない (原石代の方が高い) けれど出来上がる物の値打ち。売る物が 1 つも無い行の既定の売値に使う
  // (12-22 総当たり G: 23% を買う道などで「その他」の売値が「—」になり、売れた数を打っても売上が出なかった)
  const made: Record<SaleSlot, { qty: number; value: number }> = {
    level21: { qty: 0, value: 0 },
    quality23: { qty: 0, value: 0 },
    finished: { qty: 0, value: 0 },
    other: { qty: 0, value: 0 },
  };
  for (const o of r.outcomes) {
    if (o.p <= 0) continue;
    // 値打ち 0 (外れを捨てる既定、12-23) も数え、「その他」の売値を「—」でなく 0 にする
    if (o.made && o.worth != null && o.worth >= 0) {
      made[o.made].qty += o.p;
      made[o.made].value += o.p * o.worth;
    }
    if (!o.sale) continue;
    acc[o.sale].qty += o.p;
    acc[o.sale].value += o.p * o.gross;
  }
  const out = {} as Record<SaleSlot, { qty: number; price: number | null }>;
  for (const k of Object.keys(acc) as SaleSlot[]) {
    const price = acc[k].qty > 0 ? acc[k].value / acc[k].qty : made[k].qty > 0 ? made[k].value / made[k].qty : null;
    out[k] = { qty: acc[k].qty, price };
  }
  return out;
}

/** 個数の切り捨て (+1e-9 は 15 × 0.2 = 2.9999… の誤差よけ) */
const floorCount = (x: number): number => (Number.isFinite(x) && x > 0 ? Math.floor(x + 1e-9) : 0);

export interface FloorSale {
  /** n 回で売る数 (回数 × 1 回の期待の数 を切り捨てた整数) */
  qty: number;
  /** 1 個の売値 (売る物の平均、原石代を引く前) */
  price: number | null;
  /** 1 個に使う原石の数 (売る物の平均。原石で上げて売る物は 1、そのまま売る物は 0) */
  uncut: number;
  /** 1 個の売値 − 原石代 (売る物の平均) */
  net: number;
}
/**
 * n 回で売る物の数を切り捨てた整数で (A-31、オーナー 12-23「3.8個できたら17神くらいプラスよねって話ね」
 * 「なら切り捨てで小数点。そしたら最低限の期待値出るやん」)。売る物の行ごと (レベル 21・品質 23%・完成品・その他) に切り捨てる
 */
export function floorSales(r: RouteResult, attempts: number): Record<SaleSlot, FloorSale> {
  const n = Math.max(0, Math.floor(attempts));
  const acc: Record<SaleSlot, { p: number; gross: number; uncut: number; net: number }> = {
    level21: { p: 0, gross: 0, uncut: 0, net: 0 }, quality23: { p: 0, gross: 0, uncut: 0, net: 0 },
    finished: { p: 0, gross: 0, uncut: 0, net: 0 }, other: { p: 0, gross: 0, uncut: 0, net: 0 },
  };
  for (const o of r.ok ? r.outcomes : []) {
    if (!o.sale || !(o.p > 0)) continue;
    const a = acc[o.sale];
    a.p += o.p; a.gross += o.p * o.gross; a.uncut += o.p * o.uncut; a.net += o.p * o.net;
  }
  const out = {} as Record<SaleSlot, FloorSale>;
  for (const k of Object.keys(acc) as SaleSlot[]) {
    const a = acc[k];
    out[k] = a.p > 0 ? { qty: floorCount(n * a.p), price: a.gross / a.p, uncut: a.uncut / a.p, net: a.net / a.p } : { qty: 0, price: null, uncut: 0, net: 0 };
  }
  return out;
}
/**
 * n 回の収支 = 答えの大きな数字 (A-31)。売る物の数だけ切り捨てた整数で数え (原石も売る物の数だけ)、ほかの費用 (本体・素材・結晶) は n 回分の期待値のまま。
 * 切り捨てなければ n × ev と同じ (ev = Σ p·net − 原石を除く 1 回の費用)
 */
export function runProfit(r: RouteResult, attempts: number): number {
  if (!r.ok || !Number.isFinite(r.ev)) return Number.NaN;
  const n = Math.max(0, Math.floor(attempts));
  const sales = floorSales(r, n);
  let expectedNet = 0;
  for (const o of r.outcomes) if (o.sale && o.p > 0) expectedNet += o.p * o.net;
  const costNoUncut = expectedNet - r.ev; // 1 回の費用のうち原石を除いた物
  let revenue = 0;
  for (const s of Object.values(sales)) revenue += s.qty * s.net;
  return revenue - n * costNoUncut;
}
/**
 * n 回の費用 = 原石を除く費用の n 回分の期待値 + 原石 (売る数を切り捨てた数 × 1 個の原石、runProfit と同じ数)。
 * 収支の費用合計と同じ数 (12-23 デザイン部長: 他の結果の「15 回の費用」が原石を 3.75 個で数え、収支の 3 個とずれた)
 */
export function runCost(r: RouteResult, attempts: number): number {
  if (!r.ok) return Number.NaN;
  const n = Math.max(0, Math.floor(attempts));
  let expectedNet = 0;
  for (const o of r.outcomes) if (o.sale && o.p > 0) expectedNet += o.p * o.net;
  // 原石を除く 1 回の費用 = Σ p·net − ev (runProfit と同じ)。原石 1 個の代は 売値 − (売値 − 原石) で売る物の行ごとに出す
  let uncut = 0;
  for (const s of Object.values(floorSales(r, n))) if (s.price != null) uncut += s.qty * (s.price - s.net);
  return n * (expectedNet - r.ev) + uncut;
}
/** n 回で出来上がる完成品の数 (売らない完成品も数える = 完成の率 × 回数 を切り捨て)。答えの下の「完成品 3 個 (切り捨て)」 */
export function finishedFloor(r: RouteResult, attempts: number): number {
  return r.ok ? floorCount(Math.max(0, Math.floor(attempts)) * r.pFinished) : 0;
}
/** 完成品が切り捨てで 1 個になる一番少ない回数 (完成品が出ない道は null)。回数が少なく 0 個の時の案内に */
export function runsForOneFinished(r: RouteResult): number | null {
  return r.ok && r.pFinished > 0 ? Math.max(1, Math.ceil(1 / r.pFinished - 1e-9)) : null;
}

/** 利回り = 1 回の期待収支 ÷ 1 回の期待費用 (計算できない経路は null) */
export function roi(r: RouteResult): number | null {
  return r.ok && r.expectedCost > 0 && Number.isFinite(r.ev) ? r.ev / r.expectedCost : null;
}

/**
 * 利回りが最も高い経路 (計算できた物の中で)。
 * 2026-09-16 オーナー指摘「投資額が多いのに 1 回あたりで比べるのはおかしい」: 以前は 1 回あたりの期待収支の金額で選んでいて、
 * 1 回の費用が 10 倍近い「買って賭ける」経路ほど、少しのプラスでも金額が大きく見えて有利に出ていた。
 * 完成品を買う経路は利回り 0% の基準なので、他が全てマイナスなら「買った方が得」になる。
 */
export function bestRoute(routes: RouteResult[]): RouteResult | null {
  let best: RouteResult | null = null;
  let bestRoi = Number.NEGATIVE_INFINITY;
  for (const r of routes) {
    const v = roi(r);
    if (v != null && v > bestRoi) {
      best = r;
      bestRoi = v;
    }
  }
  return best;
}

/** 比べる量: 回数か予算 (高貴) */
export type RunAmount = { attempts: number } | { budget: number };
/** その量で回す回数。予算は 1 回の費用で割って切り捨て、1 回分に届かなければ null (予算不足) */
export function runsOf(r: RouteResult, amount: RunAmount): number | null {
  if ("attempts" in amount) return Math.max(1, Math.round(amount.attempts));
  if (!(r.expectedCost > 0) || r.expectedCost > amount.budget) return null;
  return Math.max(1, Math.floor(amount.budget / r.expectedCost + 1e-9));
}
/**
 * Web の「最も得」: 選んだ回数 (か予算) でやった時の収支 (runProfit = 売る物の数を切り捨てて数えた n 回の収支) が一番大きい道 (オーナー 12-22「全体的に収支期待値でやらんと」「おすすめで」)。
 * 完成品を買う道は収支 0 の基準として候補に入る (どの道も損なら基準になる = bestRoute と同じ扱い)。アプリも同じ (run-amount.ts、12-22「アプリも合わせてくれ」)。bestRoute (費用あたり) が残るのは useGemCorrupt.best (使った記録と、物差しを渡さない時の帳簿の道の既定) だけ
 */
export function bestByRun(routes: RouteResult[], amount: RunAmount): RouteResult | null {
  let best: RouteResult | null = null;
  let bestProfit = Number.NEGATIVE_INFINITY;
  for (const r of routes) {
    if (!r.ok || !Number.isFinite(r.ev)) continue;
    const n = runsOf(r, amount);
    if (n == null) continue;
    const profit = runProfit(r, n); // 売る物の数を切り捨てた n 回の収支 (答えの大きな数字と同じ、12-23)
    if (profit > bestProfit) {
      best = r;
      bestProfit = profit;
    }
  }
  return best;
}

export interface BudgetRisk {
  /** 予算でできる回数 (予算 ÷ 1 回の期待費用を丸め、最低 1 回) */
  attempts: number;
  /** n 回の費用 (原石は売る数を切り捨てた数 = runCost、収支の費用合計と同じ)。予算で回せる回数は 1 回の期待費用で割ったまま */
  cost: number;
  /** n 回の収支 = 売る物の数を切り捨てて数えた物 (runProfit、答えの大きな数字、12-23)。切り捨てない期待値は回数 × r.ev */
  profit: number;
  /** 赤字で終わる確率 */
  pLoss: number;
  /** 損益の下位 5% / 中央 / 上位 5% */
  p05: number;
  median: number;
  p95: number;
  /** 完成品が 1 個以上できる確率と期待数 */
  pAnyFinished: number;
  expectedFinished: number;
  /** 完成品の数を切り捨てた整数 (答えの下の「完成品 3 個 (切り捨て)」) */
  finishedFloor: number;
  /** 完成品が切り捨てで 1 個になる一番少ない回数 (0 個の時の案内、完成品の出ない道は null) */
  runsForOne: number | null;
}

/**
 * 同じ予算でその経路をやった時の損益の分布 (2026-09-16)。
 * 結果ごとの 1 回の損益 (OutcomeLine.profit) を回数ぶん引く試行を `trials` 回やって集計する。
 * 乱数は種を固定しているので、同じ入力なら同じ数字が出る (表示がちらつかない)。
 */
export function budgetRisk(r: RouteResult, budget: number, trials = 10000): BudgetRisk | null {
  if (!r.ok || !(r.expectedCost > 0) || !(budget > 0)) return null;
  // 予算を超えないよう切り捨て (1 回分に届かない予算は呼び出し側で「予算不足」にする)。+1e-9 は n × 費用 ÷ 費用 の丸め誤差よけ
  const n = Math.max(1, Math.floor(budget / r.expectedCost + 1e-9));
  const lines = r.outcomes.filter((o) => o.p > 0);
  const total = lines.reduce((s, o) => s + o.p, 0);
  if (lines.length === 0 || !(total > 0)) return null;
  const cum: number[] = [];
  let acc = 0;
  for (const o of lines) cum.push((acc += o.p / total));
  // mulberry32
  let seed = 0x2f6b7a31;
  const rand = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const results = new Float64Array(trials);
  let losses = 0;
  for (let t = 0; t < trials; t++) {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const u = rand();
      let i = 0;
      while (i < cum.length - 1 && u > cum[i]) i++;
      sum += lines[i].profit;
    }
    results[t] = sum;
    if (sum < -1e-6) losses++;
  }
  results.sort();
  const q = (x: number): number => results[Math.min(trials - 1, Math.floor(x * trials))];
  return {
    attempts: n,
    cost: runCost(r, n), // 原石は売る数を切り捨てた数で (収支の費用合計と同じ、12-23)
    profit: runProfit(r, n),
    pLoss: losses / trials,
    p05: q(0.05),
    median: q(0.5),
    p95: q(0.95),
    pAnyFinished: r.pFinished > 0 ? 1 - Math.pow(1 - r.pFinished, n) : 0,
    expectedFinished: n * r.pFinished,
    finishedFloor: finishedFloor(r, n),
    runsForOne: runsForOneFinished(r),
  };
}

/** ヴァールオーブの表示用確率 (正規化後) */
export function vaalProbabilities(p: CorruptParams): { levelUp: number; qualityTop: number; junk: number } {
  const v = normalizedVaal(p);
  const steps = Math.max(2, Math.round(p.qualitySteps));
  const levelUp = v.level / 2;
  const qualityTop = v.quality / steps;
  return { levelUp, qualityTop, junk: 1 - levelUp - qualityTop };
}
