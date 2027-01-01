#!/usr/bin/env node
/**
 * poe2db-daily.mjs — poe2db の差と相場のリーグを 1 日 1 回ひとりでに見る (2026-12-12 リサーチ長の手伝い。オーナーの決め 12-12)
 *
 *   node scripts/poe2db-daily.mjs                 取る (poe2db-crawl-all.mjs) → diff.json の数を読む → 相場のリーグを見る → 差があれば知らせ → 古い写しを消す
 *   node scripts/poe2db-daily.mjs --dry           知らせ・控え (state・last.json) を書かず、消す物を出すだけで消さない
 *   node scripts/poe2db-daily.mjs --no-crawl --date 2026-12-12 --dry   取らずに既にある写しの diff.json を読むだけ (試し用)
 *   そのほか: --prev D0 (前の写しの日付、既定は crawl-diff が選ぶ一番新しい前の写し)・--wait 1200 (1 頁の間)・--no-market (相場を見ない)・--keep 3 (写しを残す日付の数)
 *
 * 回し方: 9:00 のアプリの予定のタスク「毎朝の日報」(~/.claude/scheduled-tasks/scheduled-task/SKILL.md) の段 0 が裏で 1 回回す (Y-53b。
 *   前は Windows のタスクスケジューラ exiledesk-poe2db-daily が別に回していたが、12-14 にまとめてやめた)。
 * 9:00 の日報 (Y-45、サーバー管理人の予定のタスク) が progress/poe2db-daily-last.json の line を「裏の作業」の 1 行に載せる。
 * 日報は段 0 の終わりを待ってから書くので、ふつうは今日の回 (待ちきれない日は「済んでいる一番新しい回」) を日付つきで載せ、48 時間より古い・落ちた・取れなかった頁があれば ×。
 * Discord へ直には流さない (Y-45・Y-90)。
 *
 * 1. 取る: scripts/poe2db-crawl-all.mjs をそのまま呼ぶ (1 頁 1.2 秒おき。40 分ほど。既にある頁は取らない)
 * 2. 読む: data-cache/poe2db-crawl-<日付>/diff.json の tot (部位の頁 jp・us・一覧の札・品の頁) と manifest.json の取れなかった頁
 * 3. 相場: うちのサーバーの /ranking.json だけを読む (poe2scout・poe.ninja・公式トレードは叩かない、Y-52・Y-42b。12-21 までは /boot.json の market)。
 *    league が前の回と変わった・at が 3 時間より古い・品 0・poe.ninja から取れなかった種類 (failed) を拾う。404 = 表が空
 * 4. 知らせ: 差 0 かつ相場に何も無ければ progress/poe2db-daily.log に 1 行だけ。何かあれば同じ 1 行 + progress/poe2db-daily-notice-<日付>.md に要約。
 * 5. 控え: 毎回 (--dry 以外) progress/poe2db-daily-last.json を書く (形は下の writeLast)。始めに running を足し、終わり・落ちた時に書き直す
 *    (途中で殺されて書けなかった時は running が残る = 日報は ×)。
 * 6. 写しの消し: 取りが exit 0 で diff.json がある回の後だけ、crawl-all が作る日付つきの置き場を新しい日付 --keep 個だけ残して消す。
 *    台本・src が名指しで読む日付 (PROTECT_DATES) と今回の比べの「前」の日付は消さない。crawl-all が作らない物 (poe2db-sources-* ほか) は見ない。
 * 鍵は使わない。src・D1・KV は書かない。progress/ と data-cache/ は git の外。
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";
import { popups } from "./_poe2db-card.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const NO_CRAWL = args.includes("--no-crawl");
const NO_MARKET = args.includes("--no-market");
const DATE = argOf("date", new Date().toLocaleDateString("sv-SE")); // 手元 (日本) の日付、crawl-all と同じ
const PREV = argOf("prev", "");
const WAIT = argOf("wait", "1200");
const KEEP = Math.max(1, Number(argOf("keep", "3")) || 3);
const BASE = process.env.EXILEDESK_LIVE_BASE ?? "https://exiledesk-live.exiledesk.workers.dev";
const STALE_H = 3; // 相場の cron は毎時。3 時間より古ければ止まっている
const MD = DATE.slice(5); // 12-12

const DC = resolve(ROOT, "data-cache");
const PROGRESS = resolve(ROOT, "progress");
const LOG = resolve(PROGRESS, "poe2db-daily.log");
const STATE = resolve(PROGRESS, "poe2db-daily-state.json");
const LAST = resolve(PROGRESS, "poe2db-daily-last.json");
const NOTICE = resolve(PROGRESS, `poe2db-daily-notice-${DATE}.md`);
const NOTICE_REL = `progress/poe2db-daily-notice-${DATE}.md`;
const CRAWL_DIR = `data-cache/poe2db-crawl-${DATE}`;
mkdirSync(PROGRESS, { recursive: true });

/**
 * 台本・src が名指しで読む日付の写し (12-12 に grep した)。この日付の置き場は消さない。
 * - 2026-12-09: 1.0 前の控え (data-all.mjs の build-db-100 --prev poe2db-pages-us-2026-12-09)
 * - 2026-12-11: 1.0 の正 (check-all.mjs・check-poe2db-100・check-currency-db-100・build-db-100・build-db-100-bases・build-marks-db-100 の
 *   poe2db-pages-us-2026-12-11・poe2db-currency-2026-12-11、src の db-100.json・client-100-bases.json・marks-db-100.json の出どころ)
 * 下の scanProtected が scripts/ の .mjs・.json も毎回見て足す (新しく名指しが増えても消さない)。
 */
