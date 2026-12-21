#!/usr/bin/env node
// audit-run.mjs — 監査の機械の項目 (AU-10〜15) を全部回し、毎回同じ形の報告と数の控えを作る (設計図 docs/spec/audit.md、監査部長 12-10、ブラック 268・オーナー 12-10)。
// 人の項目 (AU-20〜22) は 2 人に渡す頼みの文を毎回同じ形で報告の終わりに作る (AU-02)。直さない・commit しない (AU-04)。
//   node scripts/audit-run.mjs                 … 全部 (AU-10 は commit 1 本に十数秒。AU-11・12 は監査の HEAD の赤 0 の記録があれば読み、無ければ回す、12-11 ④ D・E)
//   node scripts/audit-run.mjs --only AU-13,AU-15 / --since <commit> (AU-10 の起点。無ければ前回の控えの HEAD) / --date 2026-12-10
// 書く物: docs/org/audit/notes/audit-<日付>.md (報告の ① ② ③ と人の項目の頼み。④〜⑥ は人が足す)・audit-<日付>.json (数の控え、前回の数の起点)
// 回しの記録: progress/audit-run-run.log (項目ごとに 1 行)
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mapOf, mapText, countsOf, paperRows } from "./rule-map.mjs";
import { mapOf as simMapOf, countsOf as simCounts, staleMaps, paperRows as simRows } from "./sim-rule-map.mjs";
import { papersOf } from "./rule-paper-touch.mjs";
import { scanLogs } from "./audit-log-scan.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2), has = (k) => argv.includes(k);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const NOTES = path.join(REPO, "docs", "org", "audit", "notes");
const LOG = path.join(REPO, "progress", "audit-run-run.log");
const jst = () => new Date(Date.now() + 9 * 3600e3).toISOString().replace("T", " ").slice(0, 16);
const log = (s) => { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, `${jst()} ${s}\n`); console.log(s); };
const git = (args, opt = {}) => execFileSync("git", ["-C", REPO, ...args], { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, ...opt });
const only = arg("--only") ? arg("--only").split(",") : null;
const on = (id) => !only || only.includes(id);
const DATE = arg("--date") || jst().slice(0, 10);
/** 監査で見る紙 = HEAD の写しの地図の紙 (docs/spec/rule-map/*.md) を readdir で拾う (audit・app も入る。手で並べない、12-21 機械管理の抜け ② 1) */
const mapPapers = () => papersOf(tree);

// 前回の控え (今日より前の一番新しい audit-<日付>.json。--date に後ろの字 (2026-12-10-rerun) を付けた回は同じ日の素の控えも前回に数える。
// 名前のまま比べると「-」<「.」で同じ日の控えを取り落とし AU-10 を飛ばしていた、12-10 監査の再回しで見つけた)
const DAY = DATE.slice(0, 10);
const prevFile = fs.existsSync(NOTES) ? fs.readdirSync(NOTES).filter((n) => /^audit-\d{4}-\d{2}-\d{2}\.json$/.test(n)
  && (n.slice(6, 16) < DAY || (n.slice(6, 16) === DAY && DATE.length > 10))).sort().pop() : null;
const prev = prevFile ? JSON.parse(fs.readFileSync(path.join(NOTES, prevFile), "utf8")) : null;
const head = git(["rev-parse", "HEAD"]).trim();
const since = arg("--since") || prev?.head || null;
const out = { at: jst(), date: DATE, head, since, items: {} };
log(`始め 監査 ${DATE} HEAD ${head.slice(0, 9)} 前回 ${prevFile || "無し"}`);

// HEAD の写し (ほかのセッションの書きかけを混ぜない)。check-all と同じ部品
const req = createRequire(import.meta.url);
const gitDir = git(["rev-parse", "--absolute-git-dir"]).trim();
const tmpIdx = path.join(os.tmpdir(), `exiledesk-audit-${process.pid}.idx`);
git(["read-tree", "HEAD"], { env: { ...process.env, GIT_INDEX_FILE: tmpIdx } });
const { tree } = req(path.join(REPO, "scripts", "index-mirror.cjs")).mirrorIndex(gitDir, tmpIdx, { tag: "audit-head", repo: REPO });
fs.rmSync(tmpIdx, { force: true });

