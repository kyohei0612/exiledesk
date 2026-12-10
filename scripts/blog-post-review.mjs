#!/usr/bin/env node
/**
 * blog-post-review.mjs — 人の記事を出す・隠す・戻す (設計図 docs/spec/post.md P-34 = 台本。鍵の口を増やさない Y-91)。
 *   node scripts/blog-post-review.mjs <id> show                … 状態を見るだけ (読み)
 *   node scripts/blog-post-review.mjs <id> publish             … 出す: 出した版 (pub_*) ← 最新 (title / md / html)・published・直し待ちを解く・使っていない画像を消す
 *   node scripts/blog-post-review.mjs <id> hide "訳"           … 隠す: hidden・訳を why に "hidden:<訳>" (本人の画面に出る)。本文は残す (P-35)
 *   node scripts/blog-post-review.mjs <id> unhide              … 戻す: 出した版があれば published、無ければ書きかけ (draft、本人が投稿し直す。見る待ちには戻さない P-34)
 * 行き先は本番の記事の D1 exiledesk-posts (P-95 で記録の D1 と分けた。オーナーの wrangler の login、下の postsD1 = _d1-shim.mjs の wrangler() を通す)。本番へ書くのはオーナーかブラックで、印が要る (_marks.mjs の d1WriteGate)。
 * EXILEDESK_D1_LOCAL=<置き場> と EXILEDESK_POSTS_CONFIG=<POSTS を足した設定> の時は手元の D1 に読み書きする (scripts/dev-post-servers.mjs が出す)。読むページの端のキャッシュ (5 分) は待てば替わる
 */
import { pathToFileURL } from "node:url";
import path from "node:path";

const ACTS = new Set(["show", "publish", "hide", "unhide"]);
/** 置く HTML に入ってはいけない物 (P-102、server/live/src/post/model.ts の unsafeHtml と同じ) */
const unsafeHtml = (html) => /<script|<svg|<iframe|<object|<embed|\son[a-z]+\s*=|javascript:/i.test(html);
const imageNums = (md) => [...String(md ?? "").matchAll(/!\[[^\]]*\]\(i\/(\d+)\)/g)].map((m) => Number(m[1]));

/** 1 本に 1 つの手。db は D1 の形 (prepare・bind・first・all・batch)。返り = { ok, msg } */
export async function review(db, id, act, why = "", now = Date.now()) {
  if (!/^[A-Za-z0-9]{10}$/.test(id ?? "")) return { ok: false, msg: "id は 10 字の英数字" };
  if (!ACTS.has(act)) return { ok: false, msg: `手は ${[...ACTS].join(" / ")}` };
  const r = await db.prepare("SELECT id, nick_id, lang, title, md, html, pub_md, status, re_pending, why, published_at, pub_updated FROM blog_posts WHERE id = ?").bind(id).first();
  if (!r) return { ok: false, msg: `記事 ${id} が無い` };
  const log = (a, w) => db.prepare("INSERT INTO blog_post_log (post_id, nick_id, act, why, at) VALUES (?, ?, ?, ?, ?)").bind(id, r.nick_id, a, w, now);
  const state = `${r.status}${r.re_pending ? " (直し待ち)" : ""}`;
  if (act === "show") {
    const imgs = await db.prepare("SELECT n, bytes FROM blog_post_images WHERE post_id = ? ORDER BY n").bind(id).all();
    return { ok: true, msg: `${id} ${state} · ${r.lang} · 「${r.title}」 · 画像 ${imgs.results.length} 枚 · 訳 ${r.why ?? "なし"} · 出した日 ${r.published_at ? new Date(r.published_at).toISOString() : "—"}` };
  }
  if (act === "publish") {
    if (!["pending", "published", "hidden"].includes(r.status)) return { ok: false, msg: `今 ${state}。出せるのは見る待ち・出した (直し待ち)・隠した物だけ` };
    if (r.status === "published" && !r.re_pending) return { ok: false, msg: "出した版は最新と同じ (直し待ちでない)" };
    if (!r.html || unsafeHtml(r.html)) return { ok: false, msg: "html が空か、入ってはいけない物がある (P-102)。出さない" };
    const keep = [...new Set(imageNums(r.md))];
    await db.batch([
      db.prepare("UPDATE blog_posts SET pub_title = title, pub_md = md, pub_html = html, status = 'published', re_pending = 0, why = NULL, published_at = coalesce(published_at, ?), pub_updated = ? WHERE id = ?").bind(now, now, id),
      keep.length
        ? db.prepare(`DELETE FROM blog_post_images WHERE post_id = ? AND n NOT IN (${keep.map(() => "?").join(", ")})`).bind(id, ...keep)
        : db.prepare("DELETE FROM blog_post_images WHERE post_id = ?").bind(id),
      log("publish", null),
    ]);
    return { ok: true, msg: `${id} を出した (前は ${state})。/blog/u/${id}/ は端のキャッシュが切れる 5 分のうちに替わる` };
  }
  if (act === "hide") {
    if (r.status === "deleted" || r.status === "hidden") return { ok: false, msg: `今 ${state}。隠せない` };
    const w = String(why ?? "").trim().slice(0, 200);
    if (!w) return { ok: false, msg: "隠す訳を 1 言 (本人の画面に出る)" };
    await db.batch([
      db.prepare("UPDATE blog_posts SET status = 'hidden', re_pending = 0, why = ? WHERE id = ?").bind(JSON.stringify([`hidden:${w}`]), id),
      log("hide", w),
    ]);
    return { ok: true, msg: `${id} を隠した (前は ${state})` };
  }
  // unhide
  if (r.status !== "hidden") return { ok: false, msg: `今 ${state}。戻すのは隠した物だけ` };
  const to = r.pub_md != null ? "published" : "draft"; // 運営の見る待ち (pending) は 12-06 に終わった (P-34)。出した版が無ければ本人の書きかけへ
  await db.batch([
    db.prepare("UPDATE blog_posts SET status = ?, why = NULL WHERE id = ?").bind(to, id),
    log("unhide", null),
  ]);
  return { ok: true, msg: `${id} を戻した → ${to}` };
}

