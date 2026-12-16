// sim-box-table.mjs — 紙 docs/spec/sim-rules-view.md の H 節 (箱の種類 × 見せ方・小札)・end の F 節 (行き先)・hand-table の C 節 (手ごとの結果の箱、段 4) を、表 src/services/simulator/tree/tree-box-table.ts から作る (段 3、12-03 夜。オーナー「機械的に管理しようルールを全て」)。
//   node scripts/sim-box-table.mjs          紙の印の間を書き直す
//   node scripts/sim-box-table.mjs --check  書き直さず、紙と違う・紙の行が覆っていない種類がある・ask が残る時に知らせて 1 で終わる
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。段 1 の sim-row-table.mjs と同じ作り
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = path.join(ROOT, "docs/spec/sim-rules-view.md");
export const BEGIN = "<!-- BOX_LOOK から作る (node scripts/sim-box-table.mjs)。手で書き換えない。正は src/services/simulator/tree/tree-box-table.ts -->";
export const END = "<!-- ここまで BOX_LOOK -->";
const HEAD = "### H. 箱の種類 × 見せ方・小札";

/** 表を読む (node 24 の型の削りで .ts を直に) */
export const loadTable = async (root = ROOT) => import(pathToFileURL(path.join(root, "src/services/simulator/tree/tree-box-table.ts")).href);

const TITLE = { hitName: "<狙い>が付いた", divine: "目標以上 / 目標未満", fracIfMiss: "外れ MOD がフラクチャーされた場合", fracMiss: "外れ MOD が固定された", catalyst: "品質を上げた後", outName: "結果の名前", clash: "エッセンスと同一ファミリーがついた (合金は「合金と同一ファミリーがついた」)", lowTier: "<狙い> 低ティア MOD", stop: "打てず止まり", seen: "外れ (打たない)", bandHead: "MOD レベルごとの設定" };
const TAILS = { hit: "当たりの付け足し", tail: "鍵の付け足し全部", none: "—" };
const MERGED = { outs: "結果の名前を・で", aims: "狙いを・/ かで", lowTierMates: "低ティアの狙いを並べる", joined: "当たり以外 n 通り", none: "—" };
const TONE = { bad: "赤", warn: "橙", good: "緑", info: "青" };
const cell = (s) => String(s).replace(/\|/g, "／");

/** 紙の H 節の中身 (印の間) を作る */
export function blockOf(t) {
  const { BOX_KINDS, BOX_LOOK, BOX_PICK_ORDER, BOX_NOTES, OUT_RGB, OUT_COLOR_NAME, OUT_MISS, STATE_RGB, SMALL_TAGS, BOX_OUTS } = t;
  const coverOf = new Map();
  for (const n of BOX_NOTES) for (const k of n.covers) coverOf.set(k, [...(coverOf.get(k) ?? []), n.id]);
  const color = (k) => { const l = BOX_LOOK[k], o = l.color ?? (l.out === "*" ? null : l.out); return o ? `${OUT_COLOR_NAME[o]} (${OUT_RGB[o]})` : "結果の種類の色"; };
  const out = [BEGIN, ""];
  out.push(`見分けの順 (箱の題、上から最初に当たった種類。tree-box-kind の boxKindOf): ${BOX_PICK_ORDER.map(([k, w], i) => `${i + 1} ${k === "…" ? "" : `${k} = `}${w}`).join(" → ")}`, "");
  out.push(`枠の色の上塗り (種類の色より先): 失敗 (${STATE_RGB.fail}) > 完成 (${STATE_RGB.done}) > ヒネコラの予見 (${STATE_RGB.foresee})。外れの側の結果 (行の札): ${BOX_OUTS.filter((o) => OUT_MISS[o]).join("・")}`, "");
  out.push("| 種類 | 結果 | 題の作り | 付け足し | 重なった時 | 色 | 元 | コード |", "|---|---|---|---|---|---|---|---|");
  for (const k of BOX_KINDS) {
    const l = BOX_LOOK[k];
    out.push(`| ${k} | ${l.out === "*" ? "どれでも" : l.out} | ${TITLE[l.title]}${l.ask ? ` (ask: ${l.ask})` : ""} | ${TAILS[l.tails]} | ${MERGED[l.merged]} | ${color(k)} | ${(coverOf.get(k) ?? []).join("・") || "—"} | ○ |`);
  }
  out.push("", "| # | 種類 | どうなる | 元 | コード |", "|---|---|---|---|---|");
  for (const n of BOX_NOTES) out.push(`| ${n.id} | ${n.covers.join("・")} | ${cell(n.how)} | ${n.src} | ○ |`);
  out.push("", "| 小札 | 置き場 | 字 | 色 | 乗せた時 | 使う所 | 元 | コード |", "|---|---|---|---|---|---|---|---|");
  for (const [k, s] of Object.entries(SMALL_TAGS)) {
    const look = s.where === "after" ? `印 ${s.rgb}` : `${TONE[s.tone] ?? s.tone}${s.replace ? "・行の名前ごと" : ""}${s.noTier ? "・段なし" : ""}`;
    out.push(`| ${k} | ${s.where === "after" ? "行の後ろ" : "行の札"} | ${cell(s.text[0])} | ${look} | ${s.title ? cell(s.title[0]) : "—"} | ${s.file} | ${s.src} | ○ |`);
  }
  out.push("", END);
  return out.join("\n");
}

