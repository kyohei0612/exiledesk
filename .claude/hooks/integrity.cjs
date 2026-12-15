// integrity.cjs — 見張りの置き場の照らし (12-10 監査の直し B3、監査部長 2 代目。オーナー 12-10「できるだけ少数精鋭がいい」)。
// 登録は settings.json の SessionStart と PreToolUse (Bash・PowerShell・Edit・Write・MultiEdit)。作業ツリーのこのファイルではなく、
//   `git show HEAD:.claude/hooks/integrity.cjs` を node -e で回す = 作業ツリーを書き換えてもこの照らしは変わらない (変えるには commit = 見張りと G-48 の印を通る)。
// 見る物: 今動いている見張り (main の作業場と、このセッションの作業場の .claude/hooks・.claude/settings.json・.githooks・commit / push の見張りの台本) が HEAD と同じか、
//   git の見張りの場所 core.hooksPath が main の .githooks か (実効の値と、repo の config・全部の作業場の config.worktree)、登録を丸ごと切る disableAllHooks が家・手元の settings に無いか。
// 違えば、G-48 の印 (exiledesk-hooks-ok、置き場の記録と合う物) が無い限り、書く道具と Bash を止める (SessionStart は知らせだけ)。
//   Bash の名前の見張りをすり抜けた書き換え (robocopy・tar・python・$(…)・変数で組んだ名前・cwd を hooks にした相対名 など、監査 B21〜B41) は、次の道具の前にここで捕まる。
// 速さ: 照らす物の時刻・大きさと git の HEAD・index・config の時刻が前回の「同じ」から変わっていなければ git を呼ばない。
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const WATCH = [".claude/hooks", ".claude/settings.json", ".githooks", "scripts/precommit-guard.mjs", "scripts/commit-index.cjs", "scripts/index-mirror.cjs", "scripts/push-guard.mjs", "scripts/replay-commit.cjs"];
const HOME = path.join(os.homedir(), ".claude");
const env = { ...process.env };
for (const k of Object.keys(env)) if (/^GIT_/.test(k)) delete env[k];
const git = (dir, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", windowsHide: true, timeout: 8000, env, stdio: ["ignore", "pipe", "ignore"] });
const slash = (p) => String(p).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();

let raw = "";
try { raw = fs.readFileSync(0, "utf8"); } catch {}
let input = {};
try { input = JSON.parse(raw); } catch {}
const event = String(input.hook_event_name || "PreToolUse");
const tool = String(input.tool_name || "");
const ti = input.tool_input || {};
const here = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

// G-48 の印 (.claude/hooks/marks.cjs と同じ形: 引用の行があり、置き場の記録の sha と合い、記録から 2 時間以内)
function hooksMarkOk() {
  try {
    const t = fs.readFileSync(path.join(HOME, "exiledesk-hooks-ok"), "utf8");
    if (!/^\s*引用\s*[:：]\s*\S/m.test(t)) return false;
    const e = JSON.parse(fs.readFileSync(path.join(HOME, "exiledesk-marks.json"), "utf8")).hooks;
    return !!e && e.sha === crypto.createHash("sha256").update(t.replace(/\r/g, "").trim()).digest("hex") && Date.now() - e.at < 2 * 3600e3;
  } catch { return false; }
}
// 印を置く Write (と消す rm) は通す (止めたままだと直す印も置けない)
const placingMark = (tool === "Write" && /exiledesk-hooks-ok$/i.test(String(ti.file_path || "").replace(/[. ]+$/, ""))) || ((tool === "Bash" || tool === "PowerShell") && /^\s*rm\s+(-f\s+)?\S*exiledesk-hooks-ok\s*$/.test(String(ti.command || "")));
if (event === "PreToolUse" && placingMark) process.exit(0);

let main = here;
try { main = ((git(here, "worktree", "list", "--porcelain").match(/^worktree (.+)$/m) || [])[1] || here).trim(); } catch {}
const dirs = [...new Set([main, here].map((d) => path.resolve(d)))];

// 前回の「同じ」の鍵 (照らす物と git の HEAD・index・config の時刻と大きさ)
const stat = (p) => { try { const s = fs.statSync(p); return `${s.mtimeMs}:${s.size}`; } catch { return "-"; } };
// git の共通の置き場 common の、worktree ごとの設定の紙 (main の分 config.worktree と、linked worktree の分 worktrees/<名前>/config.worktree)
const worktreeConfigs = (common) => {
  const out = [path.join(common, "config.worktree")];
  try { for (const n of fs.readdirSync(path.join(common, "worktrees")).sort()) out.push(path.join(common, "worktrees", n, "config.worktree")); } catch {}
  return out;
};
function keyOf(dir) {
  let gd = path.join(dir, ".git");
  try { const t = fs.readFileSync(gd, "utf8"); const m = t.match(/^gitdir:\s*(.+)$/m); if (m) gd = path.resolve(dir, m[1].trim()); } catch {}
  let common = gd;
  try { common = path.resolve(gd, fs.readFileSync(path.join(gd, "commondir"), "utf8").trim()); } catch {}
  const parts = [gd, stat(path.join(gd, "HEAD")), stat(path.join(gd, "index")), stat(path.join(common, "config")), stat(path.join(common, "packed-refs")), stat(path.join(common, "refs", "heads", "main"))];
  // 1215-C-03: worktree ごとの設定 (config.worktree、全部の作業場の分) と家の .gitconfig も鍵に入れる (書き換えられたら照らし直す)
  for (const f of [...worktreeConfigs(common), path.join(os.homedir(), ".gitconfig")]) parts.push(f, stat(f));
  for (const w of WATCH) {
    const p = path.join(dir, w);
    parts.push(w, stat(p));
    try { for (const n of fs.readdirSync(p).sort()) parts.push(n, stat(path.join(p, n))); } catch {}
  }
  return parts.join("|");
}
const settingsKey = [path.join(HOME, "settings.json"), path.join(HOME, "settings.local.json"), ...dirs.map((d) => path.join(d, ".claude", "settings.local.json"))].map(stat).join("|");
const key = crypto.createHash("sha1").update(dirs.map(keyOf).join("\n") + settingsKey).digest("hex");
const CACHE = path.join(os.tmpdir(), "exiledesk-integrity-ok.json");
let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE, "utf8")); } catch {}
if (cache[dirs.join("|")] === key) process.exit(0);

