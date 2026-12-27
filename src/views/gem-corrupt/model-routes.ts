/**
 * model-routes.ts — 6 つの経路の組み立て (自作 / 賭けない自作 / レベル +1 は売り 23% は結晶の自作 / 21 を買う / 23% を買う / 完成品を買う)
 *
 * 2026-09-21 に model.ts (601 行) から切り出した。中身は変えていない。
 * 外から使う時は今まで通り `./model` から読む (model.ts がまとめて出している)。
 */
import {
  type CorruptParams,
  type MaterialPrices,
  type OutcomeLine,
  type RouteId,
  type RouteResult,
  type SaleSlot,
  type SalePrices,
  type SocketPlan,
  type StageProbs,
  type Unlisted,
} from "./model-types";
import { clamp01, crystalHitLevel, crystalHitQuality, normalizedVaal } from "./model-probs";
// 文言は日英 (Web の英語版、2026-10-16)。アプリは常に日本語なので今まで通り
import { tr } from "../../i18n/lang";

/** 材料の値段が無い時の札 (3 か所で同じ字を使う) */
const crystalMissingLabel = (): string => tr("コラプトの結晶", "Crystallised Corruption");

/** 道の名前 (経路の結果の label と同じ字、英語の画面は英語)。Web の履歴・お気に入りの札も使う (A-36) */
export function routeLabel(id: RouteId): string {
  switch (id) {
    // 12-22 オーナー「自作して完成品を売る と 自作して品質23％orレベル+1を売る にそれぞれ変えてくれ」
    case "craft": return tr("自作して完成品を売る", "Self-craft and sell finished gems");
    case "craftPlain": return tr("自作して品質 23% かレベル +1 を売る", "Self-craft and sell 23% quality or level +1");
    // 12-27 オーナー「期待値的に品質23％がプラ１の値段よりやすいならさ、コラプトかけする道のが絶対期待値収支高い」→「たてて」
    case "craftMix": return tr("自作して、レベル +1 は売り、品質 23% は結晶", "Self-craft, sell level +1, Crystallised Corruption on 23% quality");
    case "buy21": return tr("レベル 21 を買って結晶", "Buy level 21 + Crystallised Corruption");
    case "buy23": return tr("品質 23% を買って結晶", "Buy 23% quality + Crystallised Corruption");
    case "buyFinished": return tr("完成品を買う (基準)", "Buy finished (baseline)");
  }
}

/** 売らない結果 (破壊など) */
function lostLine(label: string, p: number, crystal = 0): OutcomeLine {
  return { label, p, net: 0, gross: 0, sale: null, uncut: 0, crystal, profit: 0 };
}
/** 原石でレベル 20 にしてから売る結果。原石代の方が高ければ売らない (原石も使わない) */
function leveledSaleLine(label: string, p: number, price: number, sale: SaleSlot, uncut: number, crystal = 0): OutcomeLine {
  // made / worth は売らない時も付ける (出来上がった物の数と値打ち。総当たり G・H)
  return price > uncut
    ? { label, p, net: price - uncut, gross: price, sale, uncut: 1, crystal, profit: 0, made: sale, worth: price }
    : { ...lostLine(label, p, crystal), made: sale, worth: price };
}
/**
 * トレードに出品が無い物が出来上がる結果 (A-34)。売れない物として扱う: 売上 0・売るための原石も使わない (壊れた物・捨てる外れと同じ)。
 * そこまでに使った結晶は残す。印 (unlisted) は訳の字「N 個できるが、トレードに出品が無いので売れない」のためだけ。
 * オーナー 12-27「取引なしのものは実質価値無しとして売らない方向で」「うらないというか売れないとして扱おうか」(12-25 の値段不明の扱いを置き換え)
 */
function unlistedLine(label: string, p: number, slot: SaleSlot, crystal = 0): OutcomeLine {
  return { ...lostLine(label, p, crystal), made: slot, unlisted: slot };
}
/** そのまま売る結果 (原石なし) */
function saleLine(label: string, p: number, price: number, sale: SaleSlot): OutcomeLine {
  return price > 0 ? { label, p, net: price, gross: price, sale, uncut: 0, crystal: 0, profit: 0, made: sale, worth: price } : { ...lostLine(label, p), made: sale, worth: price };
}

/**
 * 内訳から期待費用 / 期待収支 / 完成率 / 実質コスト / 結果ごとの 1 回の損益を出す。
 * 結晶は確定費用に入っている物 (買って賭ける経路) と、結果の途中で払う物 (OutcomeLine.crystal、自作) を分ける。
 */
