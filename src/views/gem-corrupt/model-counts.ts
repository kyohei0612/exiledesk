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

/**
 * n 回でやった時の道 (A-33 12-27)。r.at があれば素材の値を n 回の個数を買える一番安い通貨の値で計算し直した道、無ければ r のまま。
 * n 回の数を出す口 (runProfit・runCost・floorSales・runMaterialCounts ほか) はみなこれを通すので、答え・最も得・内訳・収支が同じ値を使う
 */
export const atRun = (r: RouteResult, attempts: number): RouteResult => (r.at ? r.at(attempts) : r);

/** 個数の切り捨て (+1e-9 は 15 × 0.2 = 2.9999… の誤差よけ) */
const floorCount = (x: number): number => (Number.isFinite(x) && x > 0 ? Math.floor(x + 1e-9) : 0);

/**
 * 回数 x_i を切り捨て、和が total になるまで 1 ずつ足す (足りなければ同じ順で回す)。p が 0 の行には足さない。
 * 足す順は worst があれば 1 回の損益の低い順 (損の大きい結果から、「最低限の期待値」)、同じなら端数の大きい順
 */
function spread(idx: number[], x: number[], total: number, out: number[], worst?: number[]): void {
  let left = total;
  for (const i of idx) { out[i] = floorCount(x[i]); left -= out[i]; }
  const frac = (i: number): number => x[i] - floorCount(x[i]);
  const order = idx.filter((i) => x[i] > 0).sort((a, b) => (worst ? worst[a] - worst[b] : 0) || frac(b) - frac(a) || x[b] - x[a]);
  for (let t = 0; left > 0 && order.length > 0; t++, left--) out[order[t % order.length]]++;
}

/**
 * n 回のうち結果ごとに何回になるかの整数 (r.outcomes と同じ並び、和は n)。答え・費用・内訳・収支の既定の数はみなこれで数える
 * (A-31、オーナー 12-23「なら切り捨てで小数点。そしたら最低限の期待値出るやん」「個数に小数点入らないって話やなデフォルトで」)。
 *   - 売る物は行ごと (レベル 21・品質 23%・完成品・その他) に 回数 × 率 を切り捨てる。行の中に結果が 2 つ以上あれば端数の大きい方へ
 *   - 残りの回数は売らない結果 (破壊・捨てる外れ) へ、1 回の損益の低い順 (同じなら端数の大きい順) に寄せる (売らない結果が無い道だけ、売る結果へ)
 */
export function outcomeCounts(r: RouteResult, attempts: number): number[] {
  const n = Math.max(0, Math.floor(attempts));
  const os = r.ok ? r.outcomes : [];
  const out = os.map(() => 0);
  const x = os.map((o) => (o.p > 0 ? n * o.p : 0));
  const slots = new Map<SaleSlot, number[]>();
  const unsold: number[] = [];
  // 出品なし (値段不明) の物も出来上がる数は売る物と同じ切り捨て
  os.forEach((o, i) => { const s = o.sale ?? o.unlisted; if (s) slots.set(s, [...(slots.get(s) ?? []), i]); else unsold.push(i); });
  let sold = 0;
  for (const idx of slots.values()) {
    const t = floorCount(idx.reduce((a, i) => a + x[i], 0));
    spread(idx, x, t, out);
    sold += t;
  }
  const rest = n - sold;
  if (unsold.some((i) => x[i] > 0)) spread(unsold, x, rest, out, os.map((o) => o.profit));
  else {
    // 売らない結果が無い道 (前提で外れの値打ちを入れ、壊れる率も 0 の時など): 残りは売る結果へ端数の大きい順に
    const all = os.map((_, i) => i).filter((i) => x[i] > 0);
    const order = all.sort((a, b) => (x[b] - out[b]) - (x[a] - out[a]));
    for (let t = 0, left = rest; left > 0 && order.length > 0; t++, left--) out[order[t % order.length]]++;
  }
  return out;
}

