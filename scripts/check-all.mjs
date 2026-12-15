#!/usr/bin/env node
/**
 * check-all.mjs — main 全体を丸ごと回す見張りの入口 (12-10 監査の直し B1、フック係 fix-hooks、オーナー 12-10「おけ順番通り進めて」)。
 * 監査で「commit の時の見張りは全部緑なのに、main 全体では赤が 7 本」(check-engine-entry・spec-tidy の積み・gem-math・ja-terms・poe2db 2 本・vitest)。
 * commit の見張りは入るファイルしか見ないので、ここで HEAD の中身を丸ごと回す。赤が 1 本でもあれば終わりの値 1。
 * 回すのは HEAD を一時の置き場に写した物 (scripts/index-mirror.cjs、tag "head") = ほかのセッションの書きかけは混じらない。
 * 回す時: ① 本番の出しの前 (scripts/pre-deploy-guard.mjs の頭。前の結果が使える時は pre-deploy-guard が回さない、G-65 ④) ② 日に 1 回 (git の commit-msg がその日最初の commit で裏に立てる、--daily)。
 *   node scripts/check-all.mjs                 … 全部 (vitest 全部・型込み。「変わった時だけ」の物は変わりが無ければ前の結果を使う)
 *   node scripts/check-all.mjs --full          … 「変わった時だけ」も全部回す
 *   node scripts/check-all.mjs --quick         … 重い物 (vitest・型) を抜く
 *   node scripts/check-all.mjs --only a,b      … 名前に a か b を含む物だけ (「変わった時だけ」も回す) / --list = 名前の一覧 (写さない・何も書かない。--json で { checks, notice })
 * 「変わった時だけ」(12-11 テストの片付け、docs/org/audit/notes/2026-12-11-tests-tidy.md ⓪ 1・2・7、オーナー 12-11「あてて」): 表の 5 つ目の when を持つ物は、
 *   前に回した結果 (data-cache/check-all-runs.json の名前ごとの HEAD・時刻・○×) が ○ (か既知の赤の札が今日効いている ×) で、30 日以内で、その HEAD が今の HEAD の祖先で、
 *   間に変わったファイルが読む物 (esbuild の取り込み + when.also の形) に 1 つも無く、when.outside (git の外の入力) も前の時刻から動いていなければ、回さず前の結果を使う。
 *   使った事は 1 行書く (「－ 名前: 前の結果を使った」)。30 日で必ず回し直す = 月 1 の通し。
 * 並べ方 (12-15 出しを縮める、ブラック 271): vitest の 2 本は 1 列で 1 本ずつ (12-10 の訳、下)、ほか (型・抜け道のテスト集も) は 3 列で前の回の長い順に、2 つを同時に回す。
 * 出しの印 (~/.claude/exiledesk-release-ok) がある間: 日に 1 回の分は回さず、ほかの check-all が回している時は「中止」でなく済むのを待つ。
 * 結果: 1 本ずつ progress/check-all-run.log に 1 行、最後に data-cache/check-all-last.json ({ at, head, red, results })。回ごとの控えを data-cache/check-all-history.jsonl に 1 行足す (監査 AU-11 が読む)。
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
// --list = 名前の一覧だけ: 写さない・待たない・何も書かない (pre-deploy-guard が前の結果の名前と照らす。12-15 総点検 1215-D-1)
const LIST = has("--list");
const tmpIdx = path.join(os.tmpdir(), "exiledesk-index", `check-all-${process.pid}.idx`);
fs.mkdirSync(path.dirname(tmpIdx), { recursive: true });
if (!LIST) git0(["read-tree", head], { env: { ...clean, GIT_INDEX_FILE: tmpIdx } });
// 出しの印 (~/.claude/exiledesk-release-ok) がある間は、日に 1 回の分を回さない (出しの check-all と重ねない。次の commit でまた立つ。12-15 出しを縮める ④、ブラック 271)
const RELEASE_MARK = path.join(os.homedir(), ".claude", "exiledesk-release-ok");
if (has("--daily") && fs.existsSync(RELEASE_MARK)) { log("中止: 出しの印がある間は日に 1 回の分を回さない (出しの check-all と重ねない。印が消えた後の commit でまた立つ)"); fs.rmSync(tmpIdx, { force: true }); process.exit(0); }
// 同じ置き場を 2 本で回さない (出しの前と日に 1 回が重なった時)。出しの印がある間は止めずに済むのを待つ (出しを「中止」で止めない。12-15 ④)
const lock = path.join(os.tmpdir(), "exiledesk-index", "check-all.lock");
const busy = () => { try { return Date.now() - fs.statSync(lock).mtimeMs < 45 * 60e3; } catch { return false; } };
if (!LIST && busy()) {
  const who = (() => { try { return fs.readFileSync(lock, "utf8").trim(); } catch { return "?"; } })();
  if (!fs.existsSync(RELEASE_MARK)) { log(`中止: ほかの check-all が回している最中 (${who})。済むのを待ってもう一度`); fs.rmSync(tmpIdx, { force: true }); process.exit(2); }
  log(`待つ: ほかの check-all が回している最中 (${who})。出しの印があるので済むのを待つ (45 分まで)`);
  const w0 = Date.now(), nap = new Int32Array(new SharedArrayBuffer(4));
  while (busy() && Date.now() - w0 < 45 * 60e3) Atomics.wait(nap, 0, 0, 5000);
  if (busy()) { log("中止: 45 分待っても済まない"); fs.rmSync(tmpIdx, { force: true }); process.exit(2); }
  log(`待ち済み (${Math.round((Date.now() - w0) / 1000)} 秒)。「変わった時だけ」の物は今の結果を使える`);
}
if (!LIST) {
  fs.writeFileSync(lock, `pid ${process.pid} ${new Date().toISOString()}`);
  const unlock = () => { try { fs.rmSync(lock, { force: true }); fs.rmSync(tmpIdx, { force: true }); } catch {} };
  process.on("exit", unlock);
}
const req = createRequire(import.meta.url);
const { tree, env } = LIST ? { tree: REPO, env: process.env } : req(path.join(REPO, "scripts", "index-mirror.cjs")).mirrorIndex(gitDir, tmpIdx, { tag: "head", repo: REPO });
const run = (s) => path.join(tree, s);
// 1.0 の写し = HEAD の check-poe2db-100 の控えの cache (毎朝の照らしで --save すると進む。日付を手で書かない、12-14 v1.0.5 の出しが止まった後。監査部長)
const POE2DB100_CACHE = (() => { try { return JSON.parse(fs.readFileSync(run("scripts/check-poe2db-100.baseline.json"), "utf8")).cache || ""; } catch { return ""; } })();
// カレンシーの 1.0 の写し = HEAD の check-currency-db-100 の控えの dir (…/us。繋ぐのはその親の置き場。日付を手で書かない、監査部長 12-14)
const CURRENCY100_DIR = (() => { try { return JSON.parse(fs.readFileSync(run("scripts/check-currency-db-100.baseline.json"), "utf8")).dir || ""; } catch { return ""; } })().replace(/\\/g, "/").replace(/\/+$/, "");
// git の外の入力 (取ってきた写し) は main の作業場の物へ繋ぐ (読むだけ)
for (const d of ["data-cache/poe2db-pages",...(POE2DB100_CACHE ? [POE2DB100_CACHE] : []), ...(CURRENCY100_DIR ? [path.posix.dirname(CURRENCY100_DIR)] : []),"data-cache/tree-shown-guard", "data-cache/tree-reopen-guard", "server/web/node_modules", "server/live/node_modules", "server/signal/node_modules"]) {
  const to = path.join(tree, d), from = path.join(REPO, d);
  if (fs.existsSync(from) && !fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.symlinkSync(fs.realpathSync(from), to, "junction"); }
}
// 日に 1 回の分は、回し始められた時だけ「今日は済み」にする (precommit-guard.mjs が見る)
if (has("--daily") && !LIST) { fs.mkdirSync(path.join(REPO, "data-cache"), { recursive: true }); fs.writeFileSync(path.join(REPO, "data-cache", "check-all-day.txt"), new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)); }

// 比べ元 = 前の出し (文が「release: v<版>」/「chore(release): v<版>」の一番新しい commit)。HEAD 自身が出しの commit の時は 1 つ前の出しから
// (自分と比べると増え 0 で ○ になる)、「release: v<版> の準備」は出しの commit でないので数えない (12-15 総点検 1215-D-4)
const prevRelease = (() => {
  try {
    const rows = git0(["log", "-60", "--format=%H\t%s", "-E", "--grep=^(release|chore\\(release\\)): v", head], { env: clean }).split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
    return (rows.find(([h, s]) => h !== head && /^(release|chore\(release\)): v\d[\d.]*(?![\d.])(?!\s*の準備)/.test(s)) || [""])[0];
  } catch { return ""; }
})();

// 2. 見張りの一覧 [名前, 引数 (node に渡す), 待ち (秒), 重い (--quick で抜く), when]
const MAP_PAPERS = [["daily", "D"], ["shared-ui", "U"], ["emu", "M"], ["system", "Y"], ["release", "R"], ["engine", "E"], ["post", "P"], ["tutorial", "T"], ["README", "G"], ["audit", "AU"]]; // audit は commit の見張り (commit-more の MAP_PAPERS) と揃えた (12-10 B11)
const TABLES = ["scripts/daily-rules-table.mjs", "scripts/daily-rows-table.mjs", "scripts/shared-ui-table.mjs", "scripts/emu-rule-table.mjs", "scripts/emu-case-table.mjs", "server/live/scripts/gates-table.mjs", "scripts/tut-rule-table.mjs", "scripts/engine-num-table.mjs", "scripts/post-num-table.mjs"];
// held-odds-all の引き金 (この置き場・ファイルが前の回から 1 つでも変わったら回す)。エンジン = src/services/craft-stage (打つ・確率の表)、
// MOD のデータと置き場 = src/vendor/poe2htc・src/services/htc・src/services/mods、テストの道具 = tests/held-odds-all・tests/helpers、回し方 = vitest.config・package.json・pnpm-lock
const HELD_ODDS_TRIGGERS = /^(src\/services\/craft-stage\/|src\/vendor\/poe2htc\/|src\/services\/htc\/|src\/services\/mods\/|tests\/held-odds-all\/|tests\/helpers\/|vitest\.config\.ts$|package\.json$|pnpm-lock\.yaml$)/;
// poe2db の 2 本 (知らせ) の git の中のきっかけ: 台本・部品・入口・控えと、比べる MOD のデータと置き場
const POE2DB_TRIGGERS = /^(scripts\/(audit-poe2db-(tags|mods)\.mjs|audit-poe2db\.baseline\.json|_audit-poe2db(-tags)?-entry\.ts|_poe2db-common\.mjs|_htc-base-tags\.mjs|_htc-client-tables\.mjs|_bundle-ts\.mjs)$|src\/(vendor\/poe2htc|services\/htc|services\/mods)\/)/;const CHECKS = [
  // 地図は --fresh = 「③ 地図の紙が古い」も赤 (無いと知らせだけで終わりの値 0 になり、古い地図を見逃した。12-11 エミュ部長の知らせ)
  ...MAP_PAPERS.map(([p, x]) => [`地図 ${p}`, [run("scripts/rule-map.mjs"), "--root", tree, "--paper", p, "--prefix", x, "--check", "--fresh"], 120]),
  ...TABLES.map((t) => [`表 ${path.basename(t, ".mjs")}`, [run(t), "--check", "--root", tree], 120]),
  ["表 tree-shown-guard", [run("scripts/tree-shown-guard.mjs"), "--check", "--root", tree], 300],
  ["出す前の表 pre-deploy-guard --check", [run("scripts/pre-deploy-guard.mjs"), "--check", "--root", tree], 120],
  ["sim-rule-map", [run("scripts/sim-rule-map.mjs"), "--root", tree, "--check", "--fresh"], 120],
  ["check-sim-rows", [run("scripts/check-sim-rows.mjs"), "--root", tree], 120],
  ["check-sim-rules --all", [run("scripts/check-sim-rules.mjs"), "--root", tree, "--all"], 120],
  ["check-engine-entry (G-40)", [run("scripts/check-engine-entry.mjs")], 180],
  [`check-spec-tidy (前の出し ${prevRelease.slice(0, 9) || "?"} から)`, [run("scripts/check-spec-tidy.mjs"), "--root", tree, ...(prevRelease ? ["--base", prevRelease] : [])], 120],
  // 12-11 テストの片付け (表 ⓪ 3〜6、オーナー「あてて」) で外した物: check-release-tidy・check-spec-guards・count-growth (台本がいつも exit 0 = ここで何も止めない。
  // 出した後の片付けの数えで回す)・check-gem-math・check-flow (見る先が Web から届かない = アプリだけ)・check-mod-values (tests/mod-values が同じ checkModValues を回す)・
  // golden (vitest 全部が同じ tests/currency-spec-golden を回す。commit の時の check-golden はそのまま)
  ["check-ja-terms", [run("scripts/check-ja-terms.mjs")], 120],
  // poe2db の 2 本は写し (git の外、data-cache/poe2db-pages) を取り直した時と 30 日ごとだけ回し、赤は止めずに知らせ (notice)。
  // 外の正解の照らしで、写しが古い間は答えが動かないため (表 ⓪ 7、ブラック 269 の決め「取り直しと月 1」= 既知の赤の札の代わり、12-11)
  // きっかけに git の中の物も (12-15 総点検 1215-D-11): 台本と部品と控え・MOD のデータと置き場が変わった時も回す (前は写しを取り直すまで、データを直しても × が居座った)
  ["audit-poe2db-tags --check (E-01)", [run("scripts/audit-poe2db-tags.mjs"), "--check"], 180, false, { entries: [], also: POE2DB_TRIGGERS, outside: ["data-cache/poe2db-pages"], notice: true }],
  ["audit-poe2db-mods --check (E-01)", [run("scripts/audit-poe2db-mods.mjs"), "--check"], 180, false, { entries: [], also: POE2DB_TRIGGERS, outside: ["data-cache/poe2db-pages"], notice: true }],
  // 1.0 (スイッチ client100) の見張り 4 本 (ジン部長 12-11、587e4897d。オーナー 12-11「その次見張りの適応かな」)。どれも読む物が変わった時と 30 日ごとだけ (AU-11)。
  // check-poe2db-100 は 2 分かかるので取り込み全部 (craft-stage まで 208 ファイル) でなく、MOD のデータ・言葉・台本と 1.0 の写し (git の外) だけを引き金にする
  ["check-client-100 (1.0 の形)", [run("scripts/check-client-100.mjs")], 300, false,
    { entries: ["scripts/_audit-poe2db-entry.ts"], also: /^(scripts\/(check-client-100\.mjs|_bundle-ts\.mjs)$|src\/services\/htc\/(client|db)-100[^/]*\.json$|src\/services\/craft-stage\/marks-db-100\.json$|src\/components\/art\/base-art\.json$|src\/i18n\/currency-hover-(100-)?(ja|en)\.json$|public\/base-art\/)/ }],
  ["check-poe2db-100 (1.0 の MOD と poe2db 1.0)", [run("scripts/check-poe2db-100.mjs")], 600, false,
    // 1215-D-16: 部品 _htc-client-tables.mjs (_htc-base-tags.mjs が読み込む) もきっかけに
    { entries: [], also: /^(scripts\/(check-poe2db-100\.|audit-poe2db-mods\.mjs$|_audit-poe2db-entry\.ts$|_poe2db-common\.mjs$|_htc-base-tags\.mjs$|_htc-client-tables\.mjs$|_bundle-ts\.mjs$)|src\/(vendor\/poe2htc|services\/htc|services\/mods)\/|src\/i18n\/(mod-text-ja(-htc)?|mods-bundle)\.json$|src\/web\/release-flags[^/]*\.ts$)/, outside: POE2DB100_CACHE ? [POE2DB100_CACHE] : [] }],
  // 次の 2 本は poe2db 1.0 と違う段・品が 1 つでもあれば落ちる (6e335fe3c、ジン部長)
  ["check-client-vs-db-100 (1.0 の値の差)", [run("scripts/check-client-vs-db-100.mjs")], 120, false,
    { entries: [], also: /^(scripts\/(check-client-vs-db-100\.mjs|_poe2db-common\.mjs)|src\/services\/htc\/(client|db)-100\.json)$/ }],
  ["check-currency-db-100 (1.0 のカレンシーの説明)", [run("scripts/check-currency-db-100.mjs")], 120, false,
    { entries: [], also: /^(scripts\/(check-currency-db-100\.(mjs|baseline\.json)|_poe2db-common\.mjs)|src\/i18n\/currency-hover-(100-)?en\.json)$/, outside: CURRENCY100_DIR ? [CURRENCY100_DIR] : [] }],
  ["check-data-fixes", [run("scripts/check-data-fixes.mjs")], 120],
  ["check-base-shelves", [run("scripts/check-base-shelves.mjs")], 120],
  // 12-10 B11 (呼ばれない見張りをつなぐ): 開き方の一致 (sim-rules-recipe E19、10 秒ほど)・生の色の数 (shared-ui の lint:hex、控えより増えたら赤)
  ["tree-step-same (E19)", [run("scripts/tree-step-same.mjs")], 300],
  ["lint:hex の数 (控え)", [run("scripts/lint-hex-ratchet.mjs"), "--root", tree], 120],
  // 12-15 総点検 1215-D-7 (呼び手の無かった見張りをつなぐ): 紙が「見張り」と書く 5 本 (どれも 1 秒より短い。読むのは写しの中だけ)
  ["check-og-card (U-49d)", [run("scripts/check-og-card.mjs")], 60],
  ["check-forge-motion (U-49e)", [run("scripts/check-forge-motion.mjs")], 60],
  ["check-emu-frame (U-49f)", [run("scripts/check-emu-frame.mjs")], 60],
  ["check-tree-forge-b (U-86b)", [run("scripts/check-tree-forge-b.mjs")], 60],
  ["check-post-plus (P-28・P-29・P-77b)", [run("scripts/check-post-plus.mjs")], 120],
  // 12-15 総点検 1215-D-2・1215-F-10: 見張りの入口 (ここ・出す前の見張り・レシピ回し・出しの門) が回す台本と部品が守りの一覧 (G-48) に当たらなければ赤 = 足し忘れを止める
  ["守りの一覧の足し忘れ check-guard-list (G-48)", [run("scripts/check-guard-list.mjs"), "--root", tree], 60],
  // 12-15 総点検 1215-D-14: 締めるだけの控えの見張り 2 本 (1 ファイル 500 行・強い上書き) と robots.txt
  ["行数 500 (G-26d、控え)", [run("scripts/check-file-lines.mjs"), "--root", tree, "--check"], 120],
  ["上書きの強さ (U-54e、控え)", [run("scripts/check-css-force.mjs"), "--root", tree, "--check"], 120],
  ["robots (Y-83)", [run("scripts/check-robots.mjs"), "--root", tree], 60],
  // 抜け道のテスト集は見張り (フック・git の commit-msg とそれが呼ぶ台本 = commit-index.cjs の守りの一覧) が変わった時と 30 日ごと (表 ⓪ 1)。
  // 回すのは main の作業場のフック (--hooks REPO) なので、作業場の書きかけの見張りも変わりに数える。
  // きっかけは絞らない (12-15 監査部長): git の組は commit の見張りを本当に打ち、commit-more が表の台本 (shared-ui-table など) を回す = 守りの一覧のどれが変わっても結果が変わり得る。
  // 長さ (12-15 の 2116 件で約 700 秒) は vitest の列と並べて隠す (下の 3.)。切りは 1200 秒 (600 では件が増えて時間切れになった)
  ["抜け道のテスト集 (B13)", [run("scripts/bypass-cases.mjs"), "--hooks", REPO], 1200, false,
    { entries: [], also: /^(\.claude\/(hooks\/|settings\.json$)|\.githooks\/|scripts\/(bypass-cases\.|precommit-guard\.mjs$|commit-[^/]+\.cjs$|index-mirror\.cjs$|replay-commit\.cjs$|_marks\.mjs$|owner-of\.mjs$))/, protectedFiles: true, worktree: true }],
  ["型 vue-tsc", [run("node_modules/vue-tsc/bin/vue-tsc.js"), "--noEmit", "-p", "tsconfig.json"], 600, true],
  // vitest は 2 回に分ける (12-10 監査部長): 長い held-odds-all (ジン、1 ファイル 130〜187 秒) を一緒に並べると、全部通っても vitest の裏の通信
  // (onTaskUpdate) が時間切れで終わりの値 1 になった。分けても落ちたテスト・通信の時間切れは今までどおり赤 (黙って緑にしない)。vitest どうしは並べない (3. の vitest の列)
  ["vitest 全部 (held-odds-all の外)", [run("node_modules/vitest/vitest.mjs"), "run", "--reporter=dot", "--exclude", "tests/held-odds-all/**"], 2400, true],
  // held-odds-all はエンジン・MOD のデータ (テストの取り込み全部) が変わった時と 30 日ごと (表 ⓪ 2。本物を見つけた記録が無く、代表は held-odds-parity が毎回見る)。
  // 版上げの commit の 2 つ (package.json の version の行・release-flags.ts の RELEASED の名前の行) は数えない (bump、12-15 出しを縮める ①)。
  // vitest の中は import.meta.env.DEV = true (12-15 回して確かめた) で flag() = DEV || RELEASED = RELEASED に関わらず全部 true = RELEASED の行はこのテストの結果を変えない
  ["vitest held-odds-all", [run("node_modules/vitest/vitest.mjs"), "run", "--reporter=dot", "tests/held-odds-all"], 2400, true,
    { entries: ["tests/held-odds-all"], also: HELD_ODDS_TRIGGERS, bump: true }],
];
// 知らせだけ (赤に数えない): 古いスイッチ (G-56)・poe2db の毎日の写しの台本と予定のタスク (Y-53b・Y-53c。この PC の予定のタスクと schtasks を読むので HEAD だけでは決まらない = 知らせ、1215-D-7)
const NOTICE = [["check-flag-age --gate (G-56、知らせ)", [run("scripts/check-flag-age.mjs"), "--gate"], 120], ["check-poe2db-daily (Y-53b・Y-53c、知らせ)", [run("scripts/check-poe2db-daily.mjs")], 60]];

// --list = 名前の一覧 (--json を付けると { checks, notice }。pre-deploy-guard が前の結果の名前と照らす)
if (LIST) { if (has("--json")) console.log(JSON.stringify({ checks: CHECKS.map(([n]) => n), notice: NOTICE.map(([n]) => n) })); else for (const [n] of [...CHECKS, ...NOTICE]) console.log(n); process.exit(0); }
const only = (arg("--only") || "").split(",").map((s) => s.trim()).filter(Boolean);
let todo = CHECKS.filter(([n, , , heavy]) => (!has("--quick") || !heavy) && (!only.length || only.some((o) => n.includes(o))));
// 台本の無い物は回せない = 「回らなかった」の赤にする (下の 3. で結果に足す。前は飛ばすだけで赤にも記録にも残らなかった、1215-D-9)
const missing = todo.filter(([, a]) => !fs.existsSync(a[0]));
todo = todo.filter(([, a]) => fs.existsSync(a[0]));
log(`check-all 始め: HEAD ${head.slice(0, 9)}・${todo.length} 本${has("--quick") ? " (--quick)" : ""}${has("--full") ? " (--full)" : ""}${has("--daily") ? " (日に 1 回)" : ""}${missing.length ? `・台本が無く回らない ${missing.map(([n]) => n).join("・")}` : ""}`);

// 既知の赤の札 (docs/org/audit/known-red.json、AU-11)。効くのは期限が YYYY-MM-DD の形で、今日から 30 日以内の物だけ
// (字の比べなので "forever"・"9999-12-31" でも効いていた、1215-D-13)。形の違う札・30 日より先の札・名前が一覧に無い札は知らせる
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const tagMax = new Date(Date.now() + 9 * 3600e3 + 30 * 864e5).toISOString().slice(0, 10);
let tags = [];
try { const j = JSON.parse(fs.readFileSync(path.join(REPO, "docs", "org", "audit", "known-red.json"), "utf8")); if (Array.isArray(j)) tags = j.filter((t) => t && typeof t === "object"); } catch {}
const tagLive = (t) => !!t && /^\d{4}-\d{2}-\d{2}$/.test(String(t.until)) && today <= t.until && t.until <= tagMax;
const tagOf = (name) => tags.find((t) => t.name === name);
const tagOn = (name) => tagLive(tagOf(name));
for (const t of tags) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t.until)) || t.until > tagMax) log(`[知らせ] 既知の赤の札が効かない形 (期限 ${JSON.stringify(t.until ?? null)}。YYYY-MM-DD で今日から 30 日以内 = ${tagMax} まで): ${t.name}`);
  if (!CHECKS.some(([n]) => n === t.name)) log(`[知らせ] 既知の赤の札の名前が見張りの一覧に無い (どの行にも効かない): ${t.name}`);
}

// 2b. 「変わった時だけ」の物 (表の 5 つ目 when、頭のコメント)。前の結果 = data-cache/check-all-runs.json (名前 → { head, at, t, ok, tail, secs })
const RUNS = path.join(REPO, "data-cache", "check-all-runs.json");
let runs = {};
try { runs = JSON.parse(fs.readFileSync(RUNS, "utf8")); } catch {}
const MAX_AGE = 30 * 864e5;
function esbuildOf() {
  try { return req("esbuild"); } catch {
    const store = path.join(REPO, "node_modules", ".pnpm");
    const dir = fs.readdirSync(store).find((d) => d.startsWith("esbuild@"));
    return req(req.resolve("esbuild", { paths: [path.join(store, dir, "node_modules")] }));
  }
}
/** 入口 (ファイルか置き場) の取り込み全部 (esbuild の metafile、HEAD の写しの上で。recipe-guards.mjs と同じ作り) */
async function inputsOf(entries) {
  const files = entries.flatMap((e) => { const p = path.join(tree, e); return fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /\.test\.ts$/.test(f)).map((f) => `${e}/${f}`) : [e]; });
  const r = await esbuildOf().build({ absWorkingDir: tree, entryPoints: files, bundle: true, write: false, outdir: "out", platform: "node", format: "esm", packages: "external", metafile: true, logLevel: "silent",
    loader: { ".vue": "empty", ".css": "empty", ".svg": "empty", ".png": "empty", ".webp": "empty", ".jpg": "empty" } });
  return new Set(Object.keys(r.metafile.inputs).map((f) => f.replace(/\\/g, "/")));
}
/** git の外の入力の一番新しい時刻 (置き場とその 1 段下)。無ければ null */
function newest(dir) {
  try { const st = fs.statSync(dir); let t = st.mtimeMs; if (st.isDirectory()) for (const n of fs.readdirSync(dir)) t = Math.max(t, fs.statSync(path.join(dir, n)).mtimeMs); return t; } catch { return null; }
}
/** 版上げの commit だけの変わり (when.bump の物だけ数えない): package.json は version の行だけ、
 *  src/web/release-flags.ts は RELEASED の [ ] の中の名前の行とコメントだけ (前後どちらの版でも RELEASED の中)。分からない時は false (= 数える) */
