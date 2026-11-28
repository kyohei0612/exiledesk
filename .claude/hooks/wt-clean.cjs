// G-62 片付けたセッションの作業場の写し (.claude/worktrees/<名前>/) を消す。
// アプリはアーカイブで写しを消さず「使い回し (WorktreePool)」に回すので、10 月から 100 個溜まって 1440 の見張りを固まらせた (11-29)。
// いつ: ① PostToolUse の archive_session (同じ番に片付けて 1 行知らせる) ② UserPromptSubmit (サイドバーからの片付けを拾う。1 時間に 1 回、裏で回して次の番に知らせる)。
// どれを: git に登録された .claude/worktrees/ の写しのうち、使うセッション (記録の worktreePath・cwd・足した置き場) が全部片付け済みで、
//   アプリの貸し出し (git-worktrees.json の leasedBy) が空か片付け済みのセッションの物。
// 消してよいのは: git で追う物の書き換え 0・中で動くプロセス 0・未追跡は作業の残り (progress/・*.out・*.log など) だけ。
// 消し方: 写しの外を指すリンク (junction) を cmd /c rmdir で外す → 本体の node_modules/.bin が減っていないのを見る → 残りを消す → git worktree remove (--force なし)。枝は消さない。
// 消せない時は消さずに 1 行知らせる (止めない)。同じ写しの同じ理由は 1 回だけ。オーナー 11-29「いいねそれ　フックで」
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawn } = require("child_process");

const APPDATA = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
const SESS_DIR = path.join(APPDATA, "Claude", "claude-code-sessions");
const STORE = path.join(APPDATA, "Claude", "git-worktrees.json");
const NOTE_DIR = path.join(os.tmpdir(), "exiledesk-notices");
const STATE = path.join(NOTE_DIR, "wt-clean.json");
const LOG = path.join(NOTE_DIR, "wt-clean.log");
const BG_EVERY_MS = 60 * 60 * 1000;
// 作業の残りとして消してよい未追跡 (それ以外が 1 つでもあれば消さない)
const LEFTOVER = [/^progress\//, /\.(out|log|bak|tmp)$/i, /^&1$/, /^\.coverage$/];

const norm = (p) => path.resolve(String(p || "")).replace(/[\\/]+$/, "").toLowerCase();
const under = (p, root) => { const a = norm(p), b = norm(root); return a === b || a.startsWith(b + path.sep); };
const git = (dir, args, timeout = 30000) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", windowsHide: true, timeout, stdio: ["ignore", "pipe", "pipe"] });
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const log = (line) => { try { fs.mkdirSync(NOTE_DIR, { recursive: true }); fs.appendFileSync(LOG, `${new Date().toISOString()} ${line}\n`); } catch {} };

// 本線の作業場 (git worktree list の頭)。フックの置き場から引く
function mainRepo() {
  const out = git(__dirname, ["worktree", "list", "--porcelain"], 8000);
  const blocks = out.split(/\r?\n\r?\n/).filter(Boolean).map((b) => ({
    path: (b.match(/^worktree (.+)$/m) || [])[1]?.trim(),
    locked: /^locked/m.test(b),
  }));
  return { main: blocks[0]?.path, list: blocks.slice(1) };
}

const binCount = (main) => { try { return fs.readdirSync(path.join(main, "node_modules", ".bin")).length; } catch { return -1; } };

// アプリのセッションの記録を全部読む (1600 本ほど、1 秒)
function loadSessions() {
  const rows = [];
  let top = [];
  try { top = fs.readdirSync(SESS_DIR); } catch { return rows; }
  for (const a of top) {
    let mids = [];
    try { mids = fs.readdirSync(path.join(SESS_DIR, a)); } catch { continue; }
    for (const b of mids) {
      const d = path.join(SESS_DIR, a, b);
      let files = [];
      try { files = fs.readdirSync(d); } catch { continue; }
      for (const f of files) {
        if (!/^local_.*\.json$/.test(f)) continue;
        const s = readJson(path.join(d, f), null);
        if (!s) continue;
        const dirs = [s.cwd, s.worktreePath];
        for (const u of Array.isArray(s.sessionPermissionUpdates) ? s.sessionPermissionUpdates : []) for (const x of u?.directories || []) dirs.push(x);
        for (const x of Array.isArray(s.additionalDirectories) ? s.additionalDirectories : []) dirs.push(typeof x === "string" ? x : x?.path);
        rows.push({ id: s.sessionId || f.replace(/\.json$/, ""), archived: s.isArchived === true || s.isArchived === "true", dirs: dirs.filter(Boolean) });
      }
    }
  }
  return rows;
}

// 写しの中を指していないリンク (junction・symlink) を探す。写しの根の 1 段と node_modules の 4 段まで
function outsideLinks(wt) {
  const found = [];
  const walk = (dir, depth) => {
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(dir, e.name);
      let st;
      try { st = fs.lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) {
        let t = "";
        try { t = path.resolve(dir, fs.readlinkSync(p)); } catch {}
        if (!t || !under(t, wt)) found.push(p);
      } else if (st.isDirectory() && depth > 0 && e.name !== ".git") walk(p, depth - 1);
    }
  };
  // 根の 1 段 (node_modules そのものがリンクの時もここで拾う)
  try {
    for (const e of fs.readdirSync(wt, { withFileTypes: true })) {
      const p = path.join(wt, e.name);
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) { let t = ""; try { t = path.resolve(wt, fs.readlinkSync(p)); } catch {} if (!t || !under(t, wt)) found.push(p); }
    }
  } catch {}
  const nm = path.join(wt, "node_modules");
  try { if (fs.lstatSync(nm).isDirectory() && !fs.lstatSync(nm).isSymbolicLink()) walk(nm, 4); } catch {}
  return found;
}

