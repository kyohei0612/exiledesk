/**
 * daily-rules-table.ts — デイリーの結果を決める決まりの表 (段 1・3、12-04 デイリー部長。オーナー 12-03「機械的に管理しようルールを全て」・12-04「一気通貫で」)。
 * 正はこの表。設計図 daily.md の「表から作る」節は台本 scripts/daily-rules-table.mjs がここから作る (手で書き換えない)。
 * 何も import しない (サーバー server/live・16:00 の台本・node の台本が同じここを読む)。
 *   DAY_GATES   日の門 (用語 ②): 決まりを「その日のお題から」効かせる日付。門より前の日のお題 (締めた日の見せ方・検算) は前の物差しのまま
 *   COURSE_CLOCK コースの時計 (D-01・D-32・D-39e): 挑戦の時間と始めの締め切り。画面 (daily-time.ts) とサーバー (server/live/src/daily/time.ts) が同じここを見る
 *   RANK_LINE   順位の線 (D-02・D-35g): 解決の完成率の下限
 * 新しい門・コースを足す時は、名前の型 (GateId・ClockId) に足すと、表に全部の欄 (前・後・効く所) を書くまで型が通らない。
 */

/** 日の門の名前 */
export type GateId = "score" | "fourOnly" | "newJudge" | "quality" | "notify" | "zeroRank" | "fifty" | "easyExact" | "align" | "square";
export type DayGate = {
  /** コードの定数の名前 (紙にもこの名前で出る) */
  name: string;
  /** 効く最初のお題の日 "YYYY-MM-DD" */
  from: string;
  /** 期間の門だけ: 効く最後のお題の日と、その定数の名前 */
  until?: { name: string; day: string };
  /** 決まりの行 (設計図 daily.md) */
  rule: string;
  /** 門より前の日のお題 */
  before: string;
  /** 門の日からのお題 */
  after: string;
  /** 門を見る関数とそのファイル */
  at: string;
};

/** 日の門 (日付の順)。値を変えると締めた日の順位・検算が動くので、出したお題の途中で動かさない */
export const DAY_GATES = {
  score: { name: "SCORE_FROM", from: "2026-11-11", rule: "D-02b", before: "費用の順 (同じなら先に出した人)", after: "スコアの順 (同じなら使った時間 → 先に出した人)", at: "byScore (daily-score.ts)" },
  fourOnly: { name: "FOUR_ONLY_FROM", from: "2026-11-12", rule: "D-03", before: "始め方は (a)・(b) から選ぶ", after: "始め方は (b) 白から確定フラクチャーだけ", at: "fourOnlyOn (daily-cost.ts)" },
  newJudge: { name: "NEW_JUDGE_FROM", from: "2026-11-13", rule: "D-35b", before: "前の完成の物差し", after: "値の下の端で比べる当たり・完成の箱へ着いた人の品も見る (④⑤)", at: "newJudgeOn (daily-judge-day.ts)" },
  quality: { name: "QUALITY_FROM", from: "2026-11-17", rule: "D-03d", before: "品質はお題に入れない", after: "指輪・アミュレット・ジュエルの品質もお題 (完成は MOD + 品質)", at: "qualityOn (daily-quality.ts)" },
  notify: { name: "NOTIFY_FROM", from: "2026-11-17", rule: "D-85b", before: "お題の知らせを送らない", after: "お題が決まったら #日報・報告 に 1 通", at: "topic-notify.ts (server/live)" },
  zeroRank: { name: "ZERO_RANK_FROM", from: "2026-11-24", rule: "D-35g", before: "順位に載るのは解決 (完成率 1% 以上) だけ", after: "完成 0% の提出も載せる (解決した人の下、0% どうしは先に出した人)", at: "zeroRanked (daily-score.ts)" },
  fifty: { name: "FIFTY_FROM", from: "2026-11-27", until: { name: "FIFTY_UNTIL", day: "2026-11-29" }, rule: "D-58e", before: "100 人で回す", after: "この期間のお題だけ 50 人で回す (後の日は 100 人)", at: "runNOf (daily-cost.ts)" },
  easyExact: { name: "EASY_EXACT_FROM", from: "2026-11-27", rule: "D-39j・D-39b", before: "初心者は外れ MOD があっても完成・段は T4 以上", after: "初心者の完成は完成形との完全一致・段は T3 以上 (スイッチ dailyEasyExact)", at: "easyNewOn (daily-judge-day.ts)" },
  // 値の正はシミュの tree-run-field.ts の ALIGN_FROM (シミュの持ち物)。ここは写しで、同じかを台本 daily-rows-table.mjs が見る (D-58d)
  align: { name: "ALIGN_FROM", from: "2026-11-30", rule: "D-58d", before: "運は打つ前の品の場 × 打つ手 (fieldKeyOf)", after: "運は何人目 × 手の系統 × その系統の何回目 (alignKeyOf)", at: "luckOfDay (tree-run-field.ts) を perBoxOn (daily-cost.ts) が呼ぶ" },
  square: { name: "SQUARE_FROM", from: "2026-12-01", rule: "D-02b", before: "スコア = 費用 ÷ 完成率", after: "スコア = 費用 ÷ 完成率² (100% は費用のまま)", at: "squaredDay (daily-score.ts)" },
} as const satisfies Record<GateId, DayGate>;

/** コースの時計の名前。one = 1 コースの日 (2 コースの表の無いサーバー) */
export type ClockId = "one" | "hard" | "easy";
export type CourseClock = {
  rule: string;
  /** 挑戦の時間 (分)。null = 始めた日の次の 16:00 まで */
  limitMin: number | null;
  /** 始めの締め切り (JST、16:00 の次の日の時刻) */
  closeAt: string;
  ja: string;
};
export const COURSE_CLOCK = {
  one: { rule: "D-01・D-32", limitMin: 60, closeAt: "14:50", ja: "1 コースの日" },
  hard: { rule: "D-39e", limitMin: 75, closeAt: "14:45", ja: "ハード (2 コースの日)" },
  easy: { rule: "D-39e", limitMin: null, closeAt: "15:00", ja: "初心者 (2 コースの日)" },
} as const satisfies Record<ClockId, CourseClock>;

/** 提出の受け付けの余り (時間の終わり + この ms まで、D-56) */
export const SUBMIT_GRACE_MS = 30_000;

/** 順位の線 */
export const RANK_LINE = {
  /** 解決 = 完成率 (%) がこれ以上 (D-02。11-09 から 1 人でも完成すれば載る、前は 90)。順位の並べ・SQL・締めが同じここを見る */
  solveRate: 1,
} as const;

/** 16:00 JST から締め切りの時刻までの ms ("14:50" → 22 時間 50 分) */
export const closeMsOf = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return ((((h - 16) * 60 + m) % 1440 + 1440) % 1440) * 60_000;
};
