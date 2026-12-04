// check-sim-rows.mjs — 札の表の見張り (段 1、12-03 夜。オーナー「機械的に管理しようルールを全て」・ブラック 262 の揉み)。読むだけ (控えが減った時だけ控えを書き直す)。
//   SR-8 紙 sim-rules-box.md の B 節 (印の間) が表 tree-row-table.ts から作った物と違う・紙の行 (ROW_NOTES の covers) が覆っていないマスがある → 止める
//   SR-9 札のファイルで札を直に作る所 (`tone: "`) が控え scripts/check-sim-rows.baseline.json より増えた → 止める。減ったら控えを書き直す (上げる道は作らない)。
//       その行に「表の外: <なぜ> (オーナー mm-dd)」の印があれば数えない。印の数は毎回知らせる (止めない。段 1 の終わりで 0 が目標)
//   ask 決まっていないマス: 数を知らせる。そのマスのスイッチが本番の表 (release-flags.ts の RELEASED) に入っていれば止める (出さない)
//   SR-12 話の紙の例外の表の 1 行の合計が 300 字を超えた → 知らせる (止めない、オーナー 12-03 夜)
//   SR-13 表 tree-box-table から作る紙の節 (view H・end F・hand-table C、段 3・4) が表と違う・紙の行が覆っていない種類 / 列 / 手がある → 止める。ask の種類は知らせる
// 使い方: node scripts/check-sim-rows.mjs [--root <dir>]   止める行は「[札の表]」、知らせは「[知らせ」で始まる。止める行があれば exit 1。
//   フック (exiledesk-guard) が、表・札のファイル・紙 box・スイッチの表の入った commit で回す。check-sim-rules も SR-12 の知らせに使う
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const TAG_FILES = ["src/views/simulator/tree/tree-row-tags.ts", "src/views/simulator/tree/tree-gone-tags.ts", "src/views/simulator/tree/tree-gone-named.ts", "src/views/simulator/tree/box-card.ts",
  // 段 3: 小札の 3 ファイル (削減の印・道の MOD・完成形の札)。字と色は表 tree-box-table の SMALL_TAGS
  "src/views/simulator/tree/tree-whittle-marks.ts", "src/views/simulator/tree/tree-way-mods.ts", "src/views/simulator/tree/use-goal-shown.ts"];
const OUTSIDE = /表の外[:：]/;
const TONE = /tone: "/g;
export const ROW_LIMIT = 300;

