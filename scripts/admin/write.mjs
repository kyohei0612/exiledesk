/**
 * admin/write.mjs — 管理画面の書く口 (設計図 Y-111〜Y-113・D-20d・P-34・P-35b・R-20)。
 *   書くは 1 つずつ順に (serial = 待ち行列 1 本)。書く前にその行・その鍵の今の値を読み、記録 (log.mjs の logBefore) に書けた時だけ本番へ書き、logDone で結果を足す (Y-112 ②)。
 *   本番へ書く道は 4 つだけ: 返事 = reply-put の replyPut() (R-20、記録は台本の中)、箱 = _d1-shim の remoteD1() (= wrangler())、記事 = blog-post-review の review() と postsD1() (P-34・P-35b)、
 *   次のお題の差し替え = daily-roll.mjs --d1 --redo (D-59 の直す口、Y-113 ④。守りは台本の中)。まとめて済み (doneBulk) は手元のファイルだけ。
 *   書く間だけ process.env に EXILEDESK_ADMIN_WRITE=<reply|box|post|topic> と EXILEDESK_ADMIN_NONCE を置く (Y-113 の例外の名乗り、_marks.mjs の adminWrite が合言葉のファイルと照らす)。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ensureDir, logBefore, logDone, readLog } from "./log.mjs";
import { ID_RE, POST_ID_RE, doneFile, holdFile, readDone, readHolds, topicList } from "./read.mjs";
import { LOCAL, dropCache } from "./wr.mjs";
import { bgClear, bgFail, bgRunning, bgStart } from "./reply-bg.mjs";
export { bgBusy, bgList } from "./reply-bg.mjs";

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg) => new HttpError(400, msg);
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const parse = (s, d = null) => { try { return typeof s === "string" ? JSON.parse(s) : s ?? d; } catch { return d; } };

let chain = Promise.resolve();
/** 書くは 1 つずつ (Y-111) */
export function serial(fn) {
  const p = chain.then(fn, fn);
  chain = p.catch(() => {});
  return p;
}

/** 書く間だけ例外の名乗りを置く (Y-113)。作り物は本番に行かないので置かない */
async function withWrite(ctx, kind, fn) {
  if (ctx.src.fake) return fn();
  process.env.EXILEDESK_ADMIN_WRITE = kind;
  process.env.EXILEDESK_ADMIN_NONCE = ctx.nonce;
  try { return await fn(); }
  finally { delete process.env.EXILEDESK_ADMIN_WRITE; delete process.env.EXILEDESK_ADMIN_NONCE; }
}
const by = (ctx) => (ctx.src.fake ? "fake" : "admin");

/* ---- 保留 (手元のファイルだけ、本番に書かない) ---- */
export function hold(ctx, b, feedback) {
  if (!ID_RE.test(b.id ?? "")) throw bad("id の形が違う");
  const h = readHolds();
  if (b.on) h[b.id] = { at: Date.now(), imgs: feedback.find((f) => f.id === b.id)?.images.length ?? 0 };
  else delete h[b.id];
  ensureDir();
  writeFileSync(holdFile(), JSON.stringify(h));
  return { ok: true, hold: !!b.on };
}

/** 返事なしで済み (保留と同じく手元のファイルだけ、本番に書かない) */
export function done(ctx, id, b) {
  if (!ID_RE.test(id ?? "")) throw bad("id の形が違う");
  const d = readDone();
  if (b.on) d[id] = Date.now();
  else delete d[id];
  ensureDir();
  writeFileSync(doneFile(), JSON.stringify(d));
  return { ok: true, done: !!b.on };
}

/** まとめて済み (要望をメールのように選んで済みにする、12-06)。手元のファイルだけ。記録に 1 行 (戻すは記録から) */
export function doneBulk(ctx, b) {
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(String))] : [];
  if (!ids.length || ids.length > 200 || !ids.every((id) => ID_RE.test(id))) throw bad("ids は要望の id の配列 (200 件まで)");
  const on = b.on !== false;
  const d = readDone();
  const before = Object.fromEntries(ids.map((id) => [id, !!d[id]]));
  const logId = logBefore({ by: by(ctx), kind: "done", what: `要望 ${ids.length} 件を${on ? "済みに" : "済みから外す"}`, target: "done.json", before, after: Object.fromEntries(ids.map((id) => [id, on])) });
  for (const id of ids) { if (on) d[id] = d[id] ?? Date.now(); else delete d[id]; }
  ensureDir();
  writeFileSync(doneFile(), JSON.stringify(d));
  logDone(logId, true);
  return { ok: true, logId, n: ids.length, done: on };
}