export interface FloorSale {
  /** n 回で売る数 (outcomeCounts の売る結果の和 = 回数 × 1 回の期待の数 を切り捨てた整数) */
  qty: number;
  /** 1 個の売値 (売る物の平均、原石代を引く前)。出品なし (値段不明) は null */
  price: number | null;
  /** 1 個に使う原石の数 (売る物の平均。原石で上げて売る物は 1、そのまま売る物は 0) */
  uncut: number;
  /** 1 個の売値 − 原石代 (売る物の平均) */
  net: number;
}
/** n 回で売る物の数 (売る物の行ごと、outcomeCounts の和)。平均は整数の回数の重み (無ければ率の重み) で、qty × net = 売上 − 原石代 になる */
export function floorSales(r0: RouteResult, attempts: number): Record<SaleSlot, FloorSale> {
  const r = atRun(r0, attempts);
  const k = outcomeCounts(r, attempts);
  const acc: Record<SaleSlot, { q: number; w: number; gross: number; uncut: number; net: number }> = {
    level21: { q: 0, w: 0, gross: 0, uncut: 0, net: 0 }, quality23: { q: 0, w: 0, gross: 0, uncut: 0, net: 0 },
    finished: { q: 0, w: 0, gross: 0, uncut: 0, net: 0 }, other: { q: 0, w: 0, gross: 0, uncut: 0, net: 0 },
  };
  const has = (r.ok ? r.outcomes : []).map((o, i) => ({ o, k: k[i] })).filter((x) => (x.o.sale ?? x.o.unlisted) && x.o.p > 0);
  const slotOf = (o: { sale: SaleSlot | null; unlisted?: SaleSlot }): SaleSlot => (o.sale ?? o.unlisted)!;
  const unlisted = new Set(has.filter((x) => x.o.unlisted).map((x) => x.o.unlisted!));
  for (const { o, k: c } of has) acc[slotOf(o)].q += c;
  for (const { o, k: c } of has) {
    const a = acc[slotOf(o)];
    const w = a.q > 0 ? c : o.p;
    a.w += w; a.gross += w * o.gross; a.uncut += w * o.uncut; a.net += w * o.net;
  }
  const out = {} as Record<SaleSlot, FloorSale>;
  for (const s of Object.keys(acc) as SaleSlot[]) {
    const a = acc[s];
    out[s] = a.w > 0 ? { qty: a.q, price: unlisted.has(s) ? null : a.gross / a.w, uncut: a.uncut / a.w, net: a.net / a.w } : { qty: 0, price: null, uncut: 0, net: 0 };
  }
  return out;
}
/** n 回の収支 = 答えの大きな数字 (A-31) = Σ 結果ごとの整数の回数 × その結果の 1 回の損益。内訳の表の行を足すとこの数 */
export function runProfit(r0: RouteResult, attempts: number): number {
  const r = atRun(r0, attempts);
  if (!r.ok || !Number.isFinite(r.ev)) return Number.NaN;
  const k = outcomeCounts(r, attempts);
  return r.outcomes.reduce((t, o, i) => t + k[i] * o.profit, 0);
}
/** 出品なし (値段不明、A-34) の物が n 回でいくつ出来て、1 個いくらより高く売れれば黒字か */
export interface UnlistedNeed {
  parts: { slot: SaleSlot; qty: number }[];
  qty: number;
  /** 1 個の値段の境目 (高貴) = 値段の分かる物だけの収支の赤字 ÷ 個数。もう黒字なら 0、個数が 0 なら null */
  need: number | null;
}
/** 値段不明の物が出来る道だけ (無ければ null) */
export function unlistedNeed(r0: RouteResult, attempts: number): UnlistedNeed | null {
  const r = atRun(r0, attempts);
  if (!r.ok || !r.outcomes.some((o) => o.unlisted && o.p > 0)) return null;
  const k = outcomeCounts(r, attempts);
  const parts: UnlistedNeed["parts"] = [];
  r.outcomes.forEach((o, i) => {
    if (!o.unlisted) return;
    const x = parts.find((y) => y.slot === o.unlisted);
    if (x) x.qty += k[i];
    else parts.push({ slot: o.unlisted, qty: k[i] });
  });
  const qty = parts.reduce((t, x) => t + x.qty, 0);
  return { parts, qty, need: qty > 0 ? Math.max(0, -runProfit(r, attempts) / qty) : null };
}
/** n 回の費用 = Σ 結果ごとの整数の回数 × その結果の 1 回の費用 (売上 − 損益)。収支の費用合計と同じ数 */
export function runCost(r0: RouteResult, attempts: number): number {
  const r = atRun(r0, attempts);
  if (!r.ok) return Number.NaN;
  const k = outcomeCounts(r, attempts);
  return r.outcomes.reduce((t, o, i) => t + k[i] * (o.gross - o.profit), 0);
}
/** n 回で使う結晶と原石の数 (整数の回数で数える。買って賭ける道の結晶は 1 回に 1 本 = n)。収支・素材の表の既定 */
export function runMaterialCounts(r: RouteResult, attempts: number): { crystals: number; uncut20: number } {
  return runMaterialCountsRaw(atRun(r, attempts), attempts);
}
/** 上の数を、渡した道のまま数える (値を選ぶ個数を決める model-pay.ts が、1 個の値の道で読む) */
export function runMaterialCountsRaw(r: RouteResult, attempts: number): { crystals: number; uncut20: number } {
  const n = Math.max(0, Math.floor(attempts));
  if (!r.ok) return { crystals: 0, uncut20: 0 };
  const k = outcomeCounts(r, n);
  const inLines = r.outcomes.reduce((t, o) => t + o.p * o.crystal, 0);
  const upfrontCrystals = Math.max(0, (r.expectedCrystals ?? inLines) - inLines); // 確定費用に入っている結晶 (買って賭ける道)
  return {
    crystals: r.outcomes.reduce((t, o, i) => t + k[i] * o.crystal, 0) + Math.round(n * upfrontCrystals),
    uncut20: r.outcomes.reduce((t, o, i) => t + k[i] * o.uncut, 0),
  };
}
/** n 回で出来上がる完成品の数 (売らない完成品も数える、outcomeCounts の和)。答えの下の「完成品 3 個 (切り捨て)」 */
export function finishedFloor(r0: RouteResult, attempts: number): number {
  const r = atRun(r0, attempts);
  if (!r.ok) return 0;
  const k = outcomeCounts(r, attempts);
  return r.outcomes.reduce((t, o, i) => t + ((o.made ?? o.sale) === "finished" ? k[i] : 0), 0);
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
/**
 * その量で回す回数。予算は n 回の費用 (runCost = 原石を売る数の切り捨てで数えた本当の費用) が予算に収まる一番大きい整数 n
 * (オーナー 12-23「期待値にはマックス回せる回数での期待値」)。1 回分に届かなければ null (予算不足)。
 * 予算 ÷ 1 回の期待費用 の切り捨てから上下に 1 ずつ動かして探す (runCost は期待費用 × n から原石の端数ぶんしかずれない)
 */
export function runsOf(r: RouteResult, amount: RunAmount): number | null {
  if ("attempts" in amount) return Math.max(1, Math.round(amount.attempts));
  const b = amount.budget;
  if (!r.ok || !(r.expectedCost > 0) || !(b > 0)) return null;
  const fits = (n: number): boolean => runCost(r, n) <= b + 1e-9;
  let n = Math.max(1, Math.floor(b / r.expectedCost + 1e-9));
  // n 回の道 (A-33 12-27): 個数が多いと安い通貨で買い切れず値が上がるので、その回数の道の 1 回の費用で割り直してから探す (輪にしない)
  if (r.at) n = Math.max(1, Math.floor(b / Math.max(r.expectedCost, r.at(n).expectedCost) + 1e-9));
  const cap = n * 2 + 64;
  while (n < cap && fits(n + 1)) n++;
  while (n >= 1 && !fits(n)) n--;
  return n >= 1 ? n : null;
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
  /** 回す回数 (予算の時は runsOf = n 回の費用が予算に収まる一番大きい回数、回数の時はその回数) */
  attempts: number;
  /** n 回の費用 (原石は売る数を切り捨てた数 = runCost、収支の費用合計と同じ)。予算の時は予算以下 */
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
export function budgetRisk(r0: RouteResult, amount: number | RunAmount, trials = 10000): BudgetRisk | null {
  if (!r0.ok || !(r0.expectedCost > 0)) return null;
  // 比べる量 (RunAmount) なら runsOf の回数 (予算は n 回の費用が予算に収まる一番大きい回数、12-23)。
  // 数だけ渡すのは前の形 (回数 × 1 回の期待費用 を渡して回数を戻す呼び方の互換): 1 回の期待費用で割って切り捨て
  const n =
    typeof amount === "number"
      ? amount > 0
        ? Math.max(1, Math.floor(amount / r0.expectedCost + 1e-9))
        : null
      : runsOf(r0, amount);
  if (n == null) return null;
  const r = atRun(r0, n); // n 回の道 (素材の値は n 回の個数で選ぶ、A-33 12-27)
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
