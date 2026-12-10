// replay-commit.cjs — commit を 1 本ずつ commit の見張りに当て直す部品 (12-10 監査の直し B4、監査部長 2 代目)。
// 使う所: 監査の AU-10 (scripts/audit-run.mjs) と push の前 (scripts/push-guard.mjs ← .githooks/pre-push)。
// 通った印: commit の見張り (scripts/precommit-guard.mjs) が通した差分の patch-id を、.git の共通の置き場の exiledesk-passed に 1 行ずつ書く。
//   印の無い commit = 見張りを通らずに入った物 (cherry-pick・am・commit-tree・-c core.hooksPath・台本の中で見張りを外した commit)。
// 当て直し: 使い捨ての worktree で「HEAD = 親・index = その commit」にし、その commit の時点 (親) の scripts/precommit-guard.mjs に当てる (AU-10 と同じ形)。
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const clean = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^GIT_/.test(k)) delete e[k]; return e; };
/** 通った印の紙 (linked worktree からも同じ物 = gitDir の commondir の先) */
function passedFile(gitDir) {
  let common = gitDir;
  try { common = path.resolve(gitDir, fs.readFileSync(path.join(gitDir, "commondir"), "utf8").trim()); } catch {}
  return path.join(common, "exiledesk-passed");
}
const pid = (diff) => {
  if (!diff.trim()) return "";
  const out = execFileSync("git", ["patch-id", "--stable"], { input: diff, encoding: "utf8", windowsHide: true, env: clean(), maxBuffer: 1 << 28 });
  return (out.trim().split(/\s+/)[0]) || "";
};
const DIFF = ["-p", "--no-color", "--no-ext-diff", "--no-textconv", "--full-index"];
/** commit の見張りの中: index (GIT_INDEX_FILE = idx) と head の差の patch-id */
function patchIdOfIndex(gitDir, idx, head) {
  const diff = execFileSync("git", ["diff-index", "--cached", ...DIFF, head], { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, env: { ...clean(), GIT_DIR: gitDir, GIT_INDEX_FILE: idx } });
  return pid(diff);
}
/** できた commit c の patch-id (親との差。親の無い commit は空の木との差) */
function patchIdOfCommit(repo, c) {
  const diff = execFileSync("git", ["-C", repo, "diff-tree", "--root", ...DIFF, c], { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, env: clean() });
  return pid(diff.replace(/^[0-9a-f]{40}\n/, ""));
}
function passedSet(repo) {
  const gitDir = execFileSync("git", ["-C", repo, "rev-parse", "--absolute-git-dir"], { encoding: "utf8", windowsHide: true, env: clean() }).trim();
  try { return new Set(fs.readFileSync(passedFile(gitDir), "utf8").split(/\r?\n/).filter(Boolean)); } catch { return new Set(); }
}

/**
 * commits (古い順) を当て直す。{ n, ok, noGuard, markOnly: [{commit, why}], stop: [{commit, why}] }
 * repo = 見張りの repo (main の作業場。node_modules をここから繋ぐ)、wtName = 使い捨ての worktree の名前、log = 進みの 1 行
 */
function replay(repo, commits, { wtName = `exiledesk-replay-${process.pid}`, log = () => {} } = {}) {
  const res = { n: commits.length, ok: 0, noGuard: 0, markOnly: [], stop: [] };
  if (!commits.length) return res;
  const env = clean();
  const git = (args, opt = {}) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, env, ...opt });
  const wt = path.join(os.tmpdir(), wtName);
  try { git(["worktree", "remove", "--force", wt], { stdio: "ignore" }); } catch {}
  fs.rmSync(wt, { recursive: true, force: true }); git(["worktree", "prune"]);
  git(["worktree", "add", "--detach", "-f", wt, `${commits[0]}^`], { stdio: "ignore" });
  // 見張りの台本 (地図など) は typescript を読む。写しの node_modules は worktree の物へ繋がるので、本体の物を繋いでおく
  if (!fs.existsSync(path.join(wt, "node_modules")) && fs.existsSync(path.join(repo, "node_modules"))) fs.symlinkSync(fs.realpathSync(path.join(repo, "node_modules")), path.join(wt, "node_modules"), "junction");
  const W = (args, opt = {}) => execFileSync("git", ["-C", wt, ...args], { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, env, ...opt });
  const msgFile = path.join(os.tmpdir(), `${wtName}-msg.txt`);
  try {
    for (const [i, c] of commits.entries()) {
      const parent = W(["rev-parse", `${c}^`]).trim();
      W(["update-ref", "--no-deref", "HEAD", parent]);
      W(["checkout", "-f", parent, "--", "scripts"], { stdio: "ignore" }); // その commit の時点の見張りの台本
      if (!fs.existsSync(path.join(wt, "scripts", "precommit-guard.mjs")) || !fs.existsSync(path.join(wt, "scripts", "commit-index.cjs"))) { res.noGuard++; continue; }
      W(["read-tree", c]);
      fs.writeFileSync(msgFile, W(["log", "-1", "--format=%B", c]));
      const r = spawnSync(process.execPath, [path.join(wt, "scripts", "precommit-guard.mjs"), msgFile], { cwd: wt, encoding: "utf8", timeout: 240e3, windowsHide: true, env: { ...env, EXILEDESK_NO_DAILY: "1" } });
      if (r.status === 0) { res.ok++; continue; }
      const why = String(r.stderr || r.error || "").split(/\r?\n/).filter((l) => l.startsWith("- ")).map((l) => l.slice(2, 200));
      if (!why.length) why.push(r.error ? `回らなかった (${String(r.error.message).slice(0, 80)})` : `終わりの値 ${r.status}`);
      const subj = W(["log", "-1", "--format=%h %s", c]).trim().slice(0, 80);
      (why.every((l) => /G-48|印/.test(l)) ? res.markOnly : res.stop).push({ commit: subj, why: why.slice(0, 3) });
      if ((i + 1) % 20 === 0) log(`  当て直し ${i + 1}/${commits.length}`);
    }
  } finally {
    try { fs.rmdirSync(path.join(wt, "node_modules")); } catch {} // 繋ぎだけ外す (中身は消さない)
    try { git(["worktree", "remove", "--force", wt], { stdio: "ignore" }); } catch {}
    fs.rmSync(msgFile, { force: true });
  }
  return res;
}

module.exports = { passedFile, patchIdOfIndex, patchIdOfCommit, passedSet, replay };