/* ---- 返事 (R-20・D-20d の返事。台本 reply-put をそのまま回す) ---- */
const STEPS = ["put", "txt", "signal", "verify"];
export async function reply(ctx, b) {
  const kind = b.kind === "box" ? "box" : b.kind === "feedback" ? "feedback" : null;
  if (!kind) throw bad("kind は feedback か box");
  if (!ID_RE.test(b.id ?? "")) throw bad("id の形が違う");
  if (!b.resume && !String(b.ja ?? "").trim()) throw bad("返事の文 (日本語) が要る");
  const o = { kind, id: b.id, ja: String(b.ja ?? "").slice(0, 2000), en: String(b.en ?? "").slice(0, 2000), version: String(b.version ?? "").slice(0, 20), resume: !!b.resume, pop: b.pop !== false, signal: b.pop !== false }; // 強制ポップを外すと静かな返事 = 合図なし (U-36・R-20 の --no-pop)
  if (o.resume) { // 続きは置いた時の強制ポップの有無 (段の控え) に合わせる
    const f = join(ADMIN_DIR, `reply-${o.id}.json`);
    if ((existsSync(f) ? parse(readFileSync(f, "utf8"), {}) : null)?.pop === false) o.pop = o.signal = false;
  }
  const want = o.pop ? STEPS : ["put", "verify"];
  if (bgRunning(o.id)) throw new HttpError(409, "この返事は裏で合図・確かめを回している最中です (済んでから)");
  const say = [];
  try {
    // 印 (txt、静かな返事は put) まで回して返す。残りは裏の列 (reply-bg.mjs) で続け、止まったら済みのリストの行が赤くなる (R-20)
    const s = await withWrite(ctx, "reply", () => ctx.src.reply({ ...o, until: o.pop ? "txt" : "put" }, (m) => say.push(m)));
    dropCache("replies");
    const done = s?.done ?? [];
    const rest = want.filter((x) => !done.includes(x));
    if (!rest.length || LOCAL) { bgClear(o.id); return { ok: true, steps: done, pop: o.pop, ...(rest.length ? { note: "手元の D1 では合図と確かめはしない" } : {}) }; }
    const bg = bgStart(o.id, kind, rest, (say2) => ctx.src.reply({ ...o, resume: true }, say2), () => dropCache("replies"));
    return { ok: true, steps: done, pop: o.pop, bg };
  } catch (e) {
    dropCache("replies");
    const f = join(ADMIN_DIR, `reply-${o.id}.json`); // 台本の段の控え (--resume の元)
    const done = (existsSync(f) ? parse(readFileSync(f, "utf8"), {})?.done : null) ?? say.filter((m) => m.startsWith("済み: ")).map((m) => m.slice(4));
    const stoppedAt = want.find((x) => !done.includes(x)) ?? null;
    if (done.includes("put")) bgFail(o.id, kind, want.filter((x) => !done.includes(x)), stoppedAt, e.message); // KV にはある = 済みのリストに入るので、その行を赤くする
    return { ok: false, steps: done, stoppedAt, error: e.message };
  }
}

/* ---- 箱 (D-20d) ---- */
/** 状態ごとに許す手 (D-20d の表)。ok の「狙いを直す」は wait に戻す。used は見るだけ */
export const BOX_ACTS = { wait: ["note", "aims", "drop", "delete"], ok: ["note", "aims", "drop", "delete"], no: ["restore"], used: [] };
/** 15:30〜16:10 JST (抽選 D-84 と切り替えの前後) は手を止める */
export function lotteryWindow(now = Date.now()) {
  const m = Math.floor(now / 60000 + 540) % 1440;
  return m >= 930 && m < 970;
}
const boxRow = async (src, id) => (await src.d1Read("exiledesk-logs", `SELECT id, status, why, note, item FROM daily_box WHERE id = ${q(id)}`))[0] ?? null;

