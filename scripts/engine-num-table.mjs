// engine-num-table.mjs — 紙 docs/spec/engine.md の ⑧ 数の表を、コードの定数から作る (段 3、12-04。オーナー 12-03「機械的に管理しようルールを全て」)。
//   正はコードの定数 (集める入口 scripts/_engine-num-entry.ts)。紙の ⑧ の印の間は手で書き換えない。
//   もう 1 つの見張り: 決まりの行 (③ の E-xx) の文が同じ数を書いているか (文の中に「写した数の言い方」があるか) も見る = 数を変えたのに文が古いまま、を止める。
//   node scripts/engine-num-table.mjs          紙の ⑧ を書き直す (文の食い違いがあれば書かずに 1)
//   node scripts/engine-num-table.mjs --check  書き直さず、⑧ が違う・文が古い時に知らせて 1 で終わる
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = path.join(ROOT, "docs/spec/engine.md");
export const BEGIN = "<!-- 数の表 から作る (node scripts/engine-num-table.mjs)。手で書き換えない。正はコードの定数 (scripts/_engine-num-entry.ts) -->";
export const END = "<!-- ここまで 数の表 -->";
const HEAD = "## ⑧ 数の表 (コードから作る)";

const pct = (p) => `${Math.round(p * 1000) / 10}%`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 表の行: rule = 決まりの行・what・value・at (コードの置き場)・prose (その行の文に要る言い方)・bad (コードどうしの食い違い) */
export function rowsOf(K) {
  const F = K.CURRENCY_FLOOR, C = K.CHAOS_FLOOR, L = K.DEFAULT_LIMITS, M = K.MAGIC_LIMIT;
  const ex = K.DESECRATION_EXCLUSIVE_COUNT.map((c) => Math.round(c.rate * 100));
  const rare = [...K.RARE_START_BASES], uniq = [...K.UNIQUE_ONLY];
  const sMin = K.SANCTIFY_MIN, sMax = K.SANCTIFY_MAX, steps = sMax - sMin + 1;
  const omenName = (k) => K.jaOfOmen(k) ?? k;
  return [
    { rule: "E-11c", what: "品の要求レベルに数える段のレベルの倍率 (切り捨て)", value: `× ${K.REQ_LEVEL_RATIO}`, at: "stage-bases.ts REQ_LEVEL_RATIO", prose: [`× ${K.REQ_LEVEL_RATIO}`] },
    { rule: "E-11d", what: "段の下限 N (上級 / 完全)", value: `変成 ${F.transmute.greater} / ${F.transmute.perfect}・増強 ${F.augment.greater} / ${F.augment.perfect}・王者 ${F.regal.greater} / ${F.regal.perfect}・高貴 ${F.exalt.greater} / ${F.exalt.perfect}・カオス ${C.greater} / ${C.perfect}・古代の骨 ${K.ANCIENT_BONE_FLOOR}`,
      at: "vendor/poe2htc/engine/types.ts CURRENCY_FLOOR・spec/orb-specs.ts CHAOS_FLOOR・engine/probability.ts ANCIENT_BONE_FLOOR",
      prose: [`上級の変成・増強 ${F.transmute.greater}`, `完全の変成・増強 ${F.transmute.perfect}`, `上級の王者・高貴・カオス ${F.regal.greater}`, `完全の王者・高貴・カオス ${F.regal.perfect}`, `古代の骨 (肋骨・顎骨・鎖骨) ${K.ANCIENT_BONE_FLOOR}`, `× ${K.MARK_FLOOR_RATIO}`],
      bad: [!same(F.transmute, F.augment) && "変成と増強の下限が違う (文は 1 つで書いている)", !(same(F.regal, F.exalt) && F.regal.greater === C.greater && F.regal.perfect === C.perfect) && "王者・高貴・カオスの下限が違う (文は 1 つで書いている)"].filter(Boolean) },
    { rule: "E-11e", what: "枠の上限 (プレ・サフィ)", value: `マジック ${M}・${M}、レア ${L.prefixes}・${L.suffixes}`, at: "stage-core.ts MAGIC_LIMIT・engine/item.ts DEFAULT_LIMITS", prose: [`マジック ${M}・${M}、レア ${L.prefixes}・${L.suffixes}`] },
    { rule: "E-18c", what: `白・マジックの無いベース (${rare.length} 個)`, value: rare.join("・"), at: "spec/judge.ts RARE_START_BASES", prose: [`${rare.length} 個`, ...rare.map((n) => n.split(" ")[0])] },
    { rule: "E-18d", what: `ユニーク専用のベース (${uniq.length} 個)`, value: uniq.join("・"), at: "items/base-catalog.ts UNIQUE_ONLY", prose: [`ユニーク専用のベース ${uniq.length} 個`, ...uniq] },
    { rule: "E-27a", what: "一緒に効かないお告げの組 (左が先 = 両方入っている時に効く方。(上書き) は組ごと効かなくする物)", value: omenGroups(K).join(" / "), at: "spec/omen-layer.ts ALL_OMEN_SPECS の exclusive・supersedes と並び (OMEN_EXCLUSIVE)", prose: [] },
    { rule: "E-29a", what: "アーキテクトオーブで壊れる確率", value: pct(K.ARCHITECT_DESTROY_P), at: "apply-extra.ts ARCHITECT_DESTROY_P", prose: [`壊れる ${pct(K.ARCHITECT_DESTROY_P)}`] },
    { rule: "E-32", what: "触媒の高貴の品質 1% ごとの倍率 (上限 20% を超えた分)", value: `${K.CATALYSING_PER_PCT} (${K.OVER_PER_PCT})`, at: "htc/catalysing-multiplier.ts CATALYSING_PER_PCT・OVER_PER_PCT", prose: [`1 + ${K.CATALYSING_PER_PCT} × 品質 (${K.CATALYSING_FULL_PCT}% 超は +${K.OVER_PER_PCT} / %)`] },
    { rule: "E-35", what: "聖別の倍率 (0.01 刻みの一様)", value: `${sMin / 100}〜${sMax / 100} (${steps} 段)`, at: "stage-tuning.ts SANCTIFY_MIN・SANCTIFY_MAX", prose: [`${sMin / 100}〜${sMax / 100} 倍`, `一様 ${steps} 段`, `${sMax - 110 + 1}/${steps}`] },
    { rule: "E-62", what: "発現の候補 3 つの冒涜専用 MOD の個数 1 / 2 / 3", value: K.DESECRATION_EXCLUSIVE_COUNT.map((c) => `${c.exclusive} 個 ${pct(c.rate)}`).join("・"), at: "engine/probability.ts DESECRATION_EXCLUSIVE_COUNT", prose: [`${ex.join(" / ")} %`] },
    { rule: "E-63", what: "噛み切られた骨を打てるアイテムレベルの上限・古代の骨の段の下限", value: `${K.GNAWED_MAX_ILVL}・${K.ANCIENT_BONE_FLOOR}`, at: "stage-core.ts GNAWED_MAX_ILVL・engine/probability.ts ANCIENT_BONE_FLOOR", prose: [`アイテムレベル ${K.GNAWED_MAX_ILVL} 以下`, `段の下限 ${K.ANCIENT_BONE_FLOOR}`] },
    { rule: "E-65", what: "印から打つ骨の下限の倍率 (四捨五入 + 1)", value: `× ${K.MARK_FLOOR_RATIO}`, at: "spec/desecrate-specs.ts MARK_FLOOR_RATIO", prose: [`L × ${K.MARK_FLOOR_RATIO}`] },
    { rule: "E-70", what: "装備の品質カレンシー 1 個の品質", value: K.QUALITY_STEP_ITEM_ROLLS.map((n) => `+${n}%`).join(" か "), at: "apply-act.ts QUALITY_STEP_ITEM_ROLLS", prose: [K.QUALITY_STEP_ITEM_ROLLS.map((n) => `+${n}%`).join(" か "), `既定の上限 ${K.BASE_MAX_QUALITY}%`] },
    { rule: "E-70a", what: "品質の上限 (既定・最大品質の MOD・インフューザーの超え)", value: `${K.BASE_MAX_QUALITY}%・${K.RAISED_MAX_QUALITY}%・+${K.INFUSER_OVER_QUALITY}%`, at: "htc/quality.ts BASE_MAX_QUALITY・RAISED_MAX_QUALITY・INFUSER_OVER_QUALITY", prose: [`既定 ${K.BASE_MAX_QUALITY}%`, `${K.RAISED_MAX_QUALITY}%`, `${K.INFUSER_OVER_QUALITY}% まで超えられる`, `届く最大は ${K.RAISED_MAX_QUALITY + K.INFUSER_OVER_QUALITY}%`] },
    { rule: "E-71a", what: "カタリスト 1 個の品質 (手順の再生は 1 手 = 1 個)", value: `${K.CATALYST_ROLLS.map((n) => `+${n}%`).join(" か ")} (手順 +${K.QUALITY_PER_CATALYST}%)`, at: "spec/parts.ts CATALYST_ROLLS・htc/catalysing-setup.ts QUALITY_PER_CATALYST", prose: [`1 手 = 1 個 = +${K.QUALITY_PER_CATALYST}%`],
      bad: [!same([...K.CATALYST_ROLLS], [...K.QUALITY_STEP_ITEM_ROLLS]) && "カタリストの刻みが品質カレンシー (E-70) と違う (文は「同じ」と書いている)"].filter(Boolean) },
    { rule: "E-74", what: "インフューザーで上限を超えた時にコラプトする確率", value: pct(K.INFUSER_CORRUPT_P), at: "apply-extra.ts INFUSER_CORRUPT_P", prose: [`確率は ${pct(K.INFUSER_CORRUPT_P)}`] },
    { rule: "E-84", what: "使う人が変えられる数の既定 (触媒の倍率・聖別の幅)", value: `${K.CATALYSING_PER_PCT}・${sMin}〜${sMax}`, at: "stage-tuning.ts", prose: [`既定 ${K.CATALYSING_PER_PCT}`, `${sMin}〜${sMax}`] },
  ];
}

