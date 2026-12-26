// replay-commit.cjs — commit を 1 本ずつ commit の見張りに当て直す部品 (12-10 監査の直し B4、監査部長 2 代目)。
// 使う所: 監査の AU-10 (scripts/audit-run.mjs) と push の前 (scripts/push-guard.mjs ← .githooks/pre-push)。
// 通った印: commit の見張り (scripts/precommit-guard.mjs) が通した差分の patch-id を、.git の共通の置き場の exiledesk-passed に 1 行ずつ書く。
//   印の無い commit = 見張りを通らずに入った物 (cherry-pick・am・commit-tree・-c core.hooksPath・台本の中で見張りを外した commit)。
//   印の 1 行 = 「<patch-id> <札>」(1215-C-01)。札 = patch-id と「通した見張りの版」(見張りのファイルの blob の名前をまとめた物) から作る字。
//   push の前は、札が main の履歴にある見張りの版 (今の HEAD か、前の版) で作った物と合う印だけを信じる。手で足した素の patch-id・ほかの行の写し・
//   作業ツリーで書き換えた見張りが通した印は合わないので、当て直しになる (前は patch-id を 1 行足せば当て直しを飛ばせた)。
// 当て直し: 使い捨ての worktree で「HEAD = 親・index = その commit」にし、その commit の時点 (親) の scripts/precommit-guard.mjs に当てる (AU-10 と同じ形)。
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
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
// 差分の形は git の設定に左右させない (1215-C-02。.claude/hooks/gitplain.cjs の FLAGS と同じ口。ここは古い時点の置き場からも読まれるので部品を引かずに字で持つ)
const DIFF = ["-p", "--no-color", "--no-ext-diff", "--no-textconv", "--full-index", "--src-prefix=a/", "--dst-prefix=b/", "--no-relative"];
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
/** 通った印の紙 → Map(patch-id → Set(札))。札の無い行 (前の形・手で足した素の patch-id) は札が空 = 信じない */
function passedMap(repo) {
  const gitDir = execFileSync("git", ["-C", repo, "rev-parse", "--absolute-git-dir"], { encoding: "utf8", windowsHide: true, env: clean() }).trim();
  const map = new Map();
  let text = "";
  try { text = fs.readFileSync(passedFile(gitDir), "utf8"); } catch {}
  for (const l of text.split(/\r?\n/)) {
    const [id, tag] = l.trim().split(/\s+/);
    if (!id) continue;
    if (!map.has(id)) map.set(id, new Set());
    if (tag) map.get(id).add(tag);
  }
  return map;
}

// 見張りの版 (1215-C-01): commit の見張りとして動くファイル (フックの部品・git の入口・見張りの台本)
const GUARD = [".claude/hooks", ".githooks", "scripts/precommit-guard.mjs", "scripts/commit-index.cjs", "scripts/index-mirror.cjs", "scripts/replay-commit.cjs"];
const verOf = (pairs) => crypto.createHash("sha1").update(pairs.sort().join("\n")).digest("hex").slice(0, 16);
const tagOf = (id, ver) => crypto.createHash("sha1").update(`exiledesk-passed\n${id}\n${ver}`).digest("hex").slice(0, 20);
/** 置き場 dir に今ある見張りの版 (git が add する時と同じ blob の名前で数える = 改行の付け替えは同じに見る) */
function guardOnDisk(dir) {
  const files = [];
  const walk = (rel) => {
    let st;
    try { st = fs.statSync(path.join(dir, rel)); } catch { return; }
    if (st.isDirectory()) for (const n of fs.readdirSync(path.join(dir, rel))) walk(`${rel}/${n}`); else files.push(rel);
  };
  GUARD.forEach(walk);
  const out = execFileSync("git", ["-C", dir, "hash-object", "--stdin-paths"], { input: files.join("\n") + "\n", encoding: "utf8", windowsHide: true, env: clean() }).trim().split(/\r?\n/);
  return verOf(files.map((f, i) => `${out[i]} ${f}`));
}
/** commit rev の中の見張りの版 */
function guardAt(repo, rev) {
  const out = execFileSync("git", ["-C", repo, "-c", "core.quotePath=false", "ls-tree", "-r", rev, "--", ...GUARD], { encoding: "utf8", windowsHide: true, env: clean(), maxBuffer: 1 << 26 });
  return verOf(out.split(/\r?\n/).filter(Boolean).map((l) => { const [meta, f] = l.split("\t"); return `${meta.split(" ")[2]} ${f}`; }));
}
/** 通った印の 1 行 (commit の見張りが通した時に書く)。dir = 見張りの置き場 (main の作業場) */
const passedLine = (id, dir) => `${id} ${tagOf(id, guardOnDisk(dir))}`;
/**
 * 信じる印かを答える関数 (id, 札の Set) → boolean。信じる版 = repo の HEAD の見張り。合わない時だけ、HEAD と tips から辿れる「見張りを変えた commit」40 本の版も見る
 * (見張りを直す前に通した commit・見張りを直した commit そのもの = その時の置き場の見張りが通した)
 */