/** 箱の 1 行を before → after へ (after の欄だけ書く)。WHERE に今の状態を入れて、間に変わっていたら書かない */
async function boxWrite(ctx, id, before, after, what, now) {
  if (lotteryWindow(now)) throw new HttpError(409, "抽選の前後なので止めています");
  const sets = Object.keys(after).filter((k) => k !== "status" || after.status !== before.status);
  if (!sets.length) throw bad("変わる所が無い");
  const mark = await ctx.src.bookmark("exiledesk-logs");
  const logId = logBefore({ by: by(ctx), kind: "box", what, target: `daily_box:${id}`, before, after, bookmark: mark }); // 記録に書けなければここで投げて本番へ書かない
  try {
    await withWrite(ctx, "box", async () => {
      const db = await ctx.src.writer("exiledesk-logs");
      const set = sets.map((k) => `${k} = ?`).join(", ");
      await db.batch([db.prepare(`UPDATE daily_box SET ${set} WHERE id = ? AND status = ?`).bind(...sets.map((k) => after[k] ?? null), id, before.status)]);
    });
    const now2 = await boxRow(ctx.src, id);
    const ok = now2 && sets.every((k) => (now2[k] ?? null) === (after[k] ?? null));
    logDone(logId, !!ok, ok ? "" : "書いた後に読んだ値が合わない (間に変わった)");
    dropCache("box");
    if (!ok) throw new HttpError(409, "書いた後の値が合わない。間に変わったかもしれない (取り直して見る)");
    return { ok: true, logId, row: now2 };
  } catch (e) {
    if (!(e instanceof HttpError)) { logDone(logId, false, e.message); dropCache("box"); }
    throw e;
  }
}