function finish(
  base: RouteResult,
  upfront: number,
  crystalPrice: number,
  uncutPrice: number,
  outcomes: OutcomeLine[],
  extra: Partial<RouteResult>,
): RouteResult {
  let revenue = 0;
  let salvage = 0;
  let pFinished = 0;
  let expectedUncut = 0;
  let expectedCrystals = 0;
  for (const o of outcomes) {
    revenue += o.p * o.gross;
    expectedUncut += o.p * o.uncut;
    expectedCrystals += o.p * o.crystal;
    // 完成の率は「出来上がる」完成品 (原石代より安くて売らない物も入れる)。内訳の「完成品 約 n 回」と同じ数 (12-22 総当たり H)
    if ((o.made ?? o.sale) === "finished") pFinished += o.p;
    else salvage += o.p * o.gross;
  }
  const expectedCost = upfront + expectedCrystals * crystalPrice + expectedUncut * uncutPrice;
  return {
    ...base,
    ok: true,
    upfront,
    ev: revenue - expectedCost,
    pFinished,
    costPerFinished: pFinished > 0 ? (expectedCost - salvage) / pFinished : null,
    expectedCost,
    expectedCrystals,
    expectedUncut,
    outcomes: outcomes.map((o) => ({ ...o, profit: o.gross - upfront - o.crystal * crystalPrice - o.uncut * uncutPrice })),
    ...extra,
  };
}

/**
 * 自作経路。`plain` = false は「自作して完成品を売る」: ヴァールでレベル +1 か品質 23% が出たら**必ず**結晶で賭ける
 * (12-22 オーナー。前は「止めて売る / 賭ける」の良い方を採っていたので、賭けない時は plain と同じ数になり道の違いが見えなかった)。
 * `plain` = true は「自作して品質 23% かレベル +1 を売る」: 賭けずにそのまま売る。
 * `plain` = "mix" は「自作して、レベル +1 は売り、品質 23% は結晶」: レベル +1 はそのまま売り、品質 23% だけ必ず結晶で賭ける (12-27、A-31)。
 * 原石代は「売る物」にだけ掛かる (壊れた物・売らない物には掛からない)。
 */