function bumpOnly(f, from) {
  if (f !== "package.json" && f !== "src/web/release-flags.ts") return false;
  const d = git0(["diff", "-U0", ...req("../.claude/hooks/gitplain.cjs").TEXT, from, head, "--", f], { env: clean }).split(/\r?\n/); // 差分の形を git の設定・属性に左右させない口
  const rows = d.filter((l) => /^[+-](?![+-])/.test(l));
  if (f === "package.json") return rows.length > 0 && rows.every((l) => /^[+-]\s*"version":/.test(l));
  if (!rows.every((l) => /^[+-]\s*(\/\/.*|("[A-Za-z0-9_]+",\s*)*"[A-Za-z0-9_]+",?)$/.test(l))) return false;
  const block = (rev) => { const L = git0(["show", `${rev}:${f}`], { env: clean }).split(/\r?\n/); const a = L.findIndex((l) => /^const RELEASED\b/.test(l)); const b = L.findIndex((l, i) => i > a && /^\]\);/.test(l)); return a >= 0 && b > a ? [a + 2, b] : null; };
  const [oldB, newB] = [block(from), block(head)];
  if (!oldB || !newB) return false;
  for (const m of d.join("\n").matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const [o, on, n, nn] = [+m[1], m[2] === undefined ? 1 : +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    if (on && (o < oldB[0] || o + on - 1 > oldB[1])) return false;
    if (nn && (n < newB[0] || n + nn - 1 > newB[1])) return false;
  }
  return true;
}
/** 回さず前の結果を使ってよい時は訳の文、回す時は null */
async function reuseWhy([name, , , , when]) {
  if (when?.notice && only.length) return null;
  if (!when || has("--full") || only.length) return null;
  const p = runs[name];
  if (!p || !(p.ok || tagOn(name) || when.notice) || Date.now() - p.t > MAX_AGE) return null;
  try { git0(["merge-base", "--is-ancestor", p.head, head], { env: clean }); } catch { return null; }
  let changed = p.head === head ? [] : git0(["diff", "--name-only", p.head, head], { env: clean }).split(/\r?\n/).filter(Boolean);
  const skipped = when.bump ? changed.filter((f) => bumpOnly(f, p.head)) : [];
  changed = changed.filter((f) => !skipped.includes(f));
  if (when.worktree) changed.push(...git0(["status", "--porcelain", "--untracked-files=no"], { env: clean }).split(/\r?\n/).filter(Boolean).map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, "")));
  const ins = when.entries.length ? await inputsOf(when.entries) : new Set();
  const hookRe = when.protectedFiles ? req(run("scripts/commit-index.cjs")).HOOK_FILE : null;
  const hit = changed.find((f) => ins.has(f) || when.also?.test(f) || hookRe?.test(f));
  if (hit) return null;
  for (const o of when.outside || []) { const t = newest(path.join(REPO, o)); if (t === null || t > p.t) return null; }  return `前の結果を使った (HEAD ${p.head.slice(0, 9)}・${p.at}・${p.ok ? "○" : when.notice ? "× 知らせ" : "× 既知の赤"}。読む物に変わり無し${skipped.length ? ` (版上げの行だけの ${skipped.join("・")} は数えない)` : ""}、30 日以内)`;
}

