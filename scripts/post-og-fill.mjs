#!/usr/bin/env node
/**
 * post-og-fill.mjs — 前からある人の記事に OGP の絵 (設計図 docs/spec/post.md P-98) を一度だけ置く台本。
 * 新しい記事は書く画面が投稿の後に端末で作って送る (src/views/post/post-og.ts → live の /post/og)。この台本はそれより前に出した記事の分:
 * P-27 の自動のサムネ (thumbSvg、一覧の札と同じ絵・同じ型と色・出した版の題) を手元の Chrome で 1200×630 の PNG にして、記事の行の og_png・og_at に置く。
 *   node scripts/post-og-fill.mjs                 … 数えるだけ (読み): 置く記事の id・題を並べる
 *   node scripts/post-og-fill.mjs --out <dir>     … PNG を作って <dir> に書く (D1 には書かない、見る用)
 *   node scripts/post-og-fill.mjs --write [--out <dir>] … 作って置く (og_png が空の出した記事だけ。もう有る記事は触らない)
 * 行き先は blog-post-review.mjs の postsD1 と同じ (既定は本番の記事の D1 exiledesk-posts = 印の関所 Y-96、オーナーの「出して」の後)。
 * EXILEDESK_D1_LOCAL・EXILEDESK_POSTS_CONFIG で手元の D1 (dev-post-servers.mjs が最後に出す値)。og_png の列 (migrations-posts/0007_og.sql) が無い D1 では止まる。
 * 本文・出した版・updated は変えない。読むページは端のキャッシュが切れる 5 分のうちに替わる
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 1200, H = 630;
/** 1 文に入れる 16 進の字の数 (D1 の 1 文 100 KB の内) */
const HEX_PART = 90_000;
const CHROMES = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];

/** PNG の幅・高さ (IHDR)。server/live/src/post/og.ts の pngSize と同じ見方 */
export function pngSize(b) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || sig.some((v, i) => b[i] !== v) || String.fromCharCode(b[12], b[13], b[14], b[15]) !== "IHDR") return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** post-thumb.ts (import 無し) を esbuild で JS にして読む */
export async function loadThumb() {
  const req = createRequire(import.meta.url);
  let es;
  try { es = req.resolve("esbuild"); } catch {
    const store = path.join(ROOT, "node_modules/.pnpm");
    es = req.resolve("esbuild", { paths: [path.join(store, readdirSync(store).find((d) => d.startsWith("esbuild@")), "node_modules")] });
  }
  const { build } = await import(pathToFileURL(es).href);
  const dir = mkdtempSync(path.join(tmpdir(), "exiledesk-ogthumb-"));
  const out = path.join(dir, "thumb.mjs");
  await build({ entryPoints: [path.join(ROOT, "src/views/post/post-thumb.ts")], outfile: out, bundle: true, format: "esm", platform: "neutral", logLevel: "error" });
  return import(pathToFileURL(out).href);
}