function craftRoute(m: MaterialPrices, s: SalePrices, p: CorruptParams, plain: boolean | "mix" = false, sockets: SocketPlan = 5, no: Unlisted = {}): RouteResult {
  // 2 ソケットで売る時は宝飾職人のオーブ (完全) を使わない (A-31s。原石のジェムは最初から 2 ソケットという推定)
  const usesJeweller = sockets !== 2;
  const missing: string[] = [];
  if (m.baseGem == null) missing.push(tr("低レベルジェム", "Low-level gem"));
  if (m.gcp == null) missing.push(tr("宝石細工師のプリズム", "Gemcutter's Prism"));
  if (usesJeweller && m.perfectJeweller == null) missing.push(tr("宝飾職人のオーブ (完全)", "Perfect Jeweller's Orb"));
  if (m.vaal == null) missing.push(tr("ヴァールオーブ", "Vaal Orb"));
  if (m.uncut20 == null) missing.push(tr("原石 (レベル 20)", "Uncut Gem (Level 20)"));
  if (s.level21 == null && !no.level21) missing.push(tr("売値: レベル 21", "Sell price: Level 21"));
  if (s.quality23 == null && !no.quality23) missing.push(tr("売値: 品質 23%", "Sell price: 23% quality"));
  if (s.finished == null && !no.finished) missing.push(tr("売値: 完成品", "Sell price: finished"));
  if (plain !== true && m.crystal == null) missing.push(crystalMissingLabel());
  const id: RouteId = plain === "mix" ? "craftMix" : plain ? "craftPlain" : "craft";
  const base: RouteResult = {
    id,
    label: routeLabel(id),
    ok: false,
    upfront: 0,
    ev: 0,
    pFinished: 0,
    costPerFinished: null,
    expectedCost: 0,
    outcomes: [],
    missing,
  };
  if (missing.length > 0) return base;
  const baseGem = m.baseGem!;
  const gcp = m.gcp!;
  const pj = usesJeweller ? m.perfectJeweller! : 0;
  const vaal = m.vaal!;
  const uncut = m.uncut20!;
  // 出品なし (売れない) は 0 で持ち、出来上がる行だけ unlistedLine にする
  const s21 = no.level21 ? 0 : s.level21!;
  const s23 = no.quality23 ? 0 : s.quality23!;
  const sF = no.finished ? 0 : s.finished!;
  /** 売る物が出来上がる結果 (出品なしなら売れない行) */
  const sellLine = (label: string, prob: number, slot: "level21" | "quality23" | "finished", price: number, crystals = 0): OutcomeLine =>
    no[slot] ? unlistedLine(label, prob, slot, crystals) : leveledSaleLine(label, prob, price, slot, uncut, crystals);
  const crystal = m.crystal;
  const lf = clamp01(p.leftoverFraction);
  const v = normalizedVaal(p);
  const steps = Math.max(2, Math.round(p.qualitySteps));
  const survive = 1 - clamp01(p.crystalDestroy);

  const upfront = baseGem + 4 * gcp + pj + vaal;

  // レベル +1 / 品質 23% が出た後: 完成品を売る道は必ず結晶で賭ける、売る道は賭けずにそのまま売る (12-22 オーナー)
  const hitQ = crystalHitQuality(p);
  const hitL = crystalHitLevel(p);
  const gambleAfterLevel = plain === false;
  const gambleAfterQuality = plain !== true; // "mix" は品質 23% だけ賭ける

  const pLevelUp = v.level / 2;
  const pQualityTop = v.quality / steps;
  const pJunk = 1 - pLevelUp - pQualityTop;

  const outcomes: OutcomeLine[] = [];
  if (gambleAfterLevel) {
    outcomes.push(sellLine(tr("レベル +1 → 結晶で品質 23% 当たり (完成品)", "Level +1 → Crystallised Corruption hits 23% quality (finished)"), pLevelUp * hitQ, "finished", sF, 1));
    outcomes.push(leveledSaleLine(tr("レベル +1 → 結晶で外れ (レベル 21 のまま、品質は崩れる)", "Level +1 → Crystallised Corruption misses (stays level 21, quality changes)"), pLevelUp * (survive - hitQ), lf * s21, "other", uncut, 1));
    outcomes.push(lostLine(tr("レベル +1 → 結晶で破壊", "Level +1 → destroyed by Crystallised Corruption"), pLevelUp * (1 - survive), 1));
  } else {
    outcomes.push(sellLine(tr("レベル +1 → そのまま売る", "Level +1 → sell as is"), pLevelUp, "level21", s21));
  }
  if (gambleAfterQuality) {
    outcomes.push(sellLine(tr("品質 23% → 結晶でレベル +1 当たり (完成品)", "23% quality → Crystallised Corruption hits level +1 (finished)"), pQualityTop * hitL, "finished", sF, 1));
    outcomes.push(leveledSaleLine(tr("品質 23% → 結晶で外れ (レベル −1)", "23% quality → Crystallised Corruption misses (level −1)"), pQualityTop * (survive - hitL), lf * s23, "other", uncut, 1));
    outcomes.push(lostLine(tr("品質 23% → 結晶で破壊", "23% quality → destroyed by Crystallised Corruption"), pQualityTop * (1 - survive), 1));
  } else {
    outcomes.push(sellLine(tr("品質 23% → そのまま売る", "23% quality → sell as is"), pQualityTop, "quality23", s23));
  }
  outcomes.push(leveledSaleLine(tr("外れ (変化なし / レベル −1 / 品質 22% 以下 / ソケット増減)", "Miss (no change / level −1 / quality 22% or less / socket change)"), pJunk, lf * baseGem, "other", uncut));

  const stage: StageProbs = {
    pLevel21: pLevelUp,
    pQuality23: pQualityTop,
    pJunk,
    gambleLevel21: !!gambleAfterLevel,
    hitFromLevel21: hitQ,
    gambleQuality23: !!gambleAfterQuality,
    hitFromQuality23: hitL,
    survive,
    // 原石は売る物にだけ (原石代より安い物は売らない = 期待値の leveledSaleLine と同じ線、12-22 総当たり H)
    // 出品なし (売れない) の物には原石を使わない (A-34 12-27)
    uncutForFinished: !no.finished && sF > uncut,
    uncutForLevel21: !no.level21 && s21 > uncut,
    uncutForQuality23: !no.quality23 && s23 > uncut,
    // 外れを売る時の原石 (期待値の leveledSaleLine と同じ線 = 外れの値が原石代より高い時だけ)
    uncutForMiss21: lf * s21 > uncut,
    uncutForMiss23: lf * s23 > uncut,
    uncutForJunk: lf * baseGem > uncut,
  };
  return finish(base, upfront, crystal ?? 0, uncut, outcomes, { gambleAfterLevel, gambleAfterQuality, stage });
}

