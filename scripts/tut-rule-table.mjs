// tut-rule-table.mjs — 紙 docs/spec/tutorial.md の表を、コードの表から作る (段 3、12-04。オーナー 12-03 夜「機械的に管理しようルールを全て」、お手本は sim-row-table.mjs)。
//   node scripts/tut-rule-table.mjs          紙の印の間を書き直す
//   node scripts/tut-rule-table.mjs --check  書き直さず、紙と違う・並びがずれた・目印が消えた時に知らせて 1 で終わる
// 作る節 (正はコードの側。紙の印の間は手で書き換えない):
//   ROWS    = T-21 の道の表と「済みの判定」の表。正は src/views/simulator/tutorial/tut-rule-table.ts (TUT_ROWS・DONE_RULES) と src/data/sim-tutorial.json の steps
//   COURSES = T-07 の公開の表。正は src/services/tutorial/course-release.ts (RELEASED・REVIEW) と topic-courses*.ts のコース
// ほかの見張り (--check だけ):
//   T-21 の行の「表は n 段・…段目は並びから外れて m 段」が表と JSON の数と合う
//   T-13 の目印 [data-…] が src の中に今もある (紙の中身が今の動きと合うかの穴 1)
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argRoot = process.argv.indexOf("--root");
const root = argRoot > 0 ? path.resolve(process.argv[argRoot + 1]) : ROOT;
const PAPER = path.join(root, "docs/spec/tutorial.md");
const say = (s) => console.log(`[チュートリアルの表] ${s}`);

export const MARKS = {
  rows: {
    begin: "<!-- TUT_ROWS から作る (node scripts/tut-rule-table.mjs)。手で書き換えない。正は src/views/simulator/tutorial/tut-rule-table.ts と src/data/sim-tutorial.json -->",
    end: "<!-- ここまで TUT_ROWS -->",
  },
  courses: {
    begin: "<!-- 公開の表 から作る (node scripts/tut-rule-table.mjs)。手で書き換えない。正は src/services/tutorial/course-release.ts -->",
    end: "<!-- ここまで 公開の表 -->",
  },
};

export const loadTable = async (r = root) => import(pathToFileURL(path.join(r, "src/views/simulator/tutorial/tut-rule-table.ts")).href);
export const loadSteps = (r = root) => JSON.parse(readFileSync(path.join(r, "src/data/sim-tutorial.json"), "utf8")).steps;
const cell = (s) => String(s).replace(/\|/g, "\\|");
const roleName = (b) => (b === "start" ? "スタート" : b);

/** 表と JSON の食い違い (並び・箱・種類) */
export function driftOf(t, steps) {
  const bad = [];
  const rowSteps = t.TUT_ROWS.filter((r) => r.step).map((r) => r.step);
  const ids = steps.map((s) => s.id);
  if (rowSteps.join(",") !== ids.join(",")) bad.push(`表 TUT_ROWS の並び (${rowSteps.join("・")}) が JSON の steps (${ids.join("・")}) と違う`);
  t.TUT_ROWS.forEach((r, i) => { if (r.n !== i + 1) bad.push(`表 TUT_ROWS の ${i + 1} 行目の番号が ${r.n}`); });
  for (const r of t.TUT_ROWS) {
    const st = steps.find((s) => s.id === r.step);
    if (st?.box && r.box !== roleName(st.box)) bad.push(`${r.n} 段 (${r.step}) の箱が表は「${r.box}」、JSON は「${roleName(st.box)}」`);
  }
  for (const s of steps) if (!t.DONE_RULES[s.kind]) bad.push(`JSON の手順 ${s.id} の種類 ${s.kind} が済みの判定の表 DONE_RULES に無い`);
  return bad;
}