function trustOf(repo, tips = []) {
  const vers = new Set();
  const add = (rev) => { try { vers.add(guardAt(repo, rev)); } catch {} };
  add("HEAD");
  let full = false;
  const hit = (id, tags) => [...vers].some((v) => tags.has(tagOf(id, v)));
  return (id, tags) => {
    if (!tags || !tags.size) return false;
    if (hit(id, tags)) return true;
    if (!full) {
      full = true;
      let revs = [];
      try { revs = execFileSync("git", ["-C", repo, "log", "-40", "--format=%H", "HEAD", ...tips, "--", ...GUARD], { encoding: "utf8", windowsHide: true, env: clean() }).split(/\r?\n/).filter(Boolean); } catch {}
      revs.forEach(add);
    }
    return hit(id, tags);
  };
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
  // その commit の時点 (親) の見張りとして取り出す置き場 (GUARD の置き場と揃える。監査 12-26 ⑤ 案 1 ①: 前は scripts だけで、hooks は worktree を作った時のまま)
  const DIRS = ["scripts", ".claude/hooks", ".githooks"];
  const lastTree = new Map();
  try {
    for (const [i, c] of commits.entries()) {
      if (i && i % 20 === 0) log(`  当て直し ${i}/${commits.length}`); // 進みの行は continue より前 (案 1 ③)
      const parent = W(["rev-parse", `${c}^`]).trim();
      W(["update-ref", "--no-deref", "HEAD", parent]);
      for (const d of DIRS) {
        let tree = "";
        try { tree = W(["rev-parse", "--verify", "-q", `${parent}:${d}`], { stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
        if (lastTree.get(d) === tree) continue; // 前の commit の時と同じ木 = 取り出し済み
        fs.rmSync(path.join(wt, d), { recursive: true, force: true }); // 後で消えたファイルを残さない
        if (tree) W(["checkout", "-f", parent, "--", d], { stdio: "ignore" });
        lastTree.set(d, tree);
      }
      if (!fs.existsSync(path.join(wt, "scripts", "precommit-guard.mjs")) || !fs.existsSync(path.join(wt, "scripts", "commit-index.cjs"))) { res.noGuard++; continue; }
      W(["read-tree", c]);
      fs.writeFileSync(msgFile, W(["log", "-1", "--format=%B", c]));
      const r = spawnSync(process.execPath, [path.join(wt, "scripts", "precommit-guard.mjs"), msgFile], { cwd: wt, encoding: "utf8", timeout: 240e3, windowsHide: true, env: { ...env, EXILEDESK_NO_DAILY: "1" } });
      if (r.status === 0) { res.ok++; continue; }
      // 訳は「止めました」の節の「- 」行だけ (案 1 ②: 「知らせ (止めない)」の節の行を止めの訳に数えない)。節の頭が無い出力は前と同じに全部の「- 」行
      const lines = String(r.stderr || r.error || "").split(/\r?\n/);
      let sec = "", why = [];
      for (const l of lines) {
        if (/^\[[^\]]+\] 知らせ \(止めない\)/.test(l)) sec = "note";
        else if (/^\[[^\]]+\] 止めました/.test(l)) sec = "stop";
        else if (l.startsWith("- ") && sec === "stop") why.push(l.slice(2, 200));
      }
      if (!why.length && !lines.some((l) => /^\[[^\]]+\] 止めました/.test(l))) why = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2, 200));
      if (!why.length) why.push(r.error ? `回らなかった (${String(r.error.message).slice(0, 80)})` : `終わりの値 ${r.status}`);
      const subj = W(["log", "-1", "--format=%h %s", c]).trim().slice(0, 80);
      (why.every((l) => /G-48|印/.test(l)) ? res.markOnly : res.stop).push({ commit: subj, why: why.slice(0, 3) });
    }
  } finally {
    try { fs.rmdirSync(path.join(wt, "node_modules")); } catch {} // 繋ぎだけ外す (中身は消さない)
    try { git(["worktree", "remove", "--force", wt], { stdio: "ignore" }); } catch {}
    fs.rmSync(msgFile, { force: true });
  }
  return res;
}

module.exports = { passedFile, patchIdOfIndex, patchIdOfCommit, passedMap, passedLine, guardOnDisk, guardAt, trustOf, replay };