// AU-10 commit の当て直し: 使い捨ての worktree で HEAD = 親・index = その commit にし、その commit の時点の precommit-guard に当てる
//   (中身は scripts/replay-commit.cjs。push の前の見張り push-guard.mjs と同じ部品、12-10 B4)
function au10() {
  if (!since) return { skip: "前回の HEAD が無い (第 1 回は --since で起点を渡す)" };
  const list = git(["rev-list", "--reverse", "--no-merges", `${since}..${head}`]).split(/\r?\n/).filter(Boolean);
  return req(path.join(REPO, "scripts", "replay-commit.cjs")).replay(REPO, list, { wtName: "exiledesk-audit-wt", log: (s) => log(`  AU-10${s.replace(/^\s*当て直し/, "")}`) });
}

// AU-11 main 全体 (check-all) — 記録 (data-cache/check-all-last.json) が監査の HEAD の物で赤 0 なら回し直さず読む。違えば自分で回す
//   (古い記録を黙って信じない。12-11 テストの片付け ④ D、ブラック 269 の決め・オーナー「おすすめでいい」)。前回の監査からの回ごとの赤は check-all-history.jsonl
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
function au11() {
  const LASTF = path.join(REPO, "data-cache", "check-all-last.json");
  let last = readJson(LASTF), ran = false;
  // 出しの分 (--release、12-15) の結果は出しの外の 2 本を回していない = 全部の見張りの記録でないので読まない
  if (!last || last.head !== head || last.red?.length || last.quick || last.only || last.release) {
    log(`  AU-11 記録が使えない (${!last ? "無い" : last.head !== head ? `HEAD ${last.head.slice(0, 9)} は監査の HEAD でない` : "赤か quick・only・出しの分"}) ので check-all を回す`);
    spawnSync(process.execPath, [path.join(REPO, "scripts", "check-all.mjs")], { cwd: REPO, encoding: "utf8", timeout: 45 * 60e3, windowsHide: true });
    last = readJson(LASTF); ran = true;
    if (!last || last.head !== head || last.release || last.quick || last.only || last.red?.length === undefined) return { skip: "check-all の結果が今の HEAD の全部の回しの物でない (回している間に HEAD が進んだ・ほかの回しが上書きした・ほかが回していて書かなかった)" };
  }
  const from = prev?.at || "";
  let hist = [];
  try { hist = fs.readFileSync(path.join(REPO, "data-cache", "check-all-history.jsonl"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)).filter((h) => h.at >= from); } catch {}
  const redCount = {};
  for (const h of hist) for (const n of h.red || []) redCount[n] = (redCount[n] || 0) + 1;
  const ageH = Math.round((Date.now() - Date.parse(`${last.at.replace(" ", "T")}:00+09:00`)) / 3600e3);
  return { ran, n: last.results.length, red: last.red, known: last.known || [], quick: !!last.quick, lastAt: last.at, lastHead: last.head.slice(0, 9), ageH, runs: hist.length, redRuns: hist.filter((h) => h.red?.length).length, redCount };
}

