/**
 * 手元の散らかりの片付け (毎朝の日報から回す。線引きは docs/org/dev/notes/2026-12-10-tidy-list.md)。
 *
 *   node scripts/tidy-local.mjs               試し (消す物の数と大きさを出すだけ)
 *   node scripts/tidy-local.mjs --execute     消す (ゴミ箱は通さない)
 *   node scripts/tidy-local.mjs --list <紙>   消す物と残した写しの一覧を書く
 *
 * 見る所: 一番上の確かめの残り・progress/・docs/org/<部>/notes の git の外の絵と動画・作業場の写し。
 * 守る物: git に入っている物 / 2 時間以内に触った物 (そのフォルダーごと) / 今日と前の 2 日の物 /
 *   紙・メモ・板・共有ノートから指された物 / .md と控え (.patch・backup・deleted・old-worktrees) /
 *   ExileDesk-preview・ExileDesk-renewal・他のセッションが使う写し・鍵の掛かった写し /
 *   そこにしか無い中身や main に無い commit (枝の無い物) がある写し。
 * 写しを外しても枝は消さない。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..").replace(/\\/g, "/");
const EXECUTE = process.argv.includes("--execute");
const LIST = process.argv.includes("--list") ? process.argv[process.argv.indexOf("--list") + 1] : null;
const NOW = Date.now();
const FRESH = NOW - 2 * 3600e3;
const CUT = new Date(new Date().setHours(0, 0, 0, 0)).getTime() - 2 * 86400e3;
const KEEP_WT = /\/ExileDesk-(preview|renewal)$/i;
const LEFTOVER = /^progress\/|\.(out|log|bak|tmp)$|^&1$|^\.coverage$/i;
const MEDIA = /\.(png|jpe?g|gif|webp|webm|mp4)$/i;
const SELF = /tidy-(list|local|files)/i; // 一覧と台本の名前は「指し」に数えない

const git = (dir, args) => execFileSync("git", ["--no-optional-locks", "-C", dir, "-c", "core.quotepath=false", ...args],
  { encoding: "utf8", maxBuffer: 1 << 29, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
const gitz = (args) => git(ROOT, [...args, "-z"]).split("\0").filter(Boolean);
const ls = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const stat = (f) => { try { return fs.lstatSync(f); } catch { return null; } };
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const norm = (p) => path.resolve(p).replace(/\\/g, "/").replace(/\/$/, "").toLowerCase();
const inside = (p, root) => norm(p) === norm(root) || norm(p).startsWith(norm(root) + "/");

/** フォルダーの下のファイル (リンクはたどらない) */
function walk(dir, out = []) {
  for (const e of ls(dir)) {
    const f = `${dir}/${e.name}`;
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) walk(f, out);
    else out.push(f);
  }
  return out;
}

const tracked = new Set(gitz(["ls-files"]));
const untracked = gitz(["ls-files", "--others", "--exclude-standard"]);