const PROTECT_DATES = ["2026-12-09", "2026-12-11"];

const stamp = () => new Date().toLocaleString("sv-SE").slice(5, 16); // MM-DD HH:MM
function logLine(s) {
  const line = `${stamp()} ${DRY ? "(dry) " : ""}${s}`;
  console.log(line);
  writeFileSync(LOG, line + "\n", { flag: "a" });
}
const readJson = (p) => {
  try { return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; } catch { return null; }
};
const lastLine = (p) => (existsSync(p) ? readFileSync(p, "utf8").trim().split("\n").filter(Boolean).at(-1)?.slice(0, 200) ?? "" : "");

// ---- 毎回の控え (日報が読む) ----
/** この回の記録。途中で落ちても main().catch が書けるよう外に置く */
const rec = { crawlExit: null, sum: null, market: null, notice: null, crashed: null, alerts: [] };

/** 日報 (Y-45 の裏の作業) に載せる 1 行 */
function dailyLine() {
  const bad = [];
  if (rec.crashed) bad.push("台本が落ちた");
  if (rec.crawlExit != null && rec.crawlExit !== 0) bad.push(`取り exit ${rec.crawlExit}`);
  if (!rec.sum && !rec.crashed) bad.push("diff.json が無い");
  if (rec.sum?.failed > 0) bad.push(`取れなかった頁 ${rec.sum.failed}`);
  if (rec.sum?.noCard?.bad) bad.push(`札の読めない頁 ${rec.sum.noCard.now}${rec.sum.noCard.prev != null ? ` (前 ${rec.sum.noCard.prev})` : ""}`);
  const mk = rec.market?.alerts.length ? `・相場 ⚠ ${rec.market.alerts.length}` : "";
  if (bad.length) return `poe2db × (${MD} ${bad.join("・")}${rec.notice ? `、${rec.notice}` : ""})${mk}`;
  const n = rec.sum.total;
  if (!rec.notice) return `poe2db ○ (${MD} 差 ${n})`;
  return `poe2db ○ 差 ${n}${mk} (${MD}、${rec.notice})`;
}

/**
 * progress/poe2db-daily-last.json の形:
 * { date, finishedAt (ISO), finishedLocal ("MM-DD HH:MM"), ok, crawlExit (--no-crawl は null), diffTotal (diff.json が無ければ null),
 *   failedPages, cantCompare, noCardPages: { now, pages, prev, bad } | null, market: { league, ageH, items, alerts[] } | null, notice (置き場 | null), line, running? }
 * running = { date, startedAt } は回っている最中だけ (始めに前の回の中身へ足し、終わりに消える)。
 */
