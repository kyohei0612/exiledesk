#!/usr/bin/env node
/**
 * dev-post-servers.mjs — 人が書く記事の組み合わせの確かめ用に、live と web の Worker を手元で 2 つ立てる (設計図 docs/spec/post.md ⑥-4 の終わり)。
 *   live = http://localhost:8795 (デイリーの名前の窓もここ。dev-daily-api.mjs の 8797 とぶつけない)、web = http://localhost:8796 (/blog/u/*)
 *   2 つは同じ置き場 (Temp/exiledesk-post-dev) の D1 を使う: 記録の exiledesk-logs (名前) と記事の exiledesk-posts (POSTS、P-95 で分けた)
 * 本番の wrangler.jsonc は書き換えない。読んで POSTS・BLOG_POST を足した写しを Temp に置いて立てる (12-05 本番の設定に POSTS が入ったので、写しでは本番の POSTS を外して手元の id に差し替える)。
 * 画面 (1440) は `VITE_WEB_API=http://localhost:8795 VITE_DAILY_API=http://localhost:8795 VITE_BLOG_BASE=http://localhost:8796 pnpm dev:web` で向ける。
 * 使い方: node scripts/dev-post-servers.mjs [--fresh]   止めるのは Ctrl+C (2 つとも止まる)。本番の D1・KV には触らない (Y-71)
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIVE_PORT = 8795, WEB_PORT = 8796;
// 道が長いと wrangler の手元の D1 が落ちる (dev-daily-api.mjs と同じ訳)。短い Temp 直下に置く
const DIR = join(tmpdir(), "exiledesk-post-dev");
const PERSIST = join(DIR, "state");
const POSTS = { binding: "POSTS", database_name: "exiledesk-posts", database_id: "local-exiledesk-posts" };
const WR = join(ROOT, "server/live/node_modules/.bin", process.platform === "win32" ? "wrangler.cmd" : "wrangler");
if (!existsSync(WR)) throw new Error("wrangler が無い: server/live で pnpm install");

if (process.argv.includes("--fresh")) rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });

/** jsonc を読む (この repo の wrangler.jsonc は行ごとの // の一言だけ) */
const readJsonc = (p) => JSON.parse(readFileSync(p, "utf8").split(/\r?\n/).filter((l) => !/^\s*\/\//.test(l)).join("\n"));
const abs = (base, p) => resolve(base, p).replace(/\\/g, "/");

// live の写し: main・migrations を絶対の道に、POSTS を足す。cron は外す (手元で週の取得を回さない)
const liveDir = join(ROOT, "server/live");
const live = readJsonc(join(liveDir, "wrangler.jsonc"));
live.main = abs(liveDir, live.main);
live.triggers = { crons: [] };
live.d1_databases = [...live.d1_databases.filter((d) => d.binding !== "POSTS").map((d) => ({ ...d, migrations_dir: abs(liveDir, d.migrations_dir ?? "migrations") })), { ...POSTS, migrations_dir: abs(liveDir, "migrations-posts") }];
delete live.$schema;
const liveCfg = join(DIR, "live.jsonc");
writeFileSync(liveCfg, JSON.stringify(live, null, 2));

// web の写し: 静的な置き場は記事の開発版の作り (/blog/u.css を含む) を Temp に作って使う。独自ドメインの routes は外す
const webDir = join(ROOT, "server/web");
const web = readJsonc(join(webDir, "wrangler.jsonc"));
const assets = join(DIR, "assets");
const b = spawnSync(process.execPath, [join(ROOT, "scripts/build-blog-pages.mjs"), assets, "--drafts"], { cwd: ROOT, encoding: "utf8" });
if (b.status !== 0) throw new Error(`build-blog-pages: ${(b.stdout + b.stderr).slice(-400)}`);
web.main = abs(webDir, web.main);
delete web.routes; delete web.$schema;
web.assets = { ...web.assets, directory: assets.replace(/\\/g, "/") };
web.d1_databases = [...web.d1_databases.filter((d) => d.binding !== "POSTS"), POSTS];
const webCfg = join(DIR, "web.jsonc");
writeFileSync(webCfg, JSON.stringify(web, null, 2));

const wr = (args) => spawnSync(WR, args.map((a) => (/[\s\\]/.test(a) ? `"${a}"` : a)), { cwd: ROOT, encoding: "utf8", shell: true });
for (const db of ["exiledesk-logs", "exiledesk-posts"]) {
  const m = wr(["d1", "migrations", "apply", db, "--local", "--persist-to", PERSIST, "-c", liveCfg]);
  if (m.status !== 0) throw new Error(`migrations ${db}: ${(m.stdout + m.stderr).slice(-400)}`);
  console.log(`[dev:post] ${db} の表を当てた`);
}

const kids = [];
const start = (cfg, port, insp) => {
  const args = ["dev", "--local", "--port", String(port), "--inspector-port", String(insp), "--persist-to", PERSIST, "--var", "BLOG_POST:1", "--var", "POST_REACT:1", "--var", `LIVE_API:http://localhost:${LIVE_PORT}`, "--var", "REFRESH_KEY:dev-local", "-c", cfg];
  const k = spawn(WR, args.map((a) => (/[\s\\]/.test(a) ? `"${a}"` : a)), { cwd: ROOT, shell: true, stdio: ["ignore", "pipe", "pipe"] });
  k.stdout.on("data", () => {});
  k.stderr.on("data", (d) => { const s = String(d); if (/error/i.test(s)) process.stderr.write(`[${port}] ${s}`); });
  kids.push(k);
};
const stop = () => { for (const k of kids) { if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(k.pid), "/t", "/f"]); else k.kill(); } };
process.on("SIGINT", () => { stop(); process.exit(0); });
process.on("SIGTERM", () => { stop(); process.exit(0); });
process.on("exit", stop);

// 口がもう使われていたら止める (別の手元の Worker に当たって「無い道」になる。12-05 に 8797 で見た)
for (const port of [LIVE_PORT, WEB_PORT]) {
  const busy = await fetch(`http://localhost:${port}/`).then(() => true, () => false);
  if (busy) { console.log(`[dev:post] 止まり: 口 ${port} をほかの物が使っている`); process.exit(1); }
}
start(liveCfg, LIVE_PORT, 9241);
start(webCfg, WEB_PORT, 9242);
for (const [url, name] of [[`http://localhost:${LIVE_PORT}/health`, "live"], [`http://localhost:${WEB_PORT}/blog/u/`, "web"]]) {
  for (let i = 0; ; i++) {
    try { if ((await fetch(url)).status < 500) break; } catch { /* まだ */ }
    if (i > 180) { console.log(`[dev:post] 止まり: ${name} が 90 秒で立たない`); process.exit(1); }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log(`[dev:post] ${name} 立った: ${url}`);
}
console.log(`[dev:post] できた。1440 は VITE_WEB_API=http://localhost:${LIVE_PORT} VITE_DAILY_API=http://localhost:${LIVE_PORT} VITE_BLOG_BASE=http://localhost:${WEB_PORT} で立てる。出す台本は EXILEDESK_D1_LOCAL=${PERSIST} EXILEDESK_POSTS_CONFIG=${liveCfg}`);
await new Promise(() => {});
