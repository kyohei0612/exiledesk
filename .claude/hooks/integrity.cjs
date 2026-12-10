// integrity.cjs — 見張りの置き場の照らし (12-10 監査の直し B3、監査部長 2 代目。オーナー 12-10「できるだけ少数精鋭がいい」)。
// 登録は settings.json の SessionStart と PreToolUse (Bash・PowerShell・Edit・Write・MultiEdit)。作業ツリーのこのファイルではなく、
//   `git show HEAD:.claude/hooks/integrity.cjs` を node -e で回す = 作業ツリーを書き換えてもこの照らしは変わらない (変えるには commit = 見張りと G-48 の印を通る)。
// 見る物: 今動いている見張り (main の作業場と、このセッションの作業場の .claude/hooks・.claude/settings.json・.githooks・commit / push の見張りの台本) が HEAD と同じか、
//   git の見張りの場所 core.hooksPath が main の .githooks か、登録を丸ごと切る disableAllHooks が家・手元の settings に無いか。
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
function keyOf(dir) {
  let gd = path.join(dir, ".git");
  try { const t = fs.readFileSync(gd, "utf8"); const m = t.match(/^gitdir:\s*(.+)$/m); if (m) gd = path.resolve(dir, m[1].trim()); } catch {}
  let common = gd;
  try { common = path.resolve(gd, fs.readFileSync(path.join(gd, "commondir"), "utf8").trim()); } catch {}
  const parts = [gd, stat(path.join(gd, "HEAD")), stat(path.join(gd, "index")), stat(path.join(common, "config")), stat(path.join(common, "packed-refs")), stat(path.join(common, "refs", "heads", "main"))];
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
for (const d of dirs) {
  try {
    const diff = git(d, "diff", "HEAD", "--numstat", "--", ...WATCH).split(/\r?\n/).filter((l) => l && !/^0\t0\t/.test(l)).map((l) => l.split("\t")[2]);
    const extra = git(d, "ls-files", "-o", "--", ...WATCH).split(/\r?\n/).filter(Boolean);
    for (const f of [...diff, ...extra]) bad.push(`${d === main ? "" : `${path.basename(d)}: `}${f}`);
  } catch (e) { bad.push(`${d} を git で読めない (${String(e.message).split(/\r?\n/)[0].slice(0, 60)})`); }
}
try {
  const hp = git(main, "config", "--get", "core.hooksPath").trim();
  if (slash(path.resolve(main, hp)) !== slash(path.join(main, ".githooks"))) bad.push(`core.hooksPath が ${hp} (main の .githooks でない)`);
} catch { bad.push("core.hooksPath が無い (git の見張り .githooks が回らない)"); }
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