function writeLast() {
  if (DRY) return;
  const line = dailyLine();
  writeFileSync(LAST, JSON.stringify({
    date: DATE,
    finishedAt: new Date().toISOString(),
    finishedLocal: stamp(),
    ok: line.startsWith("poe2db ○"),
    crawlExit: rec.crawlExit,
    diffTotal: rec.sum ? rec.sum.total : null,
    failedPages: rec.sum ? rec.sum.failed : null,
    cantCompare: rec.sum ? rec.sum.cantCompare : null,
    noCardPages: rec.sum?.noCard ?? null,
    market: rec.market ? { league: rec.market.league, ageH: rec.market.ageH, items: rec.market.items, alerts: rec.market.alerts } : null,
    notice: rec.notice,
    line,
    ...(rec.crashed ? { error: rec.crashed } : {}),
  }, null, 2) + "\n");
}
function markRunning() {
  if (DRY) return;
  const prev = readJson(LAST) ?? { line: null };
  writeFileSync(LAST, JSON.stringify({ ...prev, running: { date: DATE, startedAt: new Date().toISOString() } }, null, 2) + "\n");
}

// ---- 1. 取る ----
function crawl() {
  const a = [resolve(ROOT, "scripts/poe2db-crawl-all.mjs"), "--date", DATE, "--wait", WAIT, ...(PREV ? ["--prev", PREV] : [])];
  const r = spawnSync(process.execPath, a, { cwd: ROOT, stdio: "inherit", windowsHide: true });
  return r.status ?? 1;
}

// ---- 2. diff.json を読む ----
/** 差の数と要約の行。返り = { total, cantCompare, failed, prevDates, lines } (読めなければ null) */
export function summarizeDiff(dir) {
  const diff = readJson(resolve(ROOT, dir, "diff.json"));
  if (!diff) return null;
  const man = readJson(resolve(ROOT, dir, "manifest.json"));
  const lines = [];
  const prevDates = new Set();
  let total = 0;
  let cantCompare = false;
  for (const lang of ["jp", "us"]) {
    const c = diff.classes?.[lang];
    const t = c?.tot;
    if (c?.prev) prevDates.add(String(c.prev));
    if (!t) { lines.push(`- 部位の頁 (${lang}): 前の写しが無い・比べていない`); cantCompare = true; continue; }
    const n = t.add + t.del + t.weight + t.baseAdd + t.baseDel + t.onlyNow + t.onlyPrev;
    total += n;
    lines.push(`- 部位の頁 (${lang}、前 ${c.prev}): MOD 増 ${t.add}・消 ${t.del}・重み ${t.weight}・ベース 増 ${t.baseAdd} 消 ${t.baseDel}・今だけの頁 ${t.onlyNow}・前だけの頁 ${t.onlyPrev}`);
  }
  const ls = diff.lists?.tot;
  if (diff.lists?.prev) prevDates.add(String(diff.lists.prev));
  if (ls) {
    total += ls.add + ls.del + ls.renamed;
    if (ls.noPrev) cantCompare = true;
    lines.push(`- 一覧の札 (前 ${diff.lists.prev}): 増 ${ls.add}・消 ${ls.del}・文字の変化 ${ls.renamed}・前の写しが無い一覧 ${ls.noPrev}`);
  } else { lines.push("- 一覧の札: 比べていない"); cantCompare = true; }
  const it = diff.items?.tot;
  if (diff.items?.prev) prevDates.add(String(diff.items.prev));
  if (it) {
    total += it.changed + it.added + it.removed;
    if (it.noPrev) cantCompare = true;
    lines.push(`- 品の頁 (前 ${diff.items.prev}): 変化 ${it.changed}・増 ${it.added}・消 ${it.removed}・同じ ${it.same}・前無し ${it.noPrev}`);
  } else { lines.push("- 品の頁: 比べていない"); cantCompare = true; }
  const failed = Array.isArray(man?.failed) ? man.failed.length : 0;
  const notFound = Array.isArray(man?.notFound) ? man.notFound.length : 0;
  if (man) lines.push(`- 取り: 品 ${man.counts?.items ?? Object.keys(man.items ?? {}).length}・取れなかった頁 ${failed}・無い頁 ${notFound}`);
  const match = lastLine(resolve(ROOT, dir, "logs/5-match.log"));
  if (match) lines.push(`- ${match} (match.md)`);
  const noCard = noCardCheck(dir, diff.items?.prev);
  if (noCard) lines.push(`- 札の読めない品の頁: 今 ${noCard.now}/${noCard.pages}${noCard.prev != null ? `・前 ${noCard.prev}` : ""}${noCard.bad ? " ⚠ 頁の形が変わった? (読み手 _poe2db-card.mjs を見る)" : ""}`);
  return { total, cantCompare, failed, noCard, prevDates: [...prevDates].map((p) => p.match(/\d{4}-\d{2}-\d{2}/)?.[0]).filter(Boolean), lines };
}

