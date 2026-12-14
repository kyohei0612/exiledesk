#!/usr/bin/env node
/**
 * admin/req-shipped.mjs — 直して出した物の記録に書いた要望の id を拾い、まだ済みでない要望を一覧にする (Y-120、オーナー 12-15
 *   「こっちが済みなやつは要望としても済みにできるようにしてくれ昨日みたいに全部要望拾うことになるから意味がない」)。
 *   node scripts/admin/req-shipped.mjs [--version 1.0.7] [--since 2026-12-01] [--apply] [--thread] [--json]
 *   拾う所 (書く形は「要望 <id>」か「fb-<id>」だけ。commit の hash と混ざらないよう前置きの無い 8 字は拾わない):
 *     ① docs/pending-release.md の「済み (…」の行 (--version があればその版の行だけ)
 *     ② commit の文 (題と本文)。--version = 前の「release: v…」の次からその版の release の commit まで、無ければ --since (既定 14 日前) から今まで
 *     ③ docs/org/<部>/todo.md の「済み」を含む行 (--version の時は見ない)
 *   照らす物は手元の控えだけ (data-cache/admin/cache/feedback.json・replies.json と done.json・open.json)。本番は読まない・書かない。
 *   控えに無い id (期限の 90 日で消えた・控えが古い) は「控えに無い」と出すだけ。
 *   既定は一覧だけ (dry)。--apply で「済みでない・会話の続きが無い」物を req-state.mjs の setDone で済みに (記録に kind done の 1 行、管理画面の記録から戻せる)。
 *   会話 (Y-120b) で拾った id の後にその人の返信がある物は「続きあり」として済みにせず出す (--thread で会話の最後の発言を済みに)。
 *   済みにするかはブラックが決める (Y-120)。出しの後片付け (R-03 ②) で --version を付けて回す。
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
if (!process.env.EXILEDESK_ADMIN_DIR) { // worktree でも本体の data-cache/admin を見る (req-done.mjs と同じ)
  const g = spawnSync("git", ["-C", ROOT, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", windowsHide: true });
  if (g.status === 0) process.env.EXILEDESK_ADMIN_DIR = join(dirname(g.stdout.trim()), "data-cache", "admin");
}

/** 「要望 <id>」「要望 fb-<id>」「fb-<id>」。id は要望の id の形 (英数 8〜13 字) */
export const MENTION_RE = /(?:要望\s*(?:fb-)?|\bfb-)([A-Za-z0-9]{8,13})(?![A-Za-z0-9])/g;
export function mentions(text) {
  const out = new Set();
  for (const m of String(text).matchAll(MENTION_RE)) out.add(m[1]);
  return [...out];
}

