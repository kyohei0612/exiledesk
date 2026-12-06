#!/usr/bin/env node
/**
 * blog-post-tag-fill.mjs — タグの無い人の記事に「初心者向け」(beginner) を付ける (設計図 docs/spec/post.md P-24、1 回きりの台本)。
 * オーナー 12-06「タグは整理したいから既存のタグ削除で全部初心者タグつけといて」(ブラック 264 経由)。
 *   node scripts/blog-post-tag-fill.mjs          … 数えるだけ (読み): 付ける記事の id・状態・題を並べる
 *   node scripts/blog-post-tag-fill.mjs --write  … 付ける: tag が NULL (か 3 つの外) で消していない記事を beginner に。blog_post_log に act = tag を 1 行ずつ
 * 行き先は blog-post-review.mjs の postsD1 と同じ (本番の記事の D1 exiledesk-posts、_d1-shim.mjs の wrangler() = 印の関所 Y-96)。
 * EXILEDESK_D1_LOCAL・EXILEDESK_POSTS_CONFIG で手元の D1。tag の列 (migrations-posts/0002_tag.sql、サーバー管理人) が無い D1 では止まる。
 * 本文・出した版・updated は変えない (直した事にしない)。読むページ・list.json は端のキャッシュが切れる 5 分のうちに替わる
 */
import { pathToFileURL } from "node:url";
import path from "node:path";

const TAGS = ["beginner", "advanced", "farming"];

/** 付ける記事を探し、write なら付ける。返り = { ok, msg, n } */
export async function fillTags(db, write, now = Date.now()) {
  const cols = (await db.prepare("SELECT name FROM pragma_table_info('blog_posts')").all()).results.map((c) => c.name);
  if (!cols.includes("tag")) return { ok: false, n: 0, msg: "blog_posts に tag の列が無い。先に migrations-posts/0002_tag.sql を当てる (サーバー管理人)" };
  const where = `status != 'deleted' AND (tag IS NULL OR tag NOT IN (${TAGS.map((t) => `'${t}'`).join(", ")}))`;
  const rows = (await db.prepare(`SELECT id, nick_id, status, title FROM blog_posts WHERE ${where} ORDER BY created`).all()).results;
  const list = rows.map((r) => `  ${r.id} ${r.status} 「${r.title}」`).join("\n");
  if (!rows.length) return { ok: true, n: 0, msg: "付ける記事は 0 本 (みなタグあり)" };
  if (!write) return { ok: true, n: rows.length, msg: `付ける記事 ${rows.length} 本 (まだ書いていない。--write で付ける)\n${list}` };
  await db.batch([
    db.prepare(`UPDATE blog_posts SET tag = 'beginner' WHERE ${where}`),
    ...rows.map((r) => db.prepare("INSERT INTO blog_post_log (post_id, nick_id, act, why, at) VALUES (?, ?, 'tag', 'beginner', ?)").bind(r.id, r.nick_id, now)),
  ]);
  return { ok: true, n: rows.length, msg: `${rows.length} 本に初心者向け (beginner) を付けた\n${list}` };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const write = process.argv.includes("--write");
  const { postsD1 } = await import("./blog-post-review.mjs");
  const { db, target } = await postsD1();
  console.log(`行き先: ${target}${write ? " (書く)" : " (数えるだけ)"}`);
  const out = await fillTags(db, write);
  console.log(out.msg);
  process.exit(out.ok ? 0 : 1);
}
