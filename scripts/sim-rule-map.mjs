// sim-rule-map.mjs — シミュの紙の行 ⇄ コードの地図 (段 2、12-03 夜。オーナー「機械的に管理しようルールを全て」・ブラック 262 の揉み)。
//   紙 = docs/spec/sim-rules-*.md の例外の表の行 (「<紙> <番号>」、例は紙 hand の行 A1)。コードの印 = コメントの中の行の名前 (`<紙> <番号>` の形) と古い S-xx。
//   (ここの注の例は紙とつなぐ印にならない形で書く = 紙の名前と番号の間に「の行」を挟む。12-16 監査: 前の例の字が紙 box の行 B4・紙 hand の行 A1 と A9e の直の印に数えられていた)
//   古い S-xx は紙の「元」の列で行へ引く (1 行だけに当たる物は --replace で行の名前へ置き換える。2 行以上・紙に無い物は地図に候補として出す)。
//   SR-10 コードのコメントに古い S-xx・紙に無い行の名前を新しく書いた (ファイルごとの数が控えより増えた) → 止める
//   SR-11 紙に新しく足した行 (「コード」が ○) にコードの印が 1 つも無い (紙だけが控えより増えた) → 止める。言葉だけの決まりは「コード」を 口 に
//   控え scripts/sim-rule-map.baseline.json は減った時だけ台本が書き直す (上げる道は作らない)
// 使い方: node scripts/sim-rule-map.mjs [--root <dir>] [--write] [--replace [--owners <部,…>]] [--check [--files <a,b>]] [--init]
//   --write = 地図 docs/spec/sim-map.md と docs/spec/sim-map/<紙>.md を作る / --replace = 1 行だけに当たる古い S-xx をコメントの中だけ行の名前へ (書くのは --write と一緒の時だけ。無ければ下見)
//   --check = SR-10・SR-11 (止める行は「[地図]」、知らせは「[知らせ 地図]」で始まる。止める行があれば exit 1)。何も付けなければ数えだけ
//   --check --fresh = 地図の紙が古い (作り直すと変わる) 時も止める (12-10 B14。丸ごとの見張りと index で回す pre-commit が付ける)
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

export const PAPER = /^sim-rules-(.+)\.md$/;
export const CODE_DIRS = ["src", "scripts", "tests", "server"];
/** 置き換えてよい所 (フックが守る台本の入る scripts/ は置き換えない) */
export const REPLACE_DIRS = ["src", "tests"];
/** index の写しの置き場 (scripts/index-mirror.cjs)。ここでは控えを書かない */
export const MIRROR = /[\\/]exiledesk-index[\\/]/i;
/** 見張りの置き場 (vitest が回す tests/ とフック)。台本は名前の形でなく watchOf が「本当に回る物」から作る */
const WATCH_DIR = /^(tests\/|\.claude\/hooks\/)/;
const SCRIPT_DIR = /^(scripts|server\/live\/scripts)\//;
/** 回る台本の入口: main 全体の見張り (CHECKS・TABLES)・commit の見張り (commit-more の TABLES・commit-index)。見張りの一覧を別のファイルへ分けたらここに足す */
const WATCH_ROOTS = ["scripts/check-all.mjs", ".claude/hooks/commit-more.cjs", "scripts/commit-index.cjs"];
/** 見張りの部品の名前の形 (回る台本が名指しした時だけ見張りに数える) */
const WATCH_PART = /^scripts\/(check-|sim-watch\/|_[\w.-]+\.ts$|[\w-]*-guard|[\w-]*-table\.mjs$|[\w-]+\.(probe|config|setup)\.ts$)|^server\/live\/scripts\//;
const SCRIPT_REF = /(?:[\w.-]+\/)*[\w.-]+\.(?:mjs|cjs|ts)(?![\w.-])/g;
const EXT = /\.(ts|vue|mjs|cjs|js)$/;
const SKIP_DIR = /^(node_modules|dist|\.git|\.claude|\.wrangler|progress|public)$/;
const SID = /(?<![A-Za-z0-9-])S-\d+[a-z0-9]*/g;
const TABLE_AT = "src/services/simulator/tree/tree-row-table.ts:ROW_RULES (表)";
/** 正規表現の g の位置を残さずに当たるかだけ見る */
const hit = (re, s) => { re.lastIndex = 0; const r = re.test(s); re.lastIndex = 0; return r; };
const cellsOf = (ln) => ln.split("|").slice(1, -1).map((c) => c.trim());
const isSep = (cells) => cells.every((c) => /^:?-+:?$/.test(c));