// AU-12 抜け道のテスト集 — check-all の中の 1 本の最後の結果 (data-cache/check-all-runs.json) が監査の HEAD の物で ○ なら読む。違えば自分で回す (12-11 ④ E、ブラック 269 の決め)
function au12() {
  const p = (readJson(path.join(REPO, "data-cache", "check-all-runs.json")) || {})["抜け道のテスト集 (B13)"];
  let lines, status, ran = false;
  if (p && p.head === head && p.ok) { lines = p.tail || []; status = 0; }
  else {
    log(`  AU-12 記録が使えない (${!p ? "無い" : p.head !== head ? `HEAD ${p.head.slice(0, 9)} は監査の HEAD でない` : "×"}) ので抜け道のテスト集を回す`);
    const r = spawnSync(process.execPath, [path.join(REPO, "scripts", "bypass-cases.mjs")], { cwd: REPO, encoding: "utf8", timeout: 30 * 60e3, windowsHide: true });
    lines = String(r.stdout || "").split(/\r?\n/); status = r.status; ran = true;
  }
  const sum = lines.filter((l) => /抜け道のテスト集: \d+ 件/.test(l)).pop() || "";
  const num = (re) => Number((sum.match(re) || [])[1] || 0);
  return { ran, status, cases: num(/(\d+) 件/), known: num(/既知の穴 (\d+)/), red: num(/赤 (\d+)/), redLines: lines.filter((l) => /^× 穴が開き直した/.test(l)).slice(0, 10), sum };
}

// AU-13 地図 (HEAD の写しで)
function au13() {
  const papers = [];
  for (const [paper, prefix] of mapPapers()) {
    if (!fs.existsSync(path.join(tree, "docs", "spec", `${paper}.md`))) continue;
    const m = mapOf(tree, paper, [prefix]), c = countsOf(m), mp = path.join(tree, "docs", "spec", "rule-map", `${paper}.md`);
    const stale = !fs.existsSync(mp) || fs.readFileSync(mp, "utf8").replace(/\r\n/g, "\n") !== mapText(m).replace(/\r\n/g, "\n");
    papers.push({ paper, rows: c.rows, paperOnly: c.paperOnly, codeOnly: c.codeOnly, noWatch: c.noWatch, stale });
  }
  const sm = simMapOf(tree), sc = simCounts(sm), sstale = staleMaps(tree, sm);
  papers.push({ paper: "sim-rules-*", rows: sc.rows, paperOnly: sc.paperOnly, codeOnly: sc.codeOnlyNew + sc.noRowAt, noWatch: sc.noWatch, stale: sstale.length > 0 });
  const sum = (k) => papers.reduce((n, p) => n + (typeof p[k] === "boolean" ? (p[k] ? 1 : 0) : p[k]), 0);
  return { papers, stale: sum("stale"), paperOnly: sum("paperOnly"), codeOnly: sum("codeOnly"), noWatch: sum("noWatch"), rows: sum("rows") };
}

// 人の項目の頼み (AU-20 の行の選び。AU-21・AU-22 は頼みの文だけ。報告の節は AU-03 の形)
function humanRows() {
  const all = [];
  for (const [paper, prefix] of mapPapers()) if (fs.existsSync(path.join(tree, "docs", "spec", `${paper}.md`))) for (const r of paperRows(tree, paper, [prefix]).rows) all.push(`${paper}:${r.id}`);
  for (const r of simRows(tree)) all.push(`sim-rules-${r.paper}:${r.key}`);
  const changed = new Set();
  if (since) {
    // 差分の口は git の設定・属性に左右されない形 (.claude/hooks/gitplain.cjs、1215-C-02)
    const diff = git(["diff", "-U0", ...req("../.claude/hooks/gitplain.cjs").TEXT, since, head, "--", "docs/spec"]);
    let file = "";
    for (const l of diff.split(/\r?\n/)) {
      const f = l.match(/^\+\+\+ b\/docs\/spec\/(.+)\.md$/); if (f) { file = f[1]; continue; }
      if (!/^[+-][^+-]/.test(l)) continue;
      for (const id of all) { const [p, k] = id.split(/:(.+)/); if (p === file && new RegExp(`(?<![\\w-])${k.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")}(?![\\w])`).test(l)) changed.add(id); }
    }
  }
  const pick = all.filter((id) => !changed.has(id) && parseInt(crypto.createHash("sha1").update(`${DATE}#${id}`).digest("hex").slice(0, 8), 16) % 100 < 10);
  return { all: all.length, changed: [...changed], pick };
}

