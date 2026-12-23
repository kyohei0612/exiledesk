#!/usr/bin/env node
/**
 * admin/server.mjs — 手元だけの管理画面のサーバー (設計図 system.md の K: Y-110〜Y-114、daily.md D-20d、post.md P-34・P-35b、release.md R-20)。
 *   node scripts/admin/server.mjs [--fake] [--idle]
 *   --idle = 使わなければ止まる (G-60): 画面は開いている間 30 秒ごとに /api/ping を叩く。3 分 (EXILEDESK_ADMIN_IDLE_MS) 何も来ず、書きかけも待ちも無ければ止まる。アイコンの立ち上げ (launch.mjs) が付ける
 *   Y-110 127.0.0.1:1470 だけで聞き (EXILEDESK_ADMIN_PORT で替えられる)、admin/dist を配る。本番へは wrangler (オーナーのログイン) だけ。
 *   Y-111 読むは並べて (read.mjs・wr.mjs)、書くは 1 つずつ・1 か所から (write.mjs)。
 *   Y-112 書く守り: Host が 127.0.0.1 / localhost:<port> だけ・POST は合言葉 (x-admin-token) と Origin・出しの印の間は 423・二重に立たない・記録 (log.mjs)。
 *   Y-113 書く間だけ EXILEDESK_ADMIN_WRITE / EXILEDESK_ADMIN_NONCE を置き、合言葉は ~/.claude/exiledesk-admin-nonce にも置く (止める時に消す)。
 *   --fake (か EXILEDESK_ADMIN_FAKE=1) = 本番に行かず作り物 (fake.mjs)。合言葉のファイルは置かず、記録は data-cache/admin-fake/。
 *   EXILEDESK_D1_LOCAL=<置き場> = 手元の D1 / KV (wrangler --local)。
 */
import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIST = join(ROOT, "admin", "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const IMG_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const D1_DASH = "https://dash.cloudflare.com/?to=/:account/workers/d1";
const BASE_HEADERS = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "cache-control": "no-store" };

