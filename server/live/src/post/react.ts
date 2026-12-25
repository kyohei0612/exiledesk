/**
 * 人の記事のいいね・コメントの口の中身 (設計図 post.md H P-70〜P-76・⑥-1・⑥-3、12-06)。振り分けと本人の確かめは routes.ts。
 * 付けるのは出した記事 (status = published、直し待ちも出した版で published) だけ (P-70)。数は記事の行の likes・comments に数え直して置く
 */
import { LIMITS } from "../gates";
import { hasBadWord, ipHash } from "../daily/nick";
import { authorsOf } from "./api";
import type { TitleTag } from "./api";
import type { Fail } from "./model";
import { POST_ID_RE } from "./model";

export const COMMENT_ID_RE = /^[A-Za-z0-9]{12}$/;
/** 端末の印 (exiledesk.web.uid、blog.js・log-sender.ts が作る英数字) */
const UID_RE = /^[A-Za-z0-9_-]{6,64}$/;
const ID_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const newCommentId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => ID_ABC[x % ID_ABC.length]).join("");

/** コメントの形 (⑥-1 GET /post/comments の 1 件)。body は生の字 (描く側で逃がす) */
export interface Comment { id: string; parent: string | null; author: string; title_pick: TitleTag; body: string; at: number; state: "ok" | "gone" }
/** 機械の確かめの訳 (P-73・P-76) */
export type CommentWhy = "bad_word" | "url" | "long" | "repeat" | "rate";
export type WhyFail = { error: "why"; why: CommentWhy[]; retryAfter?: number };

const isPublished = async (db: D1Database, id: string): Promise<boolean> =>
  !!(await db.prepare("SELECT 1 AS x FROM blog_posts WHERE id = ? AND status = 'published'").bind(id).first());

/** 記事の行の数を数え直す (いいね = 行の数、コメント = 見えている物 ok の数) */
export const recountLikes = (db: D1Database, id: string) =>
  db.prepare("UPDATE blog_posts SET likes = (SELECT count(*) FROM blog_post_likes WHERE post_id = ?1) WHERE id = ?1").bind(id);
export const recountComments = (db: D1Database, id: string) =>
  db.prepare("UPDATE blog_posts SET comments = (SELECT count(*) FROM blog_post_comments WHERE post_id = ?1 AND state = 'ok') WHERE id = ?1").bind(id);

/** POST /post/like { id, uid, on } (P-71)。同じ on を 2 回送っても変わらない */
export async function postLike(db: D1Database, body: Record<string, unknown>, ip: string, now: number): Promise<{ likes: number; on: boolean } | Fail> {
  const { id, uid, on } = body;
  if (typeof id !== "string" || !POST_ID_RE.test(id) || typeof uid !== "string" || !UID_RE.test(uid) || typeof on !== "boolean") return { error: "bad" };
  if (!(await isPublished(db, id))) return { error: "not-found" };
  const had = !!(await db.prepare("SELECT 1 AS x FROM blog_post_likes WHERE post_id = ? AND uid = ?").bind(id, uid).first());
  if (on && !had) {
    const day = await db.prepare("SELECT count(*) AS n FROM blog_post_likes WHERE uid = ? AND at > ?").bind(uid, now - 86400e3).first<{ n: number }>();
    if ((day?.n ?? 0) >= LIMITS.likePerDay.v) return { error: "limit", retryAfter: 3600 };
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO blog_post_likes (post_id, uid, ip_hash, at) VALUES (?, ?, ?, ?)").bind(id, uid, await ipHash(ip), now),
      recountLikes(db, id),
    ]);
  } else if (!on && had) {
    await db.batch([db.prepare("DELETE FROM blog_post_likes WHERE post_id = ? AND uid = ?").bind(id, uid), recountLikes(db, id)]);
  }
  const r = await db.prepare("SELECT likes FROM blog_posts WHERE id = ?").bind(id).first<{ likes: number }>();
  return { likes: r?.likes ?? 0, on };
}

