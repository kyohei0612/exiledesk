/**
 * _pre-deploy-reuse.mjs — 出す前の見張り (scripts/pre-deploy-guard.mjs の ⓪) が、前の main 全体の見張り (check-all) の結果を回さず使えるかを決める部品 (G-65 ④、12-11 テストの片付け ④ A)。
 * 使えるのは全部そろった時だけ: check-all-last.json (本体と作業場の data-cache の新しい方) が
 *   (a) 赤 0・--quick / --only でない・行が今の出しの分の見張りの一覧 (check-all --list --release。出しの外の 2 本は含めない、12-15) を全部含む・既知の赤は今日も札が効く
 *   (b) 12 時間以内 (c) その HEAD が今の HEAD の祖先で、間の差が版上げのファイルだけ (RELEASE_ONLY。package.json は version の行だけ)
 *   (d) 作業場に、出す中身に入る物と作りが読む物 (src・public・server/web・vendor・index.html / web.html・vite と ts の設定・package.json・pnpm-lock.yaml・作りの台本・根の直下に新しく置いたファイル) の commit していない変わりが無い
 *       (build:web は作業場から作るので、HEAD で回した結果はその変わりを見ていない。ほかの部の docs・見張りの台本・控えの書きかけは作りにも出す中身にも入らない)
 * 返り = { yes: 使った訳 } か { no: 使わない訳, dirt?: commit していない変わり }
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

// 差分の口は git の設定・属性に左右されない形 (.claude/hooks/gitplain.cjs)
const { TEXT } = createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs");

export const RELEASE_ONLY = /^(src\/data\/changelog(-notes(-en)?|-popup)?\.json|src\/web\/release-flags\.ts|docs\/pending-release\.md|src-tauri\/(Cargo\.toml|tauri\.conf\.json)|package\.json)$/;

/** 出す中身に入る物と作りが読む物 (1215-R4-9): 画面と Worker の置き場・入口の html・vite と ts の設定・package.json・pnpm-lock.yaml・vendor。作りの台本は下の buildScripts が package.json から辿る */
export const BUILD_INPUT = /^(src\/|public\/|server\/web\/|vendor\/|(index|web)\.html$|vite(\.web)?\.config\.ts$|tsconfig(\.node)?\.json$|package\.json$|pnpm-lock\.yaml$)/;
/** 作りの台本 = package.json の build:web が回す scripts/ の台本と vite の設定から、字で辿れる scripts/ の物 (相対の import と、字で書いた scripts/<名前>。部品・css・見本の json も)。
 *  辿れない・多すぎる時は null = scripts/ の全部を数える側 */
