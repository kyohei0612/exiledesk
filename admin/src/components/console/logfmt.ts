/** 記録の行の書き方 (計器と真ん中で同じ) */
import type { LogEntry } from "../../api/types";

/** 「どこへ」の id (KV fbr:<id>・daily_box:<id>・blog_posts:<id>・「D1 daily_box <id>」の形) */
export function targetId(l: LogEntry): string {
  const m = /(?:fbr:|daily_box[: ]|blog_posts[: ])\s*([A-Za-z0-9_-]+)/.exec(l.target);
  return m ? m[1] : "";
}
/** 何を + id (what に id が入っていなければ足す) */
export function logLabel(l: LogEntry): string {
  const id = targetId(l);
  return id && !l.what.includes(id) ? `${l.what} ${id}` : l.what;
}
/** 返事の記録で、強制ポップを外して置いた物 (after の中身の pop が false) */
export function quietReply(l: LogEntry): boolean {
  if (l.kind !== "reply") return false;
  const a = typeof l.after === "string" ? (() => { try { return JSON.parse(l.after as string); } catch { return null; } })() : l.after;
  return !!a && typeof a === "object" && (a as { pop?: unknown }).pop === false;
}
export const KIND_LOG_JA: Record<string, string> = { reply: "返事", box: "クラフト箱", post: "記事" };
