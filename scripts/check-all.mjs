#!/usr/bin/env node
/**
 * check-all.mjs — main 全体を丸ごと回す見張りの入口 (12-10 監査の直し B1、フック係 fix-hooks、オーナー 12-10「おけ順番通り進めて」)。
 * 監査で「commit の時の見張りは全部緑なのに、main 全体では赤が 7 本」(check-engine-entry・spec-tidy の積み・gem-math・ja-terms・poe2db 2 本・vitest)。
 * commit の見張りは入るファイルしか見ないので、ここで HEAD の中身を丸ごと回す。赤が 1 本でもあれば終わりの値 1。
 * 回すのは HEAD を一時の置き場に写した物 (scripts/index-mirror.cjs、tag "head") = ほかのセッションの書きかけは混じらない。
 * 回す時: ① 本番の出しの前 (scripts/pre-deploy-guard.mjs の頭) ② 日に 1 回 (git の commit-msg がその日最初の commit で裏に立てる、--daily)。
 *   node scripts/check-all.mjs                 … 全部 (vitest 全部・型・golden 込み、20 分ほど)
 *   node scripts/check-all.mjs --quick         … 重い物 (vitest・型・golden) を抜く (1〜2 分)
 *   node scripts/check-all.mjs --only a,b      … 名前に a か b を含む物だけ / --list = 名前の一覧
 * 結果: 1 本ずつ progress/check-all-run.log に 1 行、最後に data-cache/check-all-last.json ({ at, head, red, results })。
 */
import { spawn, execFileSync } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const has = (k) => argv.includes(k);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const LOG = path.join(REPO, "progress", "check-all-run.log");
const LAST = path.join(REPO, "data-cache", "check-all-last.json");
const t0 = Date.now();
const jst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19);
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const log = (s) => { const line = `${jst()} ${s}`; fs.appendFileSync(LOG, line + "\n"); console.log(line); };

// 1. HEAD を写す (git の index を読まず、HEAD から作った一時の index で)
const git0 = (args, opt = {}) => execFileSync("git", args, { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, cwd: REPO, ...opt });
const clean = { ...process.env };
for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OPTIONAL_LOCKS"]) delete clean[k];
const gitDir = git0(["rev-parse", "--absolute-git-dir"], { env: clean }).trim();
const head = git0(["rev-parse", "HEAD"], { env: clean }).trim();
const tmpIdx = path.join(os.tmpdir(), "exiledesk-index", `check-all-${process.pid}.idx`);
fs.mkdirSync(path.dirname(tmpIdx), { recursive: true });
git0(["read-tree", head], { env: { ...clean, GIT_INDEX_FILE: tmpIdx } });
// 同じ置き場を 2 本で回さない (出しの前と日に 1 回が重なった時)
const lock = path.join(os.tmpdir(), "exiledesk-index", "check-all.lock");
try {
  const st = fs.statSync(lock);
  if (Date.now() - st.mtimeMs < 45 * 60e3) { log(`中止: ほかの check-all が回している最中 (${fs.readFileSync(lock, "utf8").trim()})。済むのを待ってもう一度`); process.exit(2); }
} catch {}
fs.writeFileSync(lock, `pid ${process.pid} ${new Date().toISOString()}`);
const unlock = () => { try { fs.rmSync(lock, { force: true }); fs.rmSync(tmpIdx, { force: true }); } catch {} };
process.on("exit", unlock);
const req = createRequire(import.meta.url);
const { tree, env } = req(path.join(REPO, "scripts", "index-mirror.cjs")).mirrorIndex(gitDir, tmpIdx, { tag: "head", repo: REPO });
const run = (s) => path.join(tree, s);
// git の外の入力 (取ってきた写し) は main の作業場の物へ繋ぐ (読むだけ)
for (const d of ["data-cache/poe2db-pages", "data-cache/tree-shown-guard", "data-cache/tree-reopen-guard", "server/web/node_modules", "server/live/node_modules", "server/signal/node_modules"]) {
  const to = path.join(tree, d), from = path.join(REPO, d);
  if (fs.existsSync(from) && !fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.symlinkSync(fs.realpathSync(from), to, "junction"); }
}
// 日に 1 回の分は、回し始められた時だけ「今日は済み」にする (precommit-guard.mjs が見る)
if (has("--daily")) { fs.mkdirSync(path.join(REPO, "data-cache"), { recursive: true }); fs.writeFileSync(path.join(REPO, "data-cache", "check-all-day.txt"), new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)); }

// 比べ元 = 前の出し (文が release: / chore(release): の一番新しい commit)
const prevRelease = (() => { try { return git0(["log", "-1", "--format=%H", "-E", "--grep=^(release|chore\\(release\\)): v", head], { env: clean }).trim(); } catch { return ""; } })();

