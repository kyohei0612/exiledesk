// rule-map.mjs — どの紙でも回せる、紙の行 ⇄ コードの地図 (段 2 の汎用版、12-04 デイリー部長。元は scripts/sim-rule-map.mjs、あちらは書き換えない)。
//   紙 = docs/spec/<紙>.md の行。行 = 箇条 `- **X-01 …**` (字下げ可) か、表の頭のマス `| X-01 |`。行の名前の形は --prefix で渡す (D・E・M・U・T・Y・R・G など、カンマで複数)。
//   コードの印 = コード (src・scripts・tests・server) のコメントの中の行の名前 (`X-02b` の形)。文字列の中は数えない。
//   行の種類: 印 (コードに印が要る) / 口 (言葉だけ。行に `〔口〕` を書く、表なら「コード」の列が 口) / 表 (`<!-- <表の名前> から作る` 〜 `<!-- ここまで` の間の行 = 表が持つ)
//   見張り (--check):
//     ① コメントに紙に無い行の名前 (古い・消えた番号) を新しく書いた (ファイルごとの数が控えより増えた) → 止める
//     ② 紙に新しく足した行 (種類が 印) にコードの印が 1 つも無い (紙だけが控えより増えた) → 止める。言葉だけの決まりは行に 〔口〕
//     ③ 地図の紙が古い (作り直すと変わる) → --fresh の時だけ止める (12-10 B14。地図は台本が作る物で手で持たない)
//     ④ 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) の数が控えより増えた → 止める。減るのは通す (12-10 B16)
//   控え scripts/rule-map/<紙>.baseline.json は減った時だけ台本が書き直す (上げる道は作らない。初めは --init)
// 使い方: node scripts/rule-map.mjs --paper <紙> --prefix <D[,E]> [--root <dir>] [--dirs src,server] [--write] [--init] [--list] [--check [--files <a,b>]]
//   --check --fresh = 地図の紙が古い (作り直すと変わる) 時も止める (12-10 B14。丸ごとの見張りと index で回す pre-commit が付ける)
//   --write = 地図 docs/spec/rule-map/<紙>.md を作る / --list = 行ごとの印を出す / --check = 止める行は「[地図 <紙>]」、知らせは「[知らせ 地図 <紙>]」(止める行があれば exit 1)
//   何も付けなければ数えだけ (JSON 1 行)
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { commentsOf as scriptOrVue, CODE_DIRS, watchOf, watchTouch, MIRROR } from "./sim-rule-map.mjs";

