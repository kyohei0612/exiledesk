/** 口の約束 (サーバー管理人 12-06 の admin-api.md) の形。サーバー scripts/admin/server.mjs と揃える */

export interface AppState {
  releasing: boolean;
  fake: boolean;
  local: boolean;
  fetchedAt: string | null;
  counts: { feedback: number; box: number; post: number };
  usage: null | { live: number; web: number; limit: number };
  links: { d1Dashboard: string };
  /** 読めなかった物 (要望・箱・記事のどれか)。一覧の上に赤の帯で出す */
  errors?: string[];
  /** サーバーの今 (作り物は EXILEDESK_ADMIN_FAKE_NOW)。切り替えの前後の止めと輪をサーバーの時計に合わせる */
  now?: string;
  /** サーバー自身 (Y-110)。stale = 台本が変わった後も立っている古いサーバー (アイコンで開き直すと立て直す) */
  server?: ServerInfo;
}
export interface ServerInfo { pid: number; sig: string; startedAt: string; stale: boolean }

/** pop = false は強制ポップを外して置いた返事 (飛び出さず、次に版が上がった時の「更新しました」の窓に出る) */
export interface Reply { text: string; en?: string; version?: string; at: string; pop?: boolean }

export interface Feedback {
  id: string;
  at: string;
  kind: string; // "bug" | "request" | …
  title: string;
  text: string;
  version: string;
  lang: string;
  base: string;
  summary: string;
  images: string[];
  reply: Reply | null;
  hold: boolean;
  /** 画面で足した口 (約束から変えた所): 済みにした印 (返事なしで済み・返事を置いて済み) */
  done?: boolean;
  /** 返事を置いたが済みにしていない (「返事を置く (残す)」、Y-120) */
  open?: boolean;
  /** 会話 (Y-120b): 1 行 = 一番上の要望 (根) ごと。id・返事・済み・保留は最後の発言の物、題・本文・種類は根の物 */
  root?: string;
  replyTo?: string | null;
  /** 古い順の発言 (その人の要望・返信) と、それぞれへのこちらの返事 */
  thread?: ThreadMsg[];
  /** その時の画面を開く道 (Y-120c、本番・開発の頭に付ける後ろ) */
  screens?: Screen[];
  /** Discord に直に書かれた物 (Y-46b、scripts/admin/discord-req.mjs)。id は dc-…、kind は "discord"。返事は Discord で直に (ここから置けない) */
  source?: "discord";
  channel?: string;
  author?: string;
  /** Discord でその書き込みを開く道 (最後の書き込み) */
  link?: string | null;
}
/** who・staff・link は Discord の会話だけ (who = 書いた人の表示名、staff = こちらの人) */
export interface ThreadMsg { id: string; at: string; text: string; images: string[]; version: string | null; summary: string; screens?: Screen[]; reply: Reply | null; who?: string; staff?: boolean; link?: string | null }
export interface Screen { what: "emu" | "tree" | "daily"; label: string; tail: string }

export type BoxStatus = "wait" | "ok" | "no" | "used";
/** 狙いの 1 つ (D1 daily_box の item.aims の 1 行) */
/** noFrac = フラクチャー禁止 (聖別の印、D-80g) */
export interface Aim { modId: string; tier?: number; ja?: string; en?: string; noFrac?: boolean | number; anyEle?: number;
  /** 次のお題で選べる段 (サーバーが品・アイテムレベルから引いた物、Y-113 ⑥。無ければ 1〜15) */
  tiers?: number[] }
export interface BoxItem { base: string; baseJa: string; ilvl: number | null; aims: Aim[] }
export interface BoxEntry {
  id: string;
  /** ISO か ms (サーバーは D1 の ms のまま返す) */
  created: string | number;
  status: BoxStatus;
  why: string | null;
  note: string;
  item: BoxItem;
  nick: string | null;
  topicDay?: string;
  reply: Reply | null;
}

