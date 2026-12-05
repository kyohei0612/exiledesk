/**
 * admin/wr.mjs — 管理画面の本番の読み (設計図 Y-111: 読むは並べて = wrangler を非同期で起こす。取った物は data-cache/admin/ に控え、取り直しで読み直す)。
 *   書く道はここに無い。本番へ書くのは _d1-shim の wrangler() / reply-put の replyPut() / blog-post-review の review() だけ (Y-111・Y-113)。
 *   ここの wrAsync() は読みの形 (kv key list / get・kv bulk get・d1 execute の SELECT・time-travel info) 以外を起こさない。
 *   EXILEDESK_D1_LOCAL=<置き場> の時は手元の D1 / KV (--local --persist-to)、記事の D1 は EXILEDESK_POSTS_CONFIG があれば -c で。
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ADMIN_DIR, ROOT } from "./log.mjs";

const LIVE = join(ROOT, "server", "live");
export const LOCAL = process.env.EXILEDESK_D1_LOCAL || null;
export const where = () => (LOCAL ? ["--local", "--persist-to", LOCAL] : ["--remote"]);

function wranglerJs() {
  const cands = [join(LIVE, "node_modules/wrangler/bin/wrangler.js"), resolve(ROOT, "../../../server/live/node_modules/wrangler/bin/wrangler.js")];
  const hit = cands.find((p) => existsSync(p));
  if (!hit) throw new Error("server/live の wrangler が無い (server/live で pnpm install)");
  return hit;
}

/** 読みの形だけを通す (Y-111。書く道を新しく作らない) */
function readOnly(args) {
  const [a, b, c] = args;
  if (a === "kv" && ((b === "key" && (c === "list" || c === "get")) || (b === "bulk" && c === "get"))) return true;
  if (a === "d1" && b === "time-travel" && c === "info") return true;
  if (a === "d1" && b === "execute") {
    const i = args.indexOf("--command");
    return i > 0 && !args.includes("--file") && /^\s*(select|with)\b/i.test(args[i + 1] ?? "") && !/;\s*\S/.test(args[i + 1]);
  }
  return false;
}

/** wrangler を非同期で 1 回 (読みだけ)。書きの環境 (EXILEDESK_ADMIN_*) は渡さない */
export function wrAsync(args, timeoutMs = 120_000) {
  if (!readOnly(args)) return Promise.reject(new Error(`読みでない wrangler は起こさない: ${args.slice(0, 3).join(" ")}`));
  const env = { ...process.env, WRANGLER_SEND_METRICS: "false", FORCE_COLOR: "0" };
  delete env.EXILEDESK_ADMIN_WRITE;
  delete env.EXILEDESK_ADMIN_NONCE;
  return new Promise((res, rej) => {
    const p = spawn(process.execPath, [wranglerJs(), ...args], { cwd: LIVE, windowsHide: true, env });
    let out = "", err = "";
    p.stdout.setEncoding("utf8").on("data", (d) => (out += d));
    p.stderr.setEncoding("utf8").on("data", (d) => (err += d));
    const t = setTimeout(() => p.kill(), timeoutMs);
    p.on("error", (e) => (clearTimeout(t), rej(e)));
    p.on("close", (code) => {
      clearTimeout(t);
      if (code === 0) res(out);
      else rej(new Error(`wrangler ${args.slice(0, 3).join(" ")}: ${(err || out).trim().split("\n").slice(-4).join(" / ").slice(0, 400)}`));
    });
  });
}

/** wrangler の出力の JSON (前に飾りの行があっても読む) */
export function jsonOut(s) {
  const m = /^[[{]/m.exec(s);
  if (!m) throw new Error(`JSON が無い: ${s.slice(0, 200)}`);
  return JSON.parse(s.slice(m.index));
}

const dbWhere = (db) => [...where(), ...(db === "exiledesk-posts" && process.env.EXILEDESK_POSTS_CONFIG ? ["-c", process.env.EXILEDESK_POSTS_CONFIG] : [])];

/** D1 の SELECT 1 文 → 行の配列 */
export async function d1Read(db, sql) {
  const j = jsonOut(await wrAsync(["d1", "execute", db, ...dbWhere(db), "--json", "--command", sql]));
  if (!Array.isArray(j) || j.some((x) => x.success === false)) throw new Error(`d1: ${JSON.stringify(j).slice(0, 300)}`);
  return j[0]?.results ?? [];
}

export async function kvList(prefix) {
  const j = jsonOut(await wrAsync(["kv", "key", "list", "--binding", "LIVE", ...where(), "--prefix", prefix]));
  return j.map((k) => k.name);
}

export async function kvGet(key) {
  try { return (await wrAsync(["kv", "key", "get", key, "--binding", "LIVE", ...where()])).trim() || null; }
  catch (e) { if (/not found|404/i.test(String(e))) return null; throw e; }
}

/** 鍵をまとめて読む (kv bulk get を 100 鍵ずつ、駄目なら 1 つずつ 6 本並べて)。返り = { 鍵: 文字 } */
export async function kvBulk(keys) {
  const out = {};
  for (let i = 0; i < keys.length; i += 100) {
    const part = keys.slice(i, i + 100);
    const dir = mkdtempSync(join(tmpdir(), "exiledesk-admin-"));
    try {
      const f = join(dir, "keys.json");
      writeFileSync(f, JSON.stringify(part));
      const j = jsonOut(await wrAsync(["kv", "bulk", "get", f, "--binding", "LIVE", ...where()]));
      for (const [k, v] of Object.entries(j)) if (v != null) out[k] = typeof v === "string" ? v : JSON.stringify(v?.value ?? v);
    } catch {
      for (let k = 0; k < part.length; k += 6) {
        await Promise.all(part.slice(k, k + 6).map(async (key) => { const v = await kvGet(key); if (v != null) out[key] = v; }));
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return out;
}

/** D1 の Time Travel の印 (Y-112 ②。手元の D1 には無い = null) */
export async function bookmark(db) {
  if (LOCAL) return null;
  try { return jsonOut(await wrAsync(["d1", "time-travel", "info", db, "--json"])).bookmark ?? null; } catch { return null; }
}

/* ---- 控え (Y-111: data-cache/admin/cache/<名>.json、?refresh=1 で取り直し) ---- */
const mem = new Map(), inflight = new Map();
const cacheFile = (name) => join(ADMIN_DIR, "cache", `${name}.json`);

/** 控えから読む。無いか refresh なら fn() で取り、控える。返り = { data, at } */
export async function cached(name, refresh, fn, { disk = true } = {}) {
  if (!refresh) {
    if (mem.has(name)) return mem.get(name);
    if (disk && existsSync(cacheFile(name))) {
      try { const c = JSON.parse(readFileSync(cacheFile(name), "utf8")); mem.set(name, c); return c; } catch { /* 壊れた控えは取り直す */ }
    }
  }
  if (inflight.has(name)) return inflight.get(name);
  const p = (async () => {
    const c = { data: await fn(), at: new Date().toISOString() };
    mem.set(name, c);
    if (disk) {
      mkdirSync(join(ADMIN_DIR, "cache"), { recursive: true });
      writeFileSync(cacheFile(name), JSON.stringify(c));
    }
    return c;
  })().finally(() => inflight.delete(name));
  inflight.set(name, p);
  return p;
}

/** 書いた後: 次の読みで取り直す */
export function dropCache(...names) {
  for (const n of names) {
    mem.delete(n);
    try { rmSync(cacheFile(n), { force: true }); } catch { /* 無くてよい */ }
  }
}

export const cachedAt = (name) => mem.get(name)?.at ?? null;
