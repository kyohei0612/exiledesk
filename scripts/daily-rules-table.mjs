// daily-rules-table.mjs — 設計図 docs/spec/daily.md の「表から作る」節 (日の門・コースの時計) を、表 src/views/daily/daily-rules-table.ts から作る (段 1・3、12-04 デイリー部長)。
//   node scripts/daily-rules-table.mjs          紙の印の間を書き直す
//   node scripts/daily-rules-table.mjs --check  書き直さず、紙と違う・門の日が逆順・コースの欄が空の時に知らせて 1 で終わる
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BEGIN = "<!-- DAY_GATES から作る (node scripts/daily-rules-table.mjs)。手で書き換えない。正は src/views/daily/daily-rules-table.ts -->";
export const END = "<!-- ここまで DAY_GATES -->";

/** 表を読む (node 24 の型の削りで .ts を直に。表のファイルは何も import しない) */
export const loadTable = async (root = ROOT) => import(pathToFileURL(path.join(root, "src/views/daily/daily-rules-table.ts")).href);

const esc = (s) => String(s).replace(/\|/g, "\\|");

/** 紙の節の中身 (印の間) */
export function blockOf(t) {
  const { DAY_GATES, COURSE_CLOCK, SUBMIT_GRACE_MS, RANK_LINE } = t;
  const out = [BEGIN, ""];
  out.push("日の門 (用語 ②): 門の日より前のお題 (締めた日の見せ方・検算) は「門の前」のまま。開発版の扱いは門を見る関数のとおり。", "");
  out.push("| 門 (定数) | 効くお題の日 | 決まり | 門の前 | 門の日から | 門を見る所 |", "|---|---|---|---|---|---|");
  for (const g of Object.values(DAY_GATES)) {
    const days = g.until ? `${g.from} 〜 ${g.until.day} (${g.until.name})` : `${g.from} から`;
    out.push(`| \`${g.name}\` | ${days} | ${esc(g.rule)} | ${esc(g.before)} | ${esc(g.after)} | ${esc(g.at)} |`);
  }
  out.push("", "コースの時計 (画面 daily-time.ts とサーバー server/live/src/daily/time.ts が同じ表を読む):", "");
  out.push("| コース (表の名前) | 挑戦の時間 | 始めの締め切り (JST) | 決まり |", "|---|---|---|---|");
  for (const [id, c] of Object.entries(COURSE_CLOCK)) out.push(`| ${esc(c.ja)} (${id}) | ${c.limitMin == null ? "始めた日の次の 16:00 まで" : `${c.limitMin} 分`} | ${c.closeAt} | ${esc(c.rule)} |`);
  out.push("", `提出は時間の終わり + ${SUBMIT_GRACE_MS / 1000} 秒まで受ける。順位の解決は完成率 ${RANK_LINE.solveRate}% 以上。`, "", END);
  return out.join("\n");
}

/** 落ち: 門の日の形・順、コースの欄 */
export function gapsOf(t) {
  const out = [];
  const gates = Object.values(t.DAY_GATES);
  for (const g of gates) {
    if (!/^\d{4}-\d\d-\d\d$/.test(g.from)) out.push(`門 ${g.name} の日の形が違う: ${g.from}`);
    if (g.until && g.until.day < g.from) out.push(`門 ${g.name} の終わりが始めより前`);
    for (const k of ["rule", "before", "after", "at"]) if (!String(g[k] ?? "").trim()) out.push(`門 ${g.name} の ${k} が空`);
  }
  for (let i = 1; i < gates.length; i++) if (gates[i].from < gates[i - 1].from) out.push(`門は日付の順に並べる: ${gates[i - 1].name} → ${gates[i].name}`);
  for (const [id, c] of Object.entries(t.COURSE_CLOCK)) if (!/^\d\d:\d\d$/.test(c.closeAt)) out.push(`コース ${id} の締め切りの形が違う: ${c.closeAt}`);
  return out;
}

/** 紙の印の間を差し替えた全文 (印が無ければ null) */
export function paperWith(text, block) {
  const a = text.indexOf("<!-- DAY_GATES から作る"), b = text.indexOf(END);
  if (a < 0 || b < 0 || b < a) return null;
  return text.slice(0, a) + block + text.slice(b + END.length);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root");
  const root = path.resolve(i >= 0 ? process.argv[i + 1] : ROOT);
  const paper = path.join(root, "docs/spec/daily.md");
  const t = await loadTable(root);
  const text = readFileSync(paper, "utf8");
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const next = paperWith(text, blockOf(t).replace(/\n/g, nl));
  const gaps = gapsOf(t);
  if (next == null) { console.log("[表 daily] 紙 docs/spec/daily.md に印 (DAY_GATES から作る 〜 ここまで DAY_GATES) が無い"); process.exit(1); }
  if (process.argv.includes("--check")) {
    const bad = [...gaps.map((g) => `[表 daily] ${g}`), ...(next !== text ? ["[表 daily] 紙の日の門・コースの時計の節が表と違う (node scripts/daily-rules-table.mjs で作り直す)"] : [])];
    for (const l of bad) console.log(l);
    if (!bad.length) console.log("表 daily 落ち 0");
    process.exit(bad.length ? 1 : 0);
  }
  for (const g of gaps) console.log(`[表 daily] ${g}`);
  if (next !== text) { writeFileSync(paper, next); console.log("紙の節を作り直した"); } else console.log("紙の節は表と同じ");
}