/** 紙の行: { key: "<紙> <番号>", paper, id, src: [S-xx], code } */
export function paperRows(root) {
  const spec = path.join(root, "docs/spec"), rows = [];
  for (const f of readdirSync(spec).filter((x) => PAPER.test(x)).sort()) {
    const paper = PAPER.exec(f)[1];
    let sec = "", head = null, table = false, tableSeen = false;
    for (const ln of readFileSync(path.join(spec, f), "utf8").split(/\r?\n/)) {
      if (/^## /.test(ln)) { sec = ln; head = null; }
      // 表から台本で作る節 (box B = tree-row-table の ROW_RULES、段 1) の行は表が持つ
      // 1215-D-10: 印を読むのは表の台本 (sim-row-table) が書く紙 box の 1 つ目だけ (ほかの紙・2 つ目の印で行を見張りの数えから外せない)
      if (paper === "box" && !tableSeen && /^<!-- ROW_RULES から作る/.test(ln)) table = tableSeen = true;
      if (/^<!-- ここまで ROW_RULES/.test(ln)) table = false;
      if (!/^## 例外の表/.test(sec)) continue;
      if (!/^\|/.test(ln)) { head = null; continue; }
      const c = cellsOf(ln);
      if (!head) { head = c; continue; }
      if (isSep(c) || !/^[A-Z]\d+[a-z0-9]*$/.test(c[0])) continue;
      const src = c[head.length - 2] ?? "", code = c[head.length - 1] ?? "";
      rows.push({ key: `${paper} ${c[0]}`, paper, id: c[0], src: [...new Set(src.match(SID) || [])], code, ...(table ? { table: TABLE_AT } : {}) });
    }
  }
  return rows;
}
/** 古い S-xx → それを「元」に持つ行 */
export const srcIndexOf = (rows) => {
  const m = new Map();
  for (const r of rows) for (const s of r.src) m.set(s, [...(m.get(s) || []), r.key]);
  return m;
};
// 長い形「sim-rules-<紙> <番号>」も同じ行の名前 (前の `sim-rules-` は読み飛ばす。12-10 監査 B10: 前が - だと弾いて 118 か所を数えていなかった)
const newNameRe = (papers) => new RegExp(`(?<![\\w-])(?:sim-rules-)?(${[...papers].sort((a, b) => b.length - a.length).map((p) => p.replace(/-/g, "\\-")).join("|")}) ([A-Z]\\d+[a-z0-9]*)(?![\\w])`, "g");

let TS = null;
const tsOf = (root) => (TS ??= createRequire(path.join(root, "package.json"))("typescript"));

/** TS / JS の中のコメントの範囲 [start, end) (字の列・テンプレート・正規表現の中は数えない) */
export function scriptComments(ts, text, base = 0) {
  const K = ts.SyntaxKind, sc = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
  const start = () => (sc.getTokenStart ? sc.getTokenStart() : sc.getTokenPos());
  const VALUE = new Set([K.Identifier, K.NumericLiteral, K.BigIntLiteral, K.StringLiteral, K.CloseParenToken, K.CloseBracketToken, K.CloseBraceToken, K.NoSubstitutionTemplateLiteral, K.TemplateTail, K.ThisKeyword, K.SuperKeyword, K.TrueKeyword, K.FalseKeyword, K.NullKeyword, K.RegularExpressionLiteral, K.PlusPlusToken, K.MinusMinusToken]);
  const out = [], tpl = [];
  let depth = 0, prev = null;
  for (let k = sc.scan(); k !== K.EndOfFileToken; k = sc.scan()) {
    if (k === K.SingleLineCommentTrivia || k === K.MultiLineCommentTrivia) { out.push([base + start(), base + sc.getTextPos()]); continue; }
    if (k === K.WhitespaceTrivia || k === K.NewLineTrivia || k === K.ShebangTrivia || k === K.ConflictMarkerTrivia) continue;
    if (k === K.OpenBraceToken) depth++;
    else if (k === K.TemplateHead) tpl.push(depth);
    else if (k === K.CloseBraceToken) {
      if (tpl.length && tpl[tpl.length - 1] === depth) { k = sc.reScanTemplateToken(false); if (k === K.TemplateTail) tpl.pop(); }
      else depth--;
    } else if ((k === K.SlashToken || k === K.SlashEqualsToken) && (prev === null || !VALUE.has(prev))) k = sc.reScanSlashToken();
    prev = k;
  }
  return out;
}
/** ファイルのコメントの範囲 ([start, end, 置き場]) */
export function commentsOf(root, file, text) {
  const ts = tsOf(root);
  if (!file.endsWith(".vue")) return scriptComments(ts, text).map(([a, b]) => [a, b, "script"]);
  const out = [], scripts = [];
  for (const m of text.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/g)) {
    const at = m.index + m[1].length;
    scripts.push([m.index, m.index + m[0].length]);
    for (const [a, b] of scriptComments(ts, m[2], at)) out.push([a, b, "script"]);
  }
  for (const m of text.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/g)) {
    scripts.push([m.index, m.index + m[0].length]);
    for (const c of m[2].matchAll(/\/\*[\s\S]*?\*\//g)) out.push([m.index + m[1].length + c.index, m.index + m[1].length + c.index + c[0].length, "style"]);
  }
  for (const m of text.matchAll(/<!--[\s\S]*?-->/g)) if (!scripts.some(([a, b]) => m.index >= a && m.index < b)) out.push([m.index, m.index + m[0].length, "template"]);
  return out;
}

/** 1215-D-6 本当に回る見張りの台本 (root からの / 区切りの Set): ① 入口 (WATCH_ROOTS) が名指しする台本 ② 守りの一覧 (commit-index の PROTECTED) の台本
 *  ③ ①②と部品が名指しする部品 (WATCH_PART の形だけ = probe・設定・入口の .ts・別の見張り。作りの台本へは広げない)。名指しはコメントの外の字だけ読む。
 *  どこからも呼ばれない check-*.mjs・probe は入らない (名前の形だけで「見張りあり」にしない) */
export function runScripts(root) {
  const read = (f) => { try { return readFileSync(path.join(root, f), "utf8"); } catch { return null; } };
  const isFile = (f) => { try { return statSync(path.join(root, f)).isFile(); } catch { return false; } };
  const out = new Set(), todo = [];
  const add = (f, any) => { if (SCRIPT_DIR.test(f) && (any || WATCH_PART.test(f)) && !out.has(f) && isFile(f)) { out.add(f); todo.push(f); } };
  const refs = (from, text, any = false) => {
    let code = text, cut = 0;
    for (const [a, b] of scriptComments(tsOf(root), text)) { code = code.slice(0, a - cut) + code.slice(b - cut); cut += b - a; }
    for (const m of code.matchAll(SCRIPT_REF)) for (const c of [m[0], path.posix.join(path.posix.dirname(from), m[0]), `scripts/${m[0]}`]) add(path.posix.normalize(c), any);
  };
  for (const f of WATCH_ROOTS) { const t = read(f); if (t !== null) refs(f, t, true); }
  const guard = read("scripts/commit-index.cjs");
  if (guard !== null) {
    const list = [...((/const PROTECTED = \[([\s\S]*?)\n\];/.exec(guard) || [])[1] || "").matchAll(/String\.raw`([^`]*)`/g)].map((x) => x[1]);
    // 守りの一覧が読めない時は黙って減らさず落とす (地図の見張りが「回らなかった」で止まる)
    if (!list.length) throw new Error("scripts/commit-index.cjs の守りの一覧 (PROTECTED) が読めない (地図の「見張りあり」を作れない)");
    const re = new RegExp(`^(${list.join("|")})$`, "i");
    for (const f of codeFiles(root, ["scripts", "server/live/scripts"])) if (re.test(f)) add(f, true);
  }
  while (todo.length) { const f = todo.pop(), t = read(f); if (t !== null) refs(f, t); }
  // 地図の台本そのものは数えない (コメントの行の名前は書き方の例で、その行を見張っていない)
  for (const f of ["scripts/rule-map.mjs", "scripts/sim-rule-map.mjs"]) out.delete(f);
  return out;
}
/** 見張りのファイルか (行の名前がここに在れば「見張りの在る行」、12-10 B16。rule-map も使う) を見る関数 */
const runMemo = new Map();
export function watchOf(root) {
  if (!runMemo.has(root)) runMemo.set(root, runScripts(root)); // 1 回の回しで紙ごとに数え直さない
  const run = runMemo.get(root);
  return (f) => WATCH_DIR.test(f) || run.has(f);
}
/** commit に入るファイルが見張りの数えを動かし得るか (消した台本・入口の書き換えも。1215-D-6) */
export const watchTouch = (f) => WATCH_DIR.test(f) || SCRIPT_DIR.test(f);

/** コードのファイル (root からの / 区切り) */
export function codeFiles(root, dirs = CODE_DIRS) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(path.join(root, d))) {
      const rel = `${d}/${n}`, st = statSync(path.join(root, rel));
      if (st.isDirectory()) { if (!SKIP_DIR.test(n)) walk(rel); }
      else if (EXT.test(n) && !n.endsWith(".d.ts")) out.push(rel);
    }
  };
  for (const d of dirs) if (existsSync(path.join(root, d))) walk(d);
  return out.sort();
}

const DECL = /^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?\s+([\w$]+)|(?:const|let|var)\s+([\w$]+)\s*[=:(]|class\s+([\w$]+)|(?:interface|type|enum)\s+([\w$]+))/;
const METHOD = /^\s*(?:(?:public|private|protected|static|async|get|set)\s+)*([\w$]+)\s*(?:<[^>]*>)?\([^)]*\)?\s*(?::[^={]+)?\{?\s*$/;
const NOT_FN = /^(if|for|while|switch|catch|return|function|else|do|try|with)$/;
const nameOfLine = (ln) => { const d = DECL.exec(ln); if (d) return d.slice(1).find(Boolean); const m = METHOD.exec(ln); return m && !NOT_FN.test(m[1]) ? m[1] : null; };
const indent = (ln) => /^\s*/.exec(ln)[0].length;

/** 印の付いた関数の名前: コメントのすぐ下の宣言、無ければ外側の (字下げの浅い) 宣言 */
function funcAt(lines, lineStarts, a, b, where) {
  if (where === "template") return "<template>";
  if (where === "style") return "<style>";
  const lineOf = (pos) => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo; };
  const s = lineOf(a), e = lineOf(b - 1), ind = indent(lines[s]);
  // 行の後ろのコメント (コードの右) はその行の宣言
  const head = lines[s].slice(0, a - lineStarts[s]);
  if (head.trim()) { const n = nameOfLine(lines[s]); if (n) return n; }
  {
    for (let i = e + 1, seen = 0; i < lines.length && seen < 2; i++) {
      const t = lines[i].trim();
      if (!t || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
      seen++;
      const n = nameOfLine(lines[i]);
      if (n && indent(lines[i]) <= ind) return n;
      if (seen === 1) break;
    }
  }
  for (let i = s - 1; i >= 0; i--) {
    const n = nameOfLine(lines[i]);
    if (n && indent(lines[i]) < ind) return n;
    if (n && indent(lines[i]) === 0 && ind === 0) return n;
  }
  return "(頭)";
}

/** 全部のコードの印: { file, func, kind: "new"|"old", name, where } */
export function codeMarks(root, files = codeFiles(root), papers) {
  const NEW = newNameRe(papers), out = [];
  for (const f of files) {
    const text = readFileSync(path.join(root, f), "utf8");
    if (!hit(SID, text) && !hit(NEW, text)) continue;
    const lines = text.split("\n"), lineStarts = [];
    let p = 0; for (const ln of lines) { lineStarts.push(p); p += ln.length + 1; }
    for (const [a, b, where] of commentsOf(root, f, text)) {
      const c = text.slice(a, b);
      if (!/S-\d/.test(c) && !hit(NEW, c)) continue;
      const func = funcAt(lines, lineStarts, a, b, where);
      for (const m of c.matchAll(NEW)) out.push({ file: f, func, kind: "new", name: `${m[1]} ${m[2]}`, at: a + m.index });
      for (const m of c.matchAll(SID)) out.push({ file: f, func, kind: "old", name: m[0], at: a + m.index });
    }
  }
  return out;
}

/** 地図の数え */
export function mapOf(root) {
  const rows = paperRows(root), idx = srcIndexOf(rows), keys = new Set(rows.map((r) => r.key));
  const papers = new Set(rows.map((r) => r.paper));
  const marks = codeMarks(root, codeFiles(root), papers);
  const direct = new Map(), cand = new Map(), codeOnly = [], unsure = new Map(), noRow = new Map();
  const add = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
  for (const r of rows) if (r.table) add(direct, r.key, r.table);
  for (const x of marks) {
    const at = `${x.file}:${x.func}`;
    if (x.kind === "new") { if (keys.has(x.name)) add(direct, x.name, at); else codeOnly.push(x); continue; }
    const to = idx.get(x.name);
    if (!to) { add(noRow, x.name, at); continue; }
    if (to.length > 1) add(unsure, x.name, at);
    for (const k of to) add(cand, k, `${at} (${x.name}${to.length > 1 ? ` ほか ${to.length - 1} 行` : ""})`);
  }
  const isWords = (r) => /^口/.test(r.code);
  const paperOnly = rows.filter((r) => /^○/.test(r.code) && !isWords(r) && !direct.has(r.key) && !cand.has(r.key)).map((r) => r.key);
  const perFile = { old: {}, bad: {} };
  for (const x of marks) {
    if (x.kind === "old") perFile.old[x.file] = (perFile.old[x.file] || 0) + 1;
    else if (!keys.has(x.name)) perFile.bad[x.file] = (perFile.bad[x.file] || 0) + 1;
  }
  // 見張りの無い行 (12-10 B16): 「コード」が ○・口 で、見張り (テスト・見張りの台本・フック) に直の印が無い行。表の行は表の台本が見るので数えない
  const isWatch = watchOf(root);
  const watched = new Set(marks.filter((x) => x.kind === "new" && keys.has(x.name) && isWatch(x.file)).map((x) => x.name));
  const noWatch = rows.filter((r) => !r.table && (isWords(r) || /^○/.test(r.code)) && !watched.has(r.key)).map((r) => r.key);
  const single = [...idx].filter(([, v]) => v.length === 1).map(([s]) => s);
  const codeKinds = new Set(marks.filter((x) => x.kind === "old").map((x) => x.name));
  return { rows, idx, marks, direct, cand, codeOnly, unsure, noRow, paperOnly, perFile, single, codeKinds, noWatch };
}

const uniq = (a) => [...new Set(a)];
const cap = (a, n = 6) => (a.length > n ? `${a.slice(0, n).join("・")} ほか ${a.length - n}` : a.join("・"));
const esc = (s) => s.replace(/\|/g, "\\|");

/** 地図の紙の中身 (root からの道 → 字)。書くのは writeMap、古いかを見るのは staleMaps (12-10 B14) */
export function mapTexts(root, m) {
  const files = new Map(), writeFileSync = (f, s) => files.set(path.relative(root, f).replace(/\\/g, "/"), s);
  const dir = path.join(root, "docs/spec/sim-map");
  const HEAD = "<!-- node scripts/sim-rule-map.mjs --write で作る。手で書き換えない。正は紙 (sim-rules-*.md) とコードのコメントの印 -->";
  const byPaper = new Map();
  for (const r of m.rows) byPaper.set(r.paper, [...(byPaper.get(r.paper) || []), r]);
  for (const [p, rs] of byPaper) {
    const out = [HEAD, `# 地図 — sim-rules-${p}.md の行 → コード`, "", "直の印 = コメントに行の名前 (`" + p + " A1` の形)。古い印 = 「元」の S-xx で引いた候補 (2 行以上に当たる S-xx は「ほか n 行」)。場所は ファイル:関数。", "",
      "| 行 | コード | 直の印 | 古い印の候補 |", "|---|---|---|---|"];
    for (const r of rs) out.push(`| ${r.id} | ${esc(r.code.slice(0, 1))} | ${esc(cap(uniq(m.direct.get(r.key) || []))) || "—"} | ${esc(cap(uniq(m.cand.get(r.key) || []), 4)) || "—"} |`);
    writeFileSync(path.join(dir, `${p}.md`), out.join("\n") + "\n");
  }
  const noRowList = [...m.noRow].sort((a, b) => b[1].length - a[1].length);
  writeFileSync(path.join(dir, "code-only.md"), [HEAD, "# 地図 — コードだけ (紙に無い印)", "", "## 紙に無い行の名前", "", ...(m.codeOnly.length ? m.codeOnly.map((x) => `- ${x.name} — ${x.file}:${x.func}`) : ["- 無し"]), "",
    "## どの紙の「元」にも無い古い S-xx (種類と場所)", "", ...noRowList.map(([s, at]) => `- ${s} (${at.length}) — ${cap(uniq(at), 4)}`), "",
    "## 2 行以上に当たる古い S-xx (どの行か決まらない)", "", ...[...m.unsure].sort((a, b) => b[1].length - a[1].length).map(([s, at]) => `- ${s} → ${m.idx.get(s).join("・")} (${at.length} か所)`), ""].join("\n"));
  const c = countsOf(m);
  writeFileSync(path.join(root, "docs/spec/sim-map.md"), [HEAD,
    "# 地図 — シミュの紙の行 ⇄ コード (開発用の道具)", "",
    "紙 (sim-rules-*.md) の例外の表の行と、コードのコメントの印 (行の名前・古い番号) を台本で結んだ物。紙ごとの一覧は `sim-map/<紙>.md`、紙に無い印は `sim-map/code-only.md`。",
    "見張り (scripts/sim-rule-map.mjs --check) が SR-10 (コメントに古い番号・紙に無い行の名前を新しく書いた) と SR-11 (紙に足した行にコードの印が無い) で止める。言葉だけの決まりは「コード」の列を 口 に。", "",
    "## 数え", "",
    `- 紙の行 ${c.rows} (うち「コード」○ ${c.on})。直の印のある行 ${c.direct}・古い印の候補だけの行 ${c.candOnly}・**紙だけ (○ なのに印が無い) ${c.paperOnly}**`,
    `- **コードだけ**: 紙に無い行の名前 ${c.codeOnlyNew} か所・どの紙の「元」にも無い古い番号 ${c.noRowKinds} 種類 ${c.noRowAt} か所`,
    `- 古い番号の印 ${c.oldAt} か所 ${c.oldKinds} 種類 (どの行か決まらない ${c.unsureKinds} 種類 ${c.unsureAt} か所)`,
    `- **見張りの無い行** (「コード」○・口 で、テストや見張りの台本に直の印が無い) ${c.noWatch}。控えより増えたら --check が止める (12-10 B16)。地図の紙が古い (作り直すと変わる) 時は --check --fresh が止める (B14)`, "",
    "## 紙だけの行 (「コード」○ でコードに印が無い)", "", ...(m.paperOnly.length ? [cap(m.paperOnly, 400)] : ["無し"]), ""].join("\n"));
  return files;
}
/** 地図の紙を作る */
export function writeMap(root, m) {
  mkdirSync(path.join(root, "docs/spec/sim-map"), { recursive: true });
  for (const [f, s] of mapTexts(root, m)) writeFileSync(path.join(root, f), s);
}
/** 作り直すと今の紙と違う地図の紙 (改行の違いは見ない)。地図は台本が作る物で、手で持たない (12-10 B14) */
export function staleMaps(root, m) {
  const norm = (s) => s.replace(/\r\n/g, "\n"), at = (f) => path.join(root, f);
  return [...mapTexts(root, m)].filter(([f, s]) => !existsSync(at(f)) || norm(readFileSync(at(f), "utf8")) !== norm(s)).map(([f]) => f);
}

export function countsOf(m) {
  const on = m.rows.filter((r) => /^○/.test(r.code)).length;
  return {
    rows: m.rows.length, on,
    direct: m.rows.filter((r) => m.direct.has(r.key)).length,
    candOnly: m.rows.filter((r) => !m.direct.has(r.key) && m.cand.has(r.key)).length,
    paperOnly: m.paperOnly.length,
    codeOnlyNew: m.codeOnly.length,
    noWatch: m.noWatch.length,
    noRowKinds: m.noRow.size, noRowAt: [...m.noRow.values()].reduce((n, a) => n + a.length, 0),
    oldAt: m.marks.filter((x) => x.kind === "old").length, oldKinds: m.codeKinds.size,
    unsureKinds: m.unsure.size, unsureAt: [...m.unsure.values()].reduce((n, a) => n + a.length, 0),
  };
}

/** 1 行だけに当たる古い S-xx をコメントの中だけ行の名前へ (REPLACE_DIRS だけ)。owners = 触ってよい部 (docs/org/owners.txt の持ち主、持ち場 G-41)。返り値 = { files, n, kinds } */
export async function replaceSingles(root, m, owners = ["シミュ", "チュートリアル", "共通", "アプリ"], write = false) {
  const one = new Map([...m.idx].filter(([, v]) => v.length === 1).map(([s, v]) => [s, v[0]]));
  const files = new Map(), kinds = new Set();
  const { loadOwners, ownerOf } = await import(pathToFileURL(path.join(root, "scripts/owner-of.mjs")).href);
  const table = loadOwners(root);
  let n = 0;
  for (const f of codeFiles(root, REPLACE_DIRS)) {
    if (!owners.includes(ownerOf(f, table))) continue;
    const text = readFileSync(path.join(root, f), "utf8");
    if (!/S-\d/.test(text)) continue;
    const edits = [];
    for (const [a, b] of commentsOf(root, f, text)) for (const x of text.slice(a, b).matchAll(SID)) if (one.has(x[0])) edits.push([a + x.index, x[0]]);
    if (!edits.length) continue;
    let out = text;
    for (const [at, s] of edits.sort((p, q) => q[0] - p[0])) { out = out.slice(0, at) + one.get(s) + out.slice(at + s.length); kinds.add(s); n++; }
    if (write) writeFileSync(path.join(root, f), out); // --write の時だけ書く (無ければ下見 = 数とファイルだけ出す、12-04)
    files.set(f, edits.length);
  }
  return { files, n, kinds };
}

/** SR-10・SR-11。only = commit に入るファイル (root からの / 区切り)。あれば SR-10 はそのファイルだけ、SR-11 は話の紙が入る時だけ見る (ほかのセッションの書きかけで止めない) */
export function mapCheck(root, m = mapOf(root), only = null, fresh = false) {
  const stop = [], notes = [], c = countsOf(m);
  notes.push(`[知らせ 地図] 紙だけ ${c.paperOnly} 行・コードだけ ${c.codeOnlyNew + c.noRowAt} か所 (紙に無い行の名前 ${c.codeOnlyNew}・紙に無い古い番号 ${c.noRowKinds} 種類 ${c.noRowAt} か所)・古い番号の印 ${c.oldAt} か所`);
  const bp = path.join(root, "scripts/sim-rule-map.baseline.json");
  if (!existsSync(bp)) { stop.push("[地図] 控え scripts/sim-rule-map.baseline.json が無い"); return { stop, notes, c }; }
  const base = JSON.parse(readFileSync(bp, "utf8"));
  // 1215-D-5: 書き直しても控えのほかの鍵 (noWatch・noWatchRows) は落とさない
  const next = { ...base, old: { ...(base.old || {}) }, bad: { ...(base.bad || {}) }, paperOnly: base.paperOnly || [] };
  let down = false;
  for (const kind of ["old", "bad"]) {
    const now = m.perFile[kind], was = base[kind] || {};
    for (const f of uniq([...Object.keys(now), ...Object.keys(was)])) {
      if (only && !only.includes(f)) continue;
      if (now[f]) next[kind][f] = now[f]; else delete next[kind][f];
      const n = now[f] || 0, b = was[f] || 0;
      if (n > b) stop.push(kind === "old"
        ? `[地図] SR-10 ${f} のコメントの古い番号 (S-xx) が ${b} → ${n} に増えた。決まりは紙の行の名前 (\`hand A1\` の形) で指す (node scripts/sim-rule-map.mjs で「元」から引ける)`
        : `[地図] SR-10 ${f} のコメントに紙に無い行の名前が ${b} → ${n}: ${m.codeOnly.filter((x) => x.file === f).map((x) => x.name).join("・")}。紙に行を足すか名前を直す`);
      if (n < b) down = true;
    }
  }
  const wasOnly = new Set(base.paperOnly || []), newOnly = m.paperOnly.filter((k) => !wasOnly.has(k));
  const papers = !only || only.some((f) => /docs\/spec\/sim-rules-[^/]+\.md$/.test(f));
  if (papers && newOnly.length) stop.push(`[地図] SR-11 紙の行にコードの印が無い (紙だけ): ${cap(newOnly, 8)}。その決まりを動かすコードのコメントに行の名前を書く。言葉だけの決まりは「コード」を 口 に`);
  if (papers && m.paperOnly.length < wasOnly.size && !newOnly.length) { next.paperOnly = m.paperOnly; down = true; }
  // SR-12 前の数え: 見張りの無い行の数は増やさない、減るのは通す (12-10 B16)。紙か見張りのファイルが入る時だけ
  // 1215-D-5: 控えに数が無い時は取り直さず止める (鍵を消せば今の数で取り直せた)
  if (typeof base.noWatch !== "number") stop.push("[地図] 控え scripts/sim-rule-map.baseline.json に見張りの無い行の数 (noWatch) が無い。控えを元に戻す (初めは --init)");
  else if (papers || only.some(watchTouch)) {
    const wasRows = new Set(base.noWatchRows || []);
    if (m.noWatch.length > base.noWatch) stop.push(`[地図] 見張りの無い行が ${base.noWatch} → ${m.noWatch.length} に増えた (${cap(m.noWatch.filter((k) => !wasRows.has(k)), 8) || "入れ替わり"})。その行の名前をテスト・見張りの台本に書く (見張りを 1 つ足せば別の行を足してよい)`);
    else if (m.noWatch.length < base.noWatch) { next.noWatch = m.noWatch.length; next.noWatchRows = m.noWatch; down = true; }
  }
  // index の写し (exiledesk-index) では控えを書かない: 書くと写しが index と食い違い、次の commit が止まる (12-10)
  if (down && !stop.length && MIRROR.test(root)) notes.push("[知らせ 地図] 古い番号・紙だけ・見張りの無い行が減った (控えは作業場で node scripts/sim-rule-map.mjs --check で書き直して一緒に commit する)");
  else if (down && !stop.length) {
    writeFileSync(bp, JSON.stringify(next, null, 2) + "\n");
    notes.push("[知らせ 地図] 古い番号・紙だけが減ったので控えを書き直した (一緒に commit する)");
  }
  // 地図の紙が古いか。fresh (丸ごとの見張り・index で回す pre-commit が --fresh を付ける) なら止める。無ければ知らせだけ (作業場はほかのセッションの書きかけが混じる、12-10 B14)
  const old = staleMaps(root, m);
  if (old.length) (fresh ? stop : notes).push(`${fresh ? "[地図]" : "[知らせ 地図]"} 地図の紙が古い (作り直すと変わる): ${cap(old, 4)}。node scripts/sim-rule-map.mjs --write で作り直して一緒に commit する`);
  return { stop, notes, c };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root"), has = (k) => process.argv.includes(k);
  const root = path.resolve(i >= 0 ? process.argv[i + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  let m = mapOf(root);
  if (has("--replace")) {
    // --owners デザイン,デイリー = 置き換える持ち場 (既定はシミュ部長の持ち場。ほかの部の物はその部長が自分の部で回す、G-41)
    const oi = process.argv.indexOf("--owners");
    const owners = oi >= 0 ? process.argv[oi + 1].split(",").map((x) => x.trim()).filter(Boolean) : undefined;
    const write = has("--write");
    const r = await replaceSingles(root, m, owners, write);
    console.log(`${write ? "置き換え" : "下見 (書いていない。書くには --replace --write)"} ${r.n} か所 ${r.kinds.size} 種類 ${r.files.size} ファイル`);
    if (!write) for (const [f, n] of r.files) console.log(`  ${f} ${n} か所`);
    if (write) m = mapOf(root);
  }
  if (has("--write")) writeMap(root, m);
  if (has("--init")) {
    writeFileSync(path.join(root, "scripts/sim-rule-map.baseline.json"), JSON.stringify({ old: m.perFile.old, bad: m.perFile.bad, paperOnly: m.paperOnly, noWatch: m.noWatch.length, noWatchRows: m.noWatch }, null, 2) + "\n");
    console.log("控えを作った");
  }
  if (has("--check")) {
    const fi = process.argv.indexOf("--files");
    // フックの list は repo からの名前と、git add の引き数の絶対のパス (C:/… や /c/…) が混ざる。repo からの / 区切りにそろえる
    const r0 = root.replace(/\\/g, "/").toLowerCase() + "/";
    const rel = (f) => { let x = f.replace(/\\/g, "/").replace(/^\/([a-z])\//i, "$1:/"); if (x.toLowerCase().startsWith(r0)) x = x.slice(r0.length); return x.replace(/^\.\//, ""); };
    // --files @<紙> = 紙の 1 行 1 つ (大きい commit で引き数が長すぎて立ち上がらなかった、12-10 B12)
    const fv = fi >= 0 ? String(process.argv[fi + 1] || "") : null;
    const only = fv !== null ? (fv.startsWith("@") ? readFileSync(fv.slice(1), "utf8").split(/\r?\n/) : fv.split(",")).map((x) => x.trim()).filter(Boolean).map(rel).filter(Boolean) : null;
    const { stop, notes } = mapCheck(root, m, only, has("--fresh"));
    for (const l of [...notes, ...stop]) console.log(l);
    if (!stop.length) console.log("地図 落ち 0");
    process.exit(stop.length ? 1 : 0);
  }
  const c = countsOf(m);
  console.log(JSON.stringify({ ...c, single: m.single.length, singleInCode: m.single.filter((s) => m.codeKinds.has(s)).length }));
}
