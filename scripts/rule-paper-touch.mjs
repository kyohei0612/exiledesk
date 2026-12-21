// 印のコードを変えたら紙の行も一緒に (12-10 監査 B15、ブラック 268・オーナー 12-10)。
// commit に入るコードの変わった行が、決まりの印 (紙の行の名前) の付いた関数の中なら、その行の紙 (docs/spec/<紙>.md) も同じ commit に入っているかを見る。
// 入っていなければ止める。決まりを変えない直し (名前の付け替え・型・片付け) は commit の文に「決まりは変えない」を書けば通す。
//   node scripts/rule-paper-touch.mjs [--root <repo>] [--msg <commit の文のファイル>] [--files a,b]
//   --files が無ければ git の index (git diff --cached) を見る。--msg が無ければ文の抜けは見ない (止める物だけ出す)
//   止める行は「[紙と一緒に]」で始まる (exit 1)。無ければ「紙と一緒に 落ち 0」
// つなぎ: commit の文は pre-commit では読めないので、git の commit-msg (.githooks/commit-msg) から --msg "$1" で回す (フックの係の B2 の後)
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { codeMarks as ruleMarks, funcAt } from "./rule-map.mjs";
import { codeMarks as simMarks, paperRows as simRows } from "./sim-rule-map.mjs";

// 差分の口と env は git の設定・属性・環境の変数に左右されない形 (.claude/hooks/gitplain.cjs、1215-C-02)
const { TEXT, FLAGS, plainEnv } = createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs");

/** 地図の紙と行の名前の頭 = 地図の紙 docs/spec/rule-map/*.md の 1 行目「--paper <紙> --prefix <頭>」を readdir で拾う (手で並べない。
 *  前は 9 枚の手書きで app・audit が落ちていた、12-21 監査の機械管理の抜け ② 1。地図は台本が作る物 = G-46 ⑥) */
export function papersOf(root) {
  const dir = path.join(root, "docs", "spec", "rule-map"), out = [];
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir).filter((x) => x.endsWith(".md")).sort()) {
    const m = readFileSync(path.join(dir, n), "utf8").split("\n", 1)[0].match(/--paper (\S+) --prefix (\S+)/);
    if (m && existsSync(path.join(root, "docs", "spec", `${m[1]}.md`))) for (const x of m[2].split(",")) out.push([m[1], x]);
  }
  return out;
}
// README の G は 12-10 に地図へ足した (シミュの紙の食い違いの行は SG-xx へ付け替え済み。昔の「<紙> G-数」の形の印を README の G に見ない読み替えは simG に残す)
export const CODE = /^(src|server|scripts|tests)\/.*\.(ts|tsx|js|mjs|cjs|vue|css)$/;
export const OK_WORDS = "決まりは変えない";

/** 変わった行 (新しい側の行の番号、1 から)。消しただけの所はその前の行 */
function changedLines(root, file, staged) {
  const args = ["-C", root, "diff", ...(staged ? ["--cached"] : []), "-U0", ...TEXT, "--", `:(literal)${file}`];
  const out = execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 << 20, env: plainEnv() });
  const at = [];
  for (const m of out.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const s = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
    if (n === 0) at.push(Math.max(1, s)); else for (let i = 0; i < n; i++) at.push(s + i);
  }
  return at;
}

/** 行の名前 → 紙のファイル (root からの道) */
const paperOfRule = (papers, id) => { const p = papers.find(([, x]) => id.startsWith(`${x}-`)); return p ? `docs/spec/${p[0]}.md` : null; };
const paperOfSim = (name) => `docs/spec/sim-rules-${name.split(" ")[0]}.md`;