// ---- 指し (紙・コード・メモ・板・共有ノート) ----
function corpus() {
  const files = new Set();
  for (const f of tracked) if (!/^(src\/data|public)\//.test(f)) files.add(`${ROOT}/${f}`);
  for (const f of untracked) if (f.startsWith("docs/") && f.endsWith(".md")) files.add(`${ROOT}/${f}`);
  const proj = `${os.homedir().replace(/\\/g, "/")}/.claude/projects/${ROOT.replace(/[:/]/g, "-")}`;
  for (const d of [`${proj}/memory`, `${proj}/memory-archive-1029`]) for (const f of walk(d)) files.add(f);
  const shared = `${(process.env.APPDATA ?? "").replace(/\\/g, "/")}/Claude/side-session-notes`;
  for (const e of ls(shared)) {
    for (const f of walk(`${shared}/${e.name}`)) if ((stat(f)?.mtimeMs ?? 0) >= CUT) files.add(f);
  }
  const texts = [];
  for (const f of files) {
    if (SELF.test(path.basename(f)) || !/\.(md|txt|json|mjs|cjs|js|ts|vue|py|sh|html|ps1|yml|toml)$/i.test(f)) continue;
    const s = stat(f);
    if (!s || s.size > 3e6) continue;
    try { texts.push(fs.readFileSync(f, "utf8").replace(/\\+/g, "/")); } catch { /* 読めない物は飛ばす */ }
  }
  return texts.join("\n");
}
const ALL = corpus();
const TOKENS = new Set(ALL.match(/[A-Za-z0-9_.-]+\.[A-Za-z0-9]{1,5}/g) ?? []);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 「progress/…」「owner-snaps/…」の指し方 (* {a,b} <x> も) */
const PATTERNS = (() => {
  const map = new Map();
  const addDir = (dir) => map.set(`${dir}/`, new RegExp(`^${esc(dir)}/`));
  for (const m of ALL.matchAll(/(?:progress|owner-snaps)\/[A-Za-z0-9_.\-*{},<>/$]+/g)) {
    let p = m[0].replace(/[.,/]+$/, "");
    if (p.startsWith("owner-snaps")) p = `progress/${p}`;
    if (p === "progress" || p === "progress/owner-snaps") continue;
    const last = p.split("/").pop().replace(/\.\w+$/, "");
    if (/^progress\/(owner-snaps\/)?[*<{$]/.test(p) && !/[A-Za-z0-9]{4}/.test(last)) continue;
    const re = p.split(/(\*|\{[^}]*\}|<[^>]*>|\$\{[^}]*\}?)/).map((x) => {
      if (x === "*" || x.startsWith("<") || x.startsWith("$")) return "[^/]*";
      if (x.startsWith("{")) return `(?:${x.slice(1, -1).split(",").map(esc).join("|")})`;
      return esc(x);
    }).join("");
    map.set(p, new RegExp(`^${re}${/[*<{$]/.test(p) ? "($|/|\\.)" : "($|/)"}`));
    // フォルダーの中の 1 枚を指していたら、そのフォルダーごと (「a.png・-b.png」の続き書きがある)
    const d = p.match(/^progress\/(?:owner-snaps\/[A-Za-z0-9_.-]+|(?!owner-snaps\/)[A-Za-z0-9_.-]+)(?=\/)/);
    if (d) addDir(d[0]);
  }
  const cont = /((?:progress|owner-snaps)\/[A-Za-z0-9_.\-/]+)\.(?:png|jpe?g)(?:\s*[・、→/]\s*-[A-Za-z0-9_-]+\.(?:png|jpe?g))+/g;
  for (const m of ALL.matchAll(cont)) {
    const stem = (m[1].startsWith("owner-snaps") ? "progress/" : "") + m[1];
    const head = stem.slice(0, stem.lastIndexOf("-"));
    map.set(`${head}-*`, new RegExp(`^${esc(head)}-`));
  }
  return [...map.values()];
})();

function pointed(rel, sameName) {
  if (PATTERNS.some((re) => re.test(rel))) return true;
  if (/^progress\/\./.test(rel)) return false; // 版の写し・作業の写しは名指しの道だけで数える
  const parts = rel.split("/");
  const b = parts.at(-1);
  const par = parts.at(-2);
  if (par && MEDIA.test(b) && par !== "progress" && par !== "notes" && ALL.includes(`${par}/${b}`)) return true;
  if ((sameName.get(b) ?? 0) === 1 && b.length >= 10 && TOKENS.has(b)) return true;
  return /[^\x00-\x7f]/.test(b) && ALL.includes(b);
}

