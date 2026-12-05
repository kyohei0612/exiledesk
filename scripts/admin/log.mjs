/**
 * admin/log.mjs — 管理画面と返事の台本が本番に書いた事の記録 (設計図 Y-112 ②)。
 *   data-cache/admin/log.jsonl (git の外) に 1 行 1 件: { id, at, by, kind, what, target, before, after, bookmark? }
 *   記録に書けなければ本番へ書かない = 書く前に logBefore() を呼び、投げたら止める。済んだら logDone() で同じ id に結果を足す。
 *   人の分かる物 (IP・連絡先・名前) は入れない (Y-62)。30 日を過ぎた行は prune() で消す。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const ADMIN_DIR = process.env.EXILEDESK_ADMIN_DIR || join(ROOT, "data-cache", "admin");
export const LOG_FILE = join(ADMIN_DIR, "log.jsonl");
const KEEP_MS = 30 * 86400e3;

export function ensureDir(d = ADMIN_DIR) {
  if (!existsSync(d)) mkdirSync(d, { recursive: true });
  return d;
}

/** 書く前の 1 行 (state = "start")。返り = 記録の id */
export function logBefore({ by = "script", kind, what, target, before = null, after = null, bookmark = null }) {
  ensureDir();
  const id = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  appendFileSync(LOG_FILE, JSON.stringify({ id, at: new Date().toISOString(), state: "start", by, kind, what, target, before, after, bookmark }) + "\n");
  return id;
}

/** 書いた後の 1 行 (state = "ok" | "fail")。読む時は同じ id の最後の行が今の状態 */
export function logDone(id, ok, note = "") {
  ensureDir();
  appendFileSync(LOG_FILE, JSON.stringify({ id, at: new Date().toISOString(), state: ok ? "ok" : "fail", note: String(note).slice(0, 400) }) + "\n");
}

/** 記録を読む: id ごとに start の行へ後の状態を重ねた物の新しい順 */
export function readLog(limit = 300) {
  if (!existsSync(LOG_FILE)) return [];
  const byId = new Map();
  for (const line of readFileSync(LOG_FILE, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    let x;
    try { x = JSON.parse(line); } catch { continue; } // 書き途中で落ちた行は飛ばす
    const cur = byId.get(x.id);
    byId.set(x.id, cur ? { ...cur, state: x.state, note: x.note, doneAt: x.at } : x);
  }
  return [...byId.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit);
}

/** 30 日を過ぎた記録を消す (管理画面のサーバーが立つ時に 1 回) */
export function prune(now = Date.now()) {
  if (!existsSync(LOG_FILE)) return 0;
  const lines = readFileSync(LOG_FILE, "utf8").split(/\r?\n/).filter(Boolean);
  const keep = lines.filter((l) => { try { return now - Date.parse(JSON.parse(l).at) < KEEP_MS; } catch { return false; } });
  if (keep.length !== lines.length) writeFileSync(LOG_FILE, keep.map((l) => l + "\n").join(""));
  return lines.length - keep.length;
}
