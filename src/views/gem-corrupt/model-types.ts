/**
 * model-types.ts — ジェムコラプトの型と前提の確率 (CorruptParams / 素材と売値 / 経路の結果)
 *
 * 2026-09-21 に model.ts (601 行) から切り出した。中身は変えていない。
 * 外から使う時は今まで通り `./model` から読む (model.ts がまとめて出している)。
 */

export interface CorruptParams {
  /** ヴァールオーブの 4 系統の重み (合計で正規化する) */
  vaalNone: number;
  vaalLevel: number;
  vaalQuality: number;
  vaalSockets: number;
  /**
   * 品質が動いた時に 23% になる割合 (0〜1、既定 0.4)。品質系統に当たった時のうち 23% になる分。
   * 既定は実物 (オーナー 12-28「60回ヴァールうって７－１０個くらい」= ヴァール 1 回で約 10%) に合わせた数。
   * 見立て (推測): 20% から −10〜+10 のどれか (0 は無し = 20 通り)、23% を超えた分は 23% で止まる → +3〜+10 の 8/20 = 40% (A-32)。
   * 前は `qualityRolls` (1〜23% の 23 通りの引き直し、23% = 1/92、12-27) と `qualitySteps` (−3〜+3 の 7 段)。
   * どちらも意味が違うので読まず、新しい既定へ戻す (12-28)
   */
  quality23Share: number;
  /** コラプトの結晶で破壊される確率 */
  crystalDestroy: number;
  /** 当たりを外した生存品 (レベル −1、ソケット増減、品質 22% 以下 等) を「元の値段の何割」で見るか */
  leftoverFraction: number;
}

export const DEFAULT_PARAMS: CorruptParams = {
  vaalNone: 1,
  vaalLevel: 1,
  vaalQuality: 1,
  vaalSockets: 1,
  quality23Share: 0.4,
  crystalDestroy: 0.5,
  // 外れ (レベル −1・品質 22% 以下などの生存品) は捨てる前提 = 売らず原石も使わない (オーナー 12-23「ハズレは捨てる前提で計算してくれまず」。前は 0.5)
  leftoverFraction: 0,
};

/** 素材の単価 (高貴)。null は相場不明 (その経路は計算不可) */
export interface MaterialPrices {
  /** 低レベルのジェム本体 (自作の出発点) */
  baseGem: number | null;
  gcp: number | null;
  perfectJeweller: number | null;
  vaal: number | null;
  crystal: number | null;
  /** 原石 (レベル 20)。スキルジェムかスピリットジェムかで別物 */
  uncut20: number | null;
}

/** 売値 (高貴)。null は未入力 */
export interface SalePrices {
  /** レベル 21 · 品質 20% · コラプト済 */
  level21: number | null;
  /** 品質 23% · コラプト済 (レベル不問) */
  quality23: number | null;
  /** レベル 21 · 品質 23% (完成品) */
  finished: number | null;
}

/**
 * 道 (A-31)。craftPlain = 自作して賭けない (レベル 21 と品質 23% をそのまま売る、オーナー 2026-09-20)。
 * craftMix = 自作して、レベル +1 は売り、品質 23% は結晶 (12-27)。buy23 = 品質 23% を買って結晶。buyFinished = 比べる基準。
 */
export type RouteId = "craftPlain" | "craftMix" | "buy23" | "buyFinished";
export const ROUTE_IDS: readonly RouteId[] = ["craftPlain", "craftMix", "buy23", "buyFinished"];
/**
 * 消した道 (12-27 オーナー「レべ１に結晶天秤ではずしてよさそうだねそのルート消してくれ」)。レベル +1 に結晶を打つ道
 * (craft = 自作して完成品を売る、buy21 = レベル 21 を買って結晶) は、12-27 に外した (その時の前提の 1〜23% の引き直しで当たりが 1/46 ≈ 2.2%。12-28 にその前提は間違いと分かり
 * 品質が動いた時に 23% = 40% にしたが、オーナーの決めで道は消したまま = A-31)。
 * 計算には使わない。残した履歴の道の名前を読むためだけに id を持つ
 */
