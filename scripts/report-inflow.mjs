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
 * ② note の紹介記事: note の公開の検索 (api/v3/searches) で "ExileDesk"・"exiledesk.com"・"exile desk" と遊びの言葉 (クラフトシミュレーター など) を引き、前に見つけた人の新しい記事 (api/v2/creators) も足し、
 *    本文 (api/v3/notes/<key>、埋め込みのカードの住所も入る) に "exiledesk" がある記事だけを数える。無かった記事も控えて 30 日は読み直さない。控えは progress/note-articles.json (git の外)。初めて見つけた記事を「新しい物」として 3 本まで出す。
 *    URL は Discord でカードを出さないよう <> で囲む。叩くのは note の公開の口だけ・1 秒おき・合わせて 80 回まで。
 * ③ 3 行目「材料 (日報に載せない): …」= 人の差と、一番動いた入口 2 つのトップに着いた割合・日本語の割合・時刻の寄り・どこから。
 *    日報を書く AI が「↳ 増えた訳」の 1 文を書くために読む (人の差が ±10% の内の日は「書かない」と出す。12-16 オーナー「人数報告はおススメで」= 案 C)。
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
  const first = new Map(); // sid → { v: 最初の visit, t: その時刻 }
  const people = new Set();
  for (const l of readFileSync(p, "utf8").split("\n")) {
    if (!l.trim()) continue;
    let x; try { x = JSON.parse(l); } catch { continue; }
    const b = x.b ?? {};
    if (b.app != null && b.app !== "web") continue;
    const sid = b.sid ?? `${b.uid}:${x.at}`;
    for (const r of b.recs ?? []) {
      if (!first.has(sid)) first.set(sid, { v: null, t: r.t });
      people.add(b.uid);
      if (r.k === "visit" && first.get(sid).v == null) first.set(sid, { v: r.d ?? {}, t: r.t });
    }
  }
  const c = {};
  const det = {}; // 入口 → 訳の材料 (トップに着いた数・日本語の数・時刻・ref のドメイン)
  for (const { v, t } of first.values()) {
    const k = catOf(v);
    c[k] = (c[k] ?? 0) + 1;
    const e = (det[k] ??= { n: 0, top: 0, ja: 0, hours: Array(24).fill(0), refs: {} });
    e.n++;
    if (v && (v.entry === "top" || v.path === "/")) e.top++;
    if (v?.lang === "ja") e.ja++;
    if (t) e.hours[new Date(t + 9 * 3600e3).getUTCHours()]++;
    if (v?.ref) e.refs[v.ref] = (e.refs[v.ref] ?? 0) + 1;
  }
  return { c, det, people: people.size };
}
/** 日報の「↳ 増えた訳」を AI が 1 文で書くための材料 (日報には載せない。12-16 オーナー「人数報告はおススメで」= 案 C) */
function whyLine(now, before) {
  if (!before) return "材料 (日報に載せない): 前の日の記録が無い";
  const pd = before.people ? (now.people - before.people) / before.people : 0;
  const head = `材料 (日報に載せない): 人 ${now.people} (前の日 ${before.people}、${pd >= 0 ? "+" : "−"}${Math.round(Math.abs(pd) * 100)}%)`;
  if (Math.abs(pd) <= 0.1) return `${head} / 差が ±10% の内 = 訳の行は書かない`;
  const rows = Object.keys(now.c).filter((k) => k !== "自分" && k !== "記録なし").map((k) => ({ k, d: now.c[k] - (before.c[k] ?? 0) }));
  const up = pd > 0;
  const top = rows.sort((a, b) => (up ? b.d - a.d : a.d - b.d)).slice(0, 2);
  const pc = (a, b) => `${b ? Math.round((a / b) * 100) : 0}%`;
  const parts = top.map(({ k, d }) => {
    const e = now.det[k] ?? { n: 0, top: 0, ja: 0, hours: [], refs: {} };
    const pk = e.hours.indexOf(Math.max(...e.hours));
    const peak = e.n ? Math.max(...e.hours) / e.n : 0;
    const refs = Object.entries(e.refs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r, n]) => `${r} ${n}`).join("・");
    return `${k} ${before.c[k] ?? 0} → ${now.c[k] ?? 0} (${d >= 0 ? "+" : "−"}${Math.abs(d)}): トップに着いた ${pc(e.top, e.n)}・日本語 ${pc(e.ja, e.n)}・一番多い時刻 ${pk} 時に ${pc(Math.max(...e.hours), e.n)} (${peak >= 0.2 ? "山がある" : "山は無い"})${refs ? `・どこから ${refs}` : ""}`;
  });
  return `${head} / ${up ? "増えた" : "減った"}入口: ${parts.join(" / ")}`;
}
let why = "";
function inflowLine() {
  const nowAll = visitsByCat(day);
  if (!nowAll) return `🚪 入口: 記録が無い (${day} の写しが無い)`;
  const beforeAll = visitsByCat(prevDay);
  why = whyLine(nowAll, beforeAll);
  const now = nowAll.c;
  const before = beforeAll?.c ?? {};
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
  if (calls >= 80) return null;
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
  const miss = (state.miss ??= {}); // 本文を読んで ExileDesk の住所が無かった記事 (key → 読んだ日)。30 日は読み直さない
  for (const [k, d] of Object.entries(miss)) if (Date.parse(day) - Date.parse(d) > 30 * 86400e3) delete miss[k];
  const cand = new Map(); // key → { title, user }
  // 名前を本文の字に書かず埋め込みのカード (figure data-src) だけで紹介する記事は名前で引けないので、遊びの言葉でも引く (12-16 fair_jacana111 のお弁当作りの記事)
  for (const q of ["ExileDesk", "exiledesk.com", "exile desk", "クラフトシミュレーター", "poe2 クラフト シミュ", "PoE2 クラフト"]) {
    const j = await getJson(`/api/v3/searches?context=note&q=${encodeURIComponent(q)}&size=20&start=0`);
    for (const c of j?.data?.notes?.contents ?? []) cand.set(c.key, { title: c.name, user: c.user?.urlname });
  }
  for (const u of [...new Set(Object.values(known).map((a) => a.user))]) {
    const j = await getJson(`/api/v2/creators/${encodeURIComponent(u)}/contents?kind=note&page=1`);
    for (const c of (j?.data?.contents ?? []).slice(0, 6)) cand.set(c.key, { title: c.name, user: u });
  }
  if (calls <= 6 && cand.size === 0) return "note からの流入: 調べられず (note の検索が返らない)";
  const fresh = [];
  for (const [key, c] of cand) {
    if (known[key] || miss[key]) continue;
    const j = await getJson(`/api/v3/notes/${key}`);
    if (!j?.data) continue; // 返らなかった (回数の上限・落ちた) 物は次の日に読み直す
    // 本文の字・リンク・埋め込みのカード (figure の data-src) はどれも body の HTML に入る。embedded_contents も念のため見る
    const body = `${j.data.body ?? ""} ${JSON.stringify(j.data.embedded_contents ?? [])}`;
    if (!/exiledesk\.com|exiledesk/i.test(body)) { miss[key] = day; continue; }
    const a = { title: c.title, user: c.user ?? j?.data?.user?.urlname, url: `https://note.com/${c.user ?? j?.data?.user?.urlname}/n/${key}`, firstSeen: day };
    known[key] = a; fresh.push(a);
  }
  if (!DRY) writeFileSync(STATE, JSON.stringify(state, null, 1) + "\n");
  const n = Object.keys(known).length;
  // 見出しは「note からの流入」(オーナー 12-16「ノートの紹介記事やなくて、ノートからの流入ってタイトルで」)
  // 記事は毎日全部出し、1 本ずつ前の日との差を「新しい」「同じ」で付ける (オーナー 12-16「ノートの流入に同じって書くだけで表示はして全部」)
  const short = (t) => (t.length > 25 ? `${t.slice(0, 24)}…` : t);
  // Discord の題のリンク [題](<URL>) = 題を押すと開き、<> でカードを出さない (オーナー 12-16「飛べるように」)。題の中の [ ] は外す
  // 1 本 1 行の箇条書き (オーナー 12-16「URLとタイトルは改行で見やすく」)。省かない (「他3の省略はいらん全部でおけ」)。新しい物を先に
  const isNew = new Set(fresh.map((a) => a.url));
  const all = [...fresh, ...Object.values(known).filter((a) => !isNew.has(a.url))];
  const shown = all.map((a) => `- [${short(a.title).replace(/[[\]]/g, "")}](<${a.url}>) ${isNew.has(a.url) ? "新しい" : "同じ"}`);
  const head = fresh.length ? `note からの流入: 紹介記事 ${n} 本 (新しい ${fresh.length}・同じ ${n - fresh.length})` : `note からの流入: 紹介記事 ${n} 本 (全部前の日と同じ)`;
  return [head, ...shown].join("\n");
}

console.log(inflowLine());
if (!args.includes("--no-note")) console.log(await noteLine());
if (why) console.log(why);
