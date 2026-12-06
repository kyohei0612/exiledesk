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
  /** サーバーの今 (作り物は EXILEDESK_ADMIN_FAKE_NOW)。抽選の前後の止めと輪をサーバーの時計に合わせる */
  now?: string;
}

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
  /** 画面で足した口 (約束から変えた所): 返事なしで済みにした印 */
  done?: boolean;
}

export type BoxStatus = "wait" | "ok" | "no" | "used";
/** 狙いの 1 つ (D1 daily_box の item.aims の 1 行) */
export interface Aim { modId: string; tier?: number; ja?: string; en?: string }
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
}

export interface DailyFile { name: string; kind: string; at: string; what?: string }
export interface DailyCompare { name: string; what: string; summary: { key: string; before: string; after: string }[]; before: unknown; after: unknown }

export type ReplyStep = "put" | "txt" | "signal" | "verify";
export interface ReplyResult { ok: boolean; steps: ReplyStep[]; stoppedAt?: ReplyStep; error?: string; pop?: boolean }

/** 8 秒の待ち列に積む中身 = 約束の POST の道と中身 */
export interface QueueOp { path: string; body: Record<string, unknown> }
export interface QueueRes { qid: string; at: string }