/** お告げの組: 上書き (supersedes) が先、その後に組の中の並び (ALL_OMEN_SPECS の順)。OMEN_EXCLUSIVE と顔ぶれが同じかも見る */
function omenGroups(K) {
  const name = (k) => K.jaOfOmen(k) ?? k, specs = K.ALL_OMEN_SPECS;
  const groups = [...new Set(specs.flatMap((o) => (o.exclusive ? [o.exclusive] : [])))];
  return groups.map((g) => {
    const sup = specs.filter((o) => o.supersedes === g), mem = specs.filter((o) => o.exclusive === g);
    const flat = [...mem, ...sup].map((o) => o.key), have = K.OMEN_EXCLUSIVE.find((x) => x.includes(mem[0].key)) ?? [];
    if (JSON.stringify([...flat].sort()) !== JSON.stringify([...have].sort())) throw new Error(`お告げの組 ${g} が OMEN_EXCLUSIVE と違う`);
    return [...sup.map((o) => `${name(o.key)} (上書き)`), ...mem.map((o) => name(o.key))].join(" > ");
  });
}

/** 紙の ⑧ の印の間 */
export function blockOf(rows) {
  const out = [BEGIN, "", "③ の決まりの行が書いている数・一覧の正。数を変える時はコードの定数を変え、この台本で ⑧ を作り直し、③ の行の文も直す (文が古いと --check が止める)。", "",
    "| 何 | 値 | 決まり | コードの置き場 |", "|---|---|---|---|"];
  for (const r of rows) out.push(`| ${r.what} | ${r.value} | ${r.rule} | ${r.at} |`);
  out.push("", END);
  return out.join("\n");
}

