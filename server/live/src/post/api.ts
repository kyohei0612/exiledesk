/**
 * 人の記事の口の中身 (設計図 post.md ⑥-1・P-30・P-34〜P-37・P-40)。振り分けと本人の確かめは routes.ts。
 * 持ち主でない記事は not-found (有るか無いかを教えない、P-30)。消した記事は一覧に出さず、保存・投稿は state
 */
import { LIMITS } from "../gates";
import { ipHash } from "../daily/nick";
import { checkPost } from "./check";
import { dropReactions } from "./react";
import type { Fail, Lang, Post, PostImage, PostRow, PostSummary, PostTag } from "./model";
import { imageNumsOf, isLang, isTag, isThumbChoice, newPostId, POST_ID_RE, postOf, renderUgc, summaryOf, unsafeHtml } from "./model";

const COLS = "id, nick_id, lang, tag, thumb, title, md, html, pub_title, pub_md, pub_html, status, re_pending, why, created, updated, submitted_at, published_at, pub_updated";

/** 持ち主の記事 1 行 (無い・人の物は null) */
export async function ownPost(db: D1Database, id: string, nickId: string): Promise<PostRow | null> {
  return db.prepare(`SELECT ${COLS} FROM blog_posts WHERE id = ? AND nick_id = ?`).bind(id, nickId).first<PostRow>();
}

const imagesOf = async (db: D1Database, id: string): Promise<PostImage[]> =>
  (await db.prepare("SELECT n, w, h, bytes FROM blog_post_images WHERE post_id = ? ORDER BY n").bind(id).all<PostImage>()).results;

const log = (db: D1Database, postId: string, nickId: string, act: string, why: string | null, at: number) =>
  db.prepare("INSERT INTO blog_post_log (post_id, nick_id, act, why, at) VALUES (?, ?, ?, ?, ?)").bind(postId, nickId, act, why, at);

/** POST /post/mine。本人が消した物 (why = NULL) は出さない。運営が消した物 (why = ["deleted:…"]、P-35b) は訳を本人に見せるため出す */
export async function postMine(db: D1Database, nickId: string): Promise<{ posts: PostSummary[] }> {
  const rows = (await db.prepare(`SELECT ${COLS} FROM blog_posts WHERE nick_id = ? AND (status != 'deleted' OR why IS NOT NULL) ORDER BY updated DESC LIMIT 200`).bind(nickId).all<PostRow>()).results;
  const counts = new Map<string, number>();
  if (rows.length) {
    const c = await db.prepare("SELECT post_id, count(*) AS n FROM blog_post_images WHERE nick_id = ? GROUP BY post_id").bind(nickId).all<{ post_id: string; n: number }>();
    for (const r of c.results) counts.set(r.post_id, r.n);
  }
  return { posts: rows.map((r) => summaryOf(r, counts.get(r.id) ?? 0)) };
}

/** POST /post/get { id } */
export async function postGet(db: D1Database, body: Record<string, unknown>, nickId: string): Promise<{ post: Post } | Fail> {
  if (typeof body.id !== "string" || !POST_ID_RE.test(body.id)) return { error: "bad" };
  const r = await ownPost(db, body.id, nickId);
  if (!r || r.status === "deleted") return { error: "not-found" };
  return { post: postOf(r, await imagesOf(db, r.id)) };
}

/**
 * POST /post/save { id?, lang, title, md }。描くのはここで 1 回 (P-22)。
 * 見る待ちを直したら書きかけに戻す (確かめていない中身を URL で見せない)。出した記事は published のまま、出した版は変わらない。直し待ちは解く (投稿し直しで流れる)
 */