// 3. 回す
const results = [];
const reused = [];
// 1215-D-9: 台本の無い行は「回らなかった」の × (赤に数え、記録に残す)
for (const [name, a] of missing) {
  results.push({ name, ok: false, code: -1, secs: 0, lines: [`回らなかった: 台本が無い (${path.relative(tree, a[0]).replace(/\\/g, "/")})`], tail: [] });
  log(`× ${name}: 回らなかった (台本が無い ${path.relative(tree, a[0]).replace(/\\/g, "/")})`);
}
for (const c of [...todo]) {
  let why = null;
  try { why = await reuseWhy(c); } catch (e) { log(`[知らせ] ${c[0]}: 前の結果を使えるかが分からず回す (${String(e?.message || e).slice(0, 120)})`); }
  if (!why) continue;
  const p = runs[c[0]];
  results.push({ name: c[0], ok: p.ok, code: p.ok ? 0 : 1, secs: 0, reused: true, lines: [why], tail: p.tail || [] });
  reused.push(c[0]);
  todo.splice(todo.indexOf(c), 1);
  log(`－ ${c[0]}: ${why}`);
}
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
      const r = { name, ok: code === 0, code, secs: Math.round((Date.now() - s0) / 1000), lines: (why.length ? why : lines.slice(-3)).map((l) => l.slice(0, 200)), tail: lines.slice(-3).map((l) => l.slice(0, 200)) };
      results.push(r);
      runs[name] = { head, at: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " "), t: Date.now(), ok: r.ok, tail: r.tail, secs: r.secs };
      log(`${r.ok ? "○" : "×"} ${name} (${r.secs} 秒)${r.ok ? "" : `: 終わりの値 ${code}・${r.lines.slice(0, 2).join(" / ")}`}`);
      done(r);
    });
  });
}
// 並べ方 (12-15 出しを縮める ③⑤、ブラック 271): vitest の 2 本は 1 列で 1 本ずつ (12-10 の訳 = vitest どうしを並べると onTaskUpdate の時間切れ)。
// ほか (型 vue-tsc・抜け道のテスト集も) は 3 列で、前の回の長い順 (runs の secs) に取る。2 つを同時に回す (28 コア。今までは軽い物の後に重い物を 1 本ずつ = B13 と vitest が縦に並んでいた)
const isVitest = ([n]) => n.startsWith("vitest");
const vitestLane = todo.filter(isVitest);
const lastSecs = (() => { try { return Object.fromEntries(JSON.parse(fs.readFileSync(LAST, "utf8")).results.filter((r) => !r.reused).map((r) => [r.name, r.secs])); } catch { return {}; } })();
const secsOf = (n) => runs[n]?.secs ?? lastSecs[n] ?? 0;
const queue = todo.filter((c) => !isVitest(c)).sort((a, b) => secsOf(b[0]) - secsOf(a[0]));
await Promise.all([
  ...[0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }),
  (async () => { for (const c of vitestLane) await one(c); })(),
]);
const notices = [];
for (const c of NOTICE) if (fs.existsSync(c[1][0])) { const before = results.length; await one(c); notices.push(...results.splice(before)); }