/** SVG を <img> で読んで (書く画面の post-og.ts と同じ読み方 = その端末の字) Chrome で撮る。PNG のバイト */
export function svgToPng(svg) {
  const chrome = CHROMES.find((p) => p && existsSync(p));
  if (!chrome) throw new Error("Chrome が無い (CHROME_PATH)");
  const dir = mkdtempSync(path.join(tmpdir(), "exiledesk-og-"));
  try {
    const html = path.join(dir, "og.html"), png = path.join(dir, "og.png");
    writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#000}img{display:block;width:${W}px;height:${H}px}</style></head><body><img src="data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}"></body></html>`);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--user-data-dir=${path.join(dir, "profile")}`, `--window-size=${W},${H}`, "--virtual-time-budget=3000", `--screenshot=${png}`, pathToFileURL(html).href], { windowsHide: true, stdio: "ignore", timeout: 60_000 });
    const b = readFileSync(png);
    const s = pngSize(b);
    if (!s || s.w !== W || s.h !== H) throw new Error(`撮った絵の大きさが ${s ? `${s.w}×${s.h}` : "?"}`);
    return b;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** 置く記事を探し、out があれば PNG を書き、write なら D1 に置く。返り = { ok, n, msg } */
export async function fillOg(db, { write = false, out = null, now = Date.now() } = {}) {
  const cols = (await db.prepare("SELECT name FROM pragma_table_info('blog_posts')").all()).results.map((c) => c.name);
  if (!cols.includes("og_png")) return { ok: false, n: 0, msg: "blog_posts に og_png の列が無い。先に migrations-posts/0007_og.sql を当てる (サーバー管理人)" };
  const rows = (await db.prepare("SELECT id, lang, tag, thumb, pub_title FROM blog_posts WHERE status = 'published' AND og_png IS NULL ORDER BY published_at").all()).results;
  if (!rows.length) return { ok: true, n: 0, msg: "置く記事は 0 本 (出した記事はみな OGP の絵あり)" };
  const list = rows.map((r) => `  ${r.id} 「${r.pub_title}」`).join("\n");
  if (!write && !out) return { ok: true, n: rows.length, msg: `置く記事 ${rows.length} 本 (まだ作っていない。--out <dir> で絵だけ・--write で置く)\n${list}` };
  const { thumbSvg } = await loadThumb();
  if (out) mkdirSync(out, { recursive: true });
  let done = 0;
  for (const r of rows) {
    const png = svgToPng(thumbSvg({ id: r.id, title: r.pub_title ?? "", tag: r.tag, lang: r.lang === "en" ? "en" : "ja", pick: r.thumb }));
    if (out) writeFileSync(path.join(out, `${r.id}.png`), png);
    if (write) {
      // D1 は 1 文 100 KB まで (SQLITE_TOOBIG) で、PNG は 400 KB 前後ある。16 進の字を 90,000 字ずつ一時の表 _og_fill に入れ、
      // unhex(group_concat) で 1 つの BLOB にして置き、一時の行を消す (_d1-shim の inline は Uint8Array を書けないので字で書く)。
      // id は 10 字の英数だけ (P-31) なのでそのまま入れてよいが念のため確かめる
      if (!/^[A-Za-z0-9]{10}$/.test(r.id)) throw new Error(`id の形が違う: ${r.id}`);
      const hex = png.toString("hex"), parts = [];
      for (let i = 0; i * HEX_PART < hex.length; i++) parts.push(db.prepare(`INSERT INTO _og_fill (id, i, hex) VALUES ('${r.id}', ${i}, '${hex.slice(i * HEX_PART, (i + 1) * HEX_PART)}')`));
      await db.batch([
        db.prepare("CREATE TABLE IF NOT EXISTS _og_fill (id TEXT NOT NULL, i INTEGER NOT NULL, hex TEXT NOT NULL)"),
        db.prepare(`DELETE FROM _og_fill WHERE id = '${r.id}'`),
        ...parts,
        db.prepare(`UPDATE blog_posts SET og_png = (SELECT unhex(group_concat(hex, '')) FROM (SELECT hex FROM _og_fill WHERE id = '${r.id}' ORDER BY i)), og_at = ${Number(now)} WHERE id = '${r.id}' AND og_png IS NULL`),
        db.prepare(`DELETE FROM _og_fill WHERE id = '${r.id}'`),
      ]);
      // 置けたかを読み比べる (長さと頭と終わりの 8 バイト)
      const got = await db.prepare(`SELECT length(og_png) AS n, hex(substr(og_png, 1, 8)) AS head, hex(substr(og_png, -8)) AS tail FROM blog_posts WHERE id = '${r.id}'`).first();
      if (!got || Number(got.n) !== png.length || got.head !== hex.slice(0, 16).toUpperCase() || got.tail !== hex.slice(-16).toUpperCase()) throw new Error(`${r.id}: 置いた絵が合わない ${JSON.stringify(got)} (作った ${png.length} バイト)`);
    }
    done++;
    console.log(`  ${r.id} ${png.length} バイト${write ? " 置いた" : ""}`);
  }
  if (write) await db.prepare("DROP TABLE IF EXISTS _og_fill").run();
  return { ok: true, n: done, msg: `${done} 本の OGP の絵を${write ? "置いた" : `作った (${out})`}\n${list}` };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const argv = process.argv.slice(2);
  const write = argv.includes("--write");
  const out = argv.includes("--out") ? path.resolve(argv[argv.indexOf("--out") + 1]) : null;
  const { postsD1 } = await import("./blog-post-review.mjs");
  const { db, target } = await postsD1();
  console.log(`行き先: ${target}${write ? " (書く)" : out ? " (絵だけ)" : " (数えるだけ)"}`);
  const r = await fillOg(db, { write, out });
  console.log(r.msg);
  process.exit(r.ok ? 0 : 1);
}