export async function postSave(db: D1Database, body: Record<string, unknown>, nickId: string, ip: string, now: number): Promise<{ post: PostSummary } | Fail> {
  const { title, md, lang } = body;
  const tag = isTag(body.tag) ? body.tag : null; // 3 つの外・無しは前の値のまま (P-24)
  // サムネ (P-27): 66 通り (isThumbChoice) の名前は置く・"" はおまかせ (null) に戻す・無い / ほかの値は前のまま
  const thumbIn: string | null | undefined = isThumbChoice(body.thumb) ? body.thumb : body.thumb === "" ? null : undefined;
  if (typeof title !== "string" || typeof md !== "string" || !isLang(lang)) return { error: "bad" };
  if (title.length > 400 || [...md].length > LIMITS.postMaxChars.v * 2) return { error: "too-big" };
  if (body.id === undefined || body.id === null || body.id === "") {
    const ih = await ipHash(ip);
    const [byIp, open] = await Promise.all([
      db.prepare("SELECT count(*) AS n, min(created) AS first FROM blog_posts WHERE ip_hash = ? AND created > ?").bind(ih, now - 3600e3).first<{ n: number; first: number | null }>(),
      db.prepare("SELECT count(*) AS n FROM blog_posts WHERE nick_id = ? AND status IN ('draft', 'pending', 'no')").bind(nickId).first<{ n: number }>(),
    ]);
    if ((byIp?.n ?? 0) >= LIMITS.postNewPerHour.v) return { error: "limit", retryAfter: Math.max(1, Math.ceil(((byIp?.first ?? now) + 3600e3 - now) / 1000)) };
    if ((open?.n ?? 0) >= LIMITS.postOpenMax.v) return { error: "limit" };
    const id = newPostId();
    const html = renderUgc(id, md, lang);
    await db.batch([
      db.prepare("INSERT INTO blog_posts (id, nick_id, lang, tag, thumb, title, md, html, status, created, updated, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)").bind(id, nickId, lang, tag, thumbIn ?? null, title, md, unsafeHtml(html) ? "" : html, now, now, ih),
      log(db, id, nickId, "create", null, now),
    ]);
    const r = await ownPost(db, id, nickId);
    return { post: summaryOf(r!, 0) };
  }
  if (typeof body.id !== "string" || !POST_ID_RE.test(body.id)) return { error: "bad" };
  const r = await ownPost(db, body.id, nickId);
  if (!r) return { error: "not-found" };
  if (r.status === "deleted") return { error: "state" };
  const wait = r.updated + LIMITS.postSaveGapMs.v - now;
  if (wait > 0) return { error: "limit", retryAfter: Math.ceil(wait / 1000) };
  const html = renderUgc(r.id, md, lang);
  const changed = title !== r.title || md !== r.md || lang !== r.lang;
  const status = r.status === "pending" && changed ? "draft" : r.status;
  const rePending = r.status === "published" && changed ? 0 : r.re_pending;
  const tagNow = tag ?? r.tag ?? null;
  const thumbNow = thumbIn === undefined ? (r.thumb ?? null) : thumbIn;
  await db.prepare("UPDATE blog_posts SET lang = ?, tag = ?, thumb = ?, title = ?, md = ?, html = ?, status = ?, re_pending = ?, updated = ? WHERE id = ?")
    .bind(lang, tagNow, thumbNow, title, md, unsafeHtml(html) ? "" : html, status, rePending, now, r.id).run();
  const n = await db.prepare("SELECT count(*) AS n FROM blog_post_images WHERE post_id = ?").bind(r.id).first<{ n: number }>();
  return { post: summaryOf({ ...r, lang, tag: tagNow, thumb: thumbNow, title, md, html, status, re_pending: rePending, updated: now }, n?.n ?? 0) };
}

/** 投稿の結果 (Discord の流しに渡す物も添える) */
export type SubmitOut = { status: "pending" | "no" | "published"; rePending: boolean; why: string[] };
/** wasPub = 出した記事の直し (前から出していた) */
export type SubmitDone = SubmitOut & { row: PostRow; first: boolean; wasPub: boolean; imageCount: number };

