// tree-checks-guard.cjs — G-66 (オーナー 12-07 夜「おｋ」): 木のコードを触った部長・係は、木の確かめ (scripts/tree-checks.mjs =
// レシピ回し R-06b・R-06c・R-06d と枝の突き合わせ S-210) を通してから「済」をブラックへ送る。
// 登録: .claude/settings.json の PreToolUse (matcher "SendMessage|mcp__ccd_session_mgmt__send_message|Bash|PowerShell"。Bash は G-67 の commit の時だけ) → run.cjs tree-checks-guard
// 部品として: scripts/tree-checks.mjs が treeDirFiles・fingerprint・STAMP を使う (指紋の作り方はここ 1 つ)
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const TREE_DIRS = ["src/views/simulator/tree", "src/services/simulator"];
const STAMP = "data-cache/tree-checks-ok.json";
const TREE_RE = /\/src\/(views\/simulator\/tree|services\/simulator)\//;

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, timeout: 8000, stdio: ["ignore", "pipe", "ignore"] });

function treeDirFiles(root) {
  return git(root, "ls-files", "-co", "--exclude-standard", "--", ...TREE_DIRS).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}
/** 指紋 = ファイルの道と中身の sha256 (commit しても変わらない。HEAD は印に控えとして書くだけ) */
function fingerprint(root, files) {
  const h = crypto.createHash("sha256");
  for (const f of [...new Set(files)].sort()) {
    h.update(f + "\0");
    try { h.update(fs.readFileSync(path.join(root, f))); } catch { h.update("<無い>"); }
    h.update("\0");
  }
  return h.digest("hex");
}
function readStamp(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, STAMP), "utf8")); } catch { return null; }
}

function titleOf({ cli = "", local = "" }) {
  try {
    const seen = JSON.parse(fs.readFileSync(path.join(os.tmpdir(), "exiledesk-session-titles.json"), "utf8"));
    if (cli && seen[cli]) return seen[cli];
  } catch {}
  const walk = (d, depth) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return ""; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 2) { const t = walk(p, depth + 1); if (t !== "") return t; }
      else if (e.isFile() && e.name.startsWith("local_") && e.name.endsWith(".json")) {
        if (local && !e.name.startsWith(local)) continue;
        let text = "";
        try { text = fs.readFileSync(p, "utf8"); } catch { continue; }
        if (!text.includes(cli || local)) continue;
        try { const j = JSON.parse(text); if ((cli && j.cliSessionId === cli) || (local && j.sessionId === local)) return String(j.title || ""); } catch {}
      }
    }
    return "";
  };
  return walk(path.join(process.env.APPDATA || "", "Claude", "claude-code-sessions"), 0);
}

/** G-67 木の全写しを増やさない: git commit の時に scripts/full-copy-guard.mjs を回す (文は commit のコマンドの丸ごと = 「全写しの訳: …」を見る) */
function fullCopyWhy(cmd, input) {
  if (!/\bgit\b(?:\s+-C\s+\S+)?\s+commit\b/.test(cmd)) return "";
  let root = "";
  try { root = git(String(input.cwd || process.cwd()), "rev-parse", "--show-toplevel").trim(); } catch { return ""; }
  const at = /\bgit\s+-C\s+("([^"]+)"|(\S+))\s+commit\b/.exec(cmd);
  if (at) { try { root = git(at[2] || at[3], "rev-parse", "--show-toplevel").trim(); } catch {} }
  const script = path.join(root, "scripts/full-copy-guard.mjs");
  if (!fs.existsSync(script)) return "";
  try {
    execFileSync(process.execPath, [script, cmd], { cwd: root, encoding: "utf8", windowsHide: true, timeout: 20000, stdio: ["ignore", "pipe", "ignore"] });
    return "";
  } catch (e) {
    if (e.status !== 1) return "";
    return String(e.stdout || "").split(/\r?\n/)[0] + " (G-67)";
  }
}

function why(tool, ti, input, deps = {}) {
  // G-67 (全写し) は 12-10 B2 から git の commit-msg (scripts/commit-index.cjs) が index で見る。Bash の commit の字では見ない
  if (tool === "Bash" || tool === "PowerShell") return "";
  const send = tool === "SendMessage" ? { to: String(ti.to || ""), msg: String(ti.message || "") }
    : tool === "mcp__ccd_session_mgmt__send_message" ? { to: String(ti.session_id || ""), msg: String(ti.message || "") } : null;
  if (!send || !/済/.test(send.msg)) return "";
  let log = "";
  try { log = fs.readFileSync(String(input.transcript_path || ""), "utf8").replace(/\\+/g, "/"); } catch { return ""; }
  const touched = [...log.matchAll(/"name":"(?:Edit|Write|MultiEdit)","input":\{"file_path":"([^"]+)"/g)].map((m) => m[1]);
  const root = deps.root || (() => { try { return git(String(input.cwd || process.cwd()), "rev-parse", "--show-toplevel").trim(); } catch { return ""; } })();
  if (!root) return "";
  const stamp = readStamp(root);
  const extra = new Set(Array.isArray(stamp?.files) ? stamp.files : []);
  const rel = (f) => f.replace(/^.*?\/(?=(src|scripts)\/)/, "");
  if (!touched.some((f) => TREE_RE.test(f) || extra.has(rel(f)))) return "";
  const own = deps.title ? deps.title(String(input.session_id || "")) : titleOf({ cli: String(input.session_id || "") });
  if (!own || /^ブラック|最終チェック長/.test(own)) return "";
  const to = send.to.replace(/\s*\[[^\]]*\]$/, "");
  const toTitle = /ブラック/.test(to) || to === "parent" ? "ブラック" : /^local_/.test(to) ? (deps.title ? deps.title(to) : titleOf({ local: to })) : to;
  if (!/^ブラック/.test(toTitle)) return "";
  const now = fingerprint(root, [...treeDirFiles(root), ...extra]);
  if (stamp && stamp.hash === now) return "";
  const how = "`node scripts/tree-checks.mjs` (レシピ回し R-06b・R-06c・R-06d と枝の突き合わせ S-210。変えた手だけなら KEY=<鍵> を前に) を最後まで通してから送る (G-66・R-09 ①)";
  return stamp
    ? `木のコードを触ったので、${how}。印 ${STAMP} (${String(stamp.at || "").slice(0, 16)}・${String(stamp.head || "").slice(0, 9)}) の後に木のコードが変わっている`
    : `木のコードを触ったので、${how}。この作業場に印 ${STAMP} が無い`;
}

module.exports = { TREE_DIRS, STAMP, treeDirFiles, fingerprint, readStamp, why, fullCopyWhy };

if (require.main && /run\.cjs$/.test(require.main.filename) && process.argv[2] === "tree-checks-guard") {
  let raw = "";
  process.stdin.on("data", (c) => (raw += c));
  process.stdin.on("end", () => {
    let input;
    try { input = JSON.parse(raw); } catch { process.exit(0); }
    let w = "";
    try { w = why(String(input.tool_name || ""), input.tool_input || {}, input); } catch { w = ""; }
    if (w) { process.stderr.write(`[ExileDesk の見張り] 止めました: ${w}\n`); process.exit(2); }
    process.exit(0);
  });
}
