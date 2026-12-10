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
 * 外す時: 環境の変数 EXILEDESK_PRECOMMIT=off (オーナーの手の commit で急ぐ時だけ。Claude の --no-verify はフックが止める。塞ぐのは B3)。
 *   node scripts/precommit-guard.mjs <文の紙>          … git の commit-msg から
 *   node scripts/precommit-guard.mjs --mirror-only      … 置き場を作って道を出すだけ (試し・B13 の台本用)
 */
import { execFileSync } from "child_process";
import { createRequire } from "module";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

if (process.env.EXILEDESK_PRECOMMIT === "off") process.exit(0);
const t0 = Date.now();
const here = path.dirname(fileURLToPath(import.meta.url));
// git が hook に渡す GIT_DIR (linked worktree の時) はそのまま、無ければ聞く。GIT_INDEX_FILE は hook の cwd (= 作業ツリーの頭) からの相対もある
const git0 = (args, opt = {}) => execFileSync("git", args, { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, ...opt });
const top = git0(["rev-parse", "--show-toplevel"]).trim();
const gitDir = git0(["rev-parse", "--absolute-git-dir"]).trim();
const idx = path.resolve(process.cwd(), process.env.GIT_INDEX_FILE || path.join(gitDir, "index"));

// 1. 写しの置き場
const key = crypto.createHash("sha1").update(gitDir.toLowerCase().replace(/\\/g, "/")).digest("hex").slice(0, 12);
const base = path.join(os.tmpdir(), "exiledesk-index", key);
const tree = path.join(base, "t");
const copy = path.join(base, "index");
const manFile = path.join(base, "manifest.json");
fs.mkdirSync(base, { recursive: true });
fs.copyFileSync(idx, copy);
const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: tree, GIT_INDEX_FILE: copy, GIT_OPTIONAL_LOCKS: "0" };
const git = (args, opt = {}) => git0(args, { env, cwd: base, ...opt });

let old = null;
try { if (fs.existsSync(tree)) old = JSON.parse(fs.readFileSync(manFile, "utf8")); } catch { old = null; }
if (!old) { fs.rmSync(tree, { recursive: true, force: true }); old = {}; }
fs.mkdirSync(tree, { recursive: true });
const now = {};
for (const e of git(["ls-files", "-s", "-z"]).split("\0")) {
  if (!e) continue;
  const tab = e.indexOf("\t");
  const [mode, sha, stage] = e.slice(0, tab).split(" ");
  if (mode === "160000" || stage !== "0") continue;
  now[e.slice(tab + 1)] = `${mode} ${sha}`;
}
for (const p of Object.keys(old)) if (!(p in now)) fs.rmSync(path.join(tree, p), { force: true });
const changed = Object.keys(now).filter((p) => old[p] !== now[p]);
if (changed.length) git(["checkout-index", "-f", "-z", "--stdin", `--prefix=${tree.replace(/\\/g, "/")}/`], { input: changed.join("\0") });
fs.writeFileSync(manFile, JSON.stringify(now));
// node_modules は作業ツリーの物へ繋ぐ (worktree の junction もその先へ)
const nm = path.join(tree, "node_modules");
if (!fs.existsSync(nm)) {
  const src = [path.join(top, "node_modules"), path.join(createRequire(import.meta.url)(path.join(here, "commit-index.cjs")).REPO, "node_modules")].find((p) => fs.existsSync(p));
  if (src) fs.symlinkSync(fs.realpathSync(src), nm, "junction");
}
if (process.argv.includes("--mirror-only")) { console.log(`${tree}\t${changed.length}\t${Date.now() - t0}ms`); process.exit(0); }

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
const { checkIndex } = createRequire(import.meta.url)(path.join(here, "commit-index.cjs"));
let res;
try { res = checkIndex(tree, list, msg); }
catch (e) { res = { stops: [`commit の見張り (scripts/commit-index.cjs) が落ちた: ${String(e && e.message).slice(0, 120)}。ブラックへ`], notes: [] }; }
const secs = ((Date.now() - t0) / 1000).toFixed(1);
if (res.notes.length) console.error(`[commit の見張り] 知らせ (止めない):\n- ${res.notes.join("\n- ")}`);
if (res.stops.length) {
  console.error(`[commit の見張り] 止めました (G-46 ⑤、git が入れる中身 = index のファイル ${list.length} 本で見た、${secs} 秒):\n- ${res.stops.join("\n- ")}`);
  process.exit(1);
}
