/**
 * daily-judge-day.ts — 完成の物差しの日の門 (D-35b ④⑤)。
 * 新しい完成の物差し = 値の下の端で比べる当たり (スイッチ dailyLowHit、無限のエッセンスの能力値も中) と、回す時に完成の箱へ着いた人の品も見る (スイッチ dailyDoneCheck の ④) は、
 * 出した後に始まる日のお題から効かせる。出したお題の途中で当たり外れ・完成率が変わると、同じ日の中で出す前に提出した人と後の人の物差しが違ってしまうため。
 * 前の日のお題は前の物差しのまま (16:00 の検算も同じ)。注意書きの字 (DailyEssNote) も同じ門で言い方を替える。
 * 数えの部品 (daily-cost.ts) と注意書きの部品が同じここを見る (注意書きが数えの部品を丸ごと引き込まないよう、門だけ分けた)
 */
import { DEV_BUILD, flag } from "../../web/release-flags";
import { DAY_GATES } from "./daily-rules-table";

/** 新しい完成の物差しが効く最初のお題の日。本番に出す日が替わったら「出した後に最初に始まるお題の日」に直す (11-12 の夜に出す見込み = 11-13 のお題から、ブラック 90 の決め) */
export const NEW_JUDGE_FROM = DAY_GATES.newJudge.from;

/**
 * その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) のお題に新しい完成の物差しが効くか。
 * 開発版はどの日のお題でも効く (オーナーが開発版で今日のお題を触って確かめるため、始め方の fourOnlyHere と同じ扱い)。日が分からない時は効かない
 */
export const newJudgeOn = (day: string | null | undefined): boolean => DEV_BUILD || (!!day && day.replace(/^d/, "") >= NEW_JUDGE_FROM);

/**
 * 初心者コースの新しい決まり (完成は完成形との完全一致 D-39j・段は T3 以上 D-39b ⑦) が効く最初のお題の日 (スイッチ dailyEasyExact)。
 * 11-27 のお題から (オーナー 11-28「ティア３ね今日からやる」)。門より前の日のお題は前の決まり (外れ MOD があっても完成・段は T4 以上)。開発版はどの日のお題でも効く。
 * 9:00 の台本は本番の形のスイッチで回るので、出すまでは前の決まりで初心者の狙いを置く
 */
export const EASY_EXACT_FROM = DAY_GATES.easyExact.from;
/** その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) のお題に初心者の新しい決まりが効くか */
export const easyNewOn = (day: string | null | undefined): boolean =>
  (flag("dailyEasyExact") || easyNewEnv()) && (DEV_BUILD || (!!day && day.replace(/^d/, "") >= EASY_EXACT_FROM));
/** 出す前に台本 (9:00・直す口) で初心者の狙いを新しい決まり (T3) で置く時は DAILY_EASY_NEW=1 (11-28 オーナー「ティア３ね今日からやる」、初回は手動)。画面 (ブラウザー) には process が無いので効かない */
const easyNewEnv = (): boolean => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DAILY_EASY_NEW === "1";

/** 今 判定しているお題の日。挑戦の画面 (DailyPlay) がお題を開いた時と、検算 (runCost) が回す前に置く */
let judgeDay: string | null = null;
export const setJudgeDay = (day: string | null | undefined): void => { judgeDay = day ?? null; };
/** 今 判定しているお題に新しい完成の物差しが効くか (当たりの判定 dailyHit と回す時の物差し doneOkOf が呼ぶ) */
export const newJudgeNow = (): boolean => newJudgeOn(judgeDay);