// ---- ファイル ----
const progress = walk(`${ROOT}/progress`).map((f) => f.slice(ROOT.length + 1));
const notes = untracked.filter((f) => /^docs\/org\/[^/]+\/notes\//.test(f));
const sameName = new Map();
for (const f of [...progress, ...notes]) sameName.set(path.basename(f), (sameName.get(path.basename(f)) ?? 0) + 1);
/** 2 時間以内に触った物のあるフォルダー (回している最中) はごと残す */
const groupOf = (rel) => rel.match(/^progress\/(?:owner-snaps\/[^/]+|[^/]+)(?=\/)/)?.[0] ?? rel;
const busyGroups = new Set(progress.filter((f) => (stat(`${ROOT}/${f}`)?.mtimeMs ?? NOW) > FRESH).map(groupOf));

const doomed = []; // [道, 大きさ]
const consider = (rel, keep) => {
  const s = stat(`${ROOT}/${rel}`);
  if (!s || s.isSymbolicLink() || tracked.has(rel) || s.mtimeMs > FRESH || keep(s)) return;
  doomed.push([rel, s.size]);
};
for (const rel of progress) {
  consider(rel, (s) => s.mtimeMs >= CUT || busyGroups.has(groupOf(rel))
    || (rel.endsWith(".md") && !/^progress\/\./.test(rel))
    || /\.(patch|diff)$|backup|deleted|old-worktrees/i.test(rel)
    || pointed(rel, sameName));
}
for (const rel of notes) {
  const sub = rel.match(/\/notes\/(.+)\/[^/]+$/)?.[1];
  consider(rel, (s) => s.mtimeMs >= CUT || !(MEDIA.test(rel) || rel.endsWith(".html"))
    || (sub && ALL.includes(`${sub}/`)) || pointed(rel, sameName));
}
const brokenLinks = [];
for (const e of ls(ROOT)) {
  if (e.isSymbolicLink()) { if (!fs.existsSync(`${ROOT}/${e.name}`)) brokenLinks.push(e.name); continue; }
  if (e.isFile() && /^(ch\d+_[\d.]+\.png|&1|\.coverage|\.wand8-.*|tsconfig\.node\.tsbuildinfo)$/.test(e.name)) {
    consider(e.name, () => false);
  }
}

// ---- 作業場の写し ----
function sessions() {
  const dir = `${(process.env.APPDATA ?? "").replace(/\\/g, "/")}/Claude/claude-code-sessions`;
  return walk(dir).filter((f) => /\/local_[^/]*\.json$/.test(f)).map(readJson).filter(Boolean);
}
const SESSIONS = sessions();
const live = SESSIONS.filter((s) => !(s.isArchived === true || s.isArchived === "true"));
const leases = readJson(`${process.env.APPDATA}/Claude/git-worktrees.json`);

function processLines() {
  try {
    return execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command",
      `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne ${process.pid} } | ForEach-Object { $_.CommandLine }`],
      { encoding: "utf8", maxBuffer: 1 << 26, windowsHide: true, timeout: 30000 }).replace(/\\/g, "/").toLowerCase();
  } catch { return null; }
}
const PROCS = processLines();

function scan(dir) {
  const r = { size: 0, newest: 0, links: [] };
  const go = (d, inModules) => {
    for (const e of ls(d)) {
      const f = `${d}/${e.name}`;
      if (e.isSymbolicLink()) { r.links.push(f); continue; }
      const nm = inModules || e.name === "node_modules";
      if (e.isDirectory()) { go(f, nm); continue; }
      const s = stat(f);
      if (!s) continue;
      r.size += s.size;
      if (!nm && s.mtimeMs > r.newest) r.newest = s.mtimeMs;
    }
  };
  go(dir, false);
  return r;
}