/**
 * 記事の D1 (exiledesk-posts) を wrangler で読み書きする D1 の形。_d1-shim.mjs の wrangler() を通す = 本番への書き込みは印の関所 (Y-96) を通る。
 * 読みは 1 文ずつ --command、書き (batch) はまとめて 1 つの --file (途中で落ちれば全部戻る)。_d1-shim.mjs の remoteD1 と同じ形で、名前だけ記事の D1
 */
export async function postsD1() {
  const { wrangler, inline } = await import("./_d1-shim.mjs");
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const local = process.env.EXILEDESK_D1_LOCAL || null, cfg = process.env.EXILEDESK_POSTS_CONFIG || null;
  const where = [...(local ? ["--local", "--persist-to", local] : ["--remote"]), ...(cfg ? ["-c", cfg] : [])];
  const run = (args) => {
    const out = wrangler(["d1", "execute", "exiledesk-posts", ...where, "--json", ...args]);
    const j = JSON.parse(out.slice(out.indexOf("[")));
    if (!Array.isArray(j) || j.some((x) => x.success === false)) throw new Error(`d1: ${out.slice(0, 300)}`);
    return j;
  };
  const read = (sql) => run(["--command", sql])[0]?.results ?? [];
  const write = (lines) => {
    const dir = mkdtempSync(path.join(tmpdir(), "exiledesk-posts-"));
    const f = path.join(dir, "write.sql");
    try {
      writeFileSync(f, lines.map((l) => l.trim().replace(/;$/, "") + ";").join("\n") + "\n");
      run(["--file", f, "--yes"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const mk = (sql, args) => ({
    bind: (...a) => mk(sql, a),
    first: async () => read(inline(sql, args))[0] ?? null,
    all: async () => ({ results: read(inline(sql, args)), success: true }),
    run: async () => (write([inline(sql, args)]), { success: true }),
    _sql: () => inline(sql, args),
  });
  const db = { prepare: (sql) => mk(sql, []), batch: async (stmts) => (write(stmts.map((x) => x._sql())), stmts.map(() => ({ success: true }))) };
  return { db, target: local ? `手元の D1 (${local})` : "本番の記事の D1 exiledesk-posts" };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [id, act, why] = process.argv.slice(2);
  if (!id || !act) {
    console.log("使い方: node scripts/blog-post-review.mjs <id> show|publish|hide|unhide [\"訳\"]  (手元の D1 は EXILEDESK_D1_LOCAL=<置き場> EXILEDESK_POSTS_CONFIG=<設定>)");
    process.exit(1);
  }
  const { db, target } = await postsD1();
  console.log(`行き先: ${target}`);
  const out = await review(db, id, act, why);
  console.log(out.msg);
  process.exit(out.ok ? 0 : 1);
}
