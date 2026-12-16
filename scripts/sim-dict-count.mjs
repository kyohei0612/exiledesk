// 抜け落ちの数え (シミュ部長 12-03 作、12-03 にリポジトリへ移した): 古い 3 枚 (history/sim-tree-1203 の sim-tree.md・sim-tree-i2.md・sim-tree-k.md) の
// S-xx を全部拾い、各番号が ① 話の紙 (docs/spec/sim-rules-*.md) の例外の表の行 ② 要らない (訳) ③ 行き先未定 のどれかを出す。
// 要らないの訳は同じ置き場の sim-dict-dispo.tsv (1 行 = 「S-xx<TAB>要らない<TAB>訳」)。決まりを要らないにする時はここへ 1 行と、索引 sim-tree.md の行を「要らない: 訳」に。
// commit の時は check-sim-rules.mjs (SR-7) が countSim を呼び、行き先未定が増えたら止める。
// 使い方: node scripts/sim-dict-count.mjs [<ExileDesk の根>] [--list]   (--list = 行き先未定の番号を全部出す)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const OLD = ["sim-tree.md", "sim-tree-i2.md", "sim-tree-k.md"];
const ID = /S-\d+[a-z0-9]*/g;

/** 古い紙の決まり = 箇条の頭の **S-xx か、表の 1 列目の S-xx */
export const oldDefs = (oldTexts) => {
  const defs = new Map(); // id -> { file, line, title }
  for (const [f, t] of oldTexts) t.split(/\r?\n/).forEach((s, i) => {
    const m = s.match(/^\s*[-*]\s+\*\*(S-\d+[a-z0-9]*)\s*([^*]*)/) ?? s.match(/^\|\s*\*{0,2}(S-\d+[a-z0-9]*)\*{0,2}\s*\|\s*([^|]*)/);
    if (m && !defs.has(m[1])) defs.set(m[1], { file: f, line: i + 1, title: m[2].trim().slice(0, 40) });
  });
  return defs;
};
export const readDispo = (text) => {
  const gone = new Map();
  for (const s of text.split(/\r?\n/)) { const [id, kind, why] = s.split("\t"); if (id?.startsWith("S-") && kind) gone.set(id, `${kind}: ${why ?? ""}`); }
  return gone;
};

/** defs = oldDefs の結果、rules = 話の紙の名前 → 中身、gone = readDispo の結果 */
export const countSim = (defs, rules, gone) => {
  // 例外の表で 1 列目が「A1」の形の行の「元」の列 (右から 2 つ目) に出る番号 = 移った先。
  // 1 列目が「SG-01」の形の食い違いの行に出るだけの番号 = 食い違い (行き先はオーナーの答えの後)
  const placed = new Map(), clash = new Map();
  for (const [f, t] of rules) t.split(/\r?\n/).forEach((s) => {
    const cells = s.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length < 3) return;
    if (/^[A-Z]\d+$/.test(cells[0])) for (const id of cells[cells.length - 2].match(ID) ?? []) placed.set(id, [...(placed.get(id) ?? []), `${f}:${cells[0]}`]);
    else if (/^S?G-\d+/.test(cells[0])) for (const id of s.match(ID) ?? []) clash.set(id, `${f}:${cells[0].replace(/\s.*/, "")}`);
  });
  let moved = 0, dropped = 0; const open = [], clashed = []; const byFile = Object.fromEntries(OLD.map((f) => [f, 0]));
  for (const [id, d] of defs) {
    byFile[d.file]++;
    if (placed.has(id)) moved++;
    else if (gone.has(id)) dropped++;
    else if (clash.has(id)) clashed.push({ id, at: clash.get(id), d });
    else open.push({ id, d });
  }
  const stray = [...new Set([...placed.keys(), ...clash.keys()])].filter((id) => !defs.has(id));
  return { byFile, moved, dropped, open, clashed, stray };
};

/** 根から読む (古い紙は history に固定) */
export const loadOld = (root) => {
  const dir = join(root, "docs/spec/history/sim-tree-1203");
  const texts = new Map(OLD.filter((f) => existsSync(join(dir, f))).map((f) => [f, readFileSync(join(dir, f), "utf8")]));
  const dispo = join(here, "sim-dict-dispo.tsv");
  return { defs: oldDefs(texts), gone: readDispo(existsSync(dispo) ? readFileSync(dispo, "utf8") : "") };
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : resolve(here, "..");
  const spec = join(root, "docs/spec");
  const { defs, gone } = loadOld(root);
  const NEW = readdirSync(spec).filter((f) => /^sim-rules-.*\.md$/.test(f));
  const r = countSim(defs, new Map(NEW.map((f) => [f, readFileSync(join(spec, f), "utf8")])), gone);
  console.log(`古い紙の決まり ${defs.size} 個 (${OLD.map((f) => `${f} ${r.byFile[f]}`).join("・")})`);
  console.log(`新しい紙へ移った ${r.moved} / 要らない ${r.dropped} / 食い違いで聞く ${r.clashed.length} / 行き先未定 ${r.open.length}`);
  if (r.clashed.length) console.log(`食い違いで聞く: ${r.clashed.map((c) => `${c.id}\t${c.at}\t${c.d.title}`).join(" / ")}`);
  console.log(`新しい紙: ${NEW.join("・") || "(無し)"}`);
  if (r.stray.length) console.log(`新しい紙にあって古い紙に無い番号 ${r.stray.length}: ${r.stray.join(" ")}`);
  if (process.argv.includes("--list")) console.log(r.open.map((o) => `${o.id}\t${o.d.file}:${o.d.line}\t${o.d.title}`).join("\n"));
}
