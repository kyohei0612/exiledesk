/**
 * 人の記事のコメントの知らせ (設計図 post.md P-79b、要望 d4676ce8 猫ごたつさん 12-09)。振り分けと本人の確かめは routes.ts。
 * 読みは安く: 名前ごとの最後に見た時刻 1 行 (blog_post_seen、0005) + 自分の出した記事のうちコメントの数 (blog_posts.comments) が 1 以上の物だけを
 * blog_post_comments の (post_id, at) の索引で at > 見た時刻 だけ数える。自分のコメント (返信) は数えない。隠した・消した物も、隠した親の下の返信 (読むページに出ない、P-74) も数えない
 */
import type { Fail } from "./model";

/** 知らせの 1 本 (記事ごと)。last = その記事の一番新しいコメントの時刻 */
export interface NoticePost { id: string; title: string; n: number; last: number }
export interface Notice { has: boolean; n: number; posts: NoticePost[]; seen: number }

/** 返す記事の数の上限 (件数の合計 n は全部の記事から) */
const NOTICE_POSTS = 5;

const seenOf = async (db: D1Database, nickId: string): Promise<number> =>
  (await db.prepare("SELECT at FROM blog_post_seen WHERE nick_id = ?").bind(nickId).first<{ at: number }>())?.at ?? 0;

/** POST /post/notice。has = 出した記事が 1 本でもあるか (無い名前は画面が 24 時間聞かない) */
export async function postNotice(db: D1Database, nickId: string): Promise<Notice> {
  const seen = await seenOf(db, nickId);
  const [has, rows] = await Promise.all([
    db.prepare("SELECT 1 AS x FROM blog_posts WHERE nick_id = ? AND status = 'published' LIMIT 1").bind(nickId).first(),
    db.prepare(
      `SELECT p.id AS id, COALESCE(p.pub_title, p.title) AS title, count(c.id) AS n, max(c.at) AS last
       FROM blog_posts p JOIN blog_post_comments c ON c.post_id = p.id
       WHERE p.nick_id = ?1 AND p.status = 'published' AND p.comments > 0 AND c.state = 'ok' AND c.nick_id != ?1 AND c.at > ?2
         AND NOT EXISTS (SELECT 1 FROM blog_post_comments h WHERE h.id = c.parent AND h.state = 'hidden')
       GROUP BY p.id ORDER BY last DESC`,
    ).bind(nickId, seen).all<NoticePost>(),
  ]);
  const all = rows.results.map((r) => ({ id: r.id, title: r.title, n: Number(r.n) || 0, last: Number(r.last) || 0 })).filter((r) => r.n > 0);
  return { has: !!has, n: all.reduce((s, r) => s + r.n, 0), posts: all.slice(0, NOTICE_POSTS), seen };
}

/** POST /post/notice-seen { at } = 見た。最後に見た時刻を at (画面が見せた一番新しいコメントの時刻) に。今より先・前より前には動かさない */
export async function postNoticeSeen(db: D1Database, body: Record<string, unknown>, nickId: string, now: number): Promise<{ ok: true } | Fail> {
  const at = body.at;
  if (typeof at !== "number" || !Number.isFinite(at) || at < 0) return { error: "bad" };
  const t = Math.min(Math.floor(at), now);
  await db.prepare("INSERT INTO blog_post_seen (nick_id, at) VALUES (?1, ?2) ON CONFLICT (nick_id) DO UPDATE SET at = max(at, ?2)").bind(nickId, t).run();
  return { ok: true };
}
