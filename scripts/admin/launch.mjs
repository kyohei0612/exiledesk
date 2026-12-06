#!/usr/bin/env node
/**
 * admin/launch.mjs — デスクトップのアイコンから管理画面を立ち上げる (オーナー 12-06「普通にアイコンクリックで立ち上げたいんだけど」)。
 *   アイコン → wscript launch.vbs (黒い窓を出さない) → node launch.mjs [--fake]
 *   ① admin の作りが元より古ければ build する (vite を node で直に。黒い窓を出さない)
 *   ② 1470 にサーバーが居なければ、裏で server.mjs --idle を立てる (窓を閉じて 3 分で自分で止まる、G-60)。居れば立てない (2 回押しても 1 つ)
 *      居ても台本の指紋 (fingerprint.mjs) が今のファイルと違えば古いので止めて立て直す (書きの待ちがある時は止めない)。開いている窓は番号が替わったのを見て読み直す
 *   ③ Chrome (無ければ Edge) の --app で 1 枚の窓を開く (app-window.mjs)。置き場は管理画面だけの物 (data-cache/admin/app-profile、いつもの Chrome と混ぜない)
 *   --after <pid> --no-open = 画面の「再起動」(POST /api/restart、Y-110) でサーバーが立てる後継ぎ。前のサーバー (pid) が消えるのを待ってから ①② だけ (窓は開かない、開いている窓が読み直す)
 * 落ちたら data-cache/admin/launch-error.txt に 1 行書いて 1 で終わる (launch.vbs が窓で知らせる)。サーバーの出力は data-cache/admin/server-out.log。
 * EXILEDESK_ADMIN_DEBUG_PORT = 窓を外から確かめる時だけ (--remote-debugging-port)。
 */
import { existsSync, openSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { ROOT, ADMIN_DIR, ensureDir } from "./log.mjs";
import { PORT, openAppWindow } from "./app-window.mjs";
import { codeSig } from "./fingerprint.mjs";

const URL_ = `http://127.0.0.1:${PORT}`;
const ADMIN = join(ROOT, "admin");
const fake = process.argv.includes("--fake");
const afterPid = Number(process.argv[process.argv.indexOf("--after") + 1]) || 0;
const noOpen = process.argv.includes("--no-open");

/** 前のサーバーが消える (port が空く) のを 15 秒まで待つ */
async function waitGone(pid) {
  for (let i = 0; i < 75; i++) {
    let alive = true;
    try { process.kill(pid, 0); } catch { alive = false; }
    if (!alive && !(await ping())) return;
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw new Error(`前の管理画面のサーバー (pid ${pid}) が 15 秒で止まりませんでした`);
}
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

/** port を聞いている物の PID (前の版のサーバーは ping に pid を返さない) */
function pidOnPort() {
  const r = spawnSync("netstat", ["-ano", "-p", "TCP"], { encoding: "utf8", windowsHide: true });
  const line = (r.stdout ?? "").split(/\r?\n/).find((l) => new RegExp(`127\\.0\\.0\\.1:${PORT}\\s+\\S+\\s+LISTENING`).test(l));
  const pid = Number(line?.trim().split(/\s+/).at(-1));
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}
const isNode = (pid) => /node\.exe/i.test(spawnSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true }).stdout ?? "");

/** 台本が変わった後も立っている古いサーバーを止める (書きの待ち・書きかけがある時は止めない = 画面の帯が知らせる)。止めたら true */
async function stopIfOld(p) {
  if (p.sig === codeSig()) return false;
  if (p.busy) return false;
  const pid = p.pid ?? pidOnPort();
  if (!pid || pid === process.pid || !isNode(pid)) return false;
  try { process.kill(pid); } catch { return false; }
  for (let i = 0; i < 30; i++) {
    await new Promise((ok) => setTimeout(ok, 200));
    if (!(await ping())) return true;
  }
  throw new Error("古い管理画面のサーバーが止まりませんでした (窓を全部閉じて 3 分待ってから開き直す)");
}

async function ensureServer() {
  let p = await ping();
  if (p && typeof p === "object" && !(await stopIfOld(p))) return p;
  if (p && typeof p === "object") p = null; // 古いのを止めた → 立て直す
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

try {
  if (afterPid) await waitGone(afterPid);
  buildIfOld();
  await ensureServer();
  if (!noOpen) openAppWindow();
  process.exit(0);
} catch (e) {
  try { ensureDir(); writeFileSync(ERR, String(e.message ?? e)); } catch { /* 書けなくても終わる */ }
  console.error(`止まった: ${e.message ?? e}`);
  process.exit(1);
}
