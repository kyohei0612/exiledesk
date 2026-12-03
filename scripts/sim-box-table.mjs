// sim-box-table.mjs — 紙 docs/spec/sim-rules-view.md の H 節 (箱の種類 × 見せ方・小札) を、表 src/services/simulator/tree/tree-box-table.ts から作る (段 3、12-03 夜。オーナー「機械的に管理しようルールを全て」)。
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

const TITLE = { hitName: "<狙い>が付いた", divine: "目標以上 / 目標未満", fracIfMiss: "外れ MOD がフラクチャーされた場合", fracMiss: "外れ MOD が固定された", catalyst: "品質を上げた後", outName: "結果の名前", clash: "<エッセンス> が打てない…", lowTier: "<狙い> 低ティア MOD", stop: "打てず止まり", seen: "外れ (打たない)", bandHead: "MOD レベルごとの設定" };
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

/** 落ち: 紙の行が覆っていない種類・ask の種類 */
export function gapsOf(t) {
  const covered = new Set(t.BOX_NOTES.flatMap((n) => n.covers));
  return { uncovered: t.BOX_KINDS.filter((k) => !covered.has(k)), ask: t.BOX_KINDS.filter((k) => t.BOX_LOOK[k].ask).map((k) => ({ kind: k, flag: t.BOX_LOOK[k].ask })) };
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
    else if (have !== want) bad.push("紙の H 節が表 tree-box-table.ts と違う (node scripts/sim-box-table.mjs で作り直す。手で書き換えない)");
    if (uncovered.length) bad.push(`紙の行 (BOX_NOTES の covers) が覆っていない種類 ${uncovered.length}: ${uncovered.join("・")}`);
    for (const b of bad) console.log(`[箱の表] ${b}`);
    if (ask.length) console.log(`[箱の表] 決まっていない種類 (ask) ${ask.length}: ${ask.map((x) => `${x.kind} (${x.flag})`).join("・")}`);
    process.exit(bad.length ? 1 : 0);
  }
  if (uncovered.length) { console.log(`[箱の表] 紙の行が覆っていない種類 ${uncovered.length}: ${uncovered.join("・")} (BOX_NOTES に行を足す)`); process.exit(1); }
  let next;
  if (have !== null) next = text.replace(text.slice(text.indexOf(BEGIN), text.indexOf(END) + END.length), want.split("\n").join(nl));
  else {
    // 初めて: 例外の表の終わり (## 食い違い の前) に H 節の見出しと印の間を置く
    const e = text.indexOf(`${nl}## 食い違い`);
    if (e < 0) { console.log("[箱の表] 紙の「## 食い違い」が見つからない"); process.exit(1); }
    const intro = `${HEAD}。表 1 枚 (\`tree-box-table\` の BOX_LOOK・SMALL_TAGS) が正で、箱の題 (tree-names の headOf)・枠の色 (TreeBox)・行の札の外れの側・小札 (削減の印・道の MOD・完成形の札) は表を読むだけ。下の印の間は表から台本で作る`;
    next = text.slice(0, e) + nl + intro + nl + want.split("\n").join(nl) + nl + text.slice(e);
  }
  writeFileSync(PAPER, next);
  console.log(`紙の H 節を作った (種類 ${t.BOX_KINDS.length}、行 ${t.BOX_NOTES.length}、小札 ${Object.keys(t.SMALL_TAGS).length}、ask ${ask.length})`);
}