let blobs = null; // main の履歴にある中身
function keepReason(w, info) {
  if (KEEP_WT.test(w.path)) return "残すと決めた写し";
  if (w.locked) return "鍵が掛かっている";
  if (info.newest > FRESH) return "2 時間以内に触った";
  if (live.some((s) => [s.cwd, s.worktreePath, ...(s.additionalDirectories ?? [])]
    .some((d) => typeof d === "string" && inside(d, w.path)))) return "使っているセッションがある";
  const lease = Object.values(leases?.worktrees ?? leases ?? {}).find((v) => v?.path && norm(v.path) === norm(w.path))?.leasedBy;
  if (lease && live.some((s) => s.sessionId === lease)) return "アプリが貸し出し中";
  const owner = w.path.match(/\/Temp\/claude\/[^/]+\/([0-9a-f-]{36})\/scratchpad\//i)?.[1];
  if (owner && live.some((s) => s.cliSessionId === owner && new Date(s.lastActivityAt ?? NOW).getTime() > CUT)) {
    return "持ち主のセッションが最近動いた";
  }
  if (PROCS === null) return "動いているプロセスを調べられない";
  if (PROCS.includes(`${norm(w.path)}/`)) return "中でプロセスが動いている";
  if (/\/Temp\/exiledesk-bypass-\d+\/wt$/i.test(w.path)) return null; // 抜け道の試しの使い捨て
  if (!w.branch && git(ROOT, ["cherry", "main", w.head]).includes("+")) return "枝の無い commit が main に無い";
  blobs ??= new Set(git(ROOT, ["rev-list", "--objects", "main"]).split("\n").map((l) => l.slice(0, 40)));
  const only = [];
  for (const l of git(w.path, ["status", "--porcelain", "-uall", "-z"]).split("\0").filter(Boolean)) {
    const f = l.slice(3);
    if (/D/.test(l.slice(0, 2)) || !stat(`${w.path}/${f}`)) continue;
    if (l.startsWith("??") && LEFTOVER.test(f)) continue;
    if (!blobs.has(git(w.path, ["hash-object", "--path", f, f]).trim())) only.push(f);
  }
  if (only.length) return `そこにしか無い書きかけ ${only.length} 個 (${only.slice(0, 2).join("、")})`;
  const lonely = walk(`${w.path}/progress`).map((f) => f.slice(w.path.length + 1))
    .filter((rel) => !stat(`${ROOT}/${rel}`) && PATTERNS.some((re) => re.test(rel)));
  if (lonely.length) return `指されている物がそこにしか無い (${lonely[0]})`;
  return null;
}

const worktrees = git(ROOT, ["worktree", "list", "--porcelain"]).split(/\r?\n\r?\n/).filter(Boolean).slice(1).map((b) => ({
  path: b.match(/^worktree (.+)$/m)[1].trim(),
  head: b.match(/^HEAD (\w+)/m)?.[1],
  branch: b.match(/^branch (.+)$/m)?.[1],
  locked: /^locked/m.test(b),
}));
const removable = [];
const kept = [];
for (const w of worktrees) {
  const info = scan(w.path);
  let why;
  try { why = keepReason(w, info); } catch (e) { why = `調べられない (${String(e.message).split("\n")[0].slice(0, 80)})`; }
  if (why) kept.push([w.path, info.size, why]);
  else removable.push([w.path, info.size, w.branch ?? "(枝なし)", info.links]);
}

// ---- 出す・消す ----
const gb = (n) => `${(n / 1e9).toFixed(2)}GB`;
const sum = (rows) => rows.reduce((a, r) => a + r[1], 0);

if (LIST) {
  const lines = [
    ...doomed.map(([f, s]) => `消す\t${s}\t${f}`),
    ...brokenLinks.map((f) => `消す (切れたリンク)\t0\t${f}`),
    ...removable.map(([p, s, b]) => `外す写し\t${s}\t${p}\t${b}`),
    ...kept.map(([p, s, why]) => `残す写し\t${s}\t${p}\t${why}`),
  ];
  fs.writeFileSync(LIST, `${lines.join("\n")}\n`);
}

if (!EXECUTE) {
  console.log(`片付け (試し): 消す ${doomed.length + brokenLinks.length} 個 ${gb(sum(doomed))}・外す写し ${removable.length} 個 ${gb(sum(removable))} (残す写し ${kept.length})`);
  process.exit(0);
}

let files = 0;
let bytes = 0;
let failed = 0;
const dirs = new Set();
for (const [rel, size] of doomed) {
  try {
    fs.unlinkSync(`${ROOT}/${rel}`);
    files++;
    bytes += size;
    for (let d = path.posix.dirname(rel); d !== "." && d !== "progress"; d = path.posix.dirname(d)) dirs.add(d);
  } catch { failed++; }
}
for (const d of [...dirs].sort((a, b) => b.length - a.length)) { try { fs.rmdirSync(`${ROOT}/${d}`); } catch { /* 空でない */ } }
for (const name of brokenLinks) { try { fs.rmdirSync(`${ROOT}/${name}`); files++; } catch { failed++; } }

const binCount = () => ls(`${ROOT}/node_modules/.bin`).length;
const bin0 = binCount();
let gone = 0;
let goneBytes = 0;
for (const [p, size, , links] of removable) {
  // リンク (junction) を先に外す。外し切れない写しは触らない
  for (const l of links) { try { fs.rmdirSync(l); } catch { try { fs.unlinkSync(l); } catch { /* 下で見る */ } } }
  if (links.some((l) => stat(l))) { failed++; continue; }
  try { git(ROOT, ["worktree", "remove", "--force", p]); } catch { /* 深い道でフォルダーが残る事がある (下で見る) */ }
  // git の登録が外れてフォルダーだけ残った時は、残りをここで消す (リンクは上で外し済み)
  const listed = git(ROOT, ["worktree", "list", "--porcelain"]).split(/\r?\n/)
    .some((l) => l.startsWith("worktree ") && norm(l.slice(9)) === norm(p));
  if (!listed && stat(p)) { try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 3 }); } catch { /* 下で数える */ } }
  if (listed || stat(p)) failed++;
  else { gone++; goneBytes += size; }
  if (binCount() < bin0) {
    console.log("中止: 本体の node_modules/.bin が減った。pnpm install --frozen-lockfile --prefer-offline を回す");
    process.exit(1);
  }
}
console.log(`片付け: 消した ${files} 個 ${gb(bytes)}・外した写し ${gone} 個 ${gb(goneBytes)}${failed ? ` (消せない ${failed})` : ""}`);
