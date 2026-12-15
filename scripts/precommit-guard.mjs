#!/usr/bin/env node
/**
 * precommit-guard.mjs — git の commit-msg (.githooks/commit-msg) から回す commit の見張り (G-46 ⑤、12-10 監査の直し B2)。
 * 前 (12-05〜12-10) は pre-commit で地図と表だけを作業ツリーで回し、ほかの見張り (G-35・40・42・46 ①〜④・48・55・67) は
 * Claude のフック (exiledesk-guard.cjs) がコマンドの字と作業ツリーを読んでいた → ほかのセッションの書きかけ・GIT_INDEX_FILE・台本の中の commit・
 * `-- ` の読み違え・同じコマンドの前の書き換え・消したファイル (--diff-filter=ACMR) で素通りした (監査 audit-bypass-1210 ①③)。
 * ここは git が本当に入れる物だけを見る:
 *   - 入るファイル = git diff --cached HEAD (消した・名前を変えたファイルも。GIT_INDEX_FILE は git が渡す物 = `commit -- パス` の一時の index も)
 *   - 中身 = その index を一時の置き場 (os.tmpdir()/exiledesk-index/<git-dir の hash>/t) に写した物。前回の写しとの差だけ書く (初回 約 5 秒、次から 1 秒未満)
 *   - 台本は置き場で回し、git は GIT_DIR・GIT_WORK_TREE=置き場・GIT_INDEX_FILE=index の控え で読ませる (作業ツリーの書きかけは見えない)
 *   - 文 = commit-msg に渡る紙 (# の行は除く)
 * 中身は scripts/commit-index.cjs の checkIndex。止めたら終わりの値 1、知らせは標準エラーに出して 0。
 * 外し口は無い (12-10 B3 で環境の変数 EXILEDESK_PRECOMMIT=off を消した。オーナーの手の commit で急ぐ時は git の --no-verify。Claude の --no-verify はフックが止める)。
 * 通った commit は「通った印」(.git の共通の置き場の exiledesk-passed に、入れる差分の patch-id と通した見張りの版の札を 1 行) を残す。push の前 (.githooks/pre-push → scripts/push-guard.mjs) は
 *   印の無い commit (cherry-pick・am・commit-tree・見張りを外した commit) だけを 1 本ずつ当て直す (12-10 B4)。
 *   node scripts/precommit-guard.mjs <文の紙>          … git の commit-msg から
 *   node scripts/precommit-guard.mjs --mirror-only      … 置き場を作って道を出すだけ (試し・B13 の台本用)
 */
import { execFileSync } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const t0 = Date.now();
const here = path.dirname(fileURLToPath(import.meta.url));
// git が hook に渡す GIT_DIR (linked worktree の時) はそのまま、無ければ聞く。GIT_INDEX_FILE は hook の cwd (= 作業ツリーの頭) からの相対もある
const git0 = (args, opt = {}) => execFileSync("git", args, { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, ...opt });
const top = git0(["rev-parse", "--show-toplevel"]).trim();
const gitDir = git0(["rev-parse", "--absolute-git-dir"]).trim();
const idx = path.resolve(process.cwd(), process.env.GIT_INDEX_FILE || path.join(gitDir, "index"));

// 1. 写しの置き場 (scripts/index-mirror.cjs。前回との差だけ書く)
const req = createRequire(import.meta.url);
const ci = req(path.join(here, "commit-index.cjs"));
// 子の git (写し・台本の中の diff / show / ls-files) を git の設定に左右させない (1215-C-02): 部品 gitplain.cjs の env を載せ、commit の -c で来た設定は外す。
//   部品は見張りの repo (main の作業場) の物を読む (当て直しの時の here は古い時点の置き場)
const hooksDir = [ci.REPO, path.resolve(here, "..")].map((d) => path.join(d, ".claude", "hooks")).find((d) => fs.existsSync(path.join(d, "gitplain.cjs")));
if (hooksDir) {
  const plain = req(path.join(hooksDir, "gitplain.cjs")).plainEnv();
  for (const k of Object.keys(process.env)) if (!(k in plain)) delete process.env[k];
  Object.assign(process.env, plain);
}
const { tree, env, changed, git } = req(path.join(here, "index-mirror.cjs")).mirrorIndex(gitDir, idx, { top, repo: ci.REPO });
const copy = env.GIT_INDEX_FILE;
if (process.argv.includes("--mirror-only")) { console.log(`${tree}\t${changed}\t${Date.now() - t0}ms`); process.exit(0); }

// 2. 入るファイル (消した・名前を変えた物も。比べ元は HEAD、HEAD が無ければ空の木)
let head = "HEAD";
try { git(["rev-parse", "--verify", "-q", "HEAD"], { stdio: ["ignore", "pipe", "ignore"] }); } catch { head = git(["hash-object", "-t", "tree", "--stdin"], { input: "" }).trim(); }
const list = [...new Set(git(["diff", "--cached", "--name-status", "-z", "--no-renames", head]).split("\0").filter((s, i) => i % 2 === 1 && s).map((f) => f.replace(/\\/g, "/")))];
if (!list.length) process.exit(0);