/**
 * 品の頁で札 (newItemPopup) が 1 枚も読めない頁の数 (2027-01-01)。
 * 12-31 に頁の開きタグが変わって読み手が 1780 頁中 1760 頁で札を拾えなくなり、前の日と比べた差が膨らんだ
 * (docs/org/emulator/notes/2027-01-01-poe2db-reader-fix.md)。前も今も読めない日は差 0 で ○ になってしまうので、
 * 差とは別に「今が前より NO_CARD_JUMP 頁以上多い」か「品の頁の NO_CARD_RATE を超える」で × にする (12-30 までは 0)。
 */
const NO_CARD_JUMP = 20;
const NO_CARD_RATE = 0.05;
function countNoCard(crawlDir) {
  const man = readJson(resolve(ROOT, crawlDir, "manifest.json"));
  if (!man?.items) return null;
  let none = 0, pages = 0;
  for (const it of Object.values(man.items)) {
    const p = it?.file && resolve(DC, it.file);
    if (!p || !existsSync(p)) continue;
    pages++;
    if (popups(readFileSync(p, "utf8")).length === 0) none++;
  }
  return { none, pages };
}
function noCardCheck(dir, prevDate) {
  const now = countNoCard(dir);
  if (!now || !now.pages) return null;
  const pd = String(prevDate ?? "").match(/\d{4}-\d{2}-\d{2}/)?.[0];
  const prev = pd ? countNoCard(`data-cache/poe2db-crawl-${pd}`) : null;
  const bad = (prev ? now.none - prev.none >= NO_CARD_JUMP : false) || now.none > now.pages * NO_CARD_RATE;
  return { now: now.none, pages: now.pages, prev: prev ? prev.none : null, bad };
}

