#!/usr/bin/env node
/**
 * report-inflow.mjs — 毎朝の日報 (Y-45b) の「🚪 入口」の 1 行と「note の紹介記事」の 1 行を出す (サーバー管理人 12-16、ブラック 272)。
 *   オーナー 12-16「人数とか訪問は細かく欲しいかもどういう流入経路で」「毎日やな」「ならディスコにノートからの流入のURLも飛べるように貼って日報で」。
 *
 *   node scripts/report-inflow.mjs <YYYY-MM-DD>          昨日 (JST) の日。2 行を出す (note の控えを書く)
 *   node scripts/report-inflow.mjs <YYYY-MM-DD> --dry    控えを書かない
 *   node scripts/report-inflow.mjs <YYYY-MM-DD> --no-note 入口の行だけ (note を叩かない)
 *
 * ① 入口: data-cache/logs/<日>.jsonl と前の日の物 (pull-logs.mjs が取った D1 の写し) を読み、訪問 (sid) ごとに最初の visit の ref で入口に分ける。
 *    前の日より増えた入口を差の大きい順に 4 つまで (増えた物が 2 つ未満なら訪問の多い順で足す)。自分の頁から (exiledesk.com) と記録なしは入口に数えない。
 *    Discord・reddit などは ref が残らず「直に来た」に入る。note は記事の住所を送らない (Referrer-Policy の既定でドメインだけ) ので、どの記事からかは②で補う。
 * ② note の紹介記事: note の公開の検索 (api/v3/searches) で "ExileDesk"・"exiledesk.com"・"exile desk" を引き、前に見つけた人の新しい記事 (api/v2/creators) も足し、
 *    本文 (api/v3/notes/<key>) に "exiledesk" がある記事だけを数える。控えは progress/note-articles.json (git の外)。初めて見つけた記事を「新しい物」として 3 本まで出す。
 *    URL は Discord でカードを出さないよう <> で囲む。叩くのは note の公開の口だけ・1 秒おき・合わせて 40 回まで。
 * 人の ID は出さない (Y-62)。note の書き手の名前 (urlname) は控えにだけ持つ。
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const day = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
if (!day) { console.log("中止: 日付が無い (node scripts/report-inflow.mjs <YYYY-MM-DD>)"); process.exit(2); }
const DRY = args.includes("--dry");
const prevDay = new Date(Date.parse(`${day}T00:00:00Z`) - 86400e3).toISOString().slice(0, 10);

// ---- ① 入口 ----
const CATS = [
  ["検索", ["google.", "bing.", "yahoo.", "duckduckgo.", "yandex.", "naver.", "baidu.", "ecosia.", "search.brave"]],
  ["AI", ["chatgpt", "openai", "perplexity", "gemini", "claude.ai", "copilot", "grok"]],
  ["YouTube", ["youtube.", "youtu.be"]],
  ["note", ["note.com"]],
  ["X", ["t.co", "x.com", "twitter."]],
  ["Discord", ["discord"]],
  ["reddit", ["reddit."]],
  ["自分", ["exiledesk"]],
];
const catOf = (v) => {
  if (!v) return "記録なし";
  const ref = String(v.ref ?? "").toLowerCase();
  if (!ref || ref === "direct" || ref === "none") return "直に来た";
  for (const [k, names] of CATS) if (names.some((n) => ref.includes(n))) return k;
  return "ほかのサイト";
};
function visitsByCat(d) {
  const p = resolve(ROOT, `data-cache/logs/${d}.jsonl`);
  if (!existsSync(p)) return null;
  const first = new Map();
  for (const l of readFileSync(p, "utf8").split("\n")) {
    if (!l.trim()) continue;
    let x; try { x = JSON.parse(l); } catch { continue; }
    const b = x.b ?? {};
    if (b.app != null && b.app !== "web") continue;
    const sid = b.sid ?? `${b.uid}:${x.at}`;
    for (const r of b.recs ?? []) {
      if (!first.has(sid)) first.set(sid, null);
      if (r.k === "visit" && first.get(sid) == null) first.set(sid, r.d ?? {});
    }
  }
  const c = {};
  for (const v of first.values()) { const k = catOf(v); c[k] = (c[k] ?? 0) + 1; }
  return c;
}
function inflowLine() {
  const now = visitsByCat(day);
  if (!now) return `🚪 入口: 記録が無い (${day} の写しが無い)`;
  const before = visitsByCat(prevDay) ?? {};
  const rows = Object.entries(now).filter(([k]) => k !== "自分" && k !== "記録なし")
    .map(([k, n]) => ({ k, n, d: n - (before[k] ?? 0) }));
  let pick = rows.filter((r) => r.d > 0).sort((a, b) => b.d - a.d || b.n - a.n).slice(0, 4);
  if (pick.length < 2) for (const r of rows.sort((a, b) => b.n - a.n)) { if (pick.length >= 4) break; if (!pick.includes(r)) pick.push(r); }
  const sign = (d) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "±0");
  return `🚪 入口: ${pick.map((r) => `${r.k} ${r.n} (${sign(r.d)})`).join("・")}`;
}

// ---- ② note の紹介記事 ----
const STATE = resolve(ROOT, "progress/note-articles.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function getJson(path) {
  if (calls >= 40) return null;
  calls++;
  await sleep(1000);
  try {
    const r = await fetch(`https://note.com${path}`, { headers: { "User-Agent": "Mozilla/5.0 (ExileDesk daily report)" }, signal: AbortSignal.timeout(20000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function noteLine() {
  const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { articles: {} };
  const known = state.articles;
  const cand = new Map(); // key → { title, user }
  for (const q of ["ExileDesk", "exiledesk.com", "exile desk"]) {
    const j = await getJson(`/api/v3/searches?context=note&q=${encodeURIComponent(q)}&size=20&start=0`);
    for (const c of j?.data?.notes?.contents ?? []) cand.set(c.key, { title: c.name, user: c.user?.urlname });
  }
  for (const u of [...new Set(Object.values(known).map((a) => a.user))]) {
    const j = await getJson(`/api/v2/creators/${encodeURIComponent(u)}/contents?kind=note&page=1`);
    for (const c of (j?.data?.contents ?? []).slice(0, 6)) cand.set(c.key, { title: c.name, user: u });
  }
  if (calls <= 3 && cand.size === 0) return "note の紹介記事: 調べられず (note の検索が返らない)";
  const fresh = [];
  for (const [key, c] of cand) {
    if (known[key]) continue;
    const j = await getJson(`/api/v3/notes/${key}`);
    const body = j?.data?.body ?? "";
    if (!/exiledesk/i.test(body)) continue;
    const a = { title: c.title, user: c.user ?? j?.data?.user?.urlname, url: `https://note.com/${c.user ?? j?.data?.user?.urlname}/n/${key}`, firstSeen: day };
    known[key] = a; fresh.push(a);
  }
  if (!DRY) writeFileSync(STATE, JSON.stringify(state, null, 1) + "\n");
  const n = Object.keys(known).length;
  if (!fresh.length) return `note の紹介記事 ${n}`;
  const short = (t) => (t.length > 25 ? `${t.slice(0, 24)}…` : t);
  const shown = fresh.slice(0, 3).map((a) => `${short(a.title)} <${a.url}>`);
  const more = fresh.length > 3 ? `・ほか ${fresh.length - 3}` : "";
  return `note の紹介記事 ${n} (新しい物: ${shown.join("・")}${more})`;
}

console.log(inflowLine());
if (!args.includes("--no-note")) console.log(await noteLine());