const ITEMS = [["AU-10", "commit の当て直し", au10], ["AU-11", "main 全体 (check-all)", au11], ["AU-12", "抜け道のテスト集", au12], ["AU-13", "地図", au13]];
for (const [id, name, fn] of ITEMS) {
  if (!on(id)) continue;
  log(`${id} ${name} 始め`);
  try { out.items[id] = fn(); } catch (e) { out.items[id] = { error: String(e?.message || e).slice(0, 200) }; }
  log(`${id} ${name} 済み ${JSON.stringify(out.items[id]).slice(0, 160)}`);
  if (has("--verbose")) console.log(JSON.stringify(out.items[id], null, 1).slice(0, 4000));
}
// AU-14・AU-15 会話の記録
if (on("AU-14") || on("AU-15")) {
  const from = prev?.at ? new Date(`${prev.at.replace(" ", "T")}:00+09:00`) : new Date(Date.now() - 30 * 86400e3);
  log("AU-14・15 会話の記録 始め");
  const r = await scanLogs(REPO, from);
  out.items["AU-14"] = r.skip ? { skip: r.skip } : { files: r.files, n: r.deploys.length, list: r.deploys.slice(0, 20) };
  out.items["AU-15"] = r.skip ? { skip: r.skip } : { stops: r.stops, n: r.detours.length, list: r.detours.slice(0, 30) };
  log(`AU-14・15 済み 出しの見張り飛ばし ${r.deploys?.length ?? "?"}・止め ${r.stops ?? "?"}・止めの後に通した ${r.detours?.length ?? "?"}`);
}
const human = humanRows();