/**
 * 買う経路の仕入れ値。`buy` を渡さなければ今まで通り売値と同じ値で買う (ジェムコラプトの賭けの画面)。
 * 渡した時は**その値だけ**を使い、無い (null / 0 以下) なら経路を計算しない (2026-09-26 監査:
 * 自動ジェム監視が「売れない = 0」の売値をそのまま仕入れ値にして、21 / 23% を 0 で買う偽の黒字を出していた)
 */
function buyPriceOf(key: keyof SalePrices, s: SalePrices, buy?: SalePrices): number | null {
  const v = buy ? buy[key] : s[key];
  return v != null && v > 0 ? v : null;
}

/** 買う物がトレードに無い道 (出品なし、A-34)。候補から外す */
function unbuyable(id: RouteId, what: string): RouteResult {
  return {
    id, label: routeLabel(id), ok: false, unlisted: true, upfront: 0, ev: 0, pFinished: 0, costPerFinished: null, expectedCost: 0, outcomes: [],
    missing: [what],
  };
}

/** レベル 21 を買って結晶で品質を賭ける (買った物は既に 21 なので原石代は不要) */
function buy21Route(m: MaterialPrices, s: SalePrices, p: CorruptParams, buy?: SalePrices, no: Unlisted = {}): RouteResult {
  if (no.level21) return unbuyable("buy21", tr("レベル 21", "Level 21"));
  const missing: string[] = [];
  const cost21 = buyPriceOf("level21", s, buy);
  if (s.level21 == null) missing.push(tr("売値: レベル 21", "Sell price: Level 21"));
  if (cost21 == null) missing.push(tr("買値: レベル 21", "Buy price: Level 21"));
  if (s.finished == null && !no.finished) missing.push(tr("売値: 完成品", "Sell price: finished"));
  if (m.crystal == null) missing.push(crystalMissingLabel());
  const base: RouteResult = { id: "buy21", label: routeLabel("buy21"), ok: false, upfront: 0, ev: 0, pFinished: 0, costPerFinished: null, expectedCost: 0, outcomes: [], missing };
  if (missing.length > 0) return base;
  const s21 = s.level21!;
  const lf = clamp01(p.leftoverFraction);
  const survive = 1 - clamp01(p.crystalDestroy);
  const hit = crystalHitQuality(p);
  const outcomes: OutcomeLine[] = [
    no.finished
      ? unlistedLine(tr("品質 23% 当たり (完成品)", "Hits 23% quality (finished)"), hit, "finished")
      : saleLine(tr("品質 23% 当たり (完成品)", "Hits 23% quality (finished)"), hit, s.finished!, "finished"),
    saleLine(tr("外れ (レベル 21 のまま、品質は崩れる)", "Miss (stays level 21, quality changes)"), survive - hit, lf * s21, "other"),
    lostLine(tr("破壊", "Destroyed"), 1 - survive),
  ];
  const stage: StageProbs = {
    pLevel21: 1, pQuality23: 0, pJunk: 0,
    gambleLevel21: true, hitFromLevel21: hit,
    gambleQuality23: false, hitFromQuality23: 0,
    survive, uncutForFinished: false, uncutForLevel21: false, uncutForQuality23: false,
  };
  return finish(base, cost21! + m.crystal!, 0, 0, outcomes, { expectedCrystals: 1, stage });
}

/**
 * 品質 23% を買って結晶でレベルを賭ける。
 * 買う 23% はレベル不問なので、生き残った物 (当たり / 外れ) は結晶の後に原石でレベル 20 に上げてから売る
 * (2026-09-15 オーナー確認: 原石は結晶の後、残った物にだけ使う)。
 */