/** POST /post/submit { id }。保存済みの中身を P-37 で見る。1 人 前の投稿から 60 秒 (通った・落ちたの両方を数える、P-40。12-06 までは 1 日 3 回) */
export async function postSubmit(db: D1Database, body: Record<string, unknown>, nickId: string, now: number): Promise<SubmitDone | Fail> {
  if (typeof body.id !== "string" || !POST_ID_RE.test(body.id)) return { error: "bad" };
  const r = await ownPost(db, body.id, nickId);
  if (!r) return { error: "not-found" };
  if (r.status === "deleted" || r.status === "hidden") return { error: "state" };
  const last = await db.prepare("SELECT max(at) AS at FROM blog_post_log WHERE nick_id = ? AND act IN ('submit', 'no') AND at > ?").bind(nickId, now - LIMITS.postSubmitGapMs.v).first<{ at: number | null }>();
  if (last?.at != null) return { error: "limit", retryAfter: Math.max(1, Math.ceil((last.at + LIMITS.postSubmitGapMs.v - now) / 1000)) };
  const images = await imagesOf(db, r.id);
  const why: string[] = checkPost(r.title, r.md, new Set(images.map((x) => x.n)), r.tag);
  if (!why.includes("markup") && (!r.html || unsafeHtml(r.html))) why.push("markup");
  const pass = why.length === 0;
  const pub = r.status === "published";
  const first = !pub && r.submitted_at == null;
  if (!pass) {
    // 落ちた: 出した記事の直しなら出した版のまま (P-34)
    const status: SubmitOut["status"] = pub ? "published" : "no";
    await db.batch([
      db.prepare("UPDATE blog_posts SET status = ?, re_pending = 0, why = ?, submitted_at = ? WHERE id = ?").bind(status, JSON.stringify(why), now, r.id),
      log(db, r.id, nickId, "no", why.join(","), now),
    ]);
    return { status, rePending: false, why, row: { ...r, status, re_pending: 0, submitted_at: now }, first, wasPub: pub, imageCount: images.length };
  }
  // 通った = その場で出す (P-34、運営の「出す」は待たない)。使っていない画像はここで消す
  const keep = [...new Set(imageNumsOf(r.md))];
  await db.batch([
    db.prepare("UPDATE blog_posts SET pub_title = title, pub_md = md, pub_html = html, status = 'published', re_pending = 0, why = NULL, submitted_at = ?, published_at = coalesce(published_at, ?), pub_updated = ? WHERE id = ?").bind(now, now, now, r.id),
    keep.length
      ? db.prepare(`DELETE FROM blog_post_images WHERE post_id = ? AND n NOT IN (${keep.map(() => "?").join(", ")})`).bind(r.id, ...keep)
      : db.prepare("DELETE FROM blog_post_images WHERE post_id = ?").bind(r.id),
    log(db, r.id, nickId, "submit", null, now),
    log(db, r.id, nickId, "publish", null, now),
  ]);
  const row: PostRow = { ...r, status: "published", re_pending: 0, why: null, submitted_at: now, published_at: r.published_at ?? now, pub_updated: now, pub_title: r.title, pub_md: r.md, pub_html: r.html };
  return { status: "published", rePending: false, why, row, first, wasPub: pub, imageCount: keep.length ? images.filter((x) => keep.includes(x.n)).length : 0 };
}

/** POST /post/delete { id } (P-35): 本文・出した版・画像をすぐ消し、行は札だけ残す */
/** react = いいね・コメントの表がある (POST_REACT=1、0003 を当てた後) 時はそれも消す (P-75) */
export async function postDelete(db: D1Database, body: Record<string, unknown>, nickId: string, now: number, react = false): Promise<{ ok: true } | Fail> {
  if (typeof body.id !== "string" || !POST_ID_RE.test(body.id)) return { error: "bad" };
  const r = await ownPost(db, body.id, nickId);
  if (!r || r.status === "deleted") return { error: "not-found" };
  await db.batch([
    db.prepare("UPDATE blog_posts SET status = 'deleted', md = '', html = '', pub_title = NULL, pub_md = NULL, pub_html = NULL, re_pending = 0, why = NULL, updated = ? WHERE id = ?").bind(now, r.id),
    db.prepare("DELETE FROM blog_post_images WHERE post_id = ?").bind(r.id),
    log(db, r.id, nickId, "delete", null, now),
    ...(react ? dropReactions(db, r.id) : []),
  ]);
  return { ok: true };
}