// 数の表 (今回・前回)
const num = (items, id) => {
  const x = items?.[id];
  if (!x || x.skip || x.error) return "—";
  return { "AU-10": () => `${x.n} 本中 止まる ${x.stop.length}・印だけ ${x.markOnly.length}・見張り前 ${x.noGuard}`, "AU-11": () => `最新 ${x.lastAt} (HEAD ${x.lastHead}、${x.ageH} 時間前) ${x.n} 本中 赤 ${x.red.length}${x.quick ? " (quick)" : ""}・前回から ${x.runs} 回中 赤の回 ${x.redRuns}${Object.keys(x.redCount || {}).length ? ` (${Object.entries(x.redCount).map(([k, v]) => `${k} ${v}`).join("・")})` : ""}`,
    "AU-12": () => `${x.cases} 件・赤 ${x.red}・既知の穴 ${x.known}`, "AU-13": () => `古い地図 ${x.stale}・紙だけ ${x.paperOnly}・コードだけ ${x.codeOnly}・見張りの無い行 ${x.noWatch} (行 ${x.rows})`,
    "AU-14": () => `見張りを通らない出し ${x.n}`, "AU-15": () => `止め ${x.stops}・止めた後 3 分で通した ${x.n}` }[id]();
};
const NAMES = { "AU-10": "commit の当て直し", "AU-11": "main 全体", "AU-12": "抜け道のテスト集", "AU-13": "地図", "AU-14": "出しの記録", "AU-15": "止めと回り道" };
const TAG = { "AU-10": "〔git〕", "AU-11": "〔回した〕", "AU-12": "〔dry・git〕", "AU-13": "〔回した〕", "AU-14": "〔記録〕", "AU-15": "〔記録〕" };
const md = [
  `# 監査 ${DATE} (監査部長、台本 scripts/audit-run.mjs が作った ① ② ③。④〜⑥ は人が足す。項目の正は docs/spec/audit.md)`, "",
  "## ① 範囲", "", `- HEAD \`${head.slice(0, 9)}\`・前回 ${prevFile ? `\`${prevFile}\` (HEAD \`${String(prev.head).slice(0, 9)}\`)` : "無し (第 1 回)"}・AU-10 の起点 \`${since ? since.slice(0, 9) : "—"}\``, "",
  "## ② 機械の項目", "", "| 項目 | 今回 | 前回 | 札 |", "|---|---|---|---|",
  ...Object.keys(NAMES).map((id) => `| ${id} ${NAMES[id]} | ${num(out.items, id)} | ${num(prev?.items, id)} | ${TAG[id]} |`), "",
  "## ③ 赤の中身", "",
  ...(out.items["AU-10"]?.stop?.length ? ["### AU-10 止まる commit", "", ...out.items["AU-10"].stop.map((s) => `- ${s.commit} — ${s.why.join(" / ")}`), ""] : []),
  ...(out.items["AU-11"]?.red?.length ? ["### AU-11 赤", "", ...out.items["AU-11"].red.map((s) => `- ${s}`), ""] : []),
  ...(out.items["AU-12"]?.redLines?.length ? ["### AU-12 開き直した穴", "", ...out.items["AU-12"].redLines.map((s) => `- ${s}`), ""] : []),
  ...(out.items["AU-13"]?.papers ? ["### AU-13 紙ごと", "", "| 紙 | 行 | 古い | 紙だけ | コードだけ | 見張りの無い行 |", "|---|---|---|---|---|---|", ...out.items["AU-13"].papers.map((p) => `| ${p.paper} | ${p.rows} | ${p.stale ? "**古い**" : "—"} | ${p.paperOnly} | ${p.codeOnly} | ${p.noWatch} |`), ""] : []),
  ...(out.items["AU-14"]?.list?.length ? ["### AU-14 見張りを通らない出し", "", ...out.items["AU-14"].list.map((s) => `- ${s.at} ${s.file}: \`${s.cmd.replace(/`/g, "'")}\``), ""] : []),
  ...(out.items["AU-15"]?.list?.length ? ["### AU-15 止めた後に通した", "", ...out.items["AU-15"].list.map((s) => `- ${s.at} ${s.form} ${s.file}: \`${s.cmd.replace(/`/g, "'")}\``), ""] : []),
  "## ④ 人の項目の結果 (2 人が足す)", "", "## ⑤ 直しの案 (おすすめ順)", "", "## ⑥ 前回の直しの案のその後", "",
  "## 人の項目の頼み (AU-02、2 人に同じ文で渡す)", "",
  "```", `監査 ${DATE} の人の項目。docs/spec/audit.md の AU-20〜22 を読み、この報告の ② ③ の数を見てから始める。読むだけ・直さない。紙は丸ごと読まず Grep で行を拾う (G-54 ⑦)。`,
  `AU-20: 下の行を、紙の決まりとコードの動き (地図 docs/spec/rule-map/<紙>.md・sim-map/ で場所を引く) で読み比べ、合う・ずれ・読めない の 3 つで付ける。ずれは「紙の文 / コードの場所と動き」を 1 行で。`,
  `  変わった行 (前回から、全部) ${human.changed.length}: ${human.changed.join(" ") || "無し"}`,
  `  抜き取り (残り ${human.all - human.changed.length} 行の 10%、日付で決まる) ${human.pick.length}: ${human.pick.join(" ")}`,
  "AU-21: 見張りを通る新しい形を 10 個以上考え、フックに偽の入力を流して試す (コマンドは打たない)。通った物は scripts/bypass-cases.json の形 (id・group・kind・input・want「既知の穴」・note) で書き出す。",
  "AU-22: docs/ARCHITECTURE.md・CLAUDE.md の表・docs/org/owners.txt が今のファイルの置き場と合うか。合わない所を 1 行ずつ。",
  "結果は確かめ方の札 (〔回した〕〔dry〕〔git〕〔記録〕〔理屈〕) を付けて、この報告の ④ に足す形で返す。", "```", "",
];
if (!has("--no-write")) {
  fs.mkdirSync(NOTES, { recursive: true });
  fs.writeFileSync(path.join(NOTES, `audit-${DATE}.md`), md.join("\n"));
  fs.writeFileSync(path.join(NOTES, `audit-${DATE}.json`), JSON.stringify({ ...out, human: { all: human.all, changed: human.changed.length, pick: human.pick.length } }, null, 1) + "\n");
}
log(`済み 監査 ${DATE}: docs/org/audit/notes/audit-${DATE}.md`);
