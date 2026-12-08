#!/usr/bin/env node
/**
 * reply-put.mjs — 要望・クラフト箱の投稿への返事を 1 本で置く (設計図 R-20 の台本・D-20d・Y-111)
 *   node scripts/reply-put.mjs <要望|箱> <id> --ja "<文>" [--en "<文>"] [--version <版>] [--resume] [--no-signal] [--no-pop] [--done]
 *   --no-pop = 静かな返事 (中身に pop:false、飛び出さず次の「更新しました」の窓に出る U-36)。合図は出さず、置いて確かめるだけ
 * 段: ① 前の返事を読み記録に控える (Y-112) → ② KV fbr:<id> を置く → ③ reply.txt に id の頭 (英数 8 字) を足し 7 日を過ぎた頭を消して、その 1 ファイルだけ commit (push しない)
 *     → ④ 合図のサイトを出す (pnpm deploy:signal。出しの印 = 出しの最中は止める R-08b) → ⑤ /feedback/replies?ids= で読めたか確かめる。
 * 落ちたら、どの段で止まったかを出して終わる。--resume で済んだ段を飛ばして続ける (段の控え data-cache/admin/reply-<id>.json)。
 * 管理画面は replyPut({ until }) で印まで回して返事済みにし、残り (④ ⑤) を裏で replyPut({ resume }) で回す (R-20、admin/reply-bg.mjs)。
 * 本番へ書くのは _d1-shim の wrangler() だけ (Y-96: AI が打つ時は印、管理画面でオーナーが押した時は Y-113 の例外)。
 * --done = 要望の返事を置いて済みにする (無ければ「返事済み・まだ」に残す、Y-120。手元の印 data-cache/admin/done.json・open.json)。
 * EXILEDESK_D1_LOCAL=<置き場> の時は手元の KV に置き、③〜⑤ はしない (試し用)。
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { wrangler } from "./_d1-shim.mjs";
import { ADMIN_DIR, ROOT, ensureDir, logBefore, logDone } from "./admin/log.mjs";
import { afterReply } from "./admin/req-state.mjs";

const ID_RE = /^[A-Za-z0-9-]{4,16}$/;
const KINDS = { 要望: "feedback", 箱: "box", feedback: "feedback", box: "box" };
const REPLY_TXT = join(ROOT, "server", "signal", "public", "reply.txt");
const HEADS_AGE = () => join(ADMIN_DIR, "reply-heads.json");
const LIVE_URL = "https://exiledesk-live.exiledesk.workers.dev";
const KEEP_HEAD_MS = 7 * 86400e3;
const LOCAL = process.env.EXILEDESK_D1_LOCAL || null;
const where = () => (LOCAL ? ["--local", "--persist-to", LOCAL] : ["--remote"]);
const releasing = () => existsSync(join(homedir(), ".claude", "exiledesk-release-ok"));

export function parseArgs(argv) {
  const [kindWord, id, ...rest] = argv;
  const o = { kind: KINDS[kindWord], id, ja: "", en: "", version: "", resume: false, signal: true, pop: true };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--ja") o.ja = rest[++i] ?? "";
    else if (a === "--en") o.en = rest[++i] ?? "";
    else if (a === "--version") o.version = rest[++i] ?? "";
    else if (a === "--resume") o.resume = true;
    else if (a === "--done") o.done = true;
    else if (a === "--no-signal") o.signal = false;
    else if (a === "--no-pop") { o.pop = false; o.signal = false; } // 静かな返事 (U-36): 飛び出さないので合図も出さない (R-20)
    else throw new Error(`知らない引数 ${a}`);
  }
  if (!o.kind) throw new Error("1 つ目は 要望 か 箱");
  if (!ID_RE.test(id ?? "")) throw new Error("id は英数字 4〜16 字");
  if (!o.ja.trim() && !o.resume) throw new Error("--ja の文が要る");
  return o;
}

/** reply.txt の頭の並びに足し、7 日を過ぎた頭を消す。返り = 新しい 1 行 */
export function nextReplyLine(line, head, ages, now = Date.now()) {
  const heads = /^(返事|reply)\s+/i.test(line.trim()) ? line.trim().replace(/^\S+\s+/, "").split(/[\s,]+/).filter(Boolean) : [];
  for (const h of heads) if (!ages[h]) ages[h] = now; // 年の分からない頭は今日から数える
  ages[head] = now;
  const keep = [...new Set([...heads, head])].filter((h) => now - ages[h] < KEEP_HEAD_MS);
  for (const h of Object.keys(ages)) if (!keep.includes(h)) delete ages[h];
  return keep.length ? `返事 ${keep.join(",")}` : "";
}

const stepFile = (id) => join(ADMIN_DIR, `reply-${id}.json`);
const readSteps = (id) => (existsSync(stepFile(id)) ? JSON.parse(readFileSync(stepFile(id), "utf8")) : null);
const saveSteps = (id, s) => (ensureDir(), writeFileSync(stepFile(id), JSON.stringify(s, null, 1)));

function kvGet(key) {
  try { return wrangler(["kv", "key", "get", key, "--binding", "LIVE", ...where()]).trim() || null; }
  // 無いキーの get は Windows の Node 24 で wrangler が libuv の assertion で落ちる (404 の文が出ない)。無い扱いにし、置いた後の ⑤ で読めたかを確かめる
  catch (e) { if (/not found|404|UV_HANDLE_CLOSING/i.test(String(e))) return null; throw e; }
}