export type RetiredRouteId = "craft" | "buy21";
export const isRouteId = (v: unknown): v is RouteId => typeof v === "string" && (ROUTE_IDS as readonly string[]).includes(v);

/**
 * 売るソケット (A-31s、12-24)。5 = 自作で宝飾職人のオーブ (完全) を 1 回 1 個使う (既定、今まで通り)。
 * 2 = 原石から作ったジェムは最初から 2 ソケット (実物、オーナー 12-28「2 個」) なので宝飾職人を使わない。売値・トレードの条件はそのソケット以上
 */
export type SocketPlan = 5 | 2;

/** 収支の「売れた物」の行 (売値の 3 状態 + 外れの生存品) */
export type SaleSlot = "level21" | "quality23" | "finished" | "other";

export interface OutcomeLine {
  label: string;
  /** この結果になる確率 (0..1) */
  p: number;
  /** この結果の純額 (高貴) = 売値 − この結果で使う原石代 */
  net: number;
  /** 売る時の 1 個の値段 (原石代を引く前)。売らない結果は 0 */
  gross: number;
  /** 収支の「売れた物」のどの行に入るか。null は売らない (破壊 / 原石代の方が高い) */
  sale: SaleSlot | null;
  /** この結果で使う原石 (レベル 20) の数 */
  uncut: number;
  /** この結果の途中で使うコラプトの結晶の数 (確定費用に入っている物は除く。自作で片方当たって賭けた時だけ 1) */
  crystal: number;
  /** この結果になった 1 回の損益 = 売値 − 確定費用 − 結晶 − 原石。finish() で埋める */
  profit: number;
  /**
   * 出来上がる物 (売るかどうかに関わらず)。原石代の方が高くて売らない完成品も "finished" (12-22 総当たり H: 完成品の見込みが
   * 売る物しか数えず、内訳の「完成品 約 2.5 回」と食い違っていた)。破壊は無し
   */
  made?: SaleSlot;
  /** 出来上がった物の 1 個の値打ち (売らない時も、売るならこの値。収支の「その他」の既定の売値に使う、総当たり G) */
  worth?: number;
  /**
   * トレードに出品が無い物が出来上がる結果 (A-34 の「出品なし」)。売れない物として売らない結果と同じに数える (売上 0・原石も使わない)。
   * 印は訳の字「N 個できるが、トレードに出品が無いので売れない」のためだけ (オーナー 12-27「売れないとして扱おうか」、12-25 の値段不明を置き換え)
   */
  unlisted?: SaleSlot;
}

/** 出品なしの印 (A-34)。レベル 21・品質 23%・完成品のうち、トレードに 1 件も無い物 */
export type Unlisted = Partial<Record<keyof SalePrices, boolean>>;