/** 本文の確かめ (P-73)。空でない前提。外れた訳を並べる */
export function checkComment(body: string): CommentWhy[] {
  const why: CommentWhy[] = [];
  if ([...body].length > LIMITS.commentMaxChars.v || (body.match(/\n/g)?.length ?? 0) > LIMITS.commentMaxBreaks.v) why.push("long");
  const urls = body.match(/(?:[a-z][a-z0-9+.-]*:\/\/|www\.)[^\s]+/gi) ?? [];
  if (urls.length > LIMITS.commentMaxUrls.v || urls.some((u) => !/^https?:\/\//i.test(u))) why.push("url");
  if (hasBadWord(body)) why.push("bad_word");
  return why;
}

type Row = { id: string; parent: string | null; nick_id: string; body: string; state: string; at: number };

/** 行 → 返す形 (名前と称号は記録の D1 から) */
async function shape(logs: D1Database, rows: readonly Row[]): Promise<Comment[]> {
  const who = await authorsOf(logs, rows.filter((r) => r.state === "ok").map((r) => r.nick_id));
  return rows.map((r) => {
    if (r.state !== "ok") return { id: r.id, parent: r.parent, author: "", title_pick: null, body: "", at: r.at, state: "gone" as const };
    const w = who.get(r.nick_id);
    return { id: r.id, parent: r.parent, author: w?.name ?? "?", title_pick: w?.title ?? null, body: r.body, at: r.at, state: "ok" as const };
  });
}

/** 見せる行: 隠した物とその返信は出さない。消した物は見えている返信がある親だけ (札で残す、P-74)。古い順。web の Worker の blog-u.js も同じ選び方 */
export function visibleRows<T extends { id: string; parent: string | null; state: string }>(rows: readonly T[]): T[] {
  const hid = new Set(rows.filter((r) => r.state === "hidden").map((r) => r.id));
  const kids = rows.filter((r) => r.state === "ok" && r.parent && !hid.has(r.parent));
  const liveKids = new Set(kids.map((r) => r.parent!));
  return rows.filter((r) => (r.state === "ok" && !(r.parent && hid.has(r.parent))) || (r.state === "deleted" && !r.parent && liveKids.has(r.id)));
}

/** GET /post/comments?id= (誰でも) */
export async function getComments(db: D1Database, logs: D1Database, id: string | null): Promise<{ comments: Comment[] } | Fail> {
  if (!id || !POST_ID_RE.test(id)) return { error: "bad" };
  if (!(await isPublished(db, id))) return { comments: [] };
  const rows = (await db.prepare("SELECT id, parent, nick_id, body, state, at FROM blog_post_comments WHERE post_id = ? ORDER BY at, id LIMIT 600").bind(id).all<Row>()).results;
  return { comments: await shape(logs, visibleRows(rows)) };
}

/** POST /post/comment { id, parent?, body } (P-72〜P-74・P-76)。名前は routes.ts で確かめ済み */
export async function postComment(db: D1Database, logs: D1Database, body: Record<string, unknown>, nickId: string, ip: string, now: number): Promise<{ comment: Comment } | WhyFail | Fail> {
  const { id } = body;
  if (typeof id !== "string" || !POST_ID_RE.test(id) || typeof body.body !== "string") return { error: "bad" };
  if (body.parent != null && (typeof body.parent !== "string" || !COMMENT_ID_RE.test(body.parent))) return { error: "bad" };
  const text = body.body.replace(/\r\n?/g, "\n").trim();
  if (!text) return { error: "why", why: ["long"] };
  if (!(await isPublished(db, id))) return { error: "not-found" };
  const why = checkComment(text);
  if (why.length) return { error: "why", why };
  // 返信の返信は親の親につなぐ (P-74)。親は同じ記事の見えている物だけ
  let parent: string | null = null;
  if (typeof body.parent === "string") {
    const p = await db.prepare("SELECT id, parent, state FROM blog_post_comments WHERE id = ? AND post_id = ?").bind(body.parent, id).first<{ id: string; parent: string | null; state: string }>();
    // 消した親 (札「消されたコメント」だけ残る、P-74) の下の返信の「返信」は親 = 消した親の id で来る (画面は返信の返信を親への返信にする)。
    // 消した 1 段目は返信を受ける (隠した親・消した返信は今までどおり断る)。12-25 サーバー管理人 (12-10 監査 C の候補)
    if (!p || (p.state !== "ok" && !(p.state === "deleted" && !p.parent))) return { error: "bad" };
    parent = p.parent ?? p.id;
    if (p.parent) {
      const pp = await db.prepare("SELECT state FROM blog_post_comments WHERE id = ?").bind(p.parent).first<{ state: string }>();
      if (pp?.state === "hidden") return { error: "bad" };
    }
  }
  const ih = await ipHash(ip);
  const [mine, byIp, onPost, same] = await Promise.all([
    db.prepare("SELECT count(*) AS n, max(at) AS last, min(at) AS first FROM blog_post_comments WHERE nick_id = ? AND at > ?").bind(nickId, now - 86400e3).first<{ n: number; last: number | null; first: number | null }>(),
    db.prepare("SELECT count(*) AS n, min(at) AS first FROM blog_post_comments WHERE ip_hash = ? AND at > ?").bind(ih, now - 3600e3).first<{ n: number; first: number | null }>(),
    db.prepare("SELECT count(*) AS n FROM blog_post_comments WHERE post_id = ?").bind(id).first<{ n: number }>(),
    db.prepare("SELECT 1 AS x FROM blog_post_comments WHERE nick_id = ? AND body = ? AND at > ?").bind(nickId, text, now - LIMITS.commentRepeatMs.v).first(),
  ]);
  if (mine?.last != null && now - mine.last < LIMITS.commentGapMs.v) return { error: "why", why: ["rate"], retryAfter: Math.max(1, Math.ceil((mine.last + LIMITS.commentGapMs.v - now) / 1000)) };
  if ((mine?.n ?? 0) >= LIMITS.commentPerDay.v) return { error: "why", why: ["rate"], retryAfter: Math.max(1, Math.ceil(((mine?.first ?? now) + 86400e3 - now) / 1000)) };
  if ((byIp?.n ?? 0) >= LIMITS.commentPerHourIp.v) return { error: "why", why: ["rate"], retryAfter: Math.max(1, Math.ceil(((byIp?.first ?? now) + 3600e3 - now) / 1000)) };
  if (same) return { error: "why", why: ["repeat"] };
  if ((onPost?.n ?? 0) >= LIMITS.commentPerPost.v) return { error: "full" };
  const cid = newCommentId();
  await db.batch([
    db.prepare("INSERT INTO blog_post_comments (id, post_id, parent, nick_id, body, state, ip_hash, at) VALUES (?, ?, ?, ?, ?, 'ok', ?, ?)").bind(cid, id, parent, nickId, text, ih, now),
    recountComments(db, id),
  ]);
  const [c] = await shape(logs, [{ id: cid, parent, nick_id: nickId, body: text, state: "ok", at: now }]);
  return { comment: c! };
}

/** POST /post/comment-delete { cid } (P-75、本人だけ)。行は札だけ残す (返信のある親は「消されたコメント」) */
export async function deleteComment(db: D1Database, body: Record<string, unknown>, nickId: string): Promise<{ ok: true } | Fail> {
  if (typeof body.cid !== "string" || !COMMENT_ID_RE.test(body.cid)) return { error: "bad" };
  const c = await db.prepare("SELECT post_id, state FROM blog_post_comments WHERE id = ? AND nick_id = ?").bind(body.cid, nickId).first<{ post_id: string; state: string }>();
  if (!c || c.state === "deleted") return { error: "not-found" };
  await db.batch([
    db.prepare("UPDATE blog_post_comments SET state = 'deleted', body = '' WHERE id = ?").bind(body.cid),
    recountComments(db, c.post_id),
  ]);
  return { ok: true };
}

/** 記事を消した時 (P-35・P-75): その記事のいいね・コメントも消す (api.ts の postDelete の batch に足す) */
export const dropReactions = (db: D1Database, id: string) => [
  db.prepare("DELETE FROM blog_post_likes WHERE post_id = ?").bind(id),
  db.prepare("DELETE FROM blog_post_comments WHERE post_id = ?").bind(id),
  db.prepare("DELETE FROM blog_post_views WHERE post_id = ?").bind(id), // 閲覧数 (P-79、0004)
  db.prepare("UPDATE blog_posts SET likes = 0, comments = 0, views = 0 WHERE id = ?").bind(id),
];
