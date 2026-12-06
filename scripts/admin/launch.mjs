#!/usr/bin/env node
/**
 * admin/launch.mjs — デスクトップのアイコンから管理画面を立ち上げる (オーナー 12-06「普通にアイコンクリックで立ち上げたいんだけど」)。
 *   アイコン → wscript launch.vbs (黒い窓を出さない) → node launch.mjs [--fake]
 *   ① admin の作りが元より古ければ build する (vite を node で直に。黒い窓を出さない)
 *   ② 1470 にサーバーが居なければ、裏で server.mjs --idle を立てる (窓を閉じて 3 分で自分で止まる、G-60)。居れば立てない (2 回押しても 1 つ)
 *   ③ Chrome (無ければ Edge) の --app で 1 枚の窓を開く。置き場は管理画面だけの物 (data-cache/admin/app-profile、いつもの Chrome と混ぜない)
 * 落ちたら data-cache/admin/launch-error.txt に 1 行書いて 1 で終わる (launch.vbs が窓で知らせる)。サーバーの出力は data-cache/admin/server-out.log。
 * EXILEDESK_ADMIN_DEBUG_PORT = 窓を外から確かめる時だけ (--remote-debugging-port)。
 */
import { existsSync, mkdirSync, openSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { ROOT, ADMIN_DIR, ensureDir } from "./log.mjs";

const PORT = Number(process.env.EXILEDESK_ADMIN_PORT || 1470);
const URL_ = `http://127.0.0.1:${PORT}`;
const ADMIN = join(ROOT, "admin");
const fake = process.argv.includes("--fake");
const ERR = join(ADMIN_DIR, "launch-error.txt");

/** 下の一番新しい更新時刻 */
function newest(p) {
  if (!existsSync(p)) return 0;
  const st = statSync(p);
  if (!st.isDirectory()) return st.mtimeMs;
  return Math.max(0, ...readdirSync(p).map((n) => newest(join(p, n))));
}

function buildIfOld() {
  const built = newest(join(ADMIN, "dist", "index.html"));
  const src = Math.max(newest(join(ADMIN, "src")), newest(join(ADMIN, "public")), ...["index.html", "vite.admin.config.ts", "package.json"].map((f) => newest(join(ADMIN, f))), newest(join(ROOT, "src", "style.css")));
  if (built && built >= src) return;
  const vite = join(ADMIN, "node_modules", "vite", "bin", "vite.js");
  if (!existsSync(vite)) throw new Error("管理画面の部品が入っていません。一度だけ pnpm -C admin i を打ってください");
  const r = spawnSync(process.execPath, [vite, "build", "--config", "vite.admin.config.ts"], { cwd: ADMIN, encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Error(`管理画面の build で止まりました: ${(r.stderr || r.stdout).trim().split("\n").slice(-3).join(" / ").slice(0, 300)}`);
}

async function ping() {
  try {
    const r = await fetch(`${URL_}/api/ping`, { signal: AbortSignal.timeout(1500) });
    if (!r.ok) return r.status === 503 ? "starting" : "other";
    const j = await r.json().catch(() => ({}));
    return j.app === "exiledesk-admin" ? j : "other";
  } catch { return null; }
}

async function ensureServer() {
  let p = await ping();
  if (p && typeof p === "object") return p;
  if (p === "other") throw new Error(`port ${PORT} を別の物が使っています`);
  if (p !== "starting") {
    ensureDir();
    const out = openSync(join(ADMIN_DIR, "server-out.log"), "a");
    const child = spawn(process.execPath, [join(ROOT, "scripts", "admin", "server.mjs"), "--idle", ...(fake ? ["--fake"] : [])], { cwd: ROOT, detached: true, windowsHide: true, stdio: ["ignore", out, out] });
    child.unref();
  }
  for (let i = 0; i < 100; i++) {
    await new Promise((ok) => setTimeout(ok, 300));
    p = await ping();
    if (p && typeof p === "object") return p;
  }
  throw new Error("サーバーが 30 秒で立ちませんでした (data-cache/admin/server-out.log を見る)");
}

function browser() {
  const env = process.env;
  const list = [
    join(env.ProgramFiles ?? "C:/Program Files", "Google/Chrome/Application/chrome.exe"),
    join(env["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Google/Chrome/Application/chrome.exe"),
    join(env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
    join(env["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Microsoft/Edge/Application/msedge.exe"),
    join(env.ProgramFiles ?? "C:/Program Files", "Microsoft/Edge/Application/msedge.exe"),
  ];
  const hit = list.find((f) => existsSync(f));
  if (!hit) throw new Error("Chrome も Edge も見つかりません");
  return hit;
}

function openWindow() {
  const profile = join(ADMIN_DIR, "app-profile");
  mkdirSync(profile, { recursive: true });
  const dbg = process.env.EXILEDESK_ADMIN_DEBUG_PORT;
  const args = [`--app=${URL_}/`, `--user-data-dir=${profile}`, "--window-size=1440,900", "--no-first-run", "--no-default-browser-check", ...(dbg ? [`--remote-debugging-port=${dbg}`] : [])];
  spawn(browser(), args, { detached: true, windowsHide: false, stdio: "ignore" }).unref();
}

try {
  buildIfOld();
  await ensureServer();
  openWindow();
  process.exit(0);
} catch (e) {
  try { ensureDir(); writeFileSync(ERR, String(e.message ?? e)); } catch { /* 書けなくても終わる */ }
  console.error(`止まった: ${e.message ?? e}`);
  process.exit(1);
}