/** 止める文の list。files = commit に入るファイル (root からの / 区切り)、msg = commit の文 (null なら見ない) */
export function touchCheck(root, files, msg = null, staged = true) {
  if (msg !== null && msg.includes(OK_WORDS)) return { stop: [], notes: [`[知らせ 紙と一緒に] 文に「${OK_WORDS}」があるので見ない`] };
  const code = files.filter((f) => CODE.test(f) && existsSync(path.join(root, f)));
  const papers = papersOf(root), prefixes = papers.map(([, x]) => x), simPapers = new Set(simRows(root).map((r) => r.paper));
  const need = new Map(); // 紙 → Set(行の名前 @ ファイル:関数)
  for (const f of code) {
    const lines0 = changedLines(root, f, staged);
    if (!lines0.length) continue;
    const src = readFileSync(path.join(root, f), "utf8").split("\n");
    // 昔の「hand-table G-数」の形 (シミュの紙の食い違いの行、今は SG-xx) は README の G ではない
    const simG = (x) => x.id.startsWith("G-") && [...simPapers].some((p) => (src[x.line - 1] || "").includes(`${p} ${x.id}`));
    const marks = [...ruleMarks(root, prefixes, [f]).filter((x) => !simG(x)).map((x) => ({ func: x.func, id: x.id, paper: paperOfRule(papers, x.id) })),
      ...simMarks(root, [f], simPapers).filter((x) => x.kind === "new").map((x) => ({ func: x.func, id: x.name, paper: paperOfSim(x.name) }))];
    if (!marks.length) continue;
    const text = readFileSync(path.join(root, f), "utf8"), lines = text.split("\n"), starts = [];
    let p = 0; for (const ln of lines) { starts.push(p); p += ln.length + 1; }
    // .vue は <script> の中だけ関数で分ける。ほかの所 (template・style) は印の where と同じ <template> などで合わせる
    const whereAt = (pos) => (f.endsWith(".vue") ? vueWhere(text, pos) : "script");
    const funcs = new Set(lines0.filter((n) => n <= lines.length).map((n) => { const a = starts[n - 1]; return funcAt(lines, starts, a, a + Math.max(1, lines[n - 1].length), whereAt(a)); }));
    for (const x of marks) {
      if (!x.paper || !funcs.has(x.func) || /^<module>$/.test(x.func)) continue;
      if (!need.has(x.paper)) need.set(x.paper, new Set());
      need.get(x.paper).add(`${x.id} @ ${f}:${x.func}`);
    }
  }
  const stop = [];
  for (const [paper, at] of need) {
    if (files.includes(paper)) continue;
    stop.push(`[紙と一緒に] 決まりの印のあるコードを変えたのに紙 ${paper} が commit に無い: ${[...at].slice(0, 4).join("・")}${at.size > 4 ? ` ほか ${at.size - 4}` : ""}。紙のその行を直して一緒に入れる。決まりを変えない直しなら commit の文に「${OK_WORDS}」`);
  }
  return { stop, notes: [] };
}

/** .vue の pos がどの塊か (<script> の外) */
function vueWhere(text, pos) {
  const before = text.slice(0, pos), lastOpen = Math.max(before.lastIndexOf("<template"), before.lastIndexOf("<style"), before.lastIndexOf("<script"));
  if (lastOpen < 0) return "template";
  return before.startsWith("<style", lastOpen) ? "style" : before.startsWith("<script", lastOpen) ? "script" : "template";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
  const root = path.resolve(arg("--root") || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const staged = arg("--files") === null;
  const files = staged
    ? execFileSync("git", ["-C", root, "diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR", ...FLAGS], { encoding: "utf8", maxBuffer: 64 << 20, env: plainEnv() }).split("\0").filter(Boolean)
    : arg("--files").split(",").map((x) => x.trim().replace(/\\/g, "/")).filter(Boolean);
  // 文は --msg のファイルか、env の RULE_TOUCH_MSG (commit-index.cjs の checkIndex が渡す)
  const msg = arg("--msg") ? readFileSync(arg("--msg"), "utf8") : process.env.RULE_TOUCH_MSG ?? null;
  const { stop, notes } = touchCheck(root, files, msg, staged);
  for (const l of [...notes, ...stop]) console.log(l);
  if (!stop.length) console.log("紙と一緒に 落ち 0");
  process.exit(stop.length ? 1 : 0);
}