// 3. 文 (# の行と、--verbose の差分の下は除く)
const msgFile = process.argv[2] && !process.argv[2].startsWith("--") ? path.resolve(process.cwd(), process.argv[2]) : "";
let msg = "";
try { msg = fs.readFileSync(msgFile, "utf8"); } catch {}
msg = msg.split(/^# -+ >8 -+$/m)[0].split(/\r?\n/).filter((l) => !l.startsWith("#")).join("\n").trim();

// 4. 見張り (台本は置き場で回す。子の git も index を読む)
Object.assign(process.env, { GIT_DIR: gitDir, GIT_WORK_TREE: tree, GIT_INDEX_FILE: copy, GIT_OPTIONAL_LOCKS: "0" });
const { checkIndex } = ci;
let res;
try { res = checkIndex(tree, list, msg); }
catch (e) { res = { stops: [`commit の見張り (scripts/commit-index.cjs) が落ちた: ${String(e && e.message).slice(0, 120)}。ブラックへ`], notes: [] }; }
const secs = ((Date.now() - t0) / 1000).toFixed(1);
// 5. main 全体の見張り (B1、check-all.mjs) を日に 1 回: その日 (JST) 最初の commit で裏に立てる (待たない)。前回が赤なら毎回知らせる
try {
  const last = path.join(ci.REPO, "data-cache", "check-all-last.json");
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  let j = null;
  try { j = JSON.parse(fs.readFileSync(last, "utf8")); } catch {}
  if (j && j.red && j.red.length) res.notes.push(`main 全体の見張り (B1、${String(j.at || "").slice(0, 16)}) が赤 ${j.red.length} 本: ${j.red.slice(0, 4).join("・")}。node scripts/check-all.mjs で中身`);
  const lock = path.join(ci.REPO, "data-cache", "check-all-day.txt");
  let ran = "";
  try { ran = fs.readFileSync(lock, "utf8").trim(); } catch {}
  // 回している最中 (os.tmpdir()/exiledesk-index/check-all.lock が 45 分以内) なら立てない。「今日は済み」は check-all --daily が始められた時に書く
  let busy = false;
  try { busy = Date.now() - fs.statSync(path.join(path.dirname(path.dirname(tree)), "check-all.lock")).mtimeMs < 45 * 60e3; } catch {}
  // 裏の回しは、この commit が入った後の HEAD で回す (--wait-head = HEAD が今の物から進むまで 2 分待つ。入らなかったら回さない、12-15)
  let now = ""; try { now = git(["rev-parse", "--verify", "-q", "HEAD"], { stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
  const bg = async (extra) => {
    const cleanEnv = { ...process.env };
    for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OPTIONAL_LOCKS"]) delete cleanEnv[k];
    const { spawn } = await import("child_process");
    spawn(process.execPath, [path.join(ci.REPO, "scripts", "check-all.mjs"), ...extra, "--bg", ...(now ? ["--wait-head", now] : [])], { cwd: ci.REPO, env: cleanEnv, detached: true, stdio: "ignore", windowsHide: true }).unref();
  };
  const can = !busy && process.env.EXILEDESK_NO_DAILY !== "1" && fs.existsSync(path.join(ci.REPO, "scripts", "check-all.mjs"));
  // 日に 1 回の全件 (--daily) は commit で立てない (12-16、オーナー「朝タスクでいいのでは9時の」): 夜の commit で立つと別のセッションの重さと重なって
  // 抜け道のテスト集が 1200 秒で切れた。毎朝 9:00 の予定のタスク「毎朝の日報」の段 0b が立てる (AU-11)。9:00 に回らなかった日は出しの守りの 48 時間が拾う
  if (ran !== day && can && new Date(Date.now() + 9 * 3600e3).getUTCHours() >= 12) res.notes.push(`今日の日に 1 回の全部の見張り (B1) が 9:00 に回っていない (予定のタスク「毎朝の日報」の段 0b。手で回すなら node scripts/check-all.mjs --daily を裏で)`);
  if (can &&!fs.existsSync(path.join(os.homedir(), ".claude", "exiledesk-release-ok")) && list.some((f) => /^(\.claude\/hooks\/[\w-]+\.cjs|scripts\/bypass-cases\.json)$/.test(f))) {
    // 5b. フックの .cjs かテスト集の json が変わった commit は (守りの一覧の外の台本・控えの変わりは全件になるので、日に 1 回と出しの守りの 48 時間に任せる、12-15 レビュー)、抜け道のテスト集を変わったフックの件だけ裏で回す (check-all が bypass-cases --changed を渡す。
    //     全件は日に 1 回。出しの印がある間は立てない。12-15 出しの見張りを出す物で選ぶ、オーナー「出すリストによってテスト内容変えないとダメ」)
    await bg(["--only", "抜け道のテスト集"]);
    res.notes.push(`見張りが変わったので、抜け道のテスト集 (変わったフックの件だけ) を裏で立てた (結果は progress/check-all-bg-run.log)`);
  }
} catch {}
if (res.notes.length) console.error(`[commit の見張り] 知らせ (止めない):\n- ${res.notes.join("\n- ")}`);
if (res.stops.length) {
  console.error(`[commit の見張り] 止めました (G-46 ⑤、git が入れる中身 = index のファイル ${list.length} 本で見た、${secs} 秒):\n- ${res.stops.join("\n- ")}`);
  process.exit(1);
}
// 6. 通った印 (B4): 入れる差分の patch-id (rebase・同じ差分の写しでも変わらない)。当て直しで通った時も書く (次の push で当て直さない)
try {
  const { passedFile, patchIdOfIndex, passedLine } = req(path.join(here, "replay-commit.cjs"));
  const id = patchIdOfIndex(gitDir, idx, head);
  // 1215-C-01: 印に「通した見張りの版」の札を付ける (この台本の置き場の見張り = ふだんは main の作業場)
  if (id) fs.appendFileSync(passedFile(gitDir), `${passedLine(id, path.resolve(here, ".."))}\n`);
} catch {}