/** 記事の状態 (D1 exiledesk-posts の値の想定。違えばサーバーで直して知らせる) */
export type PostStatus = "pending" | "published" | "hidden" | "deleted";
export interface Post {
  id: string;
  title: string;
  lang: string;
  status: PostStatus;
  re_pending: boolean | number;
  /** 訳 (D1 の値によって文字か配列) */
  why: string | string[] | null;
  published_at: string | number | null;
  nick: string;
  images: number;
}
export interface PostFull extends Post { md: string; html: string; pub_html: string | null }
/** 記事のコメント (P-75、scripts/admin/comments.mjs の commentList)。body は利用者の文 (文字だけで出す) */
export interface PostComment {
  id: string;
  postId: string;
  postTitle: string | null;
  parent: string | null;
  nick: string | null;
  body: string;
  state: "ok" | "hidden" | "deleted";
  at: number;
}

export interface LogEntry {
  id: string;
  at: string;
  state: "start" | "ok" | "fail";
  by: string;
  kind: string;
  what: string;
  target: string;
  before: unknown;
  after: unknown;
  bookmark?: string | null;
  note?: string;
  doneAt?: string;
  /** 手で解決済みにした印 (Y-119、手元の記録だけ) */
  resolved?: { by: string; at: string; why?: string };
}

export interface DailyFile { name: string; kind: string; at: string; what?: string }
export interface DailyCompare { name: string; what: string; summary: { key: string; before: string; after: string }[]; before: unknown; after: unknown }

export type ReplyStep = "put" | "txt" | "signal" | "verify";
/** 返事の裏の合図・確かめ (GET /api/reply/bg の 1 件、R-20)。err = 止まった (済みのリストの行を赤く) */
export interface ReplyBg { kind: "feedback" | "box"; state: "run" | "ok" | "err"; at: number; rest: ReplyStep[]; error?: string; stoppedAt?: ReplyStep | null }
export interface ReplyResult { ok: boolean; steps: ReplyStep[]; stoppedAt?: ReplyStep | null; error?: string; pop?: boolean; note?: string; bg?: ReplyBg }

/** お題 (GET /api/topics の 1 行)。日 D のお題は D の 16:00 JST に出る */
export interface Topic {
  id: string;
  day: string;
  boxId: string | null;
  base: string;
  baseJa: string | null;
  ilvl: number;
  itemClass: string | null;
  aims: Aim[];
  /** 品質 (お題の写し type_snap.quality、D-03d) */
  quality?: { tag: string; value: number } | null;
  tries: number;
  nick: string | null;
  note: string;
  startsAt: string;
}
/** next = 9:00 に置かれて 16:00 に出る物 (16:00〜翌 9:00 は null) */
export interface TopicsRes { today: Topic | null; next: Topic | null; canChange: boolean; at: string | null }
export type TopicMode = "pick" | "plan" | "reject" | "tune";
export interface TopicChangeRes { ok: boolean; logId: string; next: Topic | null; out: string }

/** 見張り (GET /api/watch、Y-111) */
export type WatchPart = "feedback" | "box" | "posts" | "topics" | "release";
export type WatchOne = { sig: string; n: number | null; at: string | null; read: boolean } | { error: string };
export type WatchRes = Partial<Record<WatchPart, WatchOne>> & { log: { last: string | null; at: string | null } };

