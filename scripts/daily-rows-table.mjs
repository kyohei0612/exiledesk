// daily-rows-table.mjs — 設計図 docs/spec/daily.md の 6 行 (D-03g・D-04・D-05・D-39g・D-58d・D-101) を、表 src/views/daily/daily-rows-table.ts とコードから作る (12-04 デイリー部長、ブラック 263 の頼み)。
//   node scripts/daily-rows-table.mjs          紙の印の間を書き直す
//   node scripts/daily-rows-table.mjs --check  書き直さず、紙が表と違う・表がコードと合わない時に「[表 daily 行]」で知らせて 1 で終わる
// 表がコードと合うかも見る: 曜日の部位の札 (daily-gen の SLOTS)・今ベースのある種類 (エンジン)・まだ無い種類が入った・
//   運の門の日 (シミュ tree-run-field.ts の ALIGN_FROM と表 DAY_GATES.align)・手の系統の例 (シミュの handFamily)・フラクチャー禁止の表の形。
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。束ねるので 1 回 0.6 秒ほど。
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEAD = "[表 daily 行]";
/** [紙の行, 印の名前] (印の名前は表の定数の名前) */
export const BLOCKS = [["D-03g", "NO_FRAC_AIMS"], ["D-04", "TIER_RULE"], ["D-05", "WEEK_SLOTS"], ["D-39g", "COURSE_MARKS"], ["D-58d", "ALIGN_FAMILY"], ["D-101", "TITLES"]];
export const beginOf = (name) => `<!-- ${name} から作る (node scripts/daily-rows-table.mjs)。手で書き換えない。正は src/views/daily/daily-rows-table.ts -->`;
export const endOf = (name) => `<!-- ここまで ${name} -->`;

/** D-05 の曜日の表 */
function weekTable(K) {
  const out = ["", "| 曜日 | 部位 | 今ベースのある部位 |", "|---|---|---|"];
  K.WEEK_SLOTS.forEach((s, i) => {
    const extra = [
      s.notYet?.length ? `${s.notYet.join("・")} はエンジンの部位の表 \`item-classes.json\` の engine に無いので今は山に入らない。入れば自動で入る。作る時に \`modListFor\` で確かめる` : "",
      s.note ?? "",
    ].filter(Boolean);
    out.push(`| ${s.day} | ${s.ja} | ${K.classes[i].join("・")}${extra.length ? ` (${extra.join("。")})` : ""} |`);
  });
  out.push("");
  return out;
}

/** 印の間の中身 (印の行も入れる) */
export function blockOf(K, row, name) {
  const text = row === "D-101" ? K.rowText[row](K.titles) : K.rowText[row]();
  return [beginOf(name), text, ...(row === "D-05" ? weekTable(K) : []), endOf(name)].join("\n");
}

/** 表とコードの落ち */
export function gapsOf(K) {
  const out = [];
  K.WEEK_SLOTS.forEach((s, i) => {
    const [ja, en] = K.slotLabels[i] ?? [];
    if (ja !== s.ja || en !== s.en) out.push(`曜日 ${s.day} の札が daily-gen の SLOTS と違う`);
    if (!K.classes[i]?.length) out.push(`曜日 ${s.day} (${s.ja}) に今ベースのある種類が 1 つも無い`);
    for (const k of s.notYet ?? []) if (K.engineClasses.includes(k)) out.push(`曜日 ${s.day} の notYet の ${k} はエンジンに入った (表の notYet から外す)`);
  });
  if (K.WEEK_SLOTS.length !== 7) out.push(`曜日の部位が 7 つでない (${K.WEEK_SLOTS.length})`);
  for (const [d, r] of Object.entries(K.NO_FRAC_AIMS)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d)) out.push(`フラクチャー禁止の日の形が違う: ${d}`);
    if (!r.mods.length || r.mods.some((m) => !/^[A-Za-z_]+\/\w+$/.test(m))) out.push(`フラクチャー禁止 ${d} の MOD の形が違う`);
    if (r.note.some((n) => !n.trim())) out.push(`フラクチャー禁止 ${d} の注意書きが空`);
  }
  const t = K.TIER_RULE;
  if (!/^\d{4}-\d\d-\d\d$/.test(t.from)) out.push(`段の下限の日の形が違う: ${t.from}`);
  if (!(t.skill <= t.floor && t.floor <= t.easy)) out.push(`段の並びが違う (スキル ${t.skill} ≤ ハード ${t.floor} ≤ 初心者 ${t.easy} のはず)`);
  const rows = Object.values(K.COURSE_MARKS).map((m) => m.row);
  if (new Set(rows).size !== rows.length || Object.values(K.COURSE_MARKS).some((m) => m.row === m.first)) out.push("師範代・見習いの表のコースが重なる");
  if (K.alignCode !== K.alignGate.from) out.push(`運の門の日: シミュの ALIGN_FROM (${K.alignCode}) と表 DAY_GATES.align (${K.alignGate.from}) が違う`);
  for (const [k, f] of K.ALIGN_FAMILY) { const got = K.familyOf(k); if (got !== f) out.push(`手の系統の例: ${k} は表で ${f}、シミュの handFamily では ${got}`); }
  return out;
}

/** 紙の印の間を全部差し替えた全文と、印の無い行 */
export function paperWith(text, K, nl = "\n") {
  let next = text;
  const missing = [];
  for (const [row, name] of BLOCKS) {
    const a = next.indexOf(`<!-- ${name} から作る`), end = endOf(name), b = next.indexOf(end, a);
    if (a < 0 || b < 0) { missing.push(`${row} (${name})`); continue; }
    next = next.slice(0, a) + blockOf(K, row, name).replace(/\n/g, nl) + next.slice(b + end.length);
  }
  return { next, missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root");
  const root = path.resolve(i >= 0 ? process.argv[i + 1] : ROOT);
  const paper = path.join(root, "docs/spec/daily.md");
  const { K } = await bundleEntry(path.join(root, "scripts/_daily-rows-entry.ts"));
  const text = readFileSync(paper, "utf8");
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const { next, missing } = paperWith(text, K, nl);
  const gaps = [...gapsOf(K), ...missing.map((m) => `紙 daily.md に ${m} の印 (から作る 〜 ここまで) が無い`)];
  if (process.argv.includes("--check")) {
    const bad = [...gaps.map((g) => `${HEAD} ${g}`), ...(next !== text ? [`${HEAD} 紙の 6 行 (D-03g・D-04・D-05・D-39g・D-58d・D-101) が表と違う (node scripts/daily-rows-table.mjs で作り直す)`] : [])];
    for (const l of bad) console.log(l);
    if (!bad.length) console.log("表 daily 行 落ち 0");
    process.exit(bad.length ? 1 : 0);
  }
  for (const g of gaps) console.log(`${HEAD} ${g}`);
  if (next !== text) { writeFileSync(paper, next); console.log("紙の行を作り直した"); } else console.log("紙の行は表と同じ");
}