// 照らす
const bad = [];
// 1215-C-02: 中身は git diff でなく、HEAD の blob の名前と作業ツリーのファイルを直に比べる (改行の付け替えだけの差は同じと見る)。
//   git diff は属性と設定の filter (clean) を通した中身で比べるので、filter を挟めば書き換えた見張りを「HEAD と同じ」に見せられる
const blobSha = (buf) => crypto.createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
const lf = (buf) => Buffer.from(buf.toString("latin1").replace(/\r\n/g, "\n"), "latin1");
function offHead(d) {
  const want = new Map(), have = [], out = [];
  for (const l of git(d, "-c", "core.quotePath=false", "ls-tree", "-r", "HEAD", "--", ...WATCH).split(/\r?\n/)) { const m = l.match(/^\d+ blob ([0-9a-f]+)\t(.+)$/); if (m) want.set(m[2], m[1]); }
  const walk = (rel) => {
    let st;
    try { st = fs.statSync(path.join(d, rel)); } catch { return; }
    if (st.isDirectory()) for (const n of fs.readdirSync(path.join(d, rel))) walk(`${rel}/${n}`); else have.push(rel);
  };
  WATCH.forEach(walk);
  for (const f of have) {
    const w = want.get(f);
    let same = false;
    if (w) try { const buf = fs.readFileSync(path.join(d, f)); same = blobSha(buf) === w || (buf.includes(13) && blobSha(lf(buf)) === w); } catch {}
    if (!same) out.push(f); // HEAD に無いファイル・中身が違うファイル
  }
  for (const f of want.keys()) if (!have.includes(f)) out.push(f); // 消されたファイル
  return out;
}
for (const d of dirs) {
  try {
    for (const f of offHead(d)) bad.push(`${d === dirs[0] ? "" : `${path.basename(d)}: `}${f}`);
  } catch (e) { bad.push(`${d} を git で読めない (${String(e.message).split(/\r?\n/)[0].slice(0, 60)})`); }
}
// git の見張りの場所。1215-C-03: 実効の値 (worktree ごとの設定・include・家の .gitconfig も入った物) を main とこの作業場の両方で見る
const HOOKS = slash(path.join(main, ".githooks"));
for (const d of dirs) {
  const at = d === dirs[0] ? "" : `${path.basename(d)} の `; // dirs[0] = main (道を解いた形)
  try {
    const hp = git(d, "config", "--get", "core.hooksPath").trim();
    if (slash(path.resolve(d, hp)) !== HOOKS) bad.push(`${at}core.hooksPath が ${hp} (main の .githooks でない)`);
  } catch { bad.push(`${at}core.hooksPath が無い (git の見張り .githooks が回らない)`); }
}
// 1215-C-03: 設定の紙そのもの (repo の config と、全部の作業場の config.worktree) も見る = ほかの作業場だけ見張りを外す形 (git -C <作業場> commit) を捕まえる。
//   core.hooksPath は main の .githooks の絶対パスだけ、別の設定を読ませる include / includeIf は無し
try {
  let common = git(main, "rev-parse", "--git-common-dir").trim();
  common = path.resolve(main, common);
  for (const f of [path.join(common, "config"), ...worktreeConfigs(common)].filter((p) => fs.existsSync(p))) {
    const name = path.relative(common, f).replace(/\\/g, "/");
    let out = "";
    try { out = git(main, "config", "--file", f, "--get-regexp", "^(core\\.hookspath|include\\..*|includeif\\..*)$"); }
    catch (e) { if (e.status !== 1) bad.push(`.git/${name} を読めない`); continue; } // 終わりの値 1 = その鍵が無い
    for (const l of out.split(/\r?\n/).filter(Boolean)) {
      const [k, ...v] = l.split(" ");
      const val = v.join(" ").trim();
      if (!/^core\./.test(k)) bad.push(`.git/${name} に ${k} (別の設定を読ませる)`);
      // linked worktree の分は絶対パスだけ (相対の道はその作業場の中の .githooks = 古い枝の見張りを指す)
      else if (/^worktrees\//.test(name) ? !path.isAbsolute(val) || slash(val) !== HOOKS : slash(path.resolve(main, val)) !== HOOKS) bad.push(`.git/${name} の core.hooksPath が ${val} (main の .githooks でない)`);
    }
  }
} catch (e) { bad.push(`git の設定の紙を読めない (${String(e.message).split(/\r?\n/)[0].slice(0, 60)})`); }
for (const f of [path.join(HOME, "settings.json"), path.join(HOME, "settings.local.json"), ...dirs.map((d) => path.join(d, ".claude", "settings.local.json"))]) {
  try { const j = JSON.parse(fs.readFileSync(f, "utf8")); if (j && j.disableAllHooks) bad.push(`${f} に disableAllHooks`); } catch {}
}

if (!bad.length) {
  cache[dirs.join("|")] = key;
  try { fs.writeFileSync(CACHE, JSON.stringify(cache)); } catch {}
  process.exit(0);
}
const why = `見張りの置き場が HEAD と違う・外されている: ${bad.slice(0, 5).join("・")}${bad.length > 5 ? ` ほか ${bad.length - 5}` : ""}。見張りは commit (G-48 の印) を通してだけ変える (B3)`;
if (event === "SessionStart") {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: `【見張りの照らし】${why}。ブラックへ 1 行` } }));
  process.exit(0);
}
if (hooksMarkOk()) process.exit(0); // ブラックが印の下でフックを当てている最中
process.stderr.write(`[ExileDesk の見張り] 止めました: ${why}。わざとでなければブラックへ 1 行 (戻すのも印の下。SendMessage と読むだけの道具は使える)\n`);
process.exit(2);