/** 出しの進み (GET /api/release、Y-117)。手元の共有メモ release-<版>.md・-run.log・-deploy*.txt と出しの印から */
export type RelStageState = "wait" | "run" | "done" | "skip" | "fail";
/** from・to = その段の始めと終わり (ms、手元の記録の時刻。to = null は回している = 今の時刻で数える。scripts/admin/release-pre.mjs の stageTimes) */
export interface RelStage { id: string; ja: string; state: RelStageState; from?: number | null; to?: number | null }
/** 段の中身の 1 行 (段の箱のホバー、scripts/admin/release-steps.mjs が出しの台本から機械で作る) */
export interface RelItem { label: string; rule: string; state: RelStageState; note: string; history?: string[] }
/** 済みの短いまとめの 1 行 (scripts/admin/release-summary.mjs) */
export interface RelSummary { k: string; text: string }
export interface ReleaseRes {
  marked: boolean;
  markAt: number | null;
  found: boolean;
  sig: string;
  ver?: string;
  stages?: RelStage[];
  items?: Record<string, RelItem[]>;
  summary?: RelSummary[] | null;
  current?: string | null;
  upload?: { n: number; m: number } | null;
  stopped?: string | null;
  done?: boolean;
  board?: { now: string; stuck: string; updated: string };
  startedAt?: number | null;
  endedAt?: number | null;
  lastAt?: number | null;
  /** 記録の行。mark = stop (止まり、まだ直っていない) / fixed (止まり → fix の時刻に直して通過) */
  lines?: { hm: string; text: string; mark?: "stop" | "fixed"; fix?: string }[];
  /** まだ直っていない止まりの数 (直して通った物は fixed に数え、エラーに数えない) */
  errs?: number;
  fixed?: number;
  /** 止まった時に「コピー」で渡す文 (Claude に貼れば直して出しを完了まで進められる) */
  copy?: string | null;
  tries?: number;
  /** 完了の % (scripts/admin/release-pct.mjs、実際の数だけ)。pct = null は数えられる中身の無い段 (様子だけ出す) */
  progress?: { stages: Record<string, RelPct>; all: { pct: number | null; done: number; total: number } };
}
export interface RelPct { pct: number | null; n: number | null; m: number | null; by: "行" | "ファイル" | "本" | null }

/** 週の予定 (GET /api/plan、D-80g)。今日の前の日から 14 日分。cols = false の間は書けない */
export interface PlanAim extends Aim { noFrac?: boolean | number }
export interface Quality { tag: string; value: number }
export interface PlanRow {
  day: string; week: string; slot: number; itemClass: string | null; base: string; baseJa: string | null; ilvl: number | null;
  aims: PlanAim[] | null; quality: Quality | null; pinned: boolean; checked: number | null;
  /** もうお題になった日 */
  topic: boolean;
  editable: boolean;
}
export interface PlanRes { cols: boolean | null; checker: boolean; rows: PlanRow[] }

/** 止めるスイッチ (GET /api/switch、Y-116・U-37b)。local = 手元の maint.txt、live = 合図のサイトから読めた物 */
/** ページの id (src/web/web-tabs.json の stop。デイリーは daily の方で持つので pages に入らない) */
export type SwPage = string;
/** スイッチの 1 つ = Web のタブ 1 つ (サーバーが web-tabs.json から並べて返す。並び = タブの並び) */
export interface SwTab { id: string; ja: string; sub: string }
/** until = 再開の時刻の目安 "HH:MM" (日本時間、maint.txt の「再開 18:00」)。null = 書かない (サイトは「少しお待ちください」) */
export interface SwState { daily: boolean; pages: SwPage[]; cards: string[]; until: string | null }
export interface Currency { id: string; ja: string }
export interface SwitchRes { local: SwState; live: SwState | null; liveError: string | null; inSync: boolean | null; currencies: Currency[]; tabs: SwTab[] }
export interface SwitchSetRes { ok: boolean; logId: string; state: SwState; live: boolean }

/** 全体アナウンス (GET /api/announce、Y-118・U-37c)。null = 下げている。local = 手元の announce.json、live = 合図のサイトから読めた物 */
export interface Ann { id: string; ja: string; en: string; at: string | null }
export interface AnnRes { local: Ann | null; live: Ann | null; liveError: string | null; inSync: boolean | null; jaMax: number; enMax: number }
export interface AnnSetRes { ok: boolean; logId: string; state: Ann | null; live: boolean }

/** 8 秒の待ち列に積む中身 = 約束の POST の道と中身 */
export interface QueueOp { path: string; body: Record<string, unknown> }
export interface QueueRes { qid: string; at: string }
