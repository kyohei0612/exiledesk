// emu-rule-table.mjs — 紙 docs/spec/emu.md の ③ H 節 (数と分け) を、表 src/state/emulator/emu-rule-table.ts から作る (段 3、12-04 エミュ部長。オーナー 12-03 夜「機械的に管理しようルールを全て」)。
//   node scripts/emu-rule-table.mjs          紙の印の間を書き直す (無ければ ③ の G 節の後ろに H 節を足す)
//   node scripts/emu-rule-table.mjs --check  書き直さず、紙の H 節が表と違う・紙の行の文の数が表と違う時に知らせて 1 で終わる
// 正は表のファイル (持ち場の外の数はそのファイルの `export const <名前> = <値>`)。紙の印の間は手で書き換えない (次に作り直すと消える)。
// 紙の行の文の数 (例 M-31「上位 5 を出し」) も表と突き合わせる: 表の数を変えたら、紙の行の文も同じ commit で直す (穴 1: 紙の中身が今の動きと合うか)。
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = "docs/spec/emu.md";
const TABLE = "src/state/emulator/emu-rule-table.ts";
export const BEGIN = `<!-- EMU_RULES から作る (node scripts/emu-rule-table.mjs)。手で書き換えない。正は ${TABLE} (持ち場の外の数はそれぞれのファイル) -->`;
export const END = "<!-- ここまで EMU_RULES -->";
const HEAD = "### H. 数と分け (表から作る)";

/** 表を読む (node 24 の型の削りで .ts を直に) */
export const loadTable = async (root = ROOT) => import(pathToFileURL(path.join(root, TABLE)).href);

/** 持ち場の外のファイルの数 (`export const NAME = 0.002;` の形だけ読む) */
export function outsideValue(root, o) {
  const text = readFileSync(path.join(root, o.file), "utf8");
  const m = new RegExp(`export const ${o.name}\\s*(?::\\s*\\w+\\s*)?=\\s*([0-9.]+)\\s*;`).exec(text);
  if (!m) throw new Error(`${o.file} に export const ${o.name} = <数> が無い`);
  return Number(m[1]);
}

const fmtVal = (v) => (Array.isArray(v) ? v.map((x) => x.toLocaleString("en-US")).join(" / ") : String(v));
/** 紙の行の文に入っているはずの言い回し */
const wordsOf = (w, v) => w.replace("{v}", String(v)).replace("{list}", Array.isArray(v) ? fmtVal(v) : String(v)).replace("{pct}", `${Math.round(v * 1000) / 10}%`);

/** 数の行 (表の中の数 + 持ち場の外の数) */
export function numsOf(t, root = ROOT) {
  return [
    ...t.TABLE_NUMS.map((n) => ({ ...n, src: path.basename(TABLE) })),
    ...t.OUTSIDE_NUMS.map((o) => ({ name: o.name, value: outsideValue(root, o), row: o.row, what: o.what, words: o.words, src: o.file })),
  ];
}

/** 紙の H 節の中身 (印の間) */
export function blockOf(t, root = ROOT) {
  const out = [BEGIN, ""];
  out.push("| 数 | 値 | 何 | 紙の行 | 正 |", "|---|---|---|---|---|");
  for (const n of numsOf(t, root)) out.push(`| ${n.name} | ${fmtVal(n.value)} | ${n.what} | ${n.row} | ${n.src} |`);
  out.push("");
  out.push(`- M-31 の並び: ${t.AIM_ORDER.map((x, i) => `${i + 1} ${x}`).join(" → ")}。`);
  out.push(`- M-31 出さない行: ${t.AIM_HIDE.join("・")}。`);
  out.push(`- M-31b 当たりの式 (エンジンの aimHits に渡す設定): ${Object.entries(t.AIM_ODDS.hit).map(([k, on]) => `${k} = ${on ? "入" : "切"} (${t.HIT_LABEL[k]})`).join("・")}。`);
  out.push("", "M-31 行を開いた時の「数えた回し方」の文 (エンジンの aimChainMode ごと。〈名前〉= 打ち方の名前、〈お告げ〉= お告げを掛けた打ち方だけ「" + t.AIM_HOW_OMEN[0] + "」):", "");
  out.push("| 回し方 | 文 |", "|---|---|");
  for (const m of t.AIM_MODES) out.push(`| ${m} | ${t.AIM_HOW[m]("〈名前〉", "〈お告げ〉")[0]} |`);
  out.push("", END);
  return out.join("\n");
}

/** 紙の行の文 (箇条の 1 行目) */
function rowText(text, id) {
  const m = new RegExp(`^\\s*- \\*\\*${id.replace(/-/g, "\\-")}\\b[^\\n]*`, "m").exec(text);
  return m ? m[0] : null;
}

/** 紙の行の文の数が表と違う所 */
export function wordGaps(t, text, root = ROOT) {
  const bad = [];
  for (const n of numsOf(t, root)) {
    if (!n.words) continue;
    const line = rowText(text, n.row), want = wordsOf(n.words, n.value);
    if (line === null) bad.push(`${n.row} の行が紙に無い (${n.name})`);
    else if (!line.includes(want)) bad.push(`${n.row} の文に「${want}」が無い (${n.name} = ${fmtVal(n.value)}。表の数を変えたら紙の行の文も直す)`);
  }
  return bad;
}

/** 紙の今の印の間 (無ければ null) */
export function paperBlockOf(text) {
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  return a < 0 || b < a ? null : text.slice(a, b + END.length).split(/\r?\n/).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t = await loadTable();
  const want = blockOf(t);
  const file = path.join(ROOT, PAPER), text = readFileSync(file, "utf8"), nl = text.includes("\r\n") ? "\r\n" : "\n";
  const have = paperBlockOf(text);
  const gaps = wordGaps(t, text);
  if (process.argv.includes("--check")) {
    const bad = [];
    if (have === null) bad.push(`紙 ${PAPER} に H 節の印が無い (node scripts/emu-rule-table.mjs で作る)`);
    else if (have !== want) bad.push(`紙の H 節が表 ${TABLE} と違う (node scripts/emu-rule-table.mjs で作り直す。手で書き換えない)`);
    bad.push(...gaps);
    for (const b of bad) console.log(`[エミュの表] ${b}`);
    if (!bad.length) console.log("[エミュの表] 紙の H 節と行の文の数は表と同じ");
    process.exit(bad.length ? 1 : 0);
  }
  let next;
  if (have !== null) next = text.slice(0, text.indexOf(BEGIN)) + want.split("\n").join(nl) + text.slice(text.indexOf(END) + END.length);
  else {
    // 初めて: ③ の最後の節の後ろ (「## ④」の前) に H 節を足す
    const at = text.indexOf(`${nl}## ④`);
    if (at < 0) { console.log("[エミュの表] 紙の「## ④」が見つからない"); process.exit(1); }
    next = text.slice(0, at) + nl + HEAD + nl + nl + want.split("\n").join(nl) + nl + text.slice(at);
  }
  writeFileSync(file, next);
  console.log(`紙の H 節を作った (数 ${numsOf(t).length}、回し方 ${t.AIM_MODES.length})`);
  for (const g of gaps) console.log(`[エミュの表] ${g}`);
}