/** (段 4) 紙 end の F 節: 結果の種類ごとの行き先 */
export function endBlockOf(t) {
  const { BOX_OUTS, OUT_END, OUT_END_COLS, END_NOTES } = t;
  const coverOf = new Map();
  for (const n of END_NOTES) for (const c of n.covers) coverOf.set(c, [...(coverOf.get(c) ?? []), n.id]);
  const COL = { done: "種類だけで完成", backFrom: "自動の ↩ を付ける", backTo: "手の無い戻り先になる" };
  const out = [END_BEGIN, ""];
  out.push(`| 結果 | ${OUT_END_COLS.map((c) => `${COL[c]} (${(coverOf.get(c) ?? []).join("・") || "—"})`).join(" | ")} | 元 | コード |`, `|${"---|".repeat(OUT_END_COLS.length + 3)}`);
  for (const o of BOX_OUTS) out.push(`| ${o} | ${OUT_END_COLS.map((c) => (OUT_END[o][c] ? "○" : "—")).join(" | ")} | ${[...new Set(END_NOTES.map((n) => n.id))].join("・")} | ○ |`);
  out.push("", "| # | 列 | どうなる | 元 | コード |", "|---|---|---|---|---|");
  for (const n of END_NOTES) out.push(`| ${n.id} | ${n.covers.map((c) => COL[c]).join("・")} | ${cell(n.how)} | ${n.src} | ○ |`);
  out.push("", END_END);
  return out.join("\n");
}
/** (段 4) 紙 hand-table の C 節: 手の種類ごとに必ず作る結果の箱 */
export function handBlockOf(t) {
  const { HAND_KINDS, HAND_OUTS, HAND_KIND_LABEL, HAND_NOTES } = t;
  const coverOf = new Map();
  for (const n of HAND_NOTES) for (const k of n.covers) coverOf.set(k, [...(coverOf.get(k) ?? []), n.id]);
  const out = [HAND_BEGIN, ""];
  out.push("| 手の種類 | 名前 | 結果の箱 (既定) | 元 | コード |", "|---|---|---|---|---|");
  for (const k of HAND_KINDS) out.push(`| ${k} | ${HAND_KIND_LABEL[k]} | ${HAND_OUTS[k].join("・")} | ${(coverOf.get(k) ?? []).join("・") || "—"} | ○ |`);
  out.push("", "| # | 手の種類 | どうなる | 元 | コード |", "|---|---|---|---|---|");
  for (const n of HAND_NOTES) out.push(`| ${n.id} | ${n.covers.join("・")} | ${cell(n.how)} | ${n.src} | ○ |`);
  out.push("", HAND_END);
  return out.join("\n");
}
export const END_BEGIN = "<!-- OUT_END から作る (node scripts/sim-box-table.mjs)。手で書き換えない。正は src/services/simulator/tree/tree-box-table.ts -->";
export const END_END = "<!-- ここまで OUT_END -->";
export const HAND_BEGIN = "<!-- HAND_OUTS から作る (node scripts/sim-box-table.mjs)。手で書き換えない。正は src/services/simulator/tree/tree-box-table.ts -->";
export const HAND_END = "<!-- ここまで HAND_OUTS -->";

/** 落ち: 紙の行が覆っていない種類・列・手 / ask の種類 */
export function gapsOf(t) {
  const covered = new Set(t.BOX_NOTES.flatMap((n) => n.covers)), ce = new Set(t.END_NOTES.flatMap((n) => n.covers)), ch = new Set(t.HAND_NOTES.flatMap((n) => n.covers));
  return {
    uncovered: [...t.BOX_KINDS.filter((k) => !covered.has(k)), ...t.OUT_END_COLS.filter((c) => !ce.has(c)).map((c) => `end:${c}`), ...t.HAND_KINDS.filter((k) => !ch.has(k)).map((k) => `hand:${k}`)],
    ask: t.BOX_KINDS.filter((k) => t.BOX_LOOK[k].ask).map((k) => ({ kind: k, flag: t.BOX_LOOK[k].ask })),
  };
}