/** ③ の決まりの行の文 (行の名前 → 1 行) */
export function ruleLinesOf(text) {
  const m = new Map();
  for (const ln of text.split(/\r?\n/)) {
    const k = /^\s*- \*\*(E-\d+[a-z]*) /.exec(ln)?.[1];
    if (k && !m.has(k)) m.set(k, ln);
  }
  return m;
}

/** 文の食い違い: 行が無い・言い方が文に無い・コードどうしの食い違い */
export function proseGaps(rows, text) {
  const lines = ruleLinesOf(text), out = [];
  for (const r of rows) {
    for (const b of r.bad ?? []) out.push(`${r.rule}: ${b}`);
    const ln = lines.get(r.rule);
    if (!ln) { out.push(`${r.rule}: ③ に行が無い`); continue; }
    for (const p of r.prose) if (!ln.includes(p)) out.push(`${r.rule}: 文に「${p}」が無い (コードの数と文が食い違う)`);
  }
  return out;
}

export function paperBlockOf(text) {
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  return a < 0 || b < a ? null : text.slice(a, b + END.length).split(/\r?\n/).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const K = await bundleEntry(path.join(ROOT, "scripts/_engine-num-entry.ts"));
  const rows = rowsOf(K), want = blockOf(rows);
  const text = readFileSync(PAPER, "utf8"), nl = text.includes("\r\n") ? "\r\n" : "\n";
  const have = paperBlockOf(text), gaps = proseGaps(rows, text);
  if (process.argv.includes("--check")) {
    const bad = [...gaps];
    if (have === null) bad.push(`紙に ⑧ の印 (${BEGIN.slice(0, 20)}…) が無い`);
    else if (have !== want) bad.push("紙の ⑧ がコードの定数と違う (node scripts/engine-num-table.mjs で作り直す。手で書き換えない)");
    for (const b of bad) console.log(`[数の表] ${b}`);
    if (!bad.length) console.log(`数の表 落ち 0 (行 ${rows.length})`);
    process.exit(bad.length ? 1 : 0);
  }
  if (gaps.length) { for (const g of gaps) console.log(`[数の表] ${g}`); console.log("③ の文を先に直す (⑧ は書いていない)"); process.exit(1); }
  const block = want.split("\n").join(nl);
  const next = have !== null
    ? text.slice(0, text.indexOf(BEGIN)) + block + text.slice(text.indexOf(END) + END.length)
    : text.replace(/\s*$/, "") + nl + nl + HEAD + nl + nl + block + nl;
  writeFileSync(PAPER, next);
  console.log(`紙の ⑧ を作った (行 ${rows.length})`);
}