function buy23Route(m: MaterialPrices, s: SalePrices, p: CorruptParams, buy?: SalePrices, no: Unlisted = {}): RouteResult {
  if (no.quality23) return unbuyable("buy23", tr("品質 23%", "23% quality"));
  const missing: string[] = [];
  const cost23 = buyPriceOf("quality23", s, buy);
  if (s.quality23 == null) missing.push(tr("売値: 品質 23%", "Sell price: 23% quality"));
  if (cost23 == null) missing.push(tr("買値: 品質 23%", "Buy price: 23% quality"));
  if (s.finished == null && !no.finished) missing.push(tr("売値: 完成品", "Sell price: finished"));
  if (m.crystal == null) missing.push(crystalMissingLabel());
  if (m.uncut20 == null) missing.push(tr("原石 (レベル 20)", "Uncut Gem (Level 20)"));
  const base: RouteResult = { id: "buy23", label: routeLabel("buy23"), ok: false, upfront: 0, ev: 0, pFinished: 0, costPerFinished: null, expectedCost: 0, outcomes: [], missing };
  if (missing.length > 0) return base;
  const s23 = s.quality23!;
  const uncut = m.uncut20!;
  const lf = clamp01(p.leftoverFraction);
  const survive = 1 - clamp01(p.crystalDestroy);
  const hit = crystalHitLevel(p);
  const outcomes: OutcomeLine[] = [
    no.finished
      ? unlistedLine(tr("レベル +1 当たり (完成品)", "Hits level +1 (finished)"), hit, "finished")
      : leveledSaleLine(tr("レベル +1 当たり (完成品)", "Hits level +1 (finished)"), hit, s.finished!, "finished", uncut),
    leveledSaleLine(tr("外れ (レベル −1)", "Miss (level −1)"), survive - hit, lf * s23, "other", uncut),
    lostLine(tr("破壊", "Destroyed"), 1 - survive),
  ];
  const stage: StageProbs = {
    pLevel21: 0, pQuality23: 1, pJunk: 0,
    gambleLevel21: false, hitFromLevel21: 0,
    gambleQuality23: true, hitFromQuality23: hit,
    survive, uncutForFinished: !no.finished && s.finished! > uncut, uncutForLevel21: false, uncutForQuality23: false,
    uncutForMiss23: lf * s23 > uncut, // 外れも原石代より高く売れる時は原石でレベル 20 にして売る (期待値と同じ)
  };
  return finish(base, cost23! + m.crystal!, 0, uncut, outcomes, { expectedCrystals: 1, stage });
}

function buyFinishedRoute(s: SalePrices, no: Unlisted = {}): RouteResult {
  if (no.finished) return unbuyable("buyFinished", tr("完成品", "Finished gem"));
  const missing = s.finished == null ? [tr("売値: 完成品", "Sell price: finished")] : [];
  const base: RouteResult = { id: "buyFinished", label: routeLabel("buyFinished"), ok: false, upfront: 0, ev: 0, pFinished: 1, costPerFinished: null, expectedCost: 0, outcomes: [], missing };
  if (missing.length > 0) return base;
  const stage: StageProbs = {
    pLevel21: 0, pQuality23: 0, pJunk: 0,
    gambleLevel21: false, hitFromLevel21: 0,
    gambleQuality23: false, hitFromQuality23: 0,
    survive: 1, uncutForFinished: false, uncutForLevel21: false, uncutForQuality23: false,
  };
  // 完成品を買う経路は「1 回 = 完成品 1 個」。段の確率では表せないので個数だけ後で足す
  return finish(base, s.finished!, 0, 0, [saleLine(tr("完成品", "Finished"), 1, s.finished!, "finished")], { expectedCrystals: 0, stage });
}

/**
 * @param buy 買う経路の仕入れ値 (省略時は売値と同じ)。自動ジェム監視は「今の最安値」を渡す
 *            (売値は実売の中央値、売れていなければ 0。仕入れ値とは別物)
 * @param sockets 売るソケット (A-31s、既定 5 = 今まで通り。自動ジェム監視は渡さない = 5)
 * @param no 出品なしの印 (A-34)。その物を買う道は外し、作って売る道では売れない物にする (売上 0・原石も使わない)
 */
export function evaluateRoutes(m: MaterialPrices, s: SalePrices, p: CorruptParams, buy?: SalePrices, sockets: SocketPlan = 5, no: Unlisted = {}): RouteResult[] {
  return [craftRoute(m, s, p, false, sockets, no), craftRoute(m, s, p, true, sockets, no), craftRoute(m, s, p, "mix", sockets, no), buy21Route(m, s, p, buy, no), buy23Route(m, s, p, buy, no), buyFinishedRoute(s, no)];
}

/**
 * 1 回あたりの「売れた物」の期待数と、その行の平均の売値 (原石代を引く前)。
 * 収支で回数を入れた時に売れた数を期待値で埋める (2026-09-15 オーナー指示)。
 * 外れの生存品 (other) は相場が無いので、平均の売値 (前提の割合 × 元の値段) も使う。
 */