function buildScripts(root) {
  const seen = new Set(), full = (f) => resolve(root, f), isFile = (f) => { try { return statSync(full(f)).isFile(); } catch { return false; } };
  const base = resolve(root).replace(/\\/g, "/").length + 1;
  const walk = (f) => {
    if (seen.has(f) || !isFile(f)) return;
    seen.add(f);
    if (seen.size > 300) throw new Error("多すぎる");
    if (!/\.(mjs|cjs|js|ts)$/.test(f) || !/^(scripts\/|vite[\w.]*\.config\.ts$)/.test(f)) return;
    const src = readFileSync(full(f), "utf8");
    for (const m of src.matchAll(/(?:from\s*|import\s*\(\s*|require\s*\(\s*)["'](\.{1,2}\/[\w./-]+)["']/g)) { const t = resolve(root, dirname(f), m[1]).replace(/\\/g, "/").slice(base); for (const c of [t, `${t}.mjs`, `${t}.js`, `${t}.ts`]) walk(c); }
    for (const m of src.matchAll(/["'`](scripts\/[\w./-]+\.\w+)["'`]/g)) walk(m[1]);
  };
  try {
    const cmd = String(JSON.parse(readFileSync(full("package.json"), "utf8")).scripts["build:web"]);
    const roots = [...cmd.matchAll(/(?:^|\s)(scripts\/[\w./-]+\.(?:mjs|cjs|js)|vite[\w.]*\.config\.ts)(?=\s|$)/g)].map((m) => m[1]);
    if (!roots.some((f) => /^scripts\//.test(f))) return null;
    for (const f of roots) walk(f);
  } catch { return null; }
  return seen;
}
/** 作業場の commit していない変わり (12-15 総点検 1215-E-7・1215-R4-9)。数えるのは出す中身に入る物と作りが読む物 (BUILD_INPUT と作りの台本) だけ。
 *  版上げのファイルは数えない (package.json は version の行だけの時)。追っていないファイルも同じ置き場だけ見る。
 *  1215-R5-11: 根の直下に新しく置いた追っていないファイル (.env.production・postcss.config.* など) は、作りの道具が自分で読む物を名前で言い切れないので全部数える */
export function worktreeDirt(git) {
  const tracked = git(["-c", "core.quotepath=off", "status", "--porcelain", "--untracked-files=no"]).split(/\r?\n/).filter(Boolean).map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""));
  const fresh = git(["-c", "core.quotepath=off", "ls-files", "--others", "--exclude-standard", "--", "src", "public", "server/web", "vendor", "scripts"]).split(/\r?\n/).filter(Boolean);
  const rootNew = git(["-c", "core.quotepath=off", "ls-files", "--others", "--exclude-standard", "--", ":(glob)*"]).split(/\r?\n/).filter((f) => f && !f.includes("/"));
  const pkgOnlyVersion = () => git(["diff", "-U0", ...TEXT, "HEAD", "--", "package.json"]).split(/\r?\n/).filter((l) => /^[+-](?![+-])/.test(l)).every((l) => /^[+-]\s*"version":/.test(l));
  const made = buildScripts(git(["rev-parse", "--show-toplevel"]).trim());
  const input = (f) => BUILD_INPUT.test(f) || (/^scripts\//.test(f) && (!made || made.has(f)));
  return [...new Set([...tracked, ...fresh])].filter((f) => input(f) && (!RELEASE_ONLY.test(f) || (f === "package.json" && !pkgOnlyVersion()))).concat(rootNew);
}

export function reuseCheckAll(ROOT) {
  const git = (a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
  const common = dirname(resolve(git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim()));
  const lasts = [resolve(common, "data-cache/check-all-last.json"), resolve(ROOT, "data-cache/check-all-last.json")].filter(existsSync).map((f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } }).filter((j) => j && typeof j.at === "string" && /^[0-9a-f]{40}$/.test(String(j.head))).sort((a, b) => (a.at < b.at ? 1 : -1));
  const last = lasts[0];
  if (!last) return { no: "前の結果が無い" };
  if (!Array.isArray(last.red) || !Array.isArray(last.results) || last.red.length || last.quick || last.only) return { no: `前の結果が使えない形 (赤 ${last.red?.length ?? "?"}${last.quick ? "・quick" : ""}${last.only ? "・only" : ""})` };
  // 前の結果の行が今の出しの分の見張りの一覧 (check-all --list --release) を全部含むか。日に 1 回・--full の結果も出しの分を全部含むので使える (行の足りない結果・手で書いた空の結果を使わない、1215-D-1)。
  // check-spec-tidy は名前に前の出しの hash が入るので、そこは除いて比べる
  const norm = (n) => String(n).replace(/ \(前の出し \S+ から\)$/, "");
  let names = null;
  try { names = JSON.parse(spawnSync(process.execPath, [resolve(ROOT, "scripts/check-all.mjs"), "--list", "--release", "--json"], { cwd: ROOT, encoding: "utf8", windowsHide: true, timeout: 60000 }).stdout).checks; } catch { /* 下で使わない */ }
  if (!Array.isArray(names) || !names.length) return { no: "今の見張りの一覧 (check-all --list) が読めない" };
  const have = new Set(last.results.map((r) => norm(r?.name)));
  const lost = names.filter((n) => !have.has(norm(n)));
  if (lost.length) return { no: `前の結果に今の見張りの行が無い (${lost.length} 本: ${lost.slice(0, 3).join("・")}${lost.length > 3 ? " …" : ""})` };
  // 既知の赤の札は check-all と同じ読み (期限が YYYY-MM-DD の形で今日から 30 日以内、1215-D-13)
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), tagMax = new Date(Date.now() + 9 * 3600e3 + 30 * 864e5).toISOString().slice(0, 10);
  let tags = []; try { const j = JSON.parse(readFileSync(resolve(ROOT, "docs/org/audit/known-red.json"), "utf8")); if (Array.isArray(j)) tags = j.filter((t) => t && typeof t === "object"); } catch { /* 札なし */ }
  const tagOn = (name) => tags.some((t) => t.name === name && /^\d{4}-\d{2}-\d{2}$/.test(String(t.until)) && today <= t.until && t.until <= tagMax);
  const lapsed = last.results.filter((r) => !r?.ok && !(last.notices || []).includes(r?.name) && !tagOn(r?.name)).map((r) => r?.name);
  if (lapsed.length) return { no: `既知の赤の札が今日は効かない (${lapsed.join("・")})` };
  const ageH = (Date.now() - Date.parse(`${last.at.replace(" ", "T")}:00+09:00`)) / 3600e3;
  if (!(ageH >= -0.1 && ageH <= 12)) return { no: `前の結果が 12 時間より古い・時刻が読めない (${last.at})` };
  const head = git(["rev-parse", "HEAD"]).trim();
  if (last.head !== head) {
    try { git(["merge-base", "--is-ancestor", last.head, head]); } catch { return { no: `前の結果の HEAD ${last.head.slice(0, 9)} が今の HEAD の祖先でない` }; }
    const files = git(["diff", "--name-only", last.head, head]).split(/\r?\n/).filter(Boolean);
    const other = files.filter((f) => !RELEASE_ONLY.test(f));
    if (other.length) return { no: `前の結果の HEAD ${last.head.slice(0, 9)} から版上げの外のファイルが変わった (${other.slice(0, 3).join("・")}${other.length > 3 ? " …" : ""})` };
    if (files.includes("package.json")) {
      const lines = git(["diff", "-U0", ...TEXT, last.head, head, "--", "package.json"]).split(/\r?\n/).filter((l) => /^[+-](?![+-])/.test(l));
      if (lines.some((l) => !/^[+-]\s*"version":/.test(l))) return { no: "package.json の version の外の行が変わった" };
    }
  }
  const dirt = worktreeDirt(git);
  if (dirt.length) return { no: `作業場に commit していない変わりがある (${dirt.slice(0, 3).join("・")}${dirt.length > 3 ? " …" : ""})`, dirt };
  return { yes: `reused check-all from ${last.head.slice(0, 9)} = 前の結果を使った (HEAD ${last.head.slice(0, 9)}・${last.at}・赤 0${last.known?.length ? `・既知の赤 ${last.known.length}` : ""}。間は版上げのファイルだけ)` };
}