/** 札のファイルの数え: 札を直に作る所 (印の行は除く) と印の場所 */
export function tagCounts(root) {
  const counts = {}, marks = [];
  for (const f of TAG_FILES) {
    const p = path.join(root, f);
    if (!existsSync(p)) continue;
    const lines = readFileSync(p, "utf8").split(/\r?\n/);
    let n = 0;
    lines.forEach((ln, i) => {
      if (OUTSIDE.test(ln)) { marks.push(`${f}:${i + 1}`); return; }
      // 印は 1 行上のコメントでもよい (長い行の前に置く)
      if (i > 0 && OUTSIDE.test(lines[i - 1]) && /^\s*\/\//.test(lines[i - 1])) return;
      n += (ln.match(TONE) || []).length;
    });
    counts[f] = n;
  }
  return { counts, marks };
}

/** 話の紙の例外の表で 1 行の合計が長い行 (SR-12) */
export function longRows(root, files = null) {
  const spec = path.join(root, "docs/spec"), out = [];
  for (const f of readdirSync(spec).filter((x) => /^sim-rules-.*\.md$/.test(x) && (!files || files.includes(x)))) {
    for (const ln of readFileSync(path.join(spec, f), "utf8").split(/\r?\n/)) {
      const m = /^\| ([A-Z]\d+[a-z]?) \|/.exec(ln);
      if (!m) continue;
      const len = ln.split("|").slice(2, -1).join("").replace(/\s+/g, " ").trim().length;
      if (len > ROW_LIMIT) out.push(`${f} ${m[1]} ${len} 字`);
    }
  }
  return out;
}

export async function rowsCheck(root) {
  const stop = [], notes = [];
  const { blockOf, gapsOf, paperBlockOf, loadTable } = await import(pathToFileURL(path.join(root, "scripts/sim-row-table.mjs")).href);
  const t = await loadTable(root);
  // SR-8
  const have = paperBlockOf(readFileSync(path.join(root, "docs/spec/sim-rules-box.md"), "utf8"));
  if (have === null) stop.push("[札の表] SR-8 紙 sim-rules-box.md の B 節に表から作る印が無い (node scripts/sim-row-table.mjs)");
  else if (have !== blockOf(t)) stop.push("[札の表] SR-8 紙 sim-rules-box.md の B 節が表 tree-row-table.ts と違う。表を直して node scripts/sim-row-table.mjs で作り直す (印の間は手で書き換えない)");
  const { uncovered, ask } = gapsOf(t);
  if (uncovered.length) stop.push(`[札の表] SR-8 紙の行 (tree-row-table の ROW_NOTES の covers) が覆っていないマス ${uncovered.length}: ${uncovered.slice(0, 8).join("・")}。なぜを 1 行足す`);
  // ask
  if (ask.length) {
    notes.push(`[知らせ 札の表] 決まっていないマス (ask) ${ask.length}: ${ask.map((x) => `${x.cell} (${x.flag || "スイッチ無し"})`).join("・")}。見本帳 ?page=sim-tree&rowbook=1 でオーナーと決める`);
    const flags = readFileSync(path.join(root, "src/web/release-flags.ts"), "utf8");
    const rel = /const RELEASED[^]*?\]\)/.exec(flags)?.[0].replace(/\/\/.*$/gm, "") ?? "";
    for (const x of ask) if (!x.flag) stop.push(`[札の表] ask のマス ${x.cell} にスイッチが無い (新しい種類・場面はスイッチの下で足す、R-02)`);
    else if (rel.includes(`"${x.flag}"`)) stop.push(`[札の表] スイッチ ${x.flag} を本番に入れたが、決まっていないマス ${x.cell} が残る。見本帳で決めてから出す`);
  }
  // SR-9
  const basePath = path.join(root, "scripts/check-sim-rows.baseline.json");
  const base = existsSync(basePath) ? JSON.parse(readFileSync(basePath, "utf8")) : null;
  const { counts, marks } = tagCounts(root);
  notes.push(`[知らせ 札の表] 表の外の印 ${marks.length} か所${marks.length ? `: ${marks.join("・")}` : ""}`);
  if (!base) stop.push("[札の表] SR-9 控え scripts/check-sim-rows.baseline.json が無い");
  else {
    let down = false;
    for (const [f, n] of Object.entries(counts)) {
      const b = base.tags?.[f] ?? 0;
      if (n > b) stop.push(`[札の表] SR-9 ${f} で札を直に作る所 (tone:) が ${b} → ${n} に増えた。札は表 tree-row-table の種類・場面に足し、tree-row-tags の cellTag で作る。どうしても表の外なら、その行に「// 表の外: <なぜ> (オーナー mm-dd)」`);
      if (n < b) down = true;
    }
    if (down && !stop.some((s) => s.includes("SR-9"))) { writeFileSync(basePath, JSON.stringify({ ...base, tags: counts }, null, 2) + "\n"); notes.push("[知らせ 札の表] SR-9 札を直に作る所が減ったので控えを書き直した (一緒に commit する)"); }
  }
  // SR-13 (段 3・4) 箱の種類 × 見せ方・行き先・手ごとの結果の箱の表
  const boxJs = path.join(root, "scripts/sim-box-table.mjs");
  if (existsSync(boxJs)) {
    const { sectionsCheck } = await import(pathToFileURL(boxJs).href);
    const r = await sectionsCheck(root);
    for (const x of r.stop) stop.push(`[札の表] SR-13 ${x}`);
    if (r.ask.length) notes.push(`[知らせ 箱の表] 決まっていない種類 (ask) ${r.ask.length}: ${r.ask.map((x) => `${x.kind} (${x.flag})`).join("・")}`);
  } else stop.push("[札の表] SR-13 台本 scripts/sim-box-table.mjs が無い");
  // SR-12
  const long = longRows(root);
  if (long.length) notes.push(`[知らせ 紙の形] SR-12 例外の表の 1 行が ${ROW_LIMIT} 字を超える ${long.length} 行: ${long.slice(0, 6).join("・")}${long.length > 6 ? " …" : ""} (止めない。原則か別の行へ分ける)`);
  return { stop, notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root");
  const root = path.resolve(i >= 0 ? process.argv[i + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const { stop, notes } = await rowsCheck(root);
  for (const l of [...notes, ...stop]) console.log(l);
  if (!stop.length) console.log("札の表 落ち 0");
  process.exit(stop.length ? 1 : 0);
}