export interface RouteResult {
  id: RouteId;
  label: string;
  /** 計算できたか (相場が足りないと false) */
  ok: boolean;
  /** 1 回の試行にかかる確定費用 (高貴) */
  upfront: number;
  /** 1 回の試行の期待純益 = 期待売上 − 期待費用 */
  ev: number;
  /** 完成品 (21 · 23%) になる確率 */
  pFinished: number;
  /** 完成品 1 個を得るための実質コスト = (期待費用 − 完成品以外の期待売上) / pFinished。完成品を買う経路は完成品の価格 */
  costPerFinished: number | null;
  /** 1 回の試行の期待費用 (確定費用 + 結晶と原石の期待費用)。期待売上 = ev + expectedCost */
  expectedCost: number;
  /** 1 回の試行で使うコラプトの結晶の期待本数 (自作は当たった時だけ、買って賭ける経路は 1) */
  expectedCrystals?: number;
  /** 1 回の試行で使う原石 (レベル 20) の期待本数 (売る物にだけ掛かる) */
  expectedUncut?: number;
  /** 内訳 */
  outcomes: OutcomeLine[];
  /** 自作経路で品質 23% が出たら結晶で賭けるか (craftMix だけ true) */
  gambleAfterQuality?: boolean;
  /**
   * 「N 回やったら何個できるか」を段ごとに数えるための確率 (2026-09-20)。
   *
   * オーナー指示:「完成品 = 期待値 23% ジェムの個数 = コラプト結晶 23% 個数 → 期待値完成品
   * → できた個数分 20 ジェム追加。プラ 21 はそのまま期待値通りできた個数を 20 ジェム追加。
   * 最終完成品の期待値の個数と 21 ジェムの個数を足したのが 20 ジェム」。
   * 期待値どうしを掛けるのではなく、**できた個数を切り下げてから次に渡す**ので、
   * 1 回あたりの期待値だけでは足りず、段ごとの確率が要る。
   */
  stage?: StageProbs;
  /** 不足している相場 */
  missing: string[];
  /** 買う物がトレードに無いので外した道 (出品なし、A-34)。ok は false */
  unlisted?: boolean;
  /**
   * n 回でやった時の道 (A-33 12-27)。素材ごとに n 回で使う個数を取引で買える通貨のうち一番安い値で計算し直した物を返す (model-pay.ts)。
   * 通貨別の値が無い時・n 回の道 (それ自身) には無い。n 回の数 (runCost・runProfit ほか) は model-counts の atRun がこれを通す
   */
  at?: (attempts: number) => RouteResult;
  /** n 回の道で素材ごとに選んだ値 (鍵は MaterialPrices)。収支の行・素材の行が答えと同じ値と通貨を読む */
  payUnits?: Partial<Record<keyof MaterialPrices, PayPick>>;
}

/** 素材 1 個の値の選び (A-33 12-27): 高貴に直した値・払う通貨・その通貨で 1 個いくら (通貨別の値が無く相場の値の時は null)・原石のレベル */
export interface PayPick {
  exalted: number;
  currency: "chaos" | "divine" | "exalted" | null;
  perUnit: number | null;
  level?: number | null;
  /** 手で打った単価 (選ばずにそのまま) */
  hand?: boolean;
}

/** 「賭ける前に何が出来上がるか」の確率 (1 回あたり) */
export interface StageProbs {
  /** レベル +1 が出る (= レベル 21 の素体) */
  pLevel21: number;
  /** 品質 23% が出る */
  pQuality23: number;
  /** どちらも外れ */
  pJunk: number;
  /** 品質 23% に結晶を使うか / 使った時の当たり (レベル +1 になる) 確率 */
  gambleQuality23: boolean;
  hitFromQuality23: number;
  /** 結晶で壊れずに残る確率 */
  survive: number;
  /**
   * 1 個売るのに原石 (レベル 20) が要るか。経路で違う
   * (自作の完成品と 21 は要る / 買った 23% から出来た物は結晶の後に原石でレベル 20 にする)。
   */
  uncutForFinished: boolean;
  uncutForLevel21: boolean;
  /**
   * 品質 23% を売るのにも原石が要るか。
   * オーナー指示 2026-09-20:「基本的に 23% ジェムは 20 ジェム使うようにしてくれ、
   * 今までのも含めて全部」。買った 23% (buy23 経路) は元から持っている物なので要らない。
   */
  uncutForQuality23: boolean;
  /**
   * 結晶で外れて残った物 (23% から) を原石でレベル 20 にして売るか (外れの値が原石代より高い時だけ)。
   * 期待値 (OutcomeLine.uncut) と同じ数え方にするため、個数の連鎖 (expectedCounts) でも原石を数える (12-22 照らし)。無い時は売らない扱い
   */
  uncutForMiss23?: boolean;
  /** ヴァールで外れた物 (自作の pJunk) を原石でレベル 20 にして売るか (本体の値 × 外れの値の割合が原石代より高い時だけ) */
  uncutForJunk?: boolean;
}