/** 紙の今の印の間 (無ければ null) */
export function paperBlockOf(text, begin = BEGIN, end = END) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const a = text.indexOf(begin), b = text.indexOf(end);
  return a < 0 || b < a ? null : text.slice(a, b + end.length).split(nl).join("\n");
}

/** 表から作る節 3 つ (紙・印・見出し・作り方) */
export const SECTIONS = [
  { paper: "docs/spec/sim-rules-view.md", begin: BEGIN, end: END, head: `${HEAD}。表 1 枚 (\`tree-box-table\` の BOX_LOOK・SMALL_TAGS) が正で、箱の題 (tree-names の headOf)・枠の色 (TreeBox)・行の札の外れの側・小札 (削減の印・道の MOD・完成形の札) は表を読むだけ。下の印の間は表から台本で作る`, build: blockOf },
  { paper: "docs/spec/sim-rules-end.md", begin: END_BEGIN, end: END_END, head: "### F. 結果の種類ごとの行き先 (表から作る)。表 `tree-box-table` の OUT_END が正で、完成のボタン (tree-done-rule)・自動の ↩ (tree-judge-link) は表を読むだけ", build: endBlockOf },
  { paper: "docs/spec/sim-rules-hand-table.md", begin: HAND_BEGIN, end: HAND_END, head: "### C. 手の種類ごとの結果の箱 (表から作る)。表 `tree-box-table` の HAND_OUTS が正で、手を置いた時の既定の箱 (tree-model の setHand) は表を読むだけ。手ごとの細かい分け方は A", build: handBlockOf },
];

/** 見張り (check-sim-rows の SR-13) が呼ぶ: 止める文の並び */
export async function sectionsCheck(root = ROOT) {
  const t = await loadTable(root), stop = [];
  for (const sc of SECTIONS) {
    const have = paperBlockOf(readFileSync(path.join(root, sc.paper), "utf8"), sc.begin, sc.end);
    if (have === null) stop.push(`紙 ${sc.paper} に表から作る印が無い (node scripts/sim-box-table.mjs)`);
    else if (have !== sc.build(t)) stop.push(`紙 ${sc.paper} の表から作る節が表 tree-box-table.ts と違う (node scripts/sim-box-table.mjs で作り直す。手で書き換えない)`);
  }
  const { uncovered, ask } = gapsOf(t);
  if (uncovered.length) stop.push(`紙の行 (BOX_NOTES・END_NOTES・HAND_NOTES の covers) が覆っていない物 ${uncovered.length}: ${uncovered.join("・")}`);
  return { stop, ask };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    const { stop, ask } = await sectionsCheck();
    for (const b of stop) console.log(`[箱の表] ${b}`);
    if (ask.length) console.log(`[箱の表] 決まっていない種類 (ask) ${ask.length}: ${ask.map((x) => `${x.kind} (${x.flag})`).join("・")}`);
    process.exit(stop.length ? 1 : 0);
  }
  const t = await loadTable(), { uncovered, ask } = gapsOf(t);
  if (uncovered.length) { console.log(`[箱の表] 紙の行が覆っていない物 ${uncovered.length}: ${uncovered.join("・")} (NOTES に行を足す)`); process.exit(1); }
  for (const sc of SECTIONS) {
    const p = path.join(ROOT, sc.paper), text = readFileSync(p, "utf8"), nl = text.includes("\r\n") ? "\r\n" : "\n";
    const want = sc.build(t), have = paperBlockOf(text, sc.begin, sc.end);
    let next;
    if (have !== null) next = text.replace(text.slice(text.indexOf(sc.begin), text.indexOf(sc.end) + sc.end.length), want.split("\n").join(nl));
    else {
      // 初めて: 例外の表の終わり (## 食い違い の前) に見出しと印の間を置く
      const e = text.indexOf(`${nl}## 食い違い`);
      if (e < 0) { console.log(`[箱の表] ${sc.paper} の「## 食い違い」が見つからない`); process.exit(1); }
      next = text.slice(0, e) + nl + sc.head + nl + want.split("\n").join(nl) + nl + text.slice(e);
    }
    writeFileSync(p, next);
  }
  console.log(`紙の節を作った (view H: 種類 ${t.BOX_KINDS.length}・行 ${t.BOX_NOTES.length}・小札 ${Object.keys(t.SMALL_TAGS).length} / end F: 結果 ${t.BOX_OUTS.length}・行 ${t.END_NOTES.length} / hand-table C: 手 ${t.HAND_KINDS.length}・行 ${t.HAND_NOTES.length}、ask ${ask.length})`);
}
