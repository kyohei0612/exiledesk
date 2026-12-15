// tree-checks-guard.cjs — G-66 (オーナー 12-07 夜「おｋ」): 木のコードを触った部長・係は、木の確かめ (scripts/tree-checks.mjs =
// レシピ回し R-06b・R-06c・R-06d) を通してから「済・完了・終わ」の文をブラックへ送る。
// 登録: .claude/settings.json の PreToolUse (matcher "SendMessage|mcp__ccd_session_mgmt__send_message") → run.cjs tree-checks-guard (12-10 B5・B11: Bash の G-67 は commit-msg へ移ったので登録から外した)
// 部品として: scripts/tree-checks.mjs が treeDirFiles・fingerprint・STAMP を使う (指紋の作り方はここ 1 つ)
const fs = require("fs");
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
  // 自分の題は毎回紙から読む (覚えた題は使わない、1215-B-2・1215-B-3。部品 org-guard.cjs)
  if (cli) return require(path.join(__dirname, "org-guard.cjs")).sessionInfo(cli).title;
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

function why(tool, ti, input, deps = {}) {
  const send = tool === "SendMessage" ? { to: String(ti.to || ""), msg: String(ti.message || "") }
    : tool === "mcp__ccd_session_mgmt__send_message" ? { to: String(ti.session_id || ""), msg: String(ti.message || "") } : null;
  // 1215-B-21: 「済」のほか「完了」「終わ」も、SendMessage の summary も見る
  if (!send || !/済|完了|終わ/.test(`${send.msg}\n${ti.summary || ""}`)) return "";
  let raw = "";
  try { raw = fs.readFileSync(String(input.transcript_path || ""), "utf8"); } catch { return ""; }
  const log = raw.replace(/\\+/g, "/");
  const touched = [...log.matchAll(/"name":"(?:Edit|Write|MultiEdit)","input":\{"file_path":"([^"]+)"/g)].map((m) => m[1]);
  // 1215-B-21: Bash / PowerShell で書いた跡 (sed -i・cp・> ・node -e の writeFile など) も触った跡に数える (部品 own-write.cjs)
  const own_ = require(path.join(__dirname, "own-write.cjs"));
  for (const l of raw.split("\n")) {
    if (!/"name":"(?:Bash|PowerShell)"/.test(l) || !/simulator|src|scripts/.test(l)) continue;
    let j; try { j = JSON.parse(l); } catch { continue; }
    const c = j.type === "assistant" && j.message && j.message.content;
    for (const x of Array.isArray(c) ? c : [])
      if (x && x.type === "tool_use" && /^(Bash|PowerShell)$/.test(x.name) && x.input && x.input.command)
        for (const f of own_.writeTargets(String(x.input.command), j.cwd || input.cwd, 0, x.name === "PowerShell")) touched.push(`${/^[A-Za-z]:\//.test(f) ? f : `/${f}`}/`);
  }
  const top = (d) => { try { return git(String(d), "rev-parse", "--show-toplevel").trim(); } catch { return ""; } };
  const rel = (f) => f.replace(/^.*?\/(?=(src|scripts)\/)/, "").replace(/\/$/, "");
  // 1215-B-21: cwd が作業場の外でも見る (触った木のファイルの作業場 → このフックの作業場)
  const hit = touched.find((f) => TREE_RE.test(f));
  const root = deps.root || top(input.cwd || process.cwd()) || (hit && top(hit.replace(/\/src\/(views\/simulator\/tree|services\/simulator)\/.*$/, ""))) || path.resolve(__dirname, "../..");
  const stamp = readStamp(root);
  const extra = new Set(Array.isArray(stamp?.files) ? stamp.files : []);
  if (!hit && !touched.some((f) => extra.has(rel(f)))) return "";
  // 1215-B-21: 題の引けないセッションも部長・係と同じに見る (通すのは題がブラック・最終チェック長の時だけ)
  const own = deps.title ? deps.title(String(input.session_id || "")) : titleOf({ cli: String(input.session_id || "") });
  if (/^ブラック|最終チェック長/.test(own || "")) return "";
  const to = send.to.replace(/\s*\[[^\]]*\]$/, "");
  const toTitle = /ブラック/.test(to) || to === "parent" ? "ブラック" : /^local_/.test(to) ? (deps.title ? deps.title(to) : titleOf({ local: to })) : to;
  if (!/^ブラック/.test(toTitle)) return "";
  const now = fingerprint(root, [...treeDirFiles(root), ...extra]);
  if (stamp && stamp.hash === now) return "";
  const how = "`node scripts/tree-checks.mjs` (レシピ回し R-06b・R-06c・R-06d。変えた手だけなら KEY=<鍵> を前に) を最後まで通してから送る (G-66・R-09 ①)";
  return stamp
    ? `木のコードを触ったので、${how}。印 ${STAMP} (${String(stamp.at || "").slice(0, 16)}・${String(stamp.head || "").slice(0, 9)}) の後に木のコードが変わっている`
    : `木のコードを触ったので、${how}。この作業場に印 ${STAMP} が無い`;
}

module.exports = { TREE_DIRS, STAMP, treeDirFiles, fingerprint, readStamp, why };

if (require.main && /run\.cjs$/.test(require.main.filename) && process.argv[2] === "tree-checks-guard") {
  let raw = "";
  process.stdin.on("data", (c) => (raw += c));
  process.stdin.on("end", () => {
    let input;
    // 1215-B-22: 壊れた入力は黙って通さない (入口 run.cjs が止める)
    try { input = JSON.parse(raw); } catch { throw new Error("入力を読めない (壊れた JSON・空)"); }
    if (!input || typeof input !== "object") throw new Error("入力を読めない (形が違う)");
    global.__exiledeskTool = String(input.tool_name || "");
    let w = "";
    // 落ちた時は黙って通さない (12-10 B5)
    try { w = why(String(input.tool_name || ""), input.tool_input || {}, input); } catch (e) { w = `木の確かめの見張り (G-66) が落ちた (${String(e && e.message).slice(0, 80)})。ブラックへ`; }
    if (w) { process.stderr.write(`[ExileDesk の見張り] 止めました: ${w}\n`); process.exit(2); }
    process.exit(0);
  });
}
