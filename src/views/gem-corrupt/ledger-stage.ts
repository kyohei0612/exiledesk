/**
 * ledger-stage.ts — 収支の使った数・売れた数の既定 (期待値) を、相場が揃っていなくても出す (A-35、2026-12-21 オーナー 足し 14
 * 「ここは期待値でデフォで入力しといてくれ」、ブラック 272 経由)。
 *
 * 経路の計算 (model-routes) は値段が 1 つでも欠けると段の確率 (stage) を持たないので、収支の数が 0 のまま出ていた。
 * 数は確率だけで決まるので、欠けた時はここで前提 (CorruptParams) から段を作る。賭けるかどうかは値段で決まるので、
 * 値段が無い間は経路の名前どおり (自作 = 当たったら結晶で賭ける、自作で賭けない = 賭けない、レベル +1 は売り 23% は結晶 = 23% だけ賭ける) とする。
 * 完成品を買う経路は「1 回 = 完成品 1 個」(段の確率で表せないので、ここで足す)。
 */
import { atRun, clamp01, crystalHitLevel, crystalHitQuality, expectedCounts, normalizedVaal, runMaterialCounts, type CorruptParams, type RouteId, type RouteResult, type StageProbs } from "./model";

type Counts = ReturnType<typeof expectedCounts>;

/** 値段に依らない段の確率 */
function stageOf(id: RouteId, p: CorruptParams, r: RouteResult | undefined): StageProbs {
  const survive = 1 - clamp01(p.crystalDestroy);
  const none = { pLevel21: 0, pQuality23: 0, pJunk: 0, gambleLevel21: false, hitFromLevel21: 0, gambleQuality23: false, hitFromQuality23: 0, survive, uncutForFinished: false, uncutForLevel21: false, uncutForQuality23: false };
  switch (id) {
    case "craft":
    case "craftPlain":
    case "craftMix": {
      const v = normalizedVaal(p);
      const pLevel21 = v.level / 2;
      const pQuality23 = v.quality / Math.max(2, Math.round(p.qualitySteps));
      const gamble = id === "craft";
      const gambleQ = id !== "craftPlain"; // craftMix は品質 23% だけ賭ける (12-27)
      return {
        ...none, pLevel21, pQuality23, pJunk: 1 - pLevel21 - pQuality23,
        gambleLevel21: r?.gambleAfterLevel ?? gamble, hitFromLevel21: crystalHitQuality(p),
        gambleQuality23: r?.gambleAfterQuality ?? gambleQ, hitFromQuality23: crystalHitLevel(p),
        uncutForFinished: true, uncutForLevel21: true, uncutForQuality23: true,
      };
    }
    case "buy21":
      return { ...none, pLevel21: 1, gambleLevel21: true, hitFromLevel21: crystalHitQuality(p) };
    case "buy23":
      return { ...none, pQuality23: 1, gambleQuality23: true, hitFromQuality23: crystalHitLevel(p), uncutForFinished: true };
    default:
      return { ...none, survive: 1 };
  }
}

/**
 * N 回やった時の個数の既定 (期待値そのまま)。経路が計算できていればその段、無ければ前提から作った段。
 * 経路が計算できている時の結晶と原石は、結果ごとの整数の回数 (outcomeCounts) で数える (答えの runProfit・runCost と同じ数、A-31 12-23。
 * オーナー「個数に小数点入らないって話やなデフォルトで」)
 */
export function ledgerCounts(id: RouteId, route0: RouteResult | undefined, p: CorruptParams, attempts: number): Counts {
  const route = route0 ? atRun(route0, attempts) : undefined; // n 回の道 (素材の値が n で替わり賭けるかが変わっても答えと同じ数、A-33 12-27)
  const stage = route?.ok && route.stage ? route.stage : stageOf(id, p, route);
  const c = expectedCounts({ ...(route ?? ({ id } as RouteResult)), ok: true, stage }, attempts, { exact: true });
  const whole = route?.ok ? runMaterialCounts(route, attempts) : { crystals: c.crystals, uncut20: c.uncut20 };
  return id === "buyFinished" ? { ...c, ...whole, finished: Math.max(0, Math.floor(attempts)) } : { ...c, ...whole };
}
