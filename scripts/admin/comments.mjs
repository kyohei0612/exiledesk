/**
 * admin/comments.mjs — 管理画面の記事のタブのコメント (設計図 post.md P-75・Y-113 ③・Y-112)。
 *   読む = D1 exiledesk-posts の blog_post_comments の新しい順 300 件 (隠した・消した物も)。表が無い (0003 を当てる前) 時は空で返す。
 *   書く = 隠す (hidden)・戻す (ok)・消す (deleted、本文を空に。返信のある親は「消されたコメント」の札になる)。記事の comments の数も数え直す (live の post/react.ts と同じ SQL)。
 *   書く前に今の行を読み、記録 (log.mjs) に書けた時だけ書く。記録の kind は post (Y-113 ③ の名乗り = 記事と同じ)、target = blog_post_comments:<cid>。
 *   消すは本文を控え (data-cache/admin/comments-backup/<cid>.json) へ置いてから。戻しは隠す ↔ 戻すだけ (消したコメントは戻さない)。
 *   利用者の IP・端末の印は画面へ出さない (Y-62)。本文は文字のまま返す (画面が文字だけで出す、Y-112 ⑥)。
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, logBefore, logDone } from "./log.mjs";
import { cached, dropCache } from "./wr.mjs";

const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
export const COMMENT_ID_RE = /^[A-Za-z0-9]{12}$/;
const ACT_STATE = { hide: "hidden", unhide: "ok", delete: "deleted" };
/** 戻し (Y-112 ③): 隠した ↔ 戻した */
export const UNDO_COMMENT = { hide: "unhide", unhide: "hide" };

/** 表があるか (本番は出しの時に 0003 を当てる。前は一覧を空に) */
const hasTable = async (src) => (await src.d1Read("exiledesk-posts", "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'blog_post_comments'")).length > 0;

/** 一覧 = [{ id, postId, postTitle, parent, nick, body, state, at }] 新しい順 */
export async function commentList(src, refresh) {
  const c = await cached("comments", refresh, async () => {
    if (!(await hasTable(src))) return [];
    const rows = await src.d1Read("exiledesk-posts", "SELECT c.id, c.post_id, c.parent, c.nick_id, c.body, c.state, c.at, p.pub_title AS title FROM blog_post_comments c LEFT JOIN blog_posts p ON p.id = c.post_id ORDER BY c.at DESC LIMIT 300");
    const ids = [...new Set(rows.map((r) => r.nick_id).filter(Boolean))];
    const names = ids.length ? await src.d1Read("exiledesk-logs", `SELECT id, name FROM daily_nicks WHERE id IN (${ids.map(q).join(", ")})`) : [];
    const by = Object.fromEntries(names.map((n) => [n.id, n.name]));
    return rows.map((r) => ({ id: r.id, postId: r.post_id, postTitle: r.title ?? null, parent: r.parent ?? null, nick: by[r.nick_id] ?? null, body: r.body, state: r.state, at: r.at }));
  }, { disk: !src.fake });
  return c.data;
}

const rowOf = async (src, cid) => (await src.d1Read("exiledesk-posts", `SELECT id, post_id, nick_id, body, state, at FROM blog_post_comments WHERE id = ${q(cid)}`))[0] ?? null;

/**
 * 隠す・戻す・消す。deps = write.mjs の { withWrite, HttpError, by } (書く名乗りと誤りの形をそろえる)。
 * 記事が消えた後のコメントは記事の消しで一緒に消える (P-75) ので、ここに来るのは残っている物だけ
 */
export async function commentAct(ctx, cid, b, deps, tag = "") {
  const { withWrite, HttpError, by } = deps;
  if (!COMMENT_ID_RE.test(cid ?? "")) throw new HttpError(400, "コメントの id は 12 字の英数字");
  const to = ACT_STATE[b.act];
  if (!to) throw new HttpError(400, "act は hide / unhide / delete");
  const r = await rowOf(ctx.src, cid);
  if (!r) throw new HttpError(404, "そのコメントが無い");
  if (r.state === "deleted") throw new HttpError(409, "もう消してある");
  if (r.state === to) throw new HttpError(409, `もう ${to}`);
  let backup = null;
  if (b.act === "delete") {
    const dir = join(ADMIN_DIR, "comments-backup");
    mkdirSync(dir, { recursive: true }); // 控えに書けなければここで投げて消さない
    writeFileSync(join(dir, `${cid}.json`), JSON.stringify({ savedAt: new Date().toISOString(), comment: r }, null, 1));
    backup = `data-cache/admin/comments-backup/${cid}.json`;
  }
  const before = { state: r.state, post: r.post_id, ...(b.act === "delete" ? { chars: [...r.body].length, backup } : {}) };
  const logId = logBefore({ by: by, kind: "post", what: `コメント ${b.act}${tag ? ` ${tag}` : ""}`, target: `blog_post_comments:${cid}`, before, after: { act: `comment-${b.act}`, state: to }, bookmark: null });
  try {
    await withWrite(ctx, "post", async () => {
      const db = await ctx.src.writer("exiledesk-posts");
      await db.batch([
        b.act === "delete"
          ? db.prepare("UPDATE blog_post_comments SET state = 'deleted', body = '' WHERE id = ?").bind(cid)
          : db.prepare("UPDATE blog_post_comments SET state = ? WHERE id = ?").bind(to, cid),
        // ?1 は使わない (postsD1 の inline は ? を順に埋める)
        db.prepare("UPDATE blog_posts SET comments = (SELECT count(*) FROM blog_post_comments WHERE post_id = ? AND state = 'ok') WHERE id = ?").bind(r.post_id, r.post_id),
      ]);
    });
    const after = await rowOf(ctx.src, cid);
    const ok = after?.state === to;
    logDone(logId, ok, ok ? "" : `書いた後に読んだ状態が ${after?.state ?? "無い"}`);
    dropCache("comments");
    if (!ok) throw new HttpError(409, "書いた後の状態が合わない (取り直して見る)");
    return { ok: true, logId, ...(backup ? { backup } : {}) };
  } catch (e) {
    if (!(e instanceof HttpError)) { logDone(logId, false, e.message); dropCache("comments"); }
    throw e;
  }
}

/** 記事を運営が消す時 (P-35b・P-75): その記事のいいね・コメントも消す文 (表が無ければ空)。コメントの本文は控えの post.json に入れる */
export async function reactionsOf(src, id) {
  if (!(await hasTable(src))) return null;
  return src.d1Read("exiledesk-posts", `SELECT id, parent, nick_id, body, state, at FROM blog_post_comments WHERE post_id = ${q(id)} ORDER BY at`);
}
export const dropReactions = (db, id) => [
  db.prepare("DELETE FROM blog_post_likes WHERE post_id = ?").bind(id),
  db.prepare("DELETE FROM blog_post_comments WHERE post_id = ?").bind(id),
  db.prepare("DELETE FROM blog_post_views WHERE post_id = ?").bind(id), // 閲覧数 (P-79、0004。0003 と同じ出しで当てる)
  db.prepare("UPDATE blog_posts SET likes = 0, comments = 0, views = 0 WHERE id = ?").bind(id),
];