/** 頭の字 (OGP・一覧の抜き書き): HTML の字だけ n 字 */
export const excerptOf = (html: string, n = 120): string => [...html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("");

/** 名前の横の称号 (D-54・P-08): 選んだ札、無ければ一番上の札 (daily/api.ts の称号の選び方と同じ) */
export type TitleTag = { ja: string; en: string; rank: number } | null;

/** 書いた人の名前と称号 (記録の D1 の daily_nicks・daily_awards。記事の D1 とは JOIN できないので別に読む) */
export async function authorsOf(logs: D1Database, nickIds: readonly string[]): Promise<Map<string, { name: string; title: TitleTag }>> {
  const ids = [...new Set(nickIds)].slice(0, 90);
  const out = new Map<string, { name: string; title: TitleTag }>();
  if (!ids.length) return out;
  const q = ids.map(() => "?").join(", ");
  const [nicks, awards] = await Promise.all([
    logs.prepare(`SELECT id, name, title_pick FROM daily_nicks WHERE id IN (${q})`).bind(...ids).all<{ id: string; name: string; title_pick: string | null }>(),
    logs.prepare(`SELECT nick_id, title_id, ja, en, rank FROM daily_awards WHERE nick_id IN (${q}) ORDER BY rank DESC`).bind(...ids).all<{ nick_id: string; title_id: string; ja: string; en: string; rank: number }>(),
  ]);
  for (const n of nicks.results) {
    const mine = awards.results.filter((a) => a.nick_id === n.id);
    const a = mine.find((x) => x.title_id === n.title_pick) ?? mine[0];
    out.set(n.id, { name: n.name, title: a ? { ja: a.ja, en: a.en ?? a.ja, rank: a.rank ?? 0 } : null });
  }
  return out;
}

/** GET /post/list.json?lang=&n= (出した物だけ、P-100) */
export async function postList(db: D1Database, logs: D1Database, lang: Lang | null, n: number): Promise<{ posts: Array<{ id: string; lang: Lang; tag: PostTag | null; thumb: string | null; title: string; author: string; title_pick: TitleTag; publishedAt: number; pubUpdated: number; excerpt: string; cover: string | null }> }> {
  const rows = (await db.prepare(
    `SELECT id, nick_id, lang, tag, thumb, pub_title, pub_md, pub_html, published_at, pub_updated FROM blog_posts
      WHERE status = 'published' ${lang ? "AND lang = ?" : ""} ORDER BY published_at DESC LIMIT ?`,
  ).bind(...(lang ? [lang, n] : [n])).all<{ id: string; nick_id: string; lang: string; tag: string | null; thumb: string | null; pub_title: string; pub_md: string; pub_html: string; published_at: number; pub_updated: number }>()).results;
  const who = await authorsOf(logs, rows.map((r) => r.nick_id));
  return {
    posts: rows.map((r) => {
      const img = /!\[[^\]]*\]\(i\/(\d+)\)/.exec(r.pub_md ?? "");
      const w = who.get(r.nick_id);
      return {
        id: r.id, lang: isLang(r.lang) ? r.lang : "ja", tag: isTag(r.tag) ? r.tag : null, thumb: isThumbChoice(r.thumb) ? r.thumb : null, title: r.pub_title ?? "", author: w?.name ?? "?", title_pick: w?.title ?? null,
        publishedAt: r.published_at, pubUpdated: r.pub_updated, excerpt: excerptOf(r.pub_html ?? ""), cover: img ? `/blog/u/${r.id}/i/${img[1]}` : null,
      };
    }),
  };
}
