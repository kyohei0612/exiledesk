// sim-row-table.mjs — 紙 docs/spec/sim-rules-box.md の B 節 (札) を、表 src/services/simulator/tree/tree-row-table.ts から作る (段 1、12-03 夜。オーナー「機械的に管理しようルールを全て」)。
//   node scripts/sim-row-table.mjs          紙の印の間を書き直す
//   node scripts/sim-row-table.mjs --check  書き直さず、紙と違う・覆っていないマスがある・ask が残る時に知らせて 1 で終わる (見張り check-sim-rules の SR-8 が呼ぶ)
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = path.join(ROOT, "docs/spec/sim-rules-box.md");
export const BEGIN = "<!-- ROW_RULES から作る (node scripts/sim-row-table.mjs)。手で書き換えない。正は src/services/simulator/tree/tree-row-table.ts -->";
export const END = "<!-- ここまで ROW_RULES -->";

/** 表を読む (node 24 の型の削りで .ts を直に) */
export const loadTable = async (root = ROOT) => import(pathToFileURL(path.join(root, "src/services/simulator/tree/tree-row-table.ts")).href);

/** 紙の B 節の中身 (印の間) を作る */
export function blockOf(t) {
  const { SCENES, ROW_CLASSES, ROW_RULES, ROW_NOTES, ROW_PICK_ORDER, SCENE_LABEL, CLASS_LABEL, cellLabel } = t;
  const coverOf = new Map(); // "種類×場面" → B の番号
  for (const n of ROW_NOTES) for (const [cs, ss] of n.covers ?? []) for (const c of cs) for (const s of ss) coverOf.set(`${c}×${s}`, [...(coverOf.get(`${c}×${s}`) ?? []), n.id]);
  const out = [BEGIN, ""];
  out.push(`見分けの順 (箱のカード、上から最初に当たった種類): ${ROW_PICK_ORDER.map((p, i) => `${i + 1} ${p.cls === "miss" ? "外れの式 (上 6 つの種類を見分ける)" : CLASS_LABEL[p.cls]} = ${p.when}`).join(" → ")}`, "");
  out.push(`| 種類 | ${SCENES.map((s) => SCENE_LABEL[s]).join(" | ")} | 元 | コード |`, `|${"---|".repeat(SCENES.length + 3)}`);
  for (const c of ROW_CLASSES) {
    const ids = [...new Set(SCENES.flatMap((s) => coverOf.get(`${c}×${s}`) ?? []))];
    out.push(`| ${CLASS_LABEL[c]} (${c}) | ${SCENES.map((s) => cellLabel(ROW_RULES[c][s])).join(" | ")} | ${ids.join("・") || "—"} | ○ |`);
  }
  out.push("", "| # | 場面 | 箱 | どうなる | 元 | コード |", "|---|---|---|---|---|---|");
  for (const n of ROW_NOTES) out.push(`| ${n.id} | ${n.scene} | ${n.box} | ${n.how}${n.covers ? "" : " (札の表の外。段 3 で見せ方の表へ)"} | ${n.src} | ${n.code} |`);
  out.push("", END);
  return out.join("\n");
}

/** 落ち: 覆っていないマス・ask のマス */
export function gapsOf(t) {
  const { SCENES, ROW_CLASSES, ROW_RULES, ROW_NOTES } = t;
  const covered = new Set();
  for (const n of ROW_NOTES) for (const [cs, ss] of n.covers ?? []) for (const c of cs) for (const s of ss) covered.add(`${c}×${s}`);
  const uncovered = [], ask = [];
  for (const c of ROW_CLASSES) for (const s of SCENES) {
    if (!covered.has(`${c}×${s}`)) uncovered.push(`${c}×${s}`);
    if (ROW_RULES[c][s].look === "ask") ask.push({ cell: `${c}×${s}`, flag: ROW_RULES[c][s].flag ?? "" });
  }
  return { uncovered, ask };
}

/** 紙の今の印の間 (無ければ null) */
export function paperBlockOf(text) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  return a < 0 || b < a ? null : text.slice(a, b + END.length).split(nl).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t = await loadTable();
  const want = blockOf(t), { uncovered, ask } = gapsOf(t);
  const text = readFileSync(PAPER, "utf8"), nl = text.includes("\r\n") ? "\r\n" : "\n";
  const have = paperBlockOf(text);
  if (process.argv.includes("--check")) {
    const bad = [];
    if (have === null) bad.push(`紙 ${path.relative(ROOT, PAPER)} に印 (${BEGIN.slice(0, 24)}…) が無い`);
    else if (have !== want) bad.push("紙の B 節が表 tree-row-table.ts と違う (node scripts/sim-row-table.mjs で作り直す。手で書き換えない)");
    if (uncovered.length) bad.push(`紙の行 (ROW_NOTES の covers) が覆っていないマス ${uncovered.length}: ${uncovered.join("・")}`);
    for (const b of bad) console.log(`[札の表] ${b}`);
    if (ask.length) console.log(`[札の表] 決まっていないマス (ask) ${ask.length}: ${ask.map((x) => `${x.cell} (${x.flag})`).join("・")}`);
    process.exit(bad.length ? 1 : 0);
  }
  if (uncovered.length) { console.log(`[札の表] 紙の行が覆っていないマス ${uncovered.length}: ${uncovered.join("・")} (ROW_NOTES に行を足す)`); process.exit(1); }
  const head = "### B. 札 (見せ方)";
  let next;
  if (have !== null) next = text.replace(text.slice(text.indexOf(BEGIN), text.indexOf(END) + END.length), want.split("\n").join(nl));
  else {
    // 初めて: 見出しの次の行から、次の ### の前までを印の間に置き換える
    const h = text.indexOf(head), s = text.indexOf(nl, h) + nl.length, e = text.indexOf(`${nl}### `, s);
    if (h < 0 || e < 0) { console.log("[札の表] 紙の B 節の見出しが見つからない"); process.exit(1); }
    next = text.slice(0, s) + want.split("\n").join(nl) + nl + text.slice(e);
  }
  writeFileSync(PAPER, next);
  console.log(`紙の B 節を作った (種類 ${t.ROW_CLASSES.length} × 場面 ${t.SCENES.length}、行 ${t.ROW_NOTES.length}、ask ${ask.length})`);
}