const EXT = /\.(ts|vue|mjs|cjs|js|css|rs)$/; // .rs = アプリの Rust (src-tauri/src、紙 app だけが読む置き場。12-21 アプリ部長)
const SKIP_DIR = /^(node_modules|dist|\.git|\.claude|\.wrangler|progress|public)$/;
/** コードのファイル (root からの / 区切り)。sim-rule-map の物に .css を足した */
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
  // 根の設定ファイル (vite.web.config.ts の Y-70c など、12-04 Y-70c)。dirs に関わらず読む
  for (const n of readdirSync(root)) if (/^(vite|vitest)(\.[\w-]+)?\.config\.(ts|mjs|js)$/.test(n)) out.push(n);
  return out.sort();
}
/** コメントの範囲 [start, end, 置き場]。.css はブロックのコメントだけ、ほかは sim-rule-map の読み方 (字の列・テンプレートの中は数えない) */
/** Rust のコメント: 行の `//` (URL の `://` は除く) と `/* */`。字の列の中の `//` は数えない (行の頭からの引用符の数が偶数の所だけ) */
function rustComments(text) {
  const out = [...text.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => [m.index, m.index + m[0].length, "rust"]);
  let at = 0;
  for (const ln of text.split("\n")) {
    const m = /(?<!:)\/\//.exec(ln);
    if (m && ((ln.slice(0, m.index).match(/"/g) || []).length % 2 === 0)) out.push([at + m.index, at + ln.length, "rust"]);
    at += ln.length + 1;
  }
  return out;
}
const commentsOf = (root, f, text) => f.endsWith(".rs") ? rustComments(text) : (f.endsWith(".css") ? [...text.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => [m.index, m.index + m[0].length, "style"]) : scriptOrVue(root, f, text));

const cellsOf = (ln) => ln.split("|").slice(1, -1).map((c) => c.trim());
const isSep = (cells) => cells.every((c) => /^:?-+:?$/.test(c));
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&");
/** 行の名前の正規表現 (prefix = ["D"] など)。g つき */
export const idRe = (prefixes) => new RegExp(`(?<![A-Za-z0-9-])(?:${prefixes.map(escRe).join("|")})-\\d+[a-z0-9]*(?![A-Za-z0-9])`, "g");

/** 1215-D-10 「から作る」の印が本物か: 印が名指しする台本が本当に回る表の台本 (isWatch) で、その台本がこの紙の名前と表の名前 (印の字か、字の列) を持つ。
 *  にせの印の中の行を「表」にすると ②④ から外せた */
function realTable(root, paper, name, ln, isWatch) {
  const sc = (/\(node\s+((?:scripts|server\/live\/scripts)\/[\w.-]+\.mjs)[\s)]/.exec(ln) || [])[1];
  if (!sc || !isWatch(sc)) return false;
  let src = "";
  try { src = readFileSync(path.join(root, sc), "utf8"); } catch { return false; }
  return src.includes(`${paper}.md`) && (src.includes(`<!-- ${name} から作る`) || new RegExp(`["'\`]${escRe(name)}["'\`]`).test(src));
}
/** 紙の行: { id, line, kind: "印"|"口"|"表", table?, title } と、同じ名前が 2 度出た物 (dup)・にせの「から作る」の印 (fake) */
export function paperRows(root, paper, prefixes, isWatch = watchOf(root)) {
  const file = path.join(root, "docs/spec", `${paper}.md`);
  if (!existsSync(file)) throw new Error(`紙が無い: docs/spec/${paper}.md`);
  const P = prefixes.map(escRe).join("|");
  const BULLET = new RegExp(`^\\s*[-*] \\*\\*((?:${P})-\\d+[a-z0-9]*)\\b\\s*([^*]*)`);
  const CELL = new RegExp(`^(?:${P})-\\d+[a-z0-9]*$`);
  const rows = [], dup = [], fake = [], seen = new Set(), tables = new Set();
  let table = null, head = null, fence = false;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((ln, i) => {
    if (/^```/.test(ln)) fence = !fence;
    if (fence) return;
    const t = /^<!--\s*(\S+)\s+から作る/.exec(ln);
    // 同じ名前の印は紙に 1 つ (表の台本が見るのは 1 つ目だけ)
    if (t && !tables.has(t[1]) && realTable(root, paper, t[1], ln, isWatch)) { table = t[1]; tables.add(t[1]); }
    else if (t) { table = null; fake.push(`${t[1]} (${i + 1} 行目)`); }
    if (/^<!--\s*ここまで/.test(ln)) table = null;
    let id = null, title = "", words = /〔口〕/.test(ln);
    const b = BULLET.exec(ln);
    if (b) { id = b[1]; title = b[2].replace(/[:：]\s*$/, "").trim(); head = null; }
    else if (/^\|/.test(ln)) {
      const c = cellsOf(ln);
      if (!head) { head = c; return; }
      if (isSep(c) || !CELL.test(c[0])) return;
      id = c[0]; title = c[1] ?? "";
      const ci = head.findIndex((h) => /^コード$/.test(h));
      if (ci >= 0 && /^口/.test(c[ci] ?? "")) words = true;
    } else head = null;
    if (!id) return;
    if (seen.has(id)) { dup.push(id); return; }
    seen.add(id);
    rows.push({ id, line: i + 1, kind: table ? "表" : words ? "口" : "印", ...(table ? { table } : {}), title: title.slice(0, 40) });
  });
  return { rows, dup, fake };
}

const DECL = /^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?\s+([\w$]+)|(?:const|let|var)\s+([\w$]+)\s*[=:(]|class\s+([\w$]+)|(?:interface|type|enum)\s+([\w$]+))/;
const METHOD = /^\s*(?:(?:public|private|protected|static|async|get|set)\s+)*([\w$]+)\s*(?:<[^>]*>)?\([^)]*\)?\s*(?::[^={]+)?\{?\s*$/;
const NOT_FN = /^(if|for|while|switch|catch|return|function|else|do|try|with)$/;
const nameOfLine = (ln) => { const d = DECL.exec(ln); if (d) return d.slice(1).find(Boolean); const m = METHOD.exec(ln); return m && !NOT_FN.test(m[1]) ? m[1] : null; };
const indent = (ln) => /^\s*/.exec(ln)[0].length;

/** 印の付いた関数の名前: 行の右のコメントはその行、コメントのすぐ下の宣言、無ければ外側の (字下げの浅い) 宣言 (sim-rule-map と同じ考え) */
export function funcAt(lines, lineStarts, a, b, where) {
  if (where !== "script") return `<${where}>`;
  const lineOf = (pos) => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo; };
  const s = lineOf(a), e = lineOf(b - 1), ind = indent(lines[s]);
  if (lines[s].slice(0, a - lineStarts[s]).trim()) { const n = nameOfLine(lines[s]); if (n) return n; }
  for (let i = e + 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
    const n = nameOfLine(lines[i]);
    if (n && indent(lines[i]) <= ind) return n;
    break;
  }
  for (let i = s - 1; i >= 0; i--) {
    const n = nameOfLine(lines[i]);
    if (n && indent(lines[i]) < ind) return n;
    if (n && indent(lines[i]) === 0 && ind === 0) return n;
  }
  return "(頭)";
}

/** コードの印: { file, func, id, line } */
export function codeMarks(root, prefixes, files) {
  const RE = idRe(prefixes), out = [];
  for (const f of files) {
    const text = readFileSync(path.join(root, f), "utf8");
    RE.lastIndex = 0;
    if (!RE.test(text)) continue;
    const lines = text.split("\n"), lineStarts = [];
    let p = 0; for (const ln of lines) { lineStarts.push(p); p += ln.length + 1; }
    for (const [a, b, where] of commentsOf(root, f, text)) {
      const c = text.slice(a, b);
      RE.lastIndex = 0;
      if (!RE.test(c)) continue;
      const func = funcAt(lines, lineStarts, a, b, where);
      RE.lastIndex = 0; // matchAll は lastIndex を引き継ぐ (test の後に戻さないとコメントの最初の名前を落とす)
      for (const m of c.matchAll(RE)) {
        const at = a + m.index;
        let line = 0; while (line + 1 < lineStarts.length && lineStarts[line + 1] <= at) line++;
        out.push({ file: f, func, id: m[0], line: line + 1 });
      }
    }
  }
  return out;
}

/** 地図: 行ごとの印・紙だけ・コードだけ */
/** 紙ごとのコードの置き場 (無ければ CODE_DIRS)。README の G 行はフック (.claude/hooks) が動かすので足す (12-10 B10 の後半) */
export const PAPER_DIRS = { README: [...CODE_DIRS, ".claude/hooks"], app: [...CODE_DIRS, "src-tauri/src"] }; // app = アプリの Rust も読む (12-21)
export function mapOf(root, paper, prefixes, dirs = PAPER_DIRS[paper] || CODE_DIRS) {
  const isWatch = watchOf(root);
  const { rows, dup, fake } = paperRows(root, paper, prefixes, isWatch), ids = new Set(rows.map((r) => r.id));
  const marks = codeMarks(root, prefixes, codeFiles(root, dirs));
  const byId = new Map(), codeOnly = [], bad = {};
  for (const x of marks) {
    if (ids.has(x.id)) byId.set(x.id, [...(byId.get(x.id) || []), x]);
    else { codeOnly.push(x); bad[x.file] = (bad[x.file] || 0) + 1; }
  }
  const paperOnly = rows.filter((r) => r.kind === "印" && !byId.has(r.id)).map((r) => r.id);
  // 見張りの無い行 (12-10 B16): 種類が 口・印なのに見張り (テスト・本当に回る見張りの台本・フック、1215-D-6) に行の名前が無い。表は表の台本が見るので数えない
  const noWatch = rows.filter((r) => r.kind === "口" || (r.kind === "印" && !(byId.get(r.id) || []).some((x) => isWatch(x.file)))).map((r) => r.id);
  return { paper, prefixes, rows, dup, fake, marks, byId, codeOnly, bad, paperOnly, noWatch };
}

export function countsOf(m) {
  const k = (x) => m.rows.filter((r) => r.kind === x).length;
  return {
    paper: m.paper, rows: m.rows.length, mark: k("印"), words: k("口"), table: k("表"),
    withMark: m.rows.filter((r) => m.byId.has(r.id)).length,
    paperOnly: m.paperOnly.length, codeOnly: m.codeOnly.length,
    codeOnlyKinds: new Set(m.codeOnly.map((x) => x.id)).size,
    marks: m.marks.length, files: new Set(m.marks.map((x) => x.file)).size, dup: m.dup.length,
    noWatch: m.noWatch.length,
  };
}

const uniq = (a) => [...new Set(a)];
const cap = (a, n = 6) => (a.length > n ? `${a.slice(0, n).join("・")} ほか ${a.length - n}` : a.join("・"));
const esc = (s) => String(s).replace(/\|/g, "\\|");
export const mapPath = (root, paper) => path.join(root, "docs/spec/rule-map", `${paper}.md`);
export const basePath = (root, paper) => path.join(root, "scripts/rule-map", `${paper}.baseline.json`);
const countLine = (c) => `- 紙の行 ${c.rows} (印 ${c.mark}・口 ${c.words}・表 ${c.table})。印のある行 ${c.withMark}・**紙だけ (印なのにコードの印が無い) ${c.paperOnly}**・**コードだけ (紙に無い行の名前) ${c.codeOnly} か所 ${c.codeOnlyKinds} 種類**`;

/** 地図の紙の字 (書くのは writeMap、古いかを見るのは mapCheck の fresh、12-10 B14) */
export function mapText(m) {
  const c = countsOf(m);
  const out = [
    `<!-- node scripts/rule-map.mjs --paper ${m.paper} --prefix ${m.prefixes.join(",")} --write で作る。手で書き換えない。正は紙 (${m.paper}.md) とコードのコメントの印 -->`,
    `# 地図 — ${m.paper}.md の行 → コード (開発用の道具)`, "",
    `種類: 印 = コードのコメントに行の名前 (\`${m.prefixes[0]}-01\` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。`, "",
    "## 数え", "", countLine(c), ...(m.dup.length ? [`- 紙で同じ名前が 2 度: ${m.dup.join("・")}`] : []), "",
    "## 行", "", "| 行 | 種類 | 印の場所 |", "|---|---|---|",
    ...m.rows.map((r) => `| ${r.id} | ${r.kind} | ${esc(r.table ? `${r.table} (表)` : cap(uniq((m.byId.get(r.id) || []).map((x) => `${x.file}:${x.func}`)), 5)) || "—"} |`), "",
    "## 紙だけの行 (種類が 印 でコードに印が無い)", "", m.paperOnly.length ? cap(m.paperOnly, 400) : "無し", "",
    `## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) ${m.noWatch.length}`, "", m.noWatch.length ? cap(m.noWatch, 400) : "無し", "",
    "## コードだけ (紙に無い行の名前)", "",
    ...(m.codeOnly.length ? m.codeOnly.map((x) => `- ${x.id} — ${x.file}:${x.line} (${x.func})`) : ["- 無し"]), "",
  ];
  return out.join("\n");
}
/** 地図の紙を作る */
export function writeMap(root, m) {
  mkdirSync(path.dirname(mapPath(root, m.paper)), { recursive: true });
  writeFileSync(mapPath(root, m.paper), mapText(m));
}

/** 見張り ①・②。only = commit に入るファイル (root からの / 区切り)。あれば ① はそのファイルだけ、② は紙が入る時だけ */
export function mapCheck(root, m, only = null, fresh = false) {
  const stop = [], notes = [], c = countsOf(m), tag = `地図 ${m.paper}`;
  notes.push(`[知らせ ${tag}] 紙だけ ${c.paperOnly} 行・コードだけ ${c.codeOnly} か所 (${c.codeOnlyKinds} 種類)・印 ${c.marks} か所`);
  const bp = basePath(root, m.paper);
  if (!existsSync(bp)) { stop.push(`[${tag}] 控え ${path.relative(root, bp).replace(/\\/g, "/")} が無い (初めは --init)`); return { stop, notes, c }; }
  const base = JSON.parse(readFileSync(bp, "utf8"));
  // 1215-D-5: 書き直しても控えのほかの鍵 (noWatch・noWatchRows) は落とさない
  const next = { ...base, bad: { ...(base.bad || {}) }, paperOnly: base.paperOnly || [] };
  let down = false;
  const was = base.bad || {};
  for (const f of uniq([...Object.keys(m.bad), ...Object.keys(was)])) {
    if (only && !only.includes(f)) continue;
    const n = m.bad[f] || 0, b = was[f] || 0;
    if (n) next.bad[f] = n; else delete next.bad[f];
    if (n > b) stop.push(`[${tag}] ① ${f} のコメントに紙 (${m.paper}.md) に無い行の名前が ${b} → ${n}: ${uniq(m.codeOnly.filter((x) => x.file === f).map((x) => x.id)).join("・")}。紙に行を足すか名前を直す`);
    if (n < b) down = true;
  }
  const wasOnly = new Set(base.paperOnly || []), newOnly = m.paperOnly.filter((k) => !wasOnly.has(k));
  const paperIn = !only || only.includes(`docs/spec/${m.paper}.md`);
  if (paperIn && newOnly.length) stop.push(`[${tag}] ② 紙の行にコードの印が無い (紙だけ): ${cap(newOnly, 8)}。その決まりを動かすコードのコメントに行の名前を書く。言葉だけの決まりは行に 〔口〕`);
  if (paperIn && m.paperOnly.length < wasOnly.size && !newOnly.length) { next.paperOnly = m.paperOnly; down = true; }
  // ④ 見張りの無い行 (口・見張りに行の名前の無い印) の数は増やさない、減るのは通す (12-10 B16)。紙か見張りのファイルが入る時だけ見る
  const watchIn = paperIn || only.some(watchTouch);
  // 1215-D-10: にせの「から作る」の印 (表の台本が持たない名前・この紙を書かない台本・2 つ目) は止める
  if (watchIn && m.fake.length) stop.push(`[${tag}] 「から作る」の印が表の台本と合わない: ${cap(m.fake, 4)}。印は表の台本 (本当に回る物) が書く。手で足さない`);
  // 1215-D-5: 控えに数が無い時は取り直さず止める (鍵を消せば今の数で取り直せた)
  if (typeof base.noWatch !== "number") stop.push(`[${tag}] ④ 控え ${path.relative(root, bp).replace(/\\/g, "/")} に見張りの無い行の数 (noWatch) が無い。控えを元に戻す (初めは --init)`);
  else if (watchIn) {
    const wasRows = new Set(base.noWatchRows || []);
    if (m.noWatch.length > base.noWatch) stop.push(`[${tag}] ④ 見張りの無い行が ${base.noWatch} → ${m.noWatch.length} に増えた (${cap(m.noWatch.filter((k) => !wasRows.has(k)), 8) || "入れ替わり"})。その行の名前をテスト・見張りの台本に書く (見張りを 1 つ足せば別の行を足してよい)`);
    else if (m.noWatch.length < base.noWatch) { next.noWatch = m.noWatch.length; next.noWatchRows = m.noWatch; down = true; }
  }
  // index の写し (commit の見張り・check-all の置き場 exiledesk-index) では控えを書かない: 書くと写しが index と食い違い、次の commit が止まる (12-10)
  if (down && !stop.length && MIRROR.test(root)) notes.push(`[知らせ ${tag}] 紙に無い名前・紙だけ・見張りの無い行が減った (控えは作業場で node scripts/rule-map.mjs --paper ${m.paper} --prefix ${m.prefixes.join(",")} --check で書き直して一緒に commit する)`);
  else if (down && !stop.length) {
    writeFileSync(bp, JSON.stringify(next, null, 2) + "\n");
    notes.push(`[知らせ ${tag}] 紙に無い名前・紙だけが減ったので控えを書き直した (一緒に commit する)`);
  }
  const mp = mapPath(root, m.paper);
  // 地図は台本が作る物 (手で持たない)。作り直すと変わるなら fresh (丸ごとの見張り・index で回す pre-commit が --fresh を付ける) は止める、無ければ知らせだけ (作業場はほかのセッションの書きかけが混じる、12-10 B14)
  const norm = (s) => s.replace(/\r\n/g, "\n");
  if (!existsSync(mp) || norm(readFileSync(mp, "utf8")) !== norm(mapText(m))) (fresh ? stop : notes).push(`${fresh ? `[${tag}]` : `[知らせ ${tag}]`} ③ 地図の紙 docs/spec/rule-map/${m.paper}.md が古い (作り直すと変わる)。node scripts/rule-map.mjs --paper ${m.paper} --prefix ${m.prefixes.join(",")} --write で作り直して一緒に commit する`);
  return { stop, notes, c };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
  const has = (k) => process.argv.includes(k);
  // --files @<紙> = 紙の 1 行 1 つ (大きい commit で引き数が長すぎて立ち上がらなかった、12-10 B12)
  const list = (s) => (String(s || "").startsWith("@") ? readFileSync(String(s).slice(1), "utf8").split(/\r?\n/) : (s || "").split(",")).map((x) => x.trim()).filter(Boolean);
  const paper = arg("--paper"), prefixes = list(arg("--prefix"));
  if (!paper || !prefixes.length) { console.error("使い方: node scripts/rule-map.mjs --paper <紙> --prefix <D[,E]> [--dirs src,server] [--write] [--init] [--list] [--check [--files a,b]]"); process.exit(2); }
  const root = path.resolve(arg("--root") || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const dirs = arg("--dirs") ? list(arg("--dirs")) : PAPER_DIRS[paper] || CODE_DIRS;
  const m = mapOf(root, paper, prefixes, dirs);
  if (has("--write")) writeMap(root, m);
  if (has("--init")) {
    mkdirSync(path.dirname(basePath(root, paper)), { recursive: true });
    writeFileSync(basePath(root, paper), JSON.stringify({ bad: m.bad, paperOnly: m.paperOnly, noWatch: m.noWatch.length, noWatchRows: m.noWatch }, null, 2) + "\n");
    console.log("控えを作った");
  }
  if (has("--list")) for (const r of m.rows) console.log(`${r.id}\t${r.kind}\t${r.table ? r.table : uniq((m.byId.get(r.id) || []).map((x) => `${x.file}:${x.func}`)).join(" ") || "—"}\t${r.title}`);
  if (has("--check")) {
    const r0 = root.replace(/\\/g, "/").toLowerCase() + "/";
    const rel = (f) => { let x = f.replace(/\\/g, "/").replace(/^\/([a-z])\//i, "$1:/"); if (x.toLowerCase().startsWith(r0)) x = x.slice(r0.length); return x.replace(/^\.\//, ""); };
    const only = arg("--files") !== null ? list(arg("--files")).map(rel) : null;
    const { stop, notes } = mapCheck(root, m, only, has("--fresh"));
    for (const l of [...notes, ...stop]) console.log(l);
    if (!stop.length) console.log(`地図 ${paper} 落ち 0`);
    process.exit(stop.length ? 1 : 0);
  }
  if (!has("--list")) console.log(JSON.stringify(countsOf(m)));
}