// 中で動くプロセス (コマンドの行に写しの場所が入る物)
function busyPaths() {
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command",
      "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'worktrees' } | ForEach-Object { \"$($_.ProcessId)`t$($_.CommandLine)\" }"],
      { encoding: "utf8", windowsHide: true, timeout: 20000, stdio: ["ignore", "pipe", "ignore"] });
    return out.split(/\r?\n/).filter(Boolean).map((l) => { const i = l.indexOf("\t"); return { pid: Number(l.slice(0, i)), cmd: l.slice(i + 1).replace(/\//g, "\\").toLowerCase() }; })
      .filter((r) => r.pid !== process.pid && r.pid !== process.ppid);
  } catch { return null; }
}

// 1 つの写しを消す。消したら null、消せない時は理由
function removeOne(main, wt, bin0, dry = false) {
  // git で追う物の書き換え 0、未追跡は作業の残りだけ
  let st;
  try { st = git(wt, ["status", "--porcelain", "-uall", "-z"]); } catch (e) { return `git status が通らない (${String(e.message).split(/\r?\n/)[0].slice(0, 80)})`; }
  const ents = st.split("\0").filter(Boolean);
  const tracked = ents.filter((l) => !l.startsWith("?? "));
  if (tracked.length) return `書きかけ ${tracked.length} 件 (git で追う物の書き換え)`;
  const untracked = ents.map((l) => l.slice(3));
  const odd = untracked.filter((f) => !LEFTOVER.some((re) => re.test(f)));
  if (odd.length) return `作業の残りでない未追跡 ${odd.length} 件 (${odd.slice(0, 2).join("、")})`;
  if (dry) return `?消せる (外を指すリンク ${outsideLinks(wt).length}・作業の残り ${untracked.length})`;
  // 写しの外を指すリンクだけ外す
  for (const l of outsideLinks(wt)) {
    try { execFileSync("cmd", ["/c", "rmdir", l], { windowsHide: true, timeout: 10000, stdio: "ignore" }); } catch {}
    try { fs.lstatSync(l); return `外を指すリンクが外れない (${path.relative(wt, l)})`; } catch {}
  }
  if (outsideLinks(wt).length) return "外を指すリンクが残っている";
  const bin1 = binCount(main);
  if (bin0 >= 0 && bin1 < bin0) return `!本体の node_modules/.bin が ${bin0} → ${bin1} に減った`;
  // 作業の残りを消す (ファイルだけ。リンクは上で外し済み)
  for (const f of untracked) {
    const p = path.join(wt, f);
    try { const s = fs.lstatSync(p); if (s.isFile()) fs.unlinkSync(p); } catch {}
  }
  return finish(main, wt, bin0);
}

// 写しの中のリンクを全部外す (外した後はたどる先が無いので、消す時に外へ届かない)。外せない物の数を返す
function dropAllLinks(wt) {
  let left = 0;
  const walk = (dir) => {
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(dir, e.name);
      let st;
      try { st = fs.lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) {
        try { execFileSync("cmd", ["/c", "rmdir", p], { windowsHide: true, timeout: 10000, stdio: "ignore" }); } catch {}
        try { fs.lstatSync(p); try { fs.unlinkSync(p); } catch { left++; } } catch {}
      } else if (st.isDirectory()) walk(p);
    }
  };
  walk(wt);
  return left;
}

// リンクを外してから git worktree remove。git が途中で残した分 (長いパスなど) は登録が外れていれば消して prune
function finish(main, wt, bin0) {
  if (dropAllLinks(wt)) return "中のリンクが外れない";
  const bin1 = binCount(main);
  if (bin0 >= 0 && bin1 < bin0) return `!本体の node_modules/.bin が ${bin0} → ${bin1} に減った`;
  let gitErr = "";
  try { git(main, ["worktree", "remove", wt], 180000); } catch (e) { gitErr = String(e.stderr || e.message).split(/\r?\n/).filter(Boolean)[0]?.slice(0, 100) || "?"; }
  const listed = () => { try { return git(main, ["worktree", "list", "--porcelain"]).split(/\r?\n/).some((l) => l.startsWith("worktree ") && norm(l.slice(9)) === norm(wt)); } catch { return true; } };
  if (fs.existsSync(wt) && (!fs.existsSync(path.join(wt, ".git")) || !listed())) {
    try { fs.rmSync(wt, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { gitErr = gitErr || e.code || "rm"; }
    try { git(main, ["worktree", "prune"]); } catch {}
  }
  const bin2 = binCount(main);
  if (bin0 >= 0 && bin2 < bin0) return `!消した後に本体の node_modules/.bin が ${bin0} → ${bin2} に減った`;
  if (fs.existsSync(wt)) return `置き場が消えきらない (${gitErr || "中で使われている物がある"})`;
  if (listed()) return `git の登録が残った (${gitErr})`;
  return null;
}

// 片付け済みの写しを洗い出して消す。{ removed: [名前], failed: [[名前, 理由]] }
function sweep({ dry = false, only = null } = {}) {
  const res = { removed: [], failed: [] };
  const { main, list } = mainRepo();
  if (!main) return res;
  const root = path.join(main, ".claude", "worktrees");
  const wts = list.filter((w) => w.path && under(w.path, root) && norm(w.path) !== norm(root));
  // git の登録が外れて置き場だけ残った物 (.git の無いフォルダー。前の消し方の途中の残り)
  try {
    for (const e of fs.readdirSync(root, { withFileTypes: true })) {
      const p = path.join(root, e.name);
      if (e.isDirectory() && !fs.existsSync(path.join(p, ".git")) && !wts.some((w) => norm(w.path) === norm(p))) wts.push({ path: p, locked: false, leftover: true });
    }
  } catch {}
  if (!wts.length) return res;
  const sessions = loadSessions();
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const busy = busyPaths();
  const bin0 = binCount(main);
  for (const w of wts) {
    const wt = path.resolve(w.path);
    const name = path.basename(wt);
    if (only && name !== only) continue;
    const users = sessions.filter((s) => s.dirs.some((d) => under(d, wt)));
    if (users.some((s) => !s.archived)) continue; // 片付けていないセッションが使う
    const ent = Object.values(readJson(STORE, {}).worktrees || {}).find((e) => e && norm(e.path) === norm(wt));
    const lease = ent?.leasedBy || null;
    if (lease && !byId.get(lease)?.archived) continue; // 貸し出し先が生きている・分からない
    if (!users.length && !ent) continue; // アプリの写しでない (手で作った物は触らない)
    if (w.locked) { res.failed.push([name, "git で鍵 (locked) が掛かっている"]); continue; }
    if (busy === null) { res.failed.push([name, "プロセスの一覧が取れない"]); continue; }
    const p1 = norm(wt);
    if (busy.some((b) => b.cmd.includes(p1))) { res.failed.push([name, "中で動くプロセスがある"]); continue; }
    // 消す直前にもう一度、貸し出しを見る (使い回しで今貸されたかもしれない)
    const ent2 = Object.values(readJson(STORE, {}).worktrees || {}).find((e) => e && norm(e.path) === norm(wt));
    if (ent2?.leasedBy && ent2.leasedBy !== lease) continue;
    const why = w.leftover ? (dry ? "?消せる (登録の外れた残り)" : finish(main, wt, bin0)) : removeOne(main, wt, bin0, dry);
    if (why === null) res.removed.push(name);
    else {
      res.failed.push([name, why]);
      if (why.startsWith("!")) break; // 本体が減ったらそこで止める
    }
  }
  return res;
}

// 知らせる文。同じ写しの同じ理由は 1 回だけ (覚えは一時置き場)
function message(res) {
  const state = readJson(STATE, { told: {} });
  const fresh = res.failed.filter(([n, w]) => w.startsWith("!") || state.told[n] !== w);
  for (const [n, w] of res.failed) state.told[n] = w;
  for (const n of res.removed) delete state.told[n];
  try { fs.mkdirSync(NOTE_DIR, { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(state)); } catch {}
  log(`消した ${res.removed.join(",") || "0"} / 消せない ${res.failed.map(([n, w]) => `${n}=${w}`).join(" | ") || "0"}`);
  const parts = [];
  if (res.removed.length) parts.push(`片付け済みの写し ${res.removed.length} 個を消した (${res.removed.join("、")}、枝は残す)`);
  for (const [n, w] of fresh) {
    if (w.startsWith("!")) parts.push(`写し ${n} を消す途中で${w.slice(1)}。止めた。本体で pnpm install --frozen-lockfile --prefer-offline を回す`);
    else parts.push(`写し ${n} は消さなかった: ${w}`);
  }
  return parts.length ? `【写しの片付け】${parts.join("。")} (G-62)` : "";
}

const say = (event, msg) => { if (msg) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: msg } })); };

