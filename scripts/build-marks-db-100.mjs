#!/usr/bin/env node
/**
 * build-marks-db-100.mjs — 1.0 のフォージマーク・ブラッドマークの素材の表を poe2db から作る (スイッチ client100 の間の E-43、ジン部長 12-11)
 *
 * オーナー 12-11「dbに全て形合わせてくれ」「準備で用意した奴とか一旦リセットしていいからね」(ブラック経由) = mark100 の 6 品の仮の表
 * (marks-100.json、12-09 の公式の札) を、poe2db の 1.0 の品の頁と Forgemarks の頁で作り直す。日本語の名前と文はクライアント (currency-hover-100-ja.json)。
 *   - 素材: poe2db の Conquerors (ConquerorsReforge*) の 16 品。印の種類 = 説明の Forgemark / Greater / Perfect / Upgrading / Bloodmark
 *   - 対象: 右クリックの文 (「left click a weapon or quiver」) の部位。説明の行と食い違う品は notes に (コマキ・エルドラ・セヴィラ)
 *   - Forgemarks の頁: 印の数に上限は無い・固定のある品には付けない・リフォージでその品に普通に付く MOD の置き場から固定の MOD に・
 *     グレーターは MOD レベル 35 以上・パーフェクトは 50 以上
 *   - 最高アイテムレベル: poe2db 12-28 の品の頁に「Maximum Item Level」の行が出た (12-11 の写しには無い)。--ilvl-dir の写しから読み、
 *     入れるのはフォージマークの 3 品 (クリムゾンアイアン・緋色の皮・朱色の皮 = 64) だけ (オーナー 12-28「64 だけ たてて」)。
 *     アップグレードの 3 品 (サングアの樹脂・糸・オイル = 35) は poe2db の誤りの恐れがありゲームで確かめる待ちなので入れず notes に残す
 *   node scripts/build-marks-db-100.mjs [--dir data-cache/poe2db-currency-2026-12-11/us] [--forgemarks data-cache/poe2db-marks-2026-12-11/Forgemarks.html]
 *     [--ilvl-dir data-cache/poe2db-currency-2026-12-28/us]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DIR = resolve(ROOT, argOf("dir", "data-cache/poe2db-currency-2026-12-11/us"));
const FM = resolve(ROOT, argOf("forgemarks", "data-cache/poe2db-marks-2026-12-11/Forgemarks.html"));
const ILVL_DIR = resolve(ROOT, argOf("ilvl-dir", "data-cache/poe2db-currency-2026-12-28/us"));
/** 最高アイテムレベルを表に入れる品 (オーナー 12-28「64 だけ たてて」)。ほかの品に行があっても入れず notes に (ゲームで確かめる待ち) */
const ILVL_ADOPT = new Set(["Crimson Iron", "Scarlet Hide", "Vermilion Gold"]);
const OUT = resolve(ROOT, "src/services/craft-stage/marks-db-100.json");
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const NAMES = ["Crimson Iron", "Sanguine Iron", "Sovereign Iron", "Crimson Copper", "Crimson Leather", "Scarlet Hide", "Incurable Hide", "Undying Hide", "Vermilion Gold", "Auric Gold", "Eternal Gold", "Crimson Silver", "Raw Bloodstone", "Bloodvial of Komaki", "Bloodvial of Eldra", "Bloodvial of Rithva", "Bloodvial of Sevira"];
/** クライアント 12-18 で英語の名前だけ替わった品 (ID は同じ、日本語名は替わらない)。鍵は前の名前のまま、英語の画面は en (オーナー 12-18「どちらもおｋ」の A) */
const EN_SHOWN = { "Crimson Copper": "Sanguar Resin", "Crimson Leather": "Sanguar Thread", "Crimson Silver": "Sanguar Oil" };
const text = (h) => h.replace(/<br[^>]*>/g, "\n").replace(/<\/div>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;?/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ");

// Forgemarks の頁の MOD レベルの下限
const fm = text(readFileSync(FM, "utf8")).replace(/\s+/g, " ");
const minOf = (kind) => Number(new RegExp(`${kind} Forgemarks transform into Fractured Modifiers with a Minimum Modifier Level of (\\d+)`).exec(fm)?.[1] ?? NaN);
const MIN = { greater: minOf("Greater"), perfect: minOf("Perfect") };
if (!(MIN.greater > 0 && MIN.perfect > 0)) throw new Error("Forgemarks の頁から MOD レベルの下限が読めない");
const noLimit = /There is no limit to the number of Forgemarks an item can have/.test(fm);
const noFractured = /you cannot Forgemark an item that already has a Fractured Modifier/.test(fm);

const hen = { ...J("src/i18n/currency-hover-en.json"), ...J("src/i18n/currency-hover-100-en.json") };
const hja = { ...J("src/i18n/currency-hover-ja.json"), ...J("src/i18n/currency-hover-100-ja.json") };
const keyOf = new Map(Object.entries(hen).map(([k, v]) => [v.n, k]));
const strip = (s) => s.replace(/\[([^\]|]*\|)?([^\]]*)\]/g, "$2");
const GROUPS = [
  [/weapon or quiver/i, ["weapon", "quiver"]], [/armour or belt/i, ["armour", "belt"]], [/amulet or ring/i, ["ringAmulet"]], [/rare jewel/i, ["jewel"]],
];
const marks = {}, notes = [];
/** 12-09 の公式の札の日本語名 (前の表 marks-100.json は 12-18 夕に消したので、名前の違いの notes に要る 3 品だけここに写す。12-28) */
const OLD_JA = { "Crimson Iron": "クリムゾン・アイアン", "Scarlet Hide": "深紅の皮", "Vermilion Gold": "朱色の金" };
/** 前の表の textJa。クライアントの今の文 (currency-hover-100-ja.json) と違う品は、決めるまで前の表の文のまま書き、違いを画面に出す (12-28、ジン部長) */
const PREV = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).marks ?? {} : {};
const textJaDiff = [];
for (const en of NAMES) {
  const h = readFileSync(resolve(DIR, `${en.replace(/ /g, "_")}.html`), "utf8");
  const at = h.indexOf("Stack Size:");
  const block = text(h.slice(at, at + 4000)).split("\n").map((l) => l.trim()).filter(Boolean);
  const desc = block.slice(1, block.findIndex((l) => /^Right click/.test(l))).join(" ");
  const use = block.find((l) => /^Right click/.test(l)) ?? "";
  const type = /Type (Metadata\/[^\s|]+)/.exec(block.join(" "))?.[1] ?? null;
  const kind = /Upgrading Forgemark/.test(desc) ? "upgrade" : /Bloodmark/.test(desc) ? "bloodmark" : "forgemark";
  const tier = /Greater Forgemark/.test(desc) ? "greater" : /Perfect Forgemark/.test(desc) ? "perfect" : null;
  const groups = GROUPS.find(([re]) => re.test(use))?.[1];
  if (!groups) throw new Error(`${en}: 対象の部位が読めない (${use})`);
  const target = /\bon (?:an? )?(.+?)(?:,|$)/.exec(desc)?.[1]?.replace(/\s+/g, " ").trim();
  const useTarget = /left click (?:an? )?(.+?) to apply/.exec(use)?.[1];
  if (target && useTarget && target.toLowerCase().replace(/^rare /, "").replace(/ item$/, "") !== useTarget.toLowerCase().replace(/^rare /, "")) notes.push(`${en}: 説明「on ${target}」と右クリックの文「${useTarget}」が食い違う → 右クリックの文の部位 (${groups.join("・")})`);
  const k = keyOf.get(en) ?? keyOf.get(EN_SHOWN[en]);
  const ilvlFile = resolve(ILVL_DIR, `${(EN_SHOWN[en] ?? en).replace(/ /g, "_")}.html`);
  const ilvl = existsSync(ilvlFile) ? Number(/Maximum Item Level<\/span>:\s*<span[^>]*>(\d+)</.exec(readFileSync(ilvlFile, "utf8"))?.[1] ?? NaN) : NaN;
  const maxItemLevel = ILVL_ADOPT.has(en) ? ilvl : null;
  if (ILVL_ADOPT.has(en) && !(maxItemLevel > 0)) throw new Error(`${en}: ${ilvlFile} から Maximum Item Level が読めない`);
  if (!ILVL_ADOPT.has(en) && ilvl > 0) notes.push(`${en}${EN_SHOWN[en] ? ` (${EN_SHOWN[en]})` : ""}: poe2db 12-28 の品の頁に「Maximum Item Level ${ilvl}」があるが入れない (poe2db の誤りの恐れ、ゲームで確かめる待ち。オーナー 12-28「64 だけ」)`);
  const ja = k ? hja[k]?.n ?? null : null;
  marks[en] = {
    ja, mark: kind, tier, groups, maxItemLevel,
    minModLevel: tier ? MIN[tier] : kind === "bloodmark" ? 65 : null,
    suffixOnly: /suffix modifier/.test(desc),
    text: `${desc}\n${use}`.trim(),
    textJa: PREV[en]?.textJa ?? (k && hja[k]?.e ? strip(hja[k].e.join("\n")) : ""),
    type,
    ...(EN_SHOWN[en] ? { en: EN_SHOWN[en] } : {}),
  };
  if (!ja) notes.push(`${en}: クライアントに日本語名が無い`);
  const clientJa = k && hja[k]?.e ? strip(hja[k].e.join("\n")) : "";
  if (PREV[en]?.textJa != null && PREV[en].textJa !== clientJa) textJaDiff.push(`${en}: 表「${PREV[en].textJa.replace(/\n/g, "")}」・クライアントの今「${clientJa.replace(/\n/g, "")}」`);
  const was = OLD_JA[en];
  if (was && ja && was !== ja) notes.push(`${en}: 日本語名がクライアント「${ja}」・12-09 の公式の札「${was}」で違う → クライアント`);
}
notes.push("最高アイテムレベル 64 は poe2db 12-28 の品の頁 (クリムゾンアイアン・緋色の皮・朱色の皮) で入れた (オーナー 12-28「64 だけ たてて」。12-11 の写し・Forgemarks の頁・クライアントの説明には無かった)");
notes.push("ブラッドマークの MOD レベル 65 以上は poe2db に無い (12-09 の公式の札の「最低モッドレベル: 65」のまま)。付くブラッド MOD は poe2db の部位ごとの bloodmark の表 (blood-mods.ts、重みは仮置き、12-14)");
notes.push("アップグレードフォージマーク (サングアの樹脂・サングアの糸・サングアのオイル) は「リフォージ台で MOD の段を上げる」(品の頁の文)。フォージマークの 1 つなので Forgemarks の頁どおり固定になる (オーナー 12-11「固定だねフォージマークするって書いてあるからな」)。MOD レベルの条件は品の頁・Forgemarks の頁・クライアントの文のどれにも無い。アイテムレベルは poe2db 12-28 の品の頁に「Maximum Item Level 35」が出たが入れない (上の 3 行、ゲームで確かめる待ち)");
notes.push("12-24: アップグレードの 3 品の日本語名を poe2db jp 12-24 の品の頁 (Sanguar_Resin・Thread・Oil) に合わせた (クリムゾンカッパー → サングアの樹脂・深紅の皮 → サングアの糸・深紅の銀 → サングアのオイル)。build-marks-db-100.mjs は前の表 marks-100.json が無く回らないので、名前の 3 か所だけ手で直した (12-28 に台本を直して回るようにした。名前はクライアントの表と同じ)");
writeFileSync(OUT, JSON.stringify({
  source: "poe2db の 1.0 の品の頁 (data-cache/poe2db-currency-2026-12-11/us) と Forgemarks の頁 (12-11)。日本語はクライアント 1.0.0.1 の説明 (currency-hover-100-ja.json)。scripts/build-marks-db-100.mjs が作る (手で書かない)",
  rules: { markMaxPerItem: null, markMaxPerReforge: noLimit ? null : 3, markOnFractured: !noFractured, markDesecratedTarget: false, bloodMinLevelOn: "rolled", markApplyAt: "bench" },
  marks, notes,
}, null, 1) + "\n");
console.log(`素材 ${Object.keys(marks).length}・印の数の上限 ${noLimit ? "無し" : "3"}・グレーター ${MIN.greater}・パーフェクト ${MIN.perfect}`);
for (const n of notes) console.log("  " + n);
if (textJaDiff.length) { console.log(`textJa が前の表とクライアントの今で違う ${textJaDiff.length} 品 (前の表のまま書いた):`); for (const n of textJaDiff) console.log("  " + n); }