/** 子の台本を待つ (spawnSync と同じ返りの形。黒い窓は出さない) */
function run(cmd, args) {
  return new Promise((ok) => {
    const p = spawn(cmd, args, { cwd: ROOT, windowsHide: true });
    let stdout = "", stderr = "";
    p.stdout.on("data", (c) => { stdout += c; });
    p.stderr.on("data", (c) => { stderr += c; });
    p.on("error", (e) => ok({ status: 1, stdout, stderr: stderr + e.message }));
    p.on("close", (status) => ok({ status, stdout, stderr }));
  });
}

/** o.until = "put" | "txt" の時はその段まで済んだら返す (管理画面が残りを裏で o.resume で続ける) */
export async function replyPut(o, say = console.log) {
  let s = o.resume ? readSteps(o.id) : null;
  if (o.resume && !s) throw new Error(`続きの控え ${stepFile(o.id)} が無い`);
  if (!s) s = { kind: o.kind, id: o.id, ja: o.ja.trim(), en: o.en.trim(), version: o.version, pop: o.pop !== false, signal: o.signal, done: [] };
  const done = (k) => s.done.includes(k);
  const mark = (k) => { s.done.push(k); saveSteps(o.id, s); say(`済み: ${k}`); };
  const reached = () => !!o.until && done(o.until); // 管理画面: 印 (txt、静かな返事は put) まで済んだら返し、残りは裏で --resume (R-20)

  if (!done("put")) {
    const key = `fbr:${s.id}`;
    const before = kvGet(key);
    const body = { text: s.ja, ...(s.en ? { en: s.en } : {}), ...(s.version ? { version: s.version } : {}), at: new Date().toISOString(), ...(s.kind === "box" ? { kind: "box" } : {}), ...(s.pop === false ? { pop: false } : {}) };
    const logId = logBefore({ by: process.env.EXILEDESK_ADMIN_WRITE ? "admin" : "script", kind: "reply", what: `${s.kind === "box" ? "クラフト箱の投稿" : "要望"}への返事`, target: key, before, after: JSON.stringify(body) });
    const dir = mkdtempSync(join(tmpdir(), "exiledesk-reply-"));
    try {
      const f = join(dir, "reply.json");
      writeFileSync(f, JSON.stringify(body));
      wrangler(["kv", "key", "put", key, "--path", f, "--ttl", "15552000", "--binding", "LIVE", ...where()]);
      logDone(logId, true);
    } catch (e) { logDone(logId, false, e.message); throw e; }
    finally { rmSync(dir, { recursive: true, force: true }); }
    s.logId = logId;
    if (s.kind === "feedback") afterReply(s.id, !!o.done); // 返事を置いても勝手に済みへ送らない (Y-120)
    mark("put");
  }
  if (LOCAL) { say("手元の試し: 合図と確かめはしない"); return s; }
  if (reached()) return s;
  const signal = s.signal !== false && o.signal !== false;
  if (!signal) say(s.pop === false ? "静かな返事 (--no-pop): 合図は出さない" : "--no-signal: 合図は出さない");

  if (signal && !done("txt")) {
    const ages = existsSync(HEADS_AGE()) ? JSON.parse(readFileSync(HEADS_AGE(), "utf8")) : {};
    const line = nextReplyLine(existsSync(REPLY_TXT) ? readFileSync(REPLY_TXT, "utf8") : "", s.id.slice(0, 8), ages);
    writeFileSync(REPLY_TXT, line ? line + "\n" : "");
    writeFileSync(HEADS_AGE(), JSON.stringify(ages));
    const g = spawnSync("git", ["-C", ROOT, "commit", "-q", "-m", `chore(reply): 返事の合図に ${s.id.slice(0, 8)} (R-20、reply-put)`, "--", "server/signal/public/reply.txt"], { encoding: "utf8", windowsHide: true }); // 管理画面の裏のサーバーから呼んでも黒い窓を出さない
    if (g.status !== 0 && !/nothing to commit|no changes/i.test(g.stdout + g.stderr)) throw new Error(`reply.txt の commit で止まった: ${(g.stderr || g.stdout).trim().slice(0, 300)}`);
    mark("txt");
  }
  if (reached()) return s;
  if (signal && !done("signal")) {
    if (releasing()) throw new Error("出しの最中 (出しの印がある) なので合図のサイトは出していない。出しの後に --resume で続ける (R-08b)");
    const r = await run(process.execPath, [join(ROOT, "scripts", "deploy-signal.mjs")]); // 管理画面の裏で回すので画面を止めない形で待つ
    if (r.status !== 0) throw new Error(`合図のサイトを出す所で止まった: ${(r.stderr || r.stdout).trim().split("\n").slice(-3).join(" / ").slice(0, 300)}`);
    mark("signal");
  }
  if (!done("verify")) {
    // 置いた直後は本番の口 (KV) に届くまで 1 分ほどかかる。読めるまで 5 秒ごとに見張り、2 分読めない時だけ止める (オーナー 12-06「読めるまで見張って待機してチェックにならないが正しい」)
    const until = Date.now() + 120e3;
    for (;;) {
      const res = await fetch(`${LIVE_URL}/feedback/replies?ids=${encodeURIComponent(s.id)}`).catch(() => null);
      const j = res ? await res.json().catch(() => ({})) : {};
      if (j.replies?.[s.id]?.text === s.ja) break;
      if (Date.now() > until) throw new Error("確かめで止まった: 2 分待っても本番の返事の口から今の文が読めない (--resume で見直す)");
      say("確かめ: まだ本番の口に届いていない。5 秒後に見直す");
      await new Promise((r) => setTimeout(r, 5000));
    }
    mark("verify");
  }
  return s;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const o = parseArgs(process.argv.slice(2));
    await replyPut(o);
    console.log(`済み: ${o.id} への返事`);
  } catch (e) {
    console.error(`止まった: ${e.message}`);
    process.exit(1);
  }
}
