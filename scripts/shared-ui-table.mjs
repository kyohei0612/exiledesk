// shared-ui-table.mjs — 紙 docs/spec/shared-ui.md の表の節を、コードの表から作る (段 3、12-04 デザイン部長。オーナー 12-03「機械的に管理しようルールを全て」)。
//   node scripts/shared-ui-table.mjs          紙の印の間を書き直す (初めては行の下に印ごと足す)
//   node scripts/shared-ui-table.mjs --check  書き直さず、紙と違う時・印が無い時に知らせて 1 で終わる
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。
//   U-12e の帯 = src/state/for-share/shelf-band-table.ts の BAND_RULES・BAND_BONE_OUT
//   U-05e の送った画面 = src/web/feedback-scene-table.ts の SCENE_RULES
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = "docs/spec/shared-ui.md";
const load = (root, f) => import(pathToFileURL(path.join(root, f)).href);
const ok = (b) => (b ? "○" : "—");

/** 表ごと: 名前・正のファイル・初めて置く所 (この行の下)・字下げ・中身 */
export const BLOCKS = [
  {
    name: "BAND_RULES",
    src: "src/state/for-share/shelf-band-table.ts",
    after: /^\s*- \*\*U-12e /,
    indent: "    ",
    body: (t) => [
      "帯に並べる棚の種類 (並べる物は格ごと全部・いつも同じ場所・同じ並び。今の品に打てない物は場所を残して薄く):",
      "",
      "| 棚の種類 (kind) | 帯 | 訳 |",
      "|---|---|---|",
      ...t.ORB_KINDS.map((k) => `| ${t.BAND_RULES[k].ja} (${k}) | ${ok(t.BAND_RULES[k].band)} | ${t.BAND_RULES[k].why} |`),
      "| 骨 (bones) | ○ | ランダムで付ける (冒涜)。下の骨は除く |",
      ...t.BAND_BONE_OUT.map((b) => `| 　${b.ja} (${b.key}) | — | ${b.why} |`),
    ],
  },
  {
    name: "SCENE_RULES",
    src: "src/web/feedback-scene-table.ts",
    after: /^\s*- page: emu /,
    indent: "  ",
    body: (t) => [
      "送った画面ごとに添える物 (どの画面かの見分けの順は feedback-scene.ts の scenePage):",
      "",
      "| 送った画面 (page) | エミュの欄とまとめ | 木のまとめ (scene.tree・窓の下の一言も今の木) | デイリーの欄 (scene.daily) |",
      "|---|---|---|---|",
      ...t.SCENE_PAGES.map((p) => { const r = t.SCENE_RULES[p]; return `| ${r.ja} (${p}) | ${ok(r.emu)} | ${ok(r.tree)} | ${ok(r.daily)} |`; }),
    ],
  },
];

const beginOf = (b) => `<!-- ${b.name} から作る (node scripts/shared-ui-table.mjs)。手で書き換えない。正は ${b.src} -->`;
const endOf = (b) => `<!-- ここまで ${b.name} -->`;

/** 表 1 つの紙の行 (字下げ込み) */
export async function blockLines(b, root = ROOT) {
  const t = await load(root, b.src);
  return [beginOf(b), "", ...b.body(t), "", endOf(b)].map((l) => (l ? b.indent + l : ""));
}

/** 紙の今の印の間 [始め, 終わり] の行の番号 (無ければ null) */
function rangeOf(lines, b) {
  const a = lines.findIndex((l) => l.trim() === beginOf(b)), e = lines.findIndex((l) => l.trim() === endOf(b));
  return a < 0 || e < a ? null : [a, e];
}

/** 紙の文を作り直す。返り = { next, diffs: [表の名前の違い] , missing: [初めて置く所が無い] } */
export async function rebuild(text, root = ROOT) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  let lines = text.split(nl);
  const diffs = [], missing = [];
  for (const b of BLOCKS) {
    const want = await blockLines(b, root);
    const r = rangeOf(lines, b);
    if (r) {
      const have = lines.slice(r[0], r[1] + 1);
      if (have.join("\n") !== want.join("\n")) diffs.push(b.name);
      lines = [...lines.slice(0, r[0]), ...want, ...lines.slice(r[1] + 1)];
    } else {
      diffs.push(b.name);
      const i = lines.findIndex((l) => b.after.test(l));
      if (i < 0) { missing.push(b.name); continue; }
      lines = [...lines.slice(0, i + 1), ...want, ...lines.slice(i + 1)];
    }
  }
  return { next: lines.join(nl), diffs, missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(ROOT, PAPER);
  const text = readFileSync(file, "utf8");
  const { next, diffs, missing } = await rebuild(text);
  if (missing.length) { console.log(`[一緒の部品の表] 紙に置く所が見つからない: ${missing.join("・")}`); process.exit(1); }
  if (process.argv.includes("--check")) {
    for (const d of diffs) console.log(`[一緒の部品の表] 紙の ${d} の節が表と違う・無い (node scripts/shared-ui-table.mjs で作り直す。手で書き換えない)`);
    if (!diffs.length) console.log(`一緒の部品の表 落ち 0 (${BLOCKS.length} 表)`);
    process.exit(diffs.length ? 1 : 0);
  }
  if (next !== text) writeFileSync(file, next);
  console.log(`紙の表の節を作った (${BLOCKS.map((b) => b.name).join("・")}、書き直し ${diffs.length})`);
}