// 2. 見張りの一覧 [名前, 引数 (node に渡す), 待ち (秒), 重い]
const MAP_PAPERS = [["daily", "D"], ["shared-ui", "U"], ["emu", "M"], ["system", "Y"], ["release", "R"], ["engine", "E"], ["post", "P"], ["tutorial", "T"], ["README", "G"], ["audit", "AU"]]; // audit は commit の見張り (commit-more の MAP_PAPERS) と揃えた (12-10 B11)
const TABLES = ["scripts/daily-rules-table.mjs", "scripts/daily-rows-table.mjs", "scripts/shared-ui-table.mjs", "scripts/emu-rule-table.mjs", "scripts/emu-case-table.mjs", "server/live/scripts/gates-table.mjs", "scripts/tut-rule-table.mjs", "scripts/engine-num-table.mjs", "scripts/post-num-table.mjs"];
const CHECKS = [
  ...MAP_PAPERS.map(([p, x]) => [`地図 ${p}`, [run("scripts/rule-map.mjs"), "--root", tree, "--paper", p, "--prefix", x, "--check"], 120]),
  ...TABLES.map((t) => [`表 ${path.basename(t, ".mjs")}`, [run(t), "--check", "--root", tree], 120]),
  ["表 tree-shown-guard", [run("scripts/tree-shown-guard.mjs"), "--check", "--root", tree], 300],
  ["出す前の表 pre-deploy-guard --check", [run("scripts/pre-deploy-guard.mjs"), "--check", "--root", tree], 120],
  ["sim-rule-map", [run("scripts/sim-rule-map.mjs"), "--root", tree, "--check"], 120],
  ["check-sim-rows", [run("scripts/check-sim-rows.mjs"), "--root", tree], 120],
  ["check-sim-rules --all", [run("scripts/check-sim-rules.mjs"), "--root", tree, "--all"], 120],
  ["check-engine-entry (G-40)", [run("scripts/check-engine-entry.mjs")], 180],
  [`check-spec-tidy (前の出し ${prevRelease.slice(0, 9) || "?"} から)`, [run("scripts/check-spec-tidy.mjs"), "--root", tree, ...(prevRelease ? ["--base", prevRelease] : [])], 120],
  ["check-release-tidy", [run("scripts/check-release-tidy.mjs"), "--root", tree], 120],
  ["check-spec-guards", [run("scripts/check-spec-guards.mjs"), "--root", tree], 120],
  ["check-gem-math", [run("scripts/check-gem-math.mjs")], 120],
  ["check-ja-terms", [run("scripts/check-ja-terms.mjs")], 120],
  ["audit-poe2db-tags --check (E-01)", [run("scripts/audit-poe2db-tags.mjs"), "--check"], 180],
  ["audit-poe2db-mods --check (E-01)", [run("scripts/audit-poe2db-mods.mjs"), "--check"], 180],
  ["count-growth", [run("scripts/count-growth.mjs"), "--root", tree], 120],
  ["check-data-fixes", [run("scripts/check-data-fixes.mjs")], 120],
  ["check-base-shelves", [run("scripts/check-base-shelves.mjs")], 120],
  ["check-mod-values", [run("scripts/check-mod-values.mjs")], 120],
  ["check-flow", [run("scripts/check-flow.mjs")], 120],
  // 12-10 B11 (呼ばれない見張りをつなぐ): 開き方の一致 (sim-rules-recipe E19、10 秒ほど)・生の色の数 (shared-ui の lint:hex、控えより増えたら赤)
  ["tree-step-same (E19)", [run("scripts/tree-step-same.mjs")], 300],
  ["lint:hex の数 (控え)", [run("scripts/lint-hex-ratchet.mjs"), "--root", tree], 120],
  ["抜け道のテスト集 (B13)", [run("scripts/bypass-cases.mjs"), "--hooks", REPO], 600],
  ["golden (G-42)", [run("scripts/check-golden.mjs")], 300, true],
  ["型 vue-tsc", [run("node_modules/vue-tsc/bin/vue-tsc.js"), "--noEmit", "-p", "tsconfig.json"], 600, true],
  // vitest は 2 回に分ける (12-10 監査部長): 長い held-odds-all (ジン、1 ファイル 130〜187 秒) を一緒に並べると、全部通っても vitest の裏の通信
  // (onTaskUpdate) が時間切れで終わりの値 1 になった。分けても落ちたテスト・通信の時間切れは今までどおり赤 (黙って緑にしない)
  ["vitest 全部 (held-odds-all の外)", [run("node_modules/vitest/vitest.mjs"), "run", "--reporter=dot", "--exclude", "tests/held-odds-all/**"], 2400, true],
  ["vitest held-odds-all", [run("node_modules/vitest/vitest.mjs"), "run", "--reporter=dot", "tests/held-odds-all"], 2400, true],
];
// 知らせだけ (赤に数えない): 古いスイッチ (G-56)
const NOTICE = [["check-flag-age --gate (G-56、知らせ)", [run("scripts/check-flag-age.mjs"), "--gate"], 120]];