// ---- 3. 相場のリーグ (/ranking.json だけ) ----
// 12-21 に /boot.json の market の欄を外し、相場は /ranking.json (KV ranking、poe.ninja から毎時 15 分) だけになった (Y-40・Y-51)。
// 表に leagues (IsCurrent) は無いので、見るのはリーグ・時刻・品の数・取れなかった品の数・リーグの替わり。
async function checkMarket(prevState) {
  const out = { alerts: [], line: "", league: null, at: null, ageH: null, items: 0 };
  let m;
  try {
    const r = await fetch(`${BASE}/ranking.json`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    if (r.status === 404) { out.alerts.push("/ranking.json が 404 (サーバーの相場の表 KV ranking が空)"); out.line = "相場: 無い"; return out; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    m = await r.json();
  } catch (e) {
    out.alerts.push(`/ranking.json が読めない (${String(e).slice(0, 120)})`);
    out.line = "相場: 読めない";
    return out;
  }
  out.league = m?.league ?? null;
  const atMs = typeof m?.at === "number" ? m.at : Date.parse(m?.at ?? "");
  out.at = Number.isFinite(atMs) ? new Date(atMs).toISOString() : null;
  out.items = Array.isArray(m?.rows) ? m.rows.length : 0;
  const failed = Array.isArray(m?.failed) ? m.failed.length : 0;
  const ageH = Number.isFinite(atMs) ? (Date.now() - atMs) / 3600e3 : Infinity;
  out.ageH = Number.isFinite(ageH) ? Math.round(ageH * 10) / 10 : null;
  out.line = `相場: ${out.league ?? "null"}・${out.at ?? "-"} (${Number.isFinite(ageH) ? ageH.toFixed(1) : "-"} 時間前)・品 ${out.items}・取れなかった種類 ${failed}`;
  if (!out.league) out.alerts.push("ranking.league が null (画面の取引所のリーグが Standard になる)");
  if (!(out.items > 0)) out.alerts.push("相場の品が 0 (値段が 0 のまま計算される)");
  if (ageH > STALE_H) out.alerts.push(`ranking.at が ${ageH.toFixed(1)} 時間前 (毎時 15 分の cron が止まっている?)`);
  if (failed > 0) out.alerts.push(`poe.ninja から取れなかった種類が ${failed} (${JSON.stringify(m.failed).slice(0, 120)})`);
  if (prevState?.league && out.league && prevState.league !== out.league) out.alerts.push(`相場のリーグが変わった: ${prevState.league} → ${out.league} (シミュの値段・取引所のリーグが切り替わった)`);
  return out;
}

// ---- 6. 写しの消し ----
/** crawl-all (poe2db-crawl.mjs の SEEDS の種類・audit-poe2db の部位の頁・crawl の置き場) が作る日付つきの名前 */
function crawlKinds() {
  const src = readFileSync(resolve(ROOT, "scripts/poe2db-crawl.mjs"), "utf8");
  const block = src.slice(src.indexOf("export const SEEDS"), src.indexOf("];", src.indexOf("export const SEEDS")));
  const kinds = [...block.matchAll(/^\s*\["([a-z]+)",\s*\[/gm)].map((m) => m[1]);
  return kinds.length ? kinds : ["currency", "omen", "essence", "augment", "emotion", "version"];
}
function crawlNamePatterns() {
  const dirs = ["lists", ...crawlKinds(), "crawl", "pages", "pages-us"].join("|");
  return [
    new RegExp(`^poe2db-(${dirs})-(\\d{4}-\\d{2}-\\d{2})$`), // 置き場 (フォルダ)
    /^poe2db-(audit|audit-us)-(\d{4}-\d{2}-\d{2})\.json$/, // audit-poe2db の結果 (crawl-all の 2-pool-jp・us)
  ];
}
/** scripts/ の .mjs・.json が名指しで読む日付つきの写しの日付 */
function scanProtected(pats) {
  const out = new Set(PROTECT_DATES);
  const re = /poe2db-[a-z-]+-(\d{4}-\d{2}-\d{2})/g;
  for (const f of readdirSync(resolve(ROOT, "scripts"))) {
    if (!/\.(mjs|json)$/.test(f) || f === "poe2db-daily.mjs") continue;
    for (const m of readFileSync(resolve(ROOT, "scripts", f), "utf8").matchAll(re)) {
      if (pats.some((p) => p.test(m[0]) || p.test(`${m[0]}.json`))) out.add(m[1]);
    }
  }
  return out;
}
function sizeOf(p) {
  const st = statSync(p);
  if (!st.isDirectory()) return st.size;
  let n = 0;
  for (const e of readdirSync(p)) n += sizeOf(resolve(p, e));
  return n;
}
const mb = (n) => `${(n / 1048576).toFixed(1)}MB`;

/** 古い写しを消す (dry は出すだけ)。返り = { del: [{ name, size }], keepDates, protect } */
function pruneCopies(prevDates) {
  const pats = crawlNamePatterns();
  const protect = scanProtected(pats);
  for (const d of [DATE, ...prevDates]) protect.add(d);
  const byDate = new Map();
  for (const name of readdirSync(DC)) {
    const m = pats.map((p) => name.match(p)).find(Boolean);
    if (!m) continue;
    const d = m[2];
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push(name);
  }
  const dates = [...byDate.keys()].sort().reverse();
  const keepDates = dates.slice(0, KEEP);
  const del = [];
  for (const d of dates) {
    if (keepDates.includes(d) || protect.has(d)) continue;
    for (const name of byDate.get(d).sort()) del.push({ name, size: sizeOf(resolve(DC, name)) });
  }
  if (!DRY) for (const x of del) rmSync(resolve(DC, x.name), { recursive: true, force: true });
  return { del, keepDates, protect: [...protect].filter((d) => !keepDates.includes(d) && byDate.has(d)).sort() };
}

// ---- 本体 ----
async function main() {
  markRunning();
  logLine(`poe2db-daily ${DATE} 始め${NO_CRAWL ? " (取らない)" : ""}`);
  if (!NO_CRAWL) {
    rec.crawlExit = crawl();
    logLine(`取り終わり exit ${rec.crawlExit}`);
  }
  const sum = (rec.sum = summarizeDiff(CRAWL_DIR));
  const prevState = readJson(STATE);
  const market = (rec.market = NO_MARKET ? null : await checkMarket(prevState?.market));

  const alerts = rec.alerts;
  if (!sum) alerts.push(`${CRAWL_DIR}/diff.json が無い (取りか比べが落ちた。progress/poe2db-crawl-run.log と ${CRAWL_DIR}/logs/ を見る)`);
  else {
    if (sum.cantCompare) alerts.push("前の写しと比べられない所がある (diff.md を見る)");
    if (sum.failed > 0) alerts.push(`取れなかった頁 ${sum.failed} (次の日の差が膨らむので manifest.json の failed を見る)`);
    if (sum.noCard?.bad) alerts.push(`札の読めない品の頁 ${sum.noCard.now}/${sum.noCard.pages} (前 ${sum.noCard.prev ?? "-"})。頁の形が変わって読み手 scripts/_poe2db-card.mjs が札を拾えていない疑い。差の数は当てにならない`);
  }
  if (rec.crawlExit) alerts.push(`poe2db-crawl-all が exit ${rec.crawlExit}`);
  const diffTotal = sum?.total ?? 0;
  const quiet = sum && diffTotal === 0 && alerts.length === 0 && !(market?.alerts.length);

  const head = `poe2db の差 ${sum ? diffTotal : "-"}${market ? `・${market.line}` : ""}`;
  if (quiet) {
    logLine(`${head} → 差 0、知らせない`);
  } else {
    const body = [
      `# poe2db の毎日の差 ${DATE} (scripts/poe2db-daily.mjs)`,
      "",
      `差の合計 ${sum ? diffTotal : "-"}。中身は ${CRAWL_DIR}/diff.md、エミュとの突き合わせは ${CRAWL_DIR}/match.md。次の手は docs/org/research/README.md の「12-11 の 1.0 の後の回し直し」の 3・4。`,
      "",
      "## poe2db",
      ...(sum?.lines ?? ["- diff.json が無い"]),
      "",
      "## 相場のリーグ (/ranking.json)",
      `- ${market ? market.line : "見ていない (--no-market)"}`,
      ...(market?.alerts ?? []).map((a) => `- ⚠ ${a}`),
      ...(alerts.length ? ["", "## 気になる所", ...alerts.map((a) => `- ${a}`)] : []),
      "",
    ].join("\n");
    if (DRY) {
      console.log("---- 知らせの中身 (dry なので書かない・流さない)\n" + body);
    } else {
      writeFileSync(NOTICE, body);
    }
    rec.notice = NOTICE_REL; // dry でも line の形を見せるため置き場は入れる (ファイルは書かない)
    logLine(`${head} → 知らせ${DRY ? " (dry、書かない)" : ` ${NOTICE_REL}`}${market?.alerts.length ? `・相場 ⚠ ${market.alerts.length}` : ""}${alerts.length ? `・⚠ ${alerts.length}` : ""}`);
  }
  if (!DRY && market?.league) writeFileSync(STATE, JSON.stringify({ date: DATE, market: { league: market.league, at: market.at } }, null, 2));

  // 写しの消し: 取りが exit 0 で diff.json がある回の後だけ (--no-crawl の本番は消さない、dry は一覧を出すだけ)
  if (sum && (rec.crawlExit === 0 || DRY)) {
    const p = pruneCopies(sum.prevDates);
    const total = p.del.reduce((a, x) => a + x.size, 0);
    if (DRY) for (const x of p.del) console.log(`  消す: data-cache/${x.name} (${mb(x.size)})`);
    logLine(`写しの消し${DRY ? " (dry、消さない)" : ""}: ${p.del.length} 個 ${mb(total)}・残す日付 ${p.keepDates.join(" ")}${p.protect.length ? `・守る日付 ${p.protect.join(" ")}` : ""}`);
  } else {
    logLine(`写しの消し: しない (${!sum ? "diff.json が無い" : NO_CRAWL ? "取っていない回" : `取り exit ${rec.crawlExit}`})`);
  }
  writeLast();
  logLine(`日報の 1 行: ${dailyLine()}`);
}

main().catch((e) => {
  rec.crashed = String(e?.stack ?? e).split("\n")[0].slice(0, 200);
  logLine(`落ちた: ${rec.crashed}`);
  try { writeLast(); } catch {}
  process.exit(1);
});