export async function startAdmin({ fake = false, port = Number(process.env.EXILEDESK_ADMIN_PORT || 1470), say = console.log, idleMs = 0, onIdle = null, onRestart = null } = {}) {
  if (fake && !process.env.EXILEDESK_ADMIN_DIR) process.env.EXILEDESK_ADMIN_DIR = join(ROOT, "data-cache", "admin-fake");
  const { prune, readLog } = await import("./log.mjs");
  const R = await import("./read.mjs");
  const W = await import("./write.mjs");
  const { LOCAL } = await import("./wr.mjs");
  const { makeQueue } = await import("./queue.mjs");
  const { codeSig, codeSigCached } = await import("./fingerprint.mjs");
  const bootSig = codeSig(), bootAt = new Date().toISOString();
  let src = null; // port を取ってから作る (二重に立てた時に作り物の記録を作り直さない)
  const nonce = randomBytes(24).toString("hex");
  const nonceFile = join(homedir(), ".claude", "exiledesk-admin-nonce");
  const releaseMark = (fake && process.env.EXILEDESK_ADMIN_RELEASE_MARK) || join(homedir(), ".claude", "exiledesk-release-ok");
  const releasing = () => existsSync(releaseMark);
  const ctx = { src: null, nonce, now: () => (fake && process.env.EXILEDESK_ADMIN_FAKE_NOW ? Date.parse(process.env.EXILEDESK_ADMIN_FAKE_NOW) : Date.now()) };
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const origins = new Set([...hosts].map((h) => `http://${h}`));
  const dev = process.env.EXILEDESK_ADMIN_DEV_ORIGIN; // 画面の vite の開発サーバー (手元の別 port) から叩く時だけ
  if (dev && /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(dev)) origins.add(dev);
  const fail = (status, msg) => Object.assign(new Error(msg), { status });
  const tokenOk = (t) => { const a = Buffer.from(String(t ?? "")), b = Buffer.from(nonce); return a.length === b.length && timingSafeEqual(a, b); };

  /** 本番に触れない手元だけの書き (要望の済み・保留)。出しの印 (Y-112 ④) でも止めない (Y-120) */
  const LOCAL_ONLY = /^\/api\/(hold|feedback\/done|feedback\/[A-Za-z0-9-]{4,16}\/done)$/;
  /** 書く口 (POST) の中身。HTTP と待ち列 (queue.mjs) の両方がここを通る */
  async function post(path, body) {
    let m;
    // 止まった記録の行を手で解決済みにする (Y-119): 手元の記録だけで本番に触れないので出しの最中も通す
    if ((m = /^\/api\/log\/([^/]+)\/resolve$/.exec(path))) return (await import("./log.mjs")).logResolve(m[1], body.on !== false, fake ? "fake" : "admin", body.why);
    // 要望の済み・保留も手元のファイルだけ (req-state.mjs・保留の控え) で本番に触れないので出しの最中も通す (Y-120。12-15「済みにできない」= 出しの印で止めていた)
    if (path === "/api/hold") return W.hold(ctx, body, await R.feedbackList(src, false));
    if (path === "/api/feedback/done") return W.doneBulk(ctx, body); // まとめて済み (12-06)
    if ((m = /^\/api\/feedback\/([^/]+)\/done$/.exec(path))) return W.done(ctx, m[1], body);
    if (releasing()) throw fail(423, "releasing");
    if (path === "/api/reply") return W.serial(() => W.reply(ctx, body));
    if (path === "/api/reply/resume") return W.serial(() => W.reply(ctx, { ...body, resume: true, kind: body.kind ?? "feedback" }));
    if (path === "/api/topic") return W.serial(() => W.topicChange(ctx, body)); // 次のお題の差し替え (Y-113 ④)
    if (path === "/api/topic/tune") return W.serial(() => W.topicTune(ctx, body)); // 次のお題の細かい設定 (Y-113 ⑥)
    if ((m = /^\/api\/plan\/(\d{4}-\d{2}-\d{2})$/.exec(path))) return W.serial(() => W.planSave(ctx, m[1], body)); // 週の予定を直す (D-80g)
    if (path === "/api/switch") return W.serial(async () => (await import("./switch.mjs")).switchSet(ctx, body, "", fake ? "fake" : "admin")); // 止めるスイッチ (Y-116)
    if (path === "/api/announce") return W.serial(async () => (await import("./announce.mjs")).announceSet(ctx, body, "", fake ? "fake" : "admin")); // 全体アナウンス (Y-118)
    if (path === "/api/announce/translate") return (await import("./announce.mjs")).announceTranslate(ctx, body); // 英語を作るだけ (本番に触れない)
    if ((m = /^\/api\/box\/([^/]+)$/.exec(path))) return W.serial(() => W.boxAct(ctx, m[1], body));
    if ((m = /^\/api\/posts\/([^/]+)$/.exec(path))) return W.serial(() => W.postAct(ctx, m[1], body));
    if ((m = /^\/api\/comments\/([^/]+)$/.exec(path))) return W.serial(() => W.commentAct(ctx, m[1], body)); // コメントを隠す・戻す・消す (P-75・Y-113 ③)
    if ((m = /^\/api\/log\/([^/]+)\/undo$/.exec(path))) return W.serial(() => W.undo(ctx, m[1]));
    throw fail(404, "その道は無い");
  }
  const queue = makeQueue((op) => post(op.path, op.body));

  async function get(path, url) {
    const refresh = url.searchParams.get("refresh") === "1";
    let m;
    if (path === "/api/state") {
      const [fb, box, posts] = await Promise.allSettled([R.feedbackList(src, refresh), R.boxList(src, refresh), R.postList(src, refresh)]);
      const v = (x, f) => (x.status === "fulfilled" ? f(x.value) : null);
      return {
        releasing: releasing(), fake, local: !!LOCAL, fetchedAt: R.fetchedAt(),
        server: { pid: process.pid, sig: bootSig, startedAt: bootAt, stale: codeSigCached() !== bootSig }, // 台本が変わった後も立っている = 古い (画面が帯で知らせる)
        counts: { feedback: v(fb, (a) => a.filter((f) => !f.reply && !f.hold && !f.done).length), box: v(box, (a) => a.filter((b) => b.status === "wait").length), post: v(posts, (a) => a.filter((p) => p.status === "pending" || p.re_pending).length) },
        usage: null, links: { d1Dashboard: D1_DASH },
        errors: [fb, box, posts].filter((x) => x.status === "rejected").map((x) => x.reason?.message ?? String(x.reason)),
        now: new Date(ctx.now()).toISOString(), // 画面の抽選の止めと輪をサーバーの時計 (作り物は EXILEDESK_ADMIN_FAKE_NOW) に合わせる
        ...(fake ? { devToken: nonce } : {}), // 作り物だけ (本番に行かないので合言葉を出してよい。vite の開発サーバーの画面が使う)
      };
    }
    if (path === "/api/feedback") return R.feedbackList(src, refresh, { pull: url.searchParams.get("pull") === "1" }); // pull = 開いた時に Discord を今読む (Y-46b)
    if (path === "/api/topics") return R.topicList(src, refresh, ctx.now());
    if (path === "/api/switch") return (await import("./switch.mjs")).switchState(src);
    if (path === "/api/announce") return (await import("./announce.mjs")).announceState(src);
    if (path === "/api/plan") return (await import("./plan.mjs")).planList(src, ctx.now());
    if (path === "/api/release") return (await import("./release.mjs")).releaseState({ mark: releaseMark }); // 出しの進み (Y-117、手元のファイルだけ)
    if (path === "/api/watch") { // 見張り (Y-111): 画面が前にある間だけ叩く。sig が変わった部を画面が読み直す
      const asked = String(url.searchParams.get("parts") ?? "").split(",");
      const parts = asked.filter((p) => R.WATCH_PARTS.includes(p));
      const last = readLog(1).at(-1);
      const rel = asked.includes("release") ? { release: { sig: (await import("./release.mjs")).releaseState({ mark: releaseMark }).sig, n: null, at: null, read: true } } : {};
      return { ...(await R.watch(src, parts, ctx.now())), ...rel, log: { last: last?.id ?? null, at: last?.at ?? null } };
    }
    if ((m = /^\/api\/feedback\/image\/([A-Za-z0-9_-]{4,40})$/.exec(path))) return { image: await R.feedbackImage(src, m[1]) };
    if (path === "/api/box") return R.boxList(src, refresh);
    if (path === "/api/posts") return R.postList(src, refresh);
    if (path === "/api/comments") return (await import("./comments.mjs")).commentList(src, refresh); // 記事のコメントの新しい順 (P-75)
    if ((m = /^\/api\/posts\/([A-Za-z0-9]{10})$/.exec(path))) return (await R.postOne(src, m[1])) ?? Promise.reject(fail(404, "その記事が無い"));
    if ((m = /^\/api\/posts\/([A-Za-z0-9]{10})\/image\/(\d{1,3})$/.exec(path))) return { image: await R.postImage(src, m[1], m[2]) };
    if (path === "/api/log") return readLog();
    if (path === "/api/queue") return queue.list();
    if (path === "/api/reply/bg") return W.bgList(); // 返事の裏の合図・確かめの様子 (R-20、止まった行を済みのリストで赤く)
    if (path === "/api/daily-compare") return R.dailyCompare(url.searchParams.get("name")) ?? Promise.reject(fail(404, "その控えが無い"));
    if (path === "/api/usage") return null; // Y-115 が出るまで
    throw fail(404, "その道は無い");
  }

  function send(res, status, body, headers = {}) {
    res.writeHead(status, { ...BASE_HEADERS, ...headers });
    res.end(body);
  }
  const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { "content-type": "application/json; charset=utf-8" });

  function readBody(req) {
    return new Promise((ok, ng) => {
      let n = 0; const parts = [];
      req.on("data", (c) => { n += c.length; if (n > 1 << 20) { ng(fail(413, "中身が大きすぎる")); req.destroy(); } else parts.push(c); });
      req.on("end", () => { const s = Buffer.concat(parts).toString("utf8"); if (!s.trim()) return ok({}); try { const j = JSON.parse(s); ok(j && typeof j === "object" && !Array.isArray(j) ? j : {}); } catch { ng(fail(400, "JSON が読めない")); } });
      req.on("error", ng);
    });
  }

  function serveStatic(res, pathname) {
    if (!existsSync(join(DIST, "index.html"))) {
      return send(res, 200, `<!doctype html><meta charset="utf-8"><title>ExileDesk 管理</title><p>画面がまだ作られていません。<code>cd admin &amp;&amp; pnpm build</code> の後に開き直してください。</p>`, { "content-type": "text/html; charset=utf-8" });
    }
    let f = resolve(DIST, "." + decodeURIComponent(pathname));
    if (!(f + sep).startsWith(DIST + sep) && f !== DIST) return send(res, 403, "");
    if (!existsSync(f) || statSync(f).isDirectory()) {
      if (extname(pathname)) return send(res, 404, "");
      f = join(DIST, "index.html");
    }
    if (f === join(DIST, "index.html")) {
      const html = readFileSync(f, "utf8").replace(/<head([^>]*)>/i, `<head$1>\n<meta name="admin-token" content="${nonce}">`);
      return send(res, 200, html, { "content-type": TYPES[".html"] });
    }
    send(res, 200, readFileSync(f), { "content-type": TYPES[extname(f).toLowerCase()] ?? "application/octet-stream", "cache-control": "private, max-age=3600" });
  }

  let lastSeen = Date.now(), inflight = 0, writing = 0, restarting = false; // 使わなければ止まる (--idle) の見張り・書きかけの数 (立て直しの待ち)
  /**
   * 立て直し (Y-110、オーナー 12-06「ここ出るくらいなら再起動ボタンあって再起動したいわ管理画面」): 書きの待ち・書きかけが済むまで待ち (10 分まで)、
   * 後継ぎ (launch.mjs --after <自分の pid> --no-open) を切り離して立て、自分は止まる。後継ぎは自分が消えるのを待ってから build と立ち上げ。画面は pid が替わったのを見て読み直す
   */
  async function restartWhenFree() {
    for (let i = 0; i < 1200 && (writing > 0 || queue.pending() || W.bgBusy()); i++) await new Promise((ok) => setTimeout(ok, 500));
    say("画面の「再起動」で立て直す (Y-110)");
    const { spawn } = await import("node:child_process");
    const { openSync } = await import("node:fs");
    const { ADMIN_DIR, ensureDir } = await import("./log.mjs");
    ensureDir();
    const out = openSync(join(ADMIN_DIR, "server-out.log"), "a");
    spawn(process.execPath, [join(ROOT, "scripts", "admin", "launch.mjs"), "--after", String(process.pid), "--no-open", ...(fake ? ["--fake"] : [])], { cwd: ROOT, detached: true, windowsHide: true, stdio: ["ignore", out, out], env: { ...process.env, EXILEDESK_ADMIN_PORT: String(port) } }).unref();
    await stop();
    onRestart();
  }
  const server = http.createServer(async (req, res) => {
    lastSeen = Date.now(); inflight++;
    res.on("close", () => { inflight--; lastSeen = Date.now(); });
    try {
      if (!src) return json(res, 503, { error: "立ち上げ中" });
      if (!hosts.has(String(req.headers.host ?? "").toLowerCase())) return json(res, 403, { error: "この画面の外からは受けない (Host)" });
      const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
      const path = url.pathname;
      // 立ち上げの台本が「もう立っているか・古くないか」を見る・画面の生きている合図。sig = 立った時の台本の指紋、busy = 書きの待ち・書きかけがある (止めない)
      if (path === "/api/ping") return json(res, 200, { app: "exiledesk-admin", fake, idleMs, pid: process.pid, sig: bootSig, startedAt: bootAt, stale: codeSigCached() !== bootSig, busy: writing > 0 || queue.pending() > 0 || inflight > 1 || W.bgBusy() });
      if (!path.startsWith("/api/")) return req.method === "GET" || req.method === "HEAD" ? serveStatic(res, path) : json(res, 405, { error: "使えない形" });
      if (req.method === "GET") {
        const out = await get(path, url);
        if (out && typeof out === "object" && "image" in out && Object.keys(out).length === 1) {
          if (!out.image) return json(res, 404, { error: "その画像が無い" });
          const type = IMG_TYPES.has(out.image.mime) ? out.image.mime : "application/octet-stream";
          return send(res, 200, out.image.bytes, { "content-type": type, "content-security-policy": "sandbox; default-src 'none'", "cache-control": "private, max-age=3600" });
        }
        return json(res, 200, out);
      }
      if (req.method !== "POST") return json(res, 405, { error: "使えない形" });
      if (!origins.has(String(req.headers.origin ?? ""))) return json(res, 403, { error: "この画面の外からは受けない (Origin)" });
      if (!tokenOk(req.headers["x-admin-token"])) return json(res, 403, { error: "合言葉が合わない (画面を開き直す)" });
      if (path === "/api/restart") {
        if (!onRestart) return json(res, 501, { error: "この立ち方のサーバーは画面から立て直せません (アイコンから開いた物だけ)" });
        json(res, 202, { ok: true, pid: process.pid, waiting: writing > 0 || queue.pending() > 0 || W.bgBusy() });
        if (!restarting) { restarting = true; void restartWhenFree(); }
        return;
      }
      const body = await readBody(req);
      let m;
      if (path === "/api/queue") {
        if (releasing() && !LOCAL_ONLY.test(String(body.op?.path ?? ""))) return json(res, 423, { error: "releasing" }); // 手元だけの済み・保留は出しの最中も待ちに置ける (Y-120)
        return json(res, 200, queue.add(body.op, body.delayMs));
      }
      if ((m = /^\/api\/queue\/([a-f0-9]{12})\/(keep|cancel)$/.exec(path))) {
        const r = m[2] === "keep" ? queue.keep(m[1], body.pause) : queue.cancel(m[1]);
        return r ? json(res, 200, r) : json(res, 404, { error: "その待ちは無い (もう送ったか捨てた)" });
      }
      writing++;
      try { return json(res, 200, await post(path, body)); } finally { writing--; }
    } catch (e) {
      const status = e.status ?? 500;
      if (!res.headersSent) json(res, status, { error: e.message || "止まった" });
    }
  });

  await new Promise((ok, ng) => {
    server.once("error", (e) => ng(e.code === "EADDRINUSE" ? new Error(`port ${port} はもう使われている (管理画面がもう立っているか、別の物)。二重には立たない`) : e));
    server.listen(port, "127.0.0.1", ok);
  });
  src = ctx.src = fake ? await (await import("./fake.mjs")).fakeSource() : (await import("./source.mjs")).realSource();
  const pruned = prune();
  if (!fake) writeFileSync(nonceFile, nonce, { mode: 0o600 });
  say(`管理画面: http://127.0.0.1:${port}/ ${fake ? "(作り物)" : LOCAL ? `(手元の D1 ${LOCAL})` : "(本番)"}${pruned ? ` · 30 日を過ぎた記録 ${pruned} 行を消した` : ""}`);

  let stopped = false;
  const idleTimer = idleMs > 0 ? setInterval(() => {
    if (inflight > 0 || queue.pending() || W.bgBusy() || Date.now() - lastSeen < idleMs) return;
    say(`${Math.round(idleMs / 1000)} 秒使われなかったので止める (G-60)`);
    void stop().then(() => onIdle?.());
  }, Math.min(15000, idleMs)) : null;
  // 台本が直って古くなったら自分で立て直す (Y-110、オーナー 12-06「再起動必要なら強制再起動してくれ管理画面修正後」)。書きかけ・裏の確かめは restartWhenFree が待つ
  const staleTimer = onRestart ? setInterval(() => {
    if (restarting || stopped || codeSigCached() === bootSig) return;
    restarting = true;
    say("台本が直ったので立て直す (Y-110)");
    void restartWhenFree();
  }, 30000) : null;
  async function stop() {
    if (stopped) return;
    stopped = true;
    if (idleTimer) clearInterval(idleTimer);
    if (staleTimer) clearInterval(staleTimer);
    queue.stop();
    if (!fake) { try { if (readFileSync(nonceFile, "utf8").trim() === nonce) rmSync(nonceFile, { force: true }); } catch { /* 無くてよい */ } }
    server.closeAllConnections?.();
    await new Promise((ok) => server.close(() => ok()));
  }
  return { port, nonce, server, stop };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const fake = process.argv.includes("--fake") || process.env.EXILEDESK_ADMIN_FAKE === "1";
  const idleMs = process.argv.includes("--idle") ? Number(process.env.EXILEDESK_ADMIN_IDLE_MS || 180000) : 0;
  try {
    const s = await startAdmin({ fake, idleMs, onIdle: () => process.exit(0), onRestart: () => process.exit(0) });
    const end = () => s.stop().then(() => process.exit(0));
    process.on("SIGINT", end);
    process.on("SIGTERM", end);
  } catch (e) {
    console.error(`止まった: ${e.message}`);
    process.exit(1);
  }
}
