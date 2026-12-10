/**
 * デイリーの控えと一覧の形 (型) と、挑戦の木の控え (D-33b・D-40c) の入れ替え。読み書き・サーバーとのやり取りは daily-api.ts (1 ファイル 500 行の決まりで分けた、12-10)。
 */
import type { StartFrom } from "../../services/simulator/tree/tree-model";
import type { GenAim } from "./daily-gen";
import type { TopicQuality } from "./daily-quality";
import type { Award } from "./daily-titles";

export type DailyAim = GenAim;
/** 一覧に出す形。aims は締めた日だけ入る (D-32b) */
export type DailyTopic = { id: string; day: string; dayNo: number; base: string; baseJa: string; ilvl: number; modCount: number; slot: number; tries: number; sample: boolean; fromBox: boolean; aims?: DailyAim[]; /** 完成形の品質 (D-03d)。aims と同じく締めた日だけ、品質の無いお題は無し */ quality?: TopicQuality;
  /** 参加の数 (D-50g、server/live の turnout.ts)。挑戦 = 提出 + 諦め + 時間切れ + 挑戦中、始める前の諦めは入れない。古いサーバーは無し */
  turnout?: { tried: number; submitted: number; gaveUp: number; timeout: number; playing: number; /** 離席 (初心者だけ、D-50g2)。画面が読んだ直後に引く (awayOff) */ away?: number };
  /** 諦めた人の並び (D-50f)。名前は来ない。粘った時間の長い順、timeout = 時間切れ。古いサーバーは無し */
  out?: { ms: number; timeout?: true }[];
  /** 初心者コース (D-39・D-50k): 狙いの数 (無い日は無し)・締めた日の狙い・参加の数と諦めた人 (turnout・out はハード) */
  easyN?: number; aimsEasy?: DailyAim[]; turnoutEasy?: DailyTopic["turnout"]; outEasy?: DailyTopic["out"] };
export type DailyRecord = { cost: number; rate: number; ms: number; at: number; /** 1 個あたりの運の幅 (D-56c、無い提出は無し) */ band?: [number, number] };
/** startedAt = スタートを押した時刻 (サーバーの時計、D-32)。seed・prices はお題に固定した種と相場の写し (D-34)。fractured・from・tree はこの端末だけ */
export type DailyTry = { topicId: string; startedAt: number; aims: DailyAim[]; /** 完成形の品質 (D-03d、始めた時にサーバーが返す。品質の無いお題は無し) */ quality?: TopicQuality;/** 終わった = 諦めた (D-37b) か提出した (D-35c)。木は見るだけ、提出できない */ ended?: boolean; /** 提出して終わった (D-35c) */ submitted?: boolean; seed?: number; prices?: unknown; fractured?: string; /** 始め方 (D-37j)。無ければ (a) フラクチャー済みから */ from?: StartFrom; tree?: string; /** 木を書いた時刻 (この端末。タブの写しと新しい方を開く、D-32・daily-tree-keep) */ treeAt?: number; /** 画面の組み上がった木の写し (縮めた文字、提出で tree に足して送る。D-50h、スイッチ dailyBuilt) */ builtZ?: string; /** レシピに写しで保存した時の打ち方 (D-36b、この端末だけ) */ saved?: string; best?: DailyRecord; last?: DailyRecord; /** 提出の一言 (D-35e、この端末の控え。空 = 後から消した) */ note?: string; /** 後から一言を置いた時刻 (D-35e、少しの間だけ順位の自分の行に重ねる) */ noteAt?: number;
  /** 今の木の 100 人回しの結果 (D-33b ④、木を替えても残す。key = 回した時の道の形の印、木を変えると合わなくなる) */ run?: TreeRun;
  /** 3 本の木 (D-33b、スイッチ dailyTrees)。今の木 (cur) の中身は上の欄 (fractured・from・tree など) が持ち、slots[cur] は空。無い = 前の形の 1 本 = ツリー① */ slots?: DailySlot[]; cur?: number; /** コース (D-39、サーバーが返す。無い = ハード) */ course?: "easy"; /** 時間の終わり (D-39e、2 コースのサーバーが返す。無い = 始めてから 1 時間) */ endsAt?: number };