// 4. まとめ。既知の赤の札が期限内の物は赤から外し「既知の赤」に分ける。期限を過ぎた札は効かない (赤に戻る)
const NOTICE_NAMES = new Set(CHECKS.filter((c) => c[4]?.notice).map((c) => c[0]));
for (const r of results.filter((x) => NOTICE_NAMES.has(x.name))) { if (!r.ok) log(`[知らせ] ${r.name} が × (止めない。poe2db を取り直して控えを見直す): ${(r.lines || []).slice(0, 1).join("")}`); notices.push(r); }
const counted = results.filter((r) => !NOTICE_NAMES.has(r.name));
const known = counted.filter((r) => !r.ok && tagOn(r.name)).map((r) => `${r.name} (札 ${tagOf(r.name).until} まで)`);
for (const t of tags) if (!tagLive(t) && results.some((r) => r.name === t.name && !r.ok)) log(`[知らせ] 既知の赤の札が効かない (期限 ${JSON.stringify(t.until ?? null)} = 期限切れか形が違う): ${t.name}。赤に戻した`);
const red = counted.filter((r) => !r.ok && !tagOn(r.name)).map((r) => r.name);
fs.mkdirSync(path.dirname(LAST), { recursive: true });
const at = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
const secsAll = Math.round((Date.now() - t0) / 1000);
fs.writeFileSync(LAST, JSON.stringify({ at, head, quick: has("--quick"), full: has("--full"), only: only.length > 0, red, known, reused, notices: notices.filter((r) => !r.ok).map((r) => r.name), results }, null, 1));
// 今の一覧に無い名前の前の結果は落とす (check-spec-tidy は名前に前の出しの hash が入るので、出しのたびに古い鍵が残っていた、1215-D-16)
const NAMES_NOW = new Set([...CHECKS, ...NOTICE].map(([n]) => n));
fs.writeFileSync(RUNS, JSON.stringify(Object.fromEntries(Object.entries(runs).filter(([n]) => NAMES_NOW.has(n))), null, 1));
// 回ごとの控え (監査 AU-11 が前回の監査からの赤を数える。12-11 ④ D)。知らせの × (poe2db の 2 本など) も名前と 1 行を残す = 居座りを数えられる (1215-D-11)
fs.appendFileSync(path.join(REPO, "data-cache", "check-all-history.jsonl"), JSON.stringify({ at, head, quick: has("--quick"), full: has("--full"), only: only.length > 0, daily: has("--daily"), n: results.length, red, known, reused, notices: notices.filter((r) => !r.ok).map((r) => `${r.name}: ${(r.reused ? r.tail : r.lines || []).slice(-1).join("")}`.slice(0, 200)), secs: secsAll }) + "\n");
log(`${red.length ? "止まり" : "済み"} check-all: ${results.length} 本・赤 ${red.length}${red.length ? ` (${red.join("・")})` : ""}${known.length ? `・既知の赤 ${known.length} (${known.join("・")})` : ""}${reused.length ? `・前の結果を使った ${reused.length}` : ""}・${secsAll} 秒`);
process.exit(red.length ? 1 : 0);
