/** 口の約束 (サーバー管理人 12-06 の admin-api.md) の形。サーバー scripts/admin/server.mjs と揃える */

export interface AppState {
  releasing: boolean;
  fake: boolean;
  local: boolean;
  fetchedAt: string | null;
  counts: { feedback: number; box: number; post: number };
  usage: null | { live: number; web: number; limit: number };
  links: { d1Dashboard: string };
}

export interface Reply { text: string; en?: string; version?: string; at: string }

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
export interface BoxItem { base: string; baseJa: string; ilvl: number; aims: string }
export interface BoxEntry {
  id: string;
  created: string;
  status: BoxStatus;
  why: string;
  note: string;
  item: BoxItem;
  nick: string;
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
  why: string | null;
  published_at: string | null;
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
export interface ReplyResult { ok: boolean; steps: ReplyStep[]; stoppedAt?: ReplyStep; error?: string }

/** 8 秒の待ち列に積む中身 = 約束の POST の道と中身 */
export interface QueueOp { path: string; body: Record<string, unknown> }
export interface QueueRes { qid: string; at: string }