/** 木の 100 人回しの結果 (D-33b ④)。cost = null は完成 0 人 */
export type TreeRun = { rate: number; cost: number | null; key: string; /** 1 個あたりの運の幅 (D-56c、完成 8 割未満・幅の無い回しは無し) */ band?: [number, number] };
/** 木 1 本分の控え (D-33b ③)。今の木はこの欄を DailyTry の上の欄に持つ */
export const SLOT_KEYS = ["fractured", "from", "tree", "treeAt", "builtZ", "saved", "run"] as const;
export type DailySlot = Partial<Pick<DailyTry, (typeof SLOT_KEYS)[number]>>;
/** 挑戦の木の始めの本数 (D-33b ①) と、＋ で増やせる上限 (D-40c ⑤) */
export const TREE_N = 3;
export const TREE_MAX = 5;
const topSlot = (t: DailyTry): DailySlot => { const o: Record<string, unknown> = {}; for (const k of SLOT_KEYS) if (t[k] !== undefined) o[k] = t[k]; return o as DailySlot; };
/** 木の本数 = 3 本か、＋ で増やした控えの本数 (5 本まで) */
export const treeCount = (t: DailyTry): number => Math.min(TREE_MAX, Math.max(TREE_N, t.slots?.length ?? 0, (t.cur ?? 0) + 1));
/** 木の控え (今の木は上の欄から)。前の形の控えはツリー① だけ中身があり、ほかは空 */
export function slotsOf(t: DailyTry): DailySlot[] { const cur = t.cur ?? 0; return Array.from({ length: treeCount(t) }, (_, i) => (i === cur ? topSlot(t) : t.slots?.[i] ?? {})); }
/** views = そのレシピを開いた人の数 (D-50e、1 人も開いていない行には無い) */
export type DailyRankRow = { name: string; cost: number; rate: number; ms: number; me?: boolean; views?: number; /** 提出の一言 (D-35e、無い人は無し) */ note?: string; /** 師範代 / 見習い (D-39g、2 コースのサーバーだけ) */ mark?: "mentor" | "apprentice"; /** 1 個あたりの運の幅 (D-56c・D-50l、幅の無い行は無し) */ band?: [number, number] };
/** 提出の一言の字数の上限 (D-35e、サーバーの SUBMIT_NOTE_MAX と同じ) */
export const SUBMIT_NOTE_MAX = 40;
export type DailyNick = { id: string; name: string; code: string };
/** status: wait = 受けた (16:00 の台本が機械の確かめをする)、ok = 通って箱の中、no = 落ちた (why に訳)、used = お題に出た (D-20) */
export type DailyBoxItem = { id: string; at: number; note: string; base: string; baseJa: string; ilvl: number; aims: DailyAim[]; /** 品の品質 (D-03d、指輪・アミュレット・ジュエル) */ quality?: TopicQuality; status: "wait" | "ok" | "no" | "used"; why?: string };
export type Title = { ja: string; en: string; rank: number };
export type WeekDay = { id: string; wd: number; md: string; today: boolean; t: DailyTopic | null };
/** GET /daily.json の形 (server/live/src/daily/api.ts の dailyJson) */
export type Remote = { /** 2 コースの表のサーバー (D-39f、列 0023) */ two?: boolean; now: number; today: string; yesterday: string; week: WeekDay[]; yesterdayTopic: DailyTopic | null; ranks: Record<string, DailyRankRow[]>; /** 初心者コースの順位 (D-50k、ranks はハード) */ ranksEasy?: Record<string, DailyRankRow[]>; yesterdayTop: DailyRankRow[]; titles: Record<string, Title> };
export type Local = { nick?: DailyNick; tries: Record<string, DailyTry>; /** 2 つ目のコースの挑戦 (D-39f、tries は 1 つ目のまま) */ tries2?: Record<string, DailyTry>; box: DailyBoxItem[]; titlePick?: string; awards?: Award[] };
/** 今の木を k 本目に替えた形 (D-33b): 今の木の欄を slots へしまい、k 本目の欄を上へ出す (t は書き替える。開発の見本は写しに) */
export function swapSlot(t: DailyTry, k: number): DailyTry {
  if (k === (t.cur ?? 0) || k < 0 || k >= treeCount(t)) return t;
  const all = slotsOf(t);
  for (const key of SLOT_KEYS) delete t[key];
  Object.assign(t, all[k]);
  t.slots = all.map((x, i) => (i === k ? {} : x));
  t.cur = k;
  return t;
}
/** 木を 1 本足した形 (D-40c ⑤)。足した木の番号 (上限なら -1)。今の木は替えない (t は書き替える) */
export function addSlot(t: DailyTry): number {
  const n = treeCount(t);
  if (n >= TREE_MAX) return -1;
  const cur = t.cur ?? 0;
  t.slots = [...slotsOf(t).map((x, i) => (i === cur ? {} : x)), {}];
  return n;
}
/** 今の木を空いた k 本目へ写した形 (D-40c ⑥)。tree = 今の木の打ち方の文字。始めた木へは写さない (t は書き替える) */
export function copySlot(t: DailyTry, k: number, tree: string): boolean {
  const cur = t.cur ?? 0, all = slotsOf(t);
  if (k === cur || !all[k] || all[k]!.fractured || !t.fractured) return false;
  const { saved: _s, ...top } = all[cur]!;
  t.slots = all.map((x, i) => (i === cur ? {} : i === k ? { ...top, tree, treeAt: Date.now() } : x));
  return true;
}