if (process.argv.includes("--dry") || process.argv.includes("--only")) {
  // 手で回す口: --dry は消さずに洗い出すだけ、--only <名前> はその写しだけ消す
  const i = process.argv.indexOf("--only");
  const res = sweep({ dry: process.argv.includes("--dry"), only: i > 0 ? process.argv[i + 1] : null });
  console.log(JSON.stringify(res, null, 1));
} else if (process.argv.includes("--bg")) {
  // 裏の回し: 結果を一時置き場に置き、次の UserPromptSubmit で知らせる
  try { const msg = message(sweep()); if (msg) fs.writeFileSync(path.join(NOTE_DIR, "wt-clean-pending.txt"), msg); } catch (e) { log(`エラー ${e.message}`); }
} else {
  let raw = "";
  process.stdin.on("data", (d) => { raw += d; });
  process.stdin.on("end", () => {
    let input = {};
    try { input = JSON.parse(raw || "{}"); } catch {}
    const event = input.hook_event_name || "";
    try {
      if (event === "PostToolUse" && /archive_session$/.test(String(input.tool_name || ""))) {
        const st = readJson(STATE, { told: {} });
        st.lastRun = Date.now();
        try { fs.mkdirSync(NOTE_DIR, { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(st)); } catch {}
        return say("PostToolUse", message(sweep()));
      }
      if (event === "UserPromptSubmit") {
        const pend = path.join(NOTE_DIR, "wt-clean-pending.txt");
        let msg = "";
        try { msg = fs.readFileSync(pend, "utf8"); fs.unlinkSync(pend); } catch {}
        const st = readJson(STATE, { told: {} });
        if (!st.lastRun || Date.now() - st.lastRun > BG_EVERY_MS) {
          st.lastRun = Date.now();
          try { fs.mkdirSync(NOTE_DIR, { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(st)); } catch {}
          const child = spawn(process.execPath, [__filename, "--bg"], { detached: true, stdio: "ignore", windowsHide: true });
          child.unref();
        }
        return say("UserPromptSubmit", msg);
      }
    } catch (e) { log(`エラー ${e.message}`); }
  });
}