/** ROWS の節 (印の間) */
export function rowsBlock(t, steps) {
  const { begin, end } = MARKS.rows;
  const out = [begin, "", "| # | 何を教える | 箱 | 押す所 (光らせる所) | 結果と自動のつながり | 並び (JSON の手順) |", "|---|---|---|---|---|---|"];
  for (const r of t.TUT_ROWS) out.push(`| ${r.n} | ${cell(r.teach)} | ${cell(r.box)} | ${cell(r.press)} | ${cell(r.result)} | ${r.step ? `\`${r.step}\`` : `外す (${cell(r.out)})`} |`);
  const used = [...new Set(steps.map((s) => s.kind))];
  out.push("", "済みの判定 (T-10。札の「n / 全部」の n = 並びの頭から見て最初の済んでいない手順。判定は use-sim-tutorial.ts の DONE):", "",
    "| 種類 | 済み | コード | 今の並びで使う |", "|---|---|---|---|");
  for (const [k, v] of Object.entries(t.DONE_RULES)) out.push(`| ${k} | ${cell(v.done)} | ${cell(v.code)} | ${used.includes(k) ? steps.filter((s) => s.kind === k).length + " 段" : "—"} |`);
  out.push("", end);
  return out.join("\n");
}

/** コースの一覧 (topic-courses*.ts の id・段・題) と公開の表 */
export function coursesOf(r = root) {
  const dir = path.join(r, "src/services/tutorial");
  const files = readdirSync(dir).filter((f) => /^topic-courses.*\.ts$/.test(f)).sort((a, b) => a.length - b.length || a.localeCompare(b));
  const list = [];
  for (const f of files) for (const m of readFileSync(path.join(dir, f), "utf8").matchAll(/id: "([^"]+)", level: (\d+), title: \["([^"]+)"/g)) list.push({ id: m[1], level: Number(m[2]), title: m[3], file: f });
  const rel = readFileSync(path.join(dir, "course-release.ts"), "utf8");
  const setOf = (name) => { const m = new RegExp(`export const ${name} = new Set(?:<string>)?\\(\\[([^\\]]*)\\]`).exec(rel); return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : null; };
  return { list, released: setOf("RELEASED"), review: setOf("REVIEW") };
}
export function coursesBlock(c) {
  const { begin, end } = MARKS.courses;
  const out = [begin, "", `コース ${c.list.length} 本 (本番に出す ${c.list.filter((x) => c.released.includes(x.id)).length} 本・OK 待ち ${c.review.length} 本)。手元の dev (1440) は全部出す。`, "",
    "| コース (id) | 題 | 段 | 本番・1460・1461 | 1461 だけ (REVIEW) |", "|---|---|---|---|---|"];
  for (const x of c.list) out.push(`| ${x.id} | ${cell(x.title)} | ${x.level} | ${c.released.includes(x.id) ? "出す" : "出さない"} | ${c.review.includes(x.id) ? "出す" : "—"} |`);
  out.push("", end);
  return out.join("\n");
}
export function courseDrift(c) {
  const bad = [];
  if (!c.released || !c.review) bad.push("course-release.ts の RELEASED / REVIEW が読めない (台本の読み方を直す)");
  const ids = c.list.map((x) => x.id);
  for (const id of [...(c.released ?? []), ...(c.review ?? [])]) if (!ids.includes(id)) bad.push(`公開の表のコース ${id} が topic-courses*.ts に無い`);
  return bad;
}

/** 紙の T-13 の目印で src に無い物 */
export function lostMarks(text, r = root) {
  const line = text.split(/\r?\n/).find((l) => l.startsWith("- **T-13 ")) ?? "";
  const marks = [...new Set([...line.matchAll(/\[(data-[a-z-]+)/g)].map((m) => m[1]))];
  const src = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(vue|ts)$/.test(f)) src.push(readFileSync(p, "utf8")); } };
  walk(path.join(r, "src"));
  const all = src.join("\n");
  return { marks, lost: marks.filter((m) => !new RegExp(`${m}(?![a-z-])`).test(all)) };
}

/** T-21 の行の数の言葉 */
export function countWord(t, steps) {
  const outs = t.TUT_ROWS.filter((r) => r.out).map((r) => r.n);
  return `表は ${t.TUT_ROWS.length} 段・${outs.join("・")} 段目は並びから外れて ${steps.length} 段`;
}

const nlOf = (text) => (text.includes("\r\n") ? "\r\n" : "\n");
const blockIn = (text, m) => { const a = text.indexOf(m.begin), b = text.indexOf(m.end); return a < 0 || b < a ? null : text.slice(a, b + m.end.length).split(nlOf(text)).join("\n"); };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t = await loadTable(), steps = loadSteps(), c = coursesOf();
  const want = { rows: rowsBlock(t, steps), courses: coursesBlock(c) };
  let text = readFileSync(PAPER, "utf8");
  const nl = nlOf(text);
  const bad = [...driftOf(t, steps), ...courseDrift(c)];
  if (process.argv.includes("--check")) {
    for (const k of Object.keys(MARKS)) {
      const have = blockIn(text, MARKS[k]);
      if (have === null) bad.push(`紙に印 (${MARKS[k].begin.slice(0, 20)}…) が無い`);
      else if (have !== want[k]) bad.push(`紙の ${k === "rows" ? "T-21 の道の表・済みの判定" : "T-07 の公開の表"} がコードの表と違う (node scripts/tut-rule-table.mjs で作り直す。手で書き換えない)`);
    }
    const cw = countWord(t, steps);
    if (!text.includes(cw)) bad.push(`T-21 の行に「${cw}」が無い (段の数が表と JSON に合わない)`);
    const { marks, lost } = lostMarks(text);
    if (lost.length) bad.push(`T-13 の目印で src に無い物 ${lost.length}: ${lost.join("・")} (目印を変えた commit は U-17 の 6)`);
    for (const b of bad) say(b);
    console.log(`[知らせ] 道 ${t.TUT_ROWS.length} 段 (並び ${steps.length})・済みの判定 ${Object.keys(t.DONE_RULES).length} 種類・コース ${c.list.length} 本・T-13 の目印 ${marks.length} (無い ${lost.length})`);
    process.exit(bad.length ? 1 : 0);
  }
  if (bad.length) { for (const b of bad) say(b); process.exit(1); }
  // 初めて: ROWS は T-21 の表 (「| # | 何を教える」の行から表の終わりまで) を、COURSES は公開の決まりの節の終わり (A の最後の行) の次に置く
  if (blockIn(text, MARKS.rows) === null) {
    const lines = text.split(nl), h = lines.findIndex((l) => l.startsWith("| # | 何を教える"));
    if (h < 0) { say("T-21 の表の見出しが見つからない"); process.exit(1); }
    let e = h; while (e + 1 < lines.length && lines[e + 1].startsWith("|")) e++;
    lines.splice(h, e - h + 1, ...want.rows.split("\n"));
    text = lines.join(nl);
  }
  if (blockIn(text, MARKS.courses) === null) {
    const lines = text.split(nl), h = lines.findIndex((l) => l.startsWith("- **T-08 "));
    if (h < 0) { say("T-08 の行が見つからない"); process.exit(1); }
    lines.splice(h + 1, 0, "", ...want.courses.split("\n"));
    text = lines.join(nl);
  }
  for (const k of Object.keys(MARKS)) { const a = text.indexOf(MARKS[k].begin), b = text.indexOf(MARKS[k].end) + MARKS[k].end.length; text = text.slice(0, a) + want[k].split("\n").join(nl) + text.slice(b); }
  writeFileSync(PAPER, text);
  console.log(`紙の表を作った (道 ${t.TUT_ROWS.length} 段・並び ${steps.length}・済みの判定 ${Object.keys(t.DONE_RULES).length} 種類・コース ${c.list.length} 本)`);
}