if (has("--list")) { for (const [n] of [...CHECKS, ...NOTICE]) console.log(n); process.exit(0); }
const only = (arg("--only") || "").split(",").map((s) => s.trim()).filter(Boolean);
let todo = CHECKS.filter(([n, , , heavy]) => (!has("--quick") || !heavy) && (!only.length || only.some((o) => n.includes(o))));
// 台本の無い物は飛ばす (古い HEAD)。飛ばした事は書く
const missing = todo.filter(([, a]) => !fs.existsSync(a[0]));
todo = todo.filter(([, a]) => fs.existsSync(a[0]));
log(`check-all 始め: HEAD ${head.slice(0, 9)}・${todo.length} 本${has("--quick") ? " (--quick)" : ""}${has("--daily") ? " (日に 1 回)" : ""}${missing.length ? `・台本が無く飛ばす ${missing.map(([n]) => n).join("・")}` : ""}`);

// 3. 回す (軽い物は 3 本ずつ並べ、重い物は 1 本ずつ)
const results = [];
function one([name, args, secs]) {
  return new Promise((done) => {
    const s0 = Date.now();
    const p = spawn(process.execPath, args, { cwd: tree, env: { ...env, NO_COLOR: "1", FORCE_COLOR: "0" }, windowsHide: true });
    let out = "";
    p.stdout.on("data", (c) => { out += c; if (out.length > 4e6) out = out.slice(-2e6); });
    p.stderr.on("data", (c) => { out += c; if (out.length > 4e6) out = out.slice(-2e6); });
    const timer = setTimeout(() => { out += `\n時間切れ (${secs} 秒)`; p.kill(); }, secs * 1000);
    p.on("close", (code) => {
      clearTimeout(timer);
      const lines = out.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const why = lines.filter((l) => /^(\[(?!知らせ)|×|NG|増えた|FAIL|✗|error|Error|回らなかった|時間切れ|止め)/.test(l) || /error TS\d+/.test(l)).slice(0, 4);
      const r = { name, ok: code === 0, code, secs: Math.round((Date.now() - s0) / 1000), lines: (why.length ? why : lines.slice(-3)).map((l) => l.slice(0, 200)) };
      results.push(r);
      log(`${r.ok ? "○" : "×"} ${name} (${r.secs} 秒)${r.ok ? "" : `: 終わりの値 ${code}・${r.lines.slice(0, 2).join(" / ")}`}`);
      done(r);
    });
  });
}
const light = todo.filter(([, , , heavy]) => !heavy), heavy = todo.filter(([, , , h]) => h);
const queue = [...light];
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
for (const c of heavy) await one(c);
const notices = [];
for (const c of NOTICE) if (fs.existsSync(c[1][0])) { const before = results.length; await one(c); notices.push(...results.splice(before)); }

// 4. まとめ。既知の赤の札 (docs/org/audit/known-red.json、AU-11) が期限内の物は赤から外し「既知の赤」に分ける。期限を過ぎた札は効かない (赤に戻る)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
let tags = [];
try { tags = JSON.parse(fs.readFileSync(path.join(REPO, "docs", "org", "audit", "known-red.json"), "utf8")); } catch {}
const tagOf = (name) => tags.find((t) => t.name === name);
const known = results.filter((r) => !r.ok && tagOf(r.name) && today <= tagOf(r.name).until).map((r) => `${r.name} (札 ${tagOf(r.name).until} まで)`);
for (const t of tags) if (today > t.until && results.some((r) => r.name === t.name && !r.ok)) log(`[知らせ] 既知の赤の札が期限切れ (${t.until}): ${t.name}。赤に戻した`);
const red = results.filter((r) => !r.ok && !(tagOf(r.name) && today <= tagOf(r.name).until)).map((r) => r.name);
fs.mkdirSync(path.dirname(LAST), { recursive: true });
fs.writeFileSync(LAST, JSON.stringify({ at: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " "), head, quick: has("--quick"), red, known, notices: notices.filter((r) => !r.ok).map((r) => r.name), results }, null, 1));
log(`${red.length ? "止まり" : "済み"} check-all: ${results.length} 本・赤 ${red.length}${red.length ? ` (${red.join("・")})` : ""}${known.length ? `・既知の赤 ${known.length} (${known.join("・")})` : ""}・${Math.round((Date.now() - t0) / 1000)} 秒`);
process.exit(red.length ? 1 : 0);