export async function boxAct(ctx, id, b, now = ctx.now()) {
  if (!/^[A-Za-z0-9]{4,20}$/.test(id)) throw bad("id の形が違う");
  if (lotteryWindow(now)) throw new HttpError(409, "抽選の前後なので止めています");
  const r = await boxRow(ctx.src, id);
  if (!r) throw new HttpError(404, "その投稿が無い");
  const act = b.act;
  if (!(BOX_ACTS[r.status] ?? []).includes(act)) throw new HttpError(409, `今の状態 (${r.status}) ではその手 (${act}) は打てない (D-20d)`);
  const w = String(b.why ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  let after;
  if (act === "note") after = { status: r.status, note: String(b.note ?? "").slice(0, 100) };
  else if (act === "aims") {
    if (!Array.isArray(b.aims) || !b.aims.length) throw bad("狙いの配列が要る");
    const item = { ...(parse(r.item, {}) ?? {}), aims: b.aims };
    if (JSON.stringify(item).length > 4096) throw bad("狙いが大きすぎる");
    after = { status: "wait", item: JSON.stringify(item), why: null }; // 狙いを直したら wait に戻し、次の 9:00 の確かめに通し直す (D-20d)
  } else if (act === "drop") {
    after = { status: "no", why: w || "運営が落としました" }; // 訳は書かなくてよい (D-20d、オーナー 12-06「一々コメントしなくても消したい」)
  } else if (act === "delete") after = { status: "no", why: w ? `消した: ${w}` : "消した" }; // 新しい状態は作らない (D-20d)
  else if (act === "restore") after = { status: "wait", why: null };
  else throw bad("act は note / aims / drop / restore / delete");
  const before = Object.fromEntries(["status", ...Object.keys(after)].map((k) => [k, r[k] ?? null]));
  return boxWrite(ctx, id, before, after, `箱 ${act}`, now);
}

/* ---- 記事 (P-34 は review()、P-35b の消すは控えてから本人の消しと同じ SQL) ---- */
const postRow = async (src, id) => (await src.d1Read("exiledesk-posts", `SELECT id, nick_id, status, re_pending, why FROM blog_posts WHERE id = ${q(id)}`))[0] ?? null;

export async function postAct(ctx, id, b, tag = "") {
  if (!POST_ID_RE.test(id)) throw bad("id は 10 字の英数字");
  const r = await postRow(ctx.src, id);
  if (!r) throw new HttpError(404, "その記事が無い");
  if (b.act === "delete") return postDelete(ctx, id, r);
  if (!["publish", "hide", "unhide"].includes(b.act)) throw bad("act は publish / hide / unhide / delete");
  const why = String(b.why ?? "").trim().slice(0, 200);
  const before = { status: r.status, re_pending: r.re_pending, why: r.why };
  const logId = logBefore({ by: by(ctx), kind: "post", what: `記事 ${b.act}${tag ? ` ${tag}` : ""}`, target: `blog_posts:${id}`, before, after: { act: b.act, ...(why ? { why } : {}) }, bookmark: null });
  let out;
  try {
    const { review } = await import("../blog-post-review.mjs");
    out = await withWrite(ctx, "post", async () => review(await ctx.src.writer("exiledesk-posts"), id, b.act, why));
  } catch (e) { logDone(logId, false, e.message); dropCache("posts"); throw e; }
  logDone(logId, out.ok, out.msg);
  dropCache("posts");
  if (!out.ok) throw new HttpError(409, out.msg);
  return { ok: true, logId, msg: out.msg };
}

/** コメントを隠す・戻す・消す (P-75・Y-113 ③。中身は comments.mjs) */
export async function commentAct(ctx, cid, b, tag = "") {
  return (await import("./comments.mjs")).commentAct(ctx, cid, b, { withWrite, HttpError, by: by(ctx) }, tag);
}

const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
/** P-35b: 本文・出した版・画像を data-cache/admin/posts-backup/<id>/ へ控え、本人の消し (server/live/src/post/api.ts の postDelete) と同じに消す。訳は「運営が消しました」 */
async function postDelete(ctx, id, r) {
  if (r.status === "deleted") throw new HttpError(409, "もう消してある");
  const [full] = await ctx.src.d1Read("exiledesk-posts", `SELECT id, nick_id, lang, title, md, html, pub_title, pub_md, pub_html, status, re_pending, why, created, updated, submitted_at, published_at, pub_updated FROM blog_posts WHERE id = ${q(id)}`);
  const imgs = await ctx.src.d1Read("exiledesk-posts", `SELECT n, mime, w, h, bytes, created, hex(data) AS hex FROM blog_post_images WHERE post_id = ${q(id)} ORDER BY n`);
  const C = await import("./comments.mjs");
  const comments = await C.reactionsOf(ctx.src, id); // null = いいね・コメントの表がまだ無い (0003 の前)
  const dir = join(ADMIN_DIR, "posts-backup", id);
  mkdirSync(dir, { recursive: true }); // 控えに書けなければここで投げて消さない
  for (const im of imgs) writeFileSync(join(dir, `${im.n}.${EXT[im.mime] ?? "bin"}`), Buffer.from(im.hex, "hex"));
  writeFileSync(join(dir, "post.json"), JSON.stringify({ savedAt: new Date().toISOString(), post: full, images: imgs.map(({ hex, ...x }) => x), ...(comments ? { comments } : {}) }, null, 1));
  const why = "運営が消しました";
  const before = { status: r.status, re_pending: r.re_pending, why: r.why, images: imgs.length, backup: `data-cache/admin/posts-backup/${id}/` };
  const logId = logBefore({ by: by(ctx), kind: "post", what: "記事 delete", target: `blog_posts:${id}`, before, after: { act: "delete", status: "deleted", why }, bookmark: null });
  try {
    await withWrite(ctx, "post", async () => {
      const db = await ctx.src.writer("exiledesk-posts");
      const now = Date.now();
      await db.batch([
        db.prepare("UPDATE blog_posts SET status = 'deleted', md = '', html = '', pub_title = NULL, pub_md = NULL, pub_html = NULL, re_pending = 0, why = ?, updated = ? WHERE id = ?").bind(JSON.stringify([`deleted:${why}`]), now, id),
        db.prepare("DELETE FROM blog_post_images WHERE post_id = ?").bind(id),
        db.prepare("INSERT INTO blog_post_log (post_id, nick_id, act, why, at) VALUES (?, ?, 'delete', ?, ?)").bind(id, r.nick_id, why, now),
        ...(comments ? C.dropReactions(db, id) : []), // P-75: 記事を消したらいいね・コメントも
      ]);
    });
    const after = await postRow(ctx.src, id);
    const ok = after?.status === "deleted";
    logDone(logId, ok, ok ? "" : "消した後に読んだ状態が deleted でない");
    dropCache("posts", "comments");
    if (!ok) throw new HttpError(409, "消した後の状態が合わない (取り直して見る)");
    return { ok: true, logId, backup: before.backup };
  } catch (e) {
    if (!(e instanceof HttpError)) { logDone(logId, false, e.message); dropCache("posts"); }
    throw e;
  }
}

/* ---- 記録から戻す (Y-112 ③。戻しも記録に 1 行) ---- */
const UNDO_POST = { publish: ["hide", "運営が出したのを戻しました"], hide: ["unhide", ""], unhide: ["hide", "運営が戻したのを隠し直しました"] };
export async function undo(ctx, logId) {
  const all = readLog(5000);
  const e = all.find((x) => x.id === logId);
  if (!e) throw new HttpError(404, "その記録が無い");
  if (e.state !== "ok") throw new HttpError(409, "済んでいない記録は戻せない");
  if (all.some((x) => x.state === "ok" && String(x.what ?? "").includes(`(戻す ${logId})`))) throw new HttpError(409, "もう戻した");
  const tag = `(戻す ${logId})`;
  if (e.kind === "reply") {
    const key = e.target;
    if (!/^fbr:[A-Za-z0-9-]{4,16}$/.test(key ?? "")) throw bad("返事の鍵の形が違う");
    const cur = await ctx.src.kvGet(key);
    if (e.after != null && cur !== e.after) throw new HttpError(409, "後で返事が変わっている。今の値を見てから");
    const id = logBefore({ by: by(ctx), kind: "reply", what: `返事を戻す ${tag}`, target: key, before: cur, after: e.before ?? null });
    try { await withWrite(ctx, "reply", () => ctx.src.kvWrite(key, e.before ?? null)); logDone(id, true); }
    catch (err) { logDone(id, false, err.message); throw err; }
    finally { dropCache("replies"); }
    return { ok: true, logId: id };
  }
  if (e.kind === "box") {
    const bid = String(e.target ?? "").replace(/^daily_box:/, "");
    const r = await boxRow(ctx.src, bid);
    if (!r) throw new HttpError(404, "その投稿が無い");
    if (Object.keys(e.after ?? {}).some((k) => (r[k] ?? null) !== (e.after[k] ?? null))) throw new HttpError(409, "後で投稿が変わっている。今の値を見てから");
    const before = Object.fromEntries(Object.keys(e.before).map((k) => [k, r[k] ?? null]));
    return boxWrite(ctx, bid, { ...before, status: r.status }, e.before, `箱を戻す ${tag}`, ctx.now());
  }
  if (e.kind === "done") {
    const d = readDone();
    const logId = logBefore({ by: by(ctx), kind: "done", what: `済みを戻す ${tag}`, target: "done.json", before: e.after, after: e.before });
    for (const [id, was] of Object.entries(e.before ?? {})) { if (was) d[id] = d[id] ?? Date.now(); else delete d[id]; }
    ensureDir();
    writeFileSync(doneFile(), JSON.stringify(d));
    logDone(logId, true);
    return { ok: true, logId };
  }
  if (e.kind === "plan") {
    // 予定を戻す = 前の行の値で書き直す (D-80g)。もうお題になった日・後で変えていた日は止める
    const P = await import("./plan.mjs");
    const day = String(e.target ?? "").replace(/^daily_plan:/, "");
    const row = (await P.planList(ctx.src, ctx.now())).rows.find((r) => r.day === day);
    if (!row?.editable) throw new HttpError(409, "その日はもうお題になっている (戻せない)");
    if (JSON.stringify(row.aims) !== String(e.after?.aims ?? "null") || row.base !== e.after?.base) throw new HttpError(409, "後で予定が変わっている。今の値を見てから");
    return P.writeRow(ctx, day, row, e.before, `予定 ${day} を戻す ${tag}`, planDeps(ctx));
  }
  if (e.kind === "switch") {
    // 止めるスイッチを戻す = 前の形で書いて置き直す (Y-116)。後で変えていたら止める
    const { parseMaint, formatMaint, switchSet } = await import("./switch.mjs");
    if (formatMaint(parseMaint(ctx.src.maintLocal())) !== formatMaint(e.after)) throw new HttpError(409, "後でスイッチが変わっている。今の形を見てから");
    return switchSet(ctx, e.before, tag, by(ctx));
  }
  if (e.kind === "announce") {
    // 全体アナウンスを戻す = 前の形 (同じ id = もう見た人には出ない) で置き直す (Y-118)。後で変えていたら止める
    const { parseAnn, formatAnn, announceSet } = await import("./announce.mjs");
    if (formatAnn(parseAnn(ctx.src.annLocal())) !== formatAnn(e.after ?? null)) throw new HttpError(409, "後でアナウンスが変わっている。今の形を見てから");
    return announceSet(ctx, null, tag, by(ctx), e.before ?? null);
  }
  if (e.kind === "topic" && Array.isArray(e.after?.aims)) {
    // 細かい設定を戻す = 前の段・印・品質で直し直す (お題が替わっていれば topicTune が止める)
    return topicTune(ctx, { topicId: String(e.target ?? "").replace(/^daily_topics:/, ""), aims: (e.before?.aims ?? []).map((a) => ({ modId: a.modId, tier: a.tier, ...(a.noFrac ? { noFrac: 1 } : {}) })), quality: e.before?.quality ?? null });
  }
  if (e.kind === "topic") {
    // お題の差し替えを戻す = 前のお題の品で組み直す (前が箱の投稿ならその投稿、無ければ予定のベース)
    return topicChange(ctx, { mode: e.before?.boxId ? "pick" : "plan", boxId: e.before?.boxId ?? null }, tag);
  }
  if (e.kind === "post" && String(e.target ?? "").startsWith("blog_post_comments:")) {
    // コメントの隠す ↔ 戻す (P-75)。消したコメントは戻さない (控えは data-cache/admin/comments-backup/)
    const C = await import("./comments.mjs");
    const act = String(e.after?.act ?? "").replace(/^comment-/, "");
    if (act === "delete") throw new HttpError(409, "消したコメントは戻せない。控えは data-cache/admin/comments-backup/ に");
    if (!C.UNDO_COMMENT[act]) throw bad("戻せない記録");
    return commentAct(ctx, String(e.target).replace(/^blog_post_comments:/, ""), { act: C.UNDO_COMMENT[act] }, tag);
  }
  if (e.kind === "post") {
    const act = e.after?.act;
    if (act === "delete") throw new HttpError(409, "消した記事は戻せない。控えは data-cache/admin/posts-backup/ に");
    const m = UNDO_POST[act];
    if (!m) throw bad("戻せない記録");
    const pid = String(e.target ?? "").replace(/^blog_posts:/, "");
    return postAct(ctx, pid, { act: m[0], why: m[1] }, tag);
  }
  throw bad("戻せない記録");
}

/* ---- 次のお題の差し替え (Y-113 ④・D-59 の直す口。守りの本体は台本 _daily-redo.mjs の中) ---- */
export async function topicChange(ctx, b, tag = "") {
  const now = ctx.now();
  if (lotteryWindow(now)) throw new HttpError(409, "抽選の前後なので止めています");
  const { next, canChange } = await topicList(ctx.src, true, now);
  if (!next) throw new HttpError(409, "次のお題がまだ無い (毎朝 9:00 に置く)");
  if (!canChange) throw new HttpError(409, "次のお題はもう変えられない (16:00 を過ぎたか、挑戦がある)");
  const mode = b.mode;
  let args;
  if (mode === "pick") {
    if (!/^[A-Za-z0-9]{4,20}$/.test(b.boxId ?? "")) throw bad("boxId の形が違う");
    if (b.boxId === next.boxId) throw bad("今のお題と同じ投稿");
    args = ["--pick", b.boxId];
  } else if (mode === "plan") args = ["--pick", "plan"];
  else if (mode === "reject") {
    if (!next.boxId) throw bad("今のお題は箱の投稿でない (落とす投稿が無い)");
    args = ["--reject-box", String(b.why ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || "運営が差し替えました"];
  } else throw bad("mode は pick / plan / reject");
  const before = { day: next.day, boxId: next.boxId, base: next.base, baseJa: next.baseJa };
  const logId = logBefore({ by: by(ctx), kind: "topic", what: `次のお題を変える (${mode}${mode === "pick" ? ` ${b.boxId}` : ""})${tag ? ` ${tag}` : ""}`, target: `daily_topics:d${next.day}`, before, after: { mode, args }, bookmark: await ctx.src.bookmark("exiledesk-logs") });
  let out;
  try { out = await withWrite(ctx, "topic", () => ctx.src.redo(["--day", next.day, ...args])); }
  catch (e) { logDone(logId, false, e.message); dropCache("topics", "box"); throw new HttpError(409, e.message); }
  dropCache("topics", "box");
  const after = (await topicList(ctx.src, true, now)).next;
  logDone(logId, true, after ? `→ ${after.boxId ?? "予定"} ${after.baseJa ?? after.base}` : "");
  return { ok: true, logId, next: after, out: out.slice(-1500) };
}

/* ---- 週の予定 (D-80g。中身は plan.mjs) ---- */
const planDeps = (ctx) => ({ withWrite, logBefore, logDone, lotteryWindow, HttpError, by: by(ctx) });
export async function planSave(ctx, day, b) {
  return (await import("./plan.mjs")).planSet(ctx, day, b, planDeps(ctx));
}

/**
 * 次のお題の細かい設定 (Y-113 ⑥・D-59 の --tune、オーナー 12-06「次に出るお題の修正をすんねんここでは…ティアとか細かい設定はここでやる予定」):
 * 段・聖別の印 (noFrac)・品質だけを直して組み直す。品と MOD は替えない。知らせ (D-85b) は台本が止める。出る 10 分前 (15:50) まで
 */
export async function topicTune(ctx, b) {
  const now = ctx.now();
  const { tuneClosed } = await import("../_daily-tune.mjs");
  const { next, canChange } = await topicList(ctx.src, true, now);
  if (!next) throw new HttpError(409, "次のお題がまだ無い (毎朝 9:00 に置く)");
  if (next.id !== b.topicId) throw new HttpError(409, "次のお題が替わりました — 読み直してから直す");
  if (tuneClosed(now, next.day)) throw new HttpError(409, "出る 10 分前 (15:50) を過ぎたので直さない");
  if (!canChange) throw new HttpError(409, "次のお題はもう変えられない (16:00 を過ぎたか、挑戦がある)");
  const aims = Array.isArray(b.aims) ? b.aims : [];
  const ids = next.aims.map((a) => a.modId);
  if (aims.length !== ids.length || aims.some((a, i) => a?.modId !== ids[i])) throw bad("狙いの MOD は替えられない (段・聖別・品質だけ)");
  if (aims.some((a) => !Number.isInteger(a.tier) || a.tier < 1 || a.tier > 40)) throw bad("段は 1〜40 の整数");
  if (aims.filter((a) => a.noFrac).length > 1) throw bad("聖別は 1 つまで");
  const q = b.quality;
  if (q != null && !(typeof q.tag === "string" && /^[A-Za-z_]{1,40}$/.test(q.tag) && Number.isInteger(q.value) && q.value > 0 && q.value <= 40)) throw bad("品質は {tag, value} (1〜40 の整数) か空");
  const tune = { aims: aims.map((a) => ({ modId: a.modId, tier: a.tier, ...(a.noFrac ? { noFrac: 1 } : {}) })), quality: q == null ? null : { tag: q.tag, value: q.value } };
  const before = { day: next.day, boxId: next.boxId, aims: next.aims, quality: next.quality ?? null };
  const logId = logBefore({ by: by(ctx), kind: "topic", what: "次のお題の細かい設定 (段・聖別・品質)", target: `daily_topics:${next.id}`, before, after: tune, bookmark: await ctx.src.bookmark("exiledesk-logs") });
  let out;
  try { out = await withWrite(ctx, "topic", () => ctx.src.redo(["--day", next.day, "--tune", JSON.stringify(tune)])); }
  catch (e) { logDone(logId, false, e.message); dropCache("topics", "box", "plan"); throw new HttpError(409, e.message); }
  dropCache("topics", "box", "plan");
  const after = (await topicList(ctx.src, true, now)).next;
  logDone(logId, true, after ? `→ ${after.baseJa ?? after.base} 狙い ${after.aims.length}` : "");
  return { ok: true, logId, next: after, out: out.slice(-1500) };
}