const git = (args) => {
  const r = spawnSync("git", ["-C", ROOT, ...args], { encoding: "utf8", windowsHide: true, maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
};

/** 拾う所ごとの { id, where } の並び */
export function collect({ version = null, since = null } = {}) {
  const hits = [];
  const add = (where, text) => { for (const id of mentions(text)) hits.push({ id, where }); };
  // ① 出し待ちの紙の済みの行
  const pr = join(ROOT, "docs", "pending-release.md");
  if (existsSync(pr)) {
    for (const [i, line] of readFileSync(pr, "utf8").split(/\r?\n/).entries()) {
      if (!/^済み \(/.test(line)) continue;
      if (version && !line.includes(`v${version}、`) && !line.includes(`v${version})`)) continue;
      add(`pending-release.md:${i + 1}`, line);
    }
  }
  // ② commit の文
  let range = [`--since=${since ?? new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)}`, "HEAD"];
  if (version) {
    const rel = git(["log", "--format=%H %s", "--grep=^release: v", "-n", "200"]).trim().split("\n").filter(Boolean);
    const i = rel.findIndex((l) => l.split(" ")[2] === `v${version}`);
    if (i < 0) throw new Error(`release: v${version} の commit が無い`);
    range = rel[i + 1] ? [`${rel[i + 1].split(" ")[0]}..${rel[i].split(" ")[0]}`] : [rel[i].split(" ")[0]];
  }
  const log = git(["log", "--format=%x1e%h%x1f%B", ...range]);
  for (const c of log.split("\x1e").filter(Boolean)) {
    const [h, body = ""] = c.split("\x1f");
    add(`commit ${h}`, body);
  }
  // ③ 部の todo の済み
  if (!version) {
    const org = join(ROOT, "docs", "org");
    for (const d of existsSync(org) ? readdirSync(org) : []) {
      const f = join(org, d, "todo.md");
      if (!existsSync(f)) continue;
      for (const [i, line] of readFileSync(f, "utf8").split(/\r?\n/).entries()) if (line.includes("済み")) add(`org/${d}/todo.md:${i + 1}`, line);
    }
  }
  return hits;
}

const parse = (f, d) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return d; } };

/** 拾った id を手元の控えと照らす。state = done / replied (返事済み・まだ) / open (返事なし) / hold / missing (控えに無い) */
export async function classify(hits) {
  const { ADMIN_DIR } = await import("./log.mjs");
  const { readDone, readOpen } = await import("./req-state.mjs");
  const fbc = parse(join(ADMIN_DIR, "cache", "feedback.json"), { data: [] });
  const rpc = parse(join(ADMIN_DIR, "cache", "replies.json"), { data: {} });
  const holds = parse(join(ADMIN_DIR, "hold.json"), {});
  const list = Array.isArray(fbc.data) ? fbc.data : Object.values(fbc.data ?? {});
  const byId = new Map(list.map((f) => [f.id, f]));
  const replies = rpc.data ?? {}, dones = readDone(), opens = readOpen();
  const kids = new Map(); // 返信 (replyTo) の子
  for (const f of list) if (f.replyTo) kids.set(f.replyTo, [...(kids.get(f.replyTo) ?? []), f]);
  /** その id の後に続く発言のうち一番新しい物 (会話の最後、Y-120b) */
  const lastOf = (id) => {
    let best = byId.get(id), stack = [id];
    while (stack.length) for (const k of kids.get(stack.pop()) ?? []) { if (Date.parse(k.at) > Date.parse(best.at)) best = k; stack.push(k.id); }
    return best;
  };
  const stateOf = (id) => {
    if (!byId.has(id)) return "missing";
    const rep = !!replies[id];
    if (dones[id] || (rep && !opens[id])) return "done";
    if (rep) return "replied";
    return holds[id] ? "hold" : "open";
  };
  const ids = [...new Set(hits.map((h) => h.id))];
  return {
    cacheAt: fbc.at ?? null,
    rows: ids.map((id) => {
      const f = byId.get(id), last = f ? lastOf(id) : null;
      const after = last && last.id !== id ? { id: last.id, state: stateOf(last.id) } : null;
      return { id, state: stateOf(id), title: f ? String(f.text ?? "").replace(/\s+/g, " ").slice(0, 30) : "", where: hits.filter((h) => h.id === id).map((h) => h.where), after };
    }),
  };
}

const JA = { done: "済み", replied: "返事済み・まだ", open: "返事なし", hold: "保留", missing: "控えに無い" };

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const version = opt("--version")?.replace(/^v/, "") ?? null, since = opt("--since");
  if (version && !/^\d+\.\d+\.\d+$/.test(version)) { console.error("止まった: --version は 1.0.7 の形"); process.exit(1); }
  const { cacheAt, rows } = await classify(collect({ version, since }));
  // 済みにする物: 本人が済みでなく、続き (後の返信) が無いか、--thread なら続きの最後
  const want = [];
  for (const r of rows) {
    if (r.state === "missing") continue;
    if (r.after && r.after.state !== "done") { if (args.includes("--thread")) want.push(r.after.id); continue; }
    if (r.state !== "done" && !r.after) want.push(r.id);
  }
  if (args.includes("--json")) { console.log(JSON.stringify({ cacheAt, rows, want }, null, 1)); process.exit(0); }
  console.log(`拾った要望 ${rows.length} 件 (${version ? `v${version}` : `${since ?? "14 日前"} から`}・控え ${cacheAt ?? "?"})`);
  for (const st of ["open", "replied", "hold", "missing", "done"]) {
    const rs = rows.filter((r) => r.state === st);
    if (!rs.length) continue;
    console.log(`\n■ ${JA[st]} ${rs.length}`);
    for (const r of rs) console.log(`  ${r.id}  ${r.title}${r.after ? `  ↩続きあり ${r.after.id} (${JA[r.after.state]})` : ""}\n      ← ${r.where.slice(0, 3).join(" / ")}${r.where.length > 3 ? ` ほか ${r.where.length - 3}` : ""}`);
  }
  console.log(`\n済みにできる物 ${want.length}: ${want.join(" ") || "なし"}`);
  if (!args.includes("--apply")) { if (want.length) console.log(`(一覧だけ。済みにするなら --apply、または node scripts/req-done.mjs ${want.join(" ")} --why "出した物")`); process.exit(0); }
  if (!want.length) process.exit(0);
  const { setDone } = await import("./req-state.mjs");
  const logId = setDone(want, true, "script", `出した物の要望 ${want.length} 件を済みに (${version ? `v${version}` : "記録から"}、req-shipped)`);
  console.log(`済み: ${want.length} 件 (記録 ${logId}。管理画面は記録の見張りで拾う)`);
}
