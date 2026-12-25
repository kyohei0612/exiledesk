#!/usr/bin/env node
/**
 * build-skill-grants.mjs — MOD の「スキルを付与 (Grants Skill)」の行から、どのスキルかを引く表を作る (12-15 ジン部長、modhover1215)
 *
 * オーナー 12-15「スキルとかはスキル表示して」「ゲーム仕様にしたいからクライアントデータから引っ張ってきてスキルに当てはめてくれ」「画像あるよね」。
 * スキルの札の中身は gem-hover-ja/en.json (build-gem-hover-ja.mjs、クライアント 1.0 の書き出し GEM_EXP)。この表は名前 → その札の鍵と絵だけ。
 *
 * 元:
 *   - MOD の文: src/i18n/mod-text-ja.json (「Grants Skill: Level # X」)・unique-mods-ja.json・craft-stage/blood-mods-100.json (ブラッド MOD 10 種)
 *     + 1.0 の stat_descriptions.csd の「Grants Skill: X」(英日の対)
 *   - 名前 → 札の鍵: gem-hover-en.json の鍵 (= クライアント 1.0 の SkillGems の BaseItemTypes の英語名)。大文字小文字は問わない
 *   - 絵: src/components/art/skill-art.json の icon (public/skill-art/<icon>.webp。Decompose = SkillGemCorpseCloud のように名前と違う物がある)
 * 出力: src/i18n/skill-grants.json
 *   { source, en: { <文の英語名>: { key, ja, art? } }, ja: { <文の日本語名>: <英語名> }, miss: [札の無い名前],
 *     words: { en / ja: { <文の中に出たスキル名の形>: <札の鍵> } } }   (words = 文の中のスキル名、12-16 skillwords1216。下の節)
 *   引き方: 文から名前を取る (英語 /^Grants Skill:\s*(?:Level [^ ]+ )?(.+)$/、日本語 /^スキルを付与[:：]\s*(?:レベル\s*[^ ]+\s+)?(.+)$/) → en[名前] か ja[名前] → key で gemHoverOf(key)
 *
 *   node scripts/build-skill-grants.mjs   (data-cache/client-export-gems-detail の csd を読むだけ。無くても MOD の文だけで作る。GEM_EXP で別の置き場)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeCsd, parseStatDescriptions } from "./parse-stat-descriptions.mjs";
import { clientJaOf } from "./_gem-names-trade.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const J = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const EXP = process.env.GEM_EXP || join(root, "data-cache/client-export-gems-detail");

const EN_RE = /^Grants Skill:\s*(?:Level \S+ )?(.+)$/;
const JA_RE = /^スキルを付与[:：]\s*(?:レベル\s*\S+\s+)?(.+)$/;

/** 英語の文 → 日本語の文 の対 */
const pairs = [];
for (const [en, ja] of Object.entries(J("src/i18n/mod-text-ja.json"))) if (EN_RE.test(en)) pairs.push([en, ja]);
for (const [en, ja] of Object.entries(J("src/i18n/unique-mods-ja.json"))) if (EN_RE.test(en)) pairs.push([en, ja]);
for (const m of J("src/services/craft-stage/blood-mods-100.json").mods) if (EN_RE.test(m.text ?? "")) pairs.push([m.text, m.textJa]);
const csdFile = join(EXP, "files/Data@StatDescriptions@stat_descriptions.csd");
if (existsSync(csdFile)) {
  for (const d of parseStatDescriptions(decodeCsd(readFileSync(csdFile))).descriptors) {
    const en = d.langs?.English?.[0]?.text, ja = d.langs?.Japanese?.[0]?.text;
    if (en && EN_RE.test(en)) pairs.push([en, ja ?? ""]);
  }
}

const gemEn = J("src/i18n/gem-hover-en.json"), gemJa = J("src/i18n/gem-hover-ja.json");
const lower = new Map(Object.keys(gemEn).map((k) => [k.toLowerCase(), k]));
const art = new Map();
for (const a of J("src/components/art/skill-art.json")) if (a.icon && !art.has(a.en.toLowerCase())) art.set(a.en.toLowerCase(), a.icon);

const en = {}, ja = {}, miss = new Set();
for (const [te, tj] of pairs) {
  const name = EN_RE.exec(te)[1].trim();
  const key = gemEn[name] ? name : lower.get(name.toLowerCase());
  if (!key) { miss.add(name); continue; }
  if (!en[name]) {
    const e = { key, ja: gemJa[key]?.n ?? "" };
    const a = art.get(key.toLowerCase()) ?? art.get(name.toLowerCase());
    if (a) e.art = a;
    en[name] = e;
  }
  const jn = JA_RE.exec(tj ?? "")?.[1]?.trim();
  if (jn) ja[jn] ??= name;
  if (en[name].ja) ja[en[name].ja] ??= name;
}

// ── 文の中のスキル名 (skillwords1216、オーナー 12-16「○○をトリガーするやらスキル名の表記なの洗って」) ──
// 「敵をヘビースタンさせた時にインペイリングブレードをトリガーする」のように文の中にあるスキル名。文に実際に出た形 → 札の鍵 (words.en / words.ja)。
// 名前の元: gem-hover-en の skill・meta (サポートは Freeze・Fork などキーワードと同じ名前が多いので入れない)。日本語名は gem-hover-ja の n と
// クライアントの skills-ja-client (gem-hover-ja が英語のままの「成長の加速」、文と違う「ブラッドプール」(札は「血だまり」))。
// 外す物: キーワードの言葉 (mod-terms.json にある Flammability・Parry・Grenade などはキーワードの説明が先)、パッシブの行 (Allocates・を割り当てる・
// Passives in Radius of)、スキルを付与の行 (上の表)、DENY = 名前が同じでスキルでない物 (洗い出しの紙 docs/org/emulator/notes/2026-12-16-skill-words.md)。
// 英語の文は小さな語の大文字 (Engulf In Darkness) と、複数語の名前の末の s の無い形 (Toxic Pustule) も同じスキル。
const DENY = new Set(["Nightmare", "Reflection", "Radiance", "Sacrifice", "Rampage", "Intimidate", "Impurity", "Conduit", "Haemorrhage"]);
const strip = (s) => (s ?? "").replace(/\[([^\]|]+)(?:\|([^\]]+))?\]/g, (_, a, b) => b ?? a);
const terms = J("src/components/for-share/mod-list/mod-terms.json");
const skJa = J("src/i18n/skills-ja-client.json");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const skillKeys = Object.keys(gemEn).filter((k) => (gemEn[k].k === "skill" || gemEn[k].k === "meta") && !terms.en[k] && !DENY.has(k));
const enPat = (k) => esc(k).split(" ").map((w, i) => (i > 0 && /^(?:of|in|the|to|on)$/.test(w) ? `(?:${w}|${w[0].toUpperCase()}${w.slice(1)})` : w)).join(" ") + (k.includes(" ") && k.endsWith("s") ? "?" : "");
const jaOf = new Map(); // 日本語名 → 鍵
for (const k of skillKeys) {
  // clientJaOf: トレードに合わせて名前を替えたジェムは、MOD の文に出るクライアントの名前も引く (12-25 ジン、_gem-names-trade.mjs)
  for (const n of [gemJa[k]?.n, skJa[k], clientJaOf(k), k.endsWith("s") ? skJa[k.slice(0, -1)] : undefined]) if (n && n !== k && !terms.ja[n] && n.length >= 2) jaOf.set(n, k);
}
// 札の名前を 1.0 にそろえて (12-21 ジン) 前の名前が札から消えたが、0.4 の MOD の文 (mod-text-ja) にはまだ前の名前で出る物
const JA_OLD = { "ヴォルタイークグレネード": "Voltaic Grenade" };
for (const [n, k] of Object.entries(JA_OLD)) if (gemEn[k] && !jaOf.has(n)) jaOf.set(n, k);
const reEn = new RegExp(skillKeys.sort((a, b) => b.length - a.length).map((k) => `(?<![A-Za-z'-])(?<k${skillKeys.indexOf(k)}>${enPat(k)})(?![A-Za-z'-])`).join("|"), "g");
const KANA = "\\u30A0-\\u30FF";
const reJa = new RegExp(`(?<![${KANA}])(?:${[...jaOf.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})(?!(?!スキル)[${KANA}])`, "g"); // 「ファイヤーボールスキル」の「スキル」は切れ目
const SKIP = /^(?:Allocates |Grants Skill|スキルを付与)|を割り当てる$|Passives in Radius of|を中心とする範囲内/;
const texts = []; // [英語, 日本語]
for (const m of Object.values(J("src/i18n/mods-bundle.json"))) texts.push([strip(m.text_en), strip(m.text_ja)]);
for (const f of ["mod-text-ja", "mod-text-ja-100", "unique-mods-ja"]) for (const [e, j] of Object.entries(J(`src/i18n/${f}.json`))) texts.push([e, typeof j === "string" ? j : ""]);
for (const m of J("src/services/craft-stage/blood-mods-100.json").mods) texts.push([m.text ?? "", m.textJa ?? ""]);
const words = { en: {}, ja: {} };
for (const [te, tj] of texts) {
  for (const line of te.split(/\n| \/ /)) if (!SKIP.test(line)) for (const m of line.matchAll(reEn)) {
    const g = Object.entries(m.groups).find(([, v]) => v)[0];
    words.en[m[0]] ??= skillKeys[+g.slice(1)];
  }
  for (const line of tj.split(/\n| \/ /)) if (!SKIP.test(line)) for (const m of line.matchAll(reJa)) words.ja[m[0]] ??= jaOf.get(m[0]);
}
// ゲームの日本語の訳の誤りで、文の名前と指すスキルが違う物 (文はゲームのまま、札だけ正しいスキル)。
// 「埋もれた刃」= ブラッドモッド「…to Trigger Crater」の日本語 (クライアント 1.0.0.1・poe2db jp とも)。MOD の id・stat は Crater、Crater の札の説明と合う。
// オーナー 12-16「3つのきめはおすすめで」(案 A、紙 docs/org/emulator/notes/2026-12-16-skill-words.md)
const JA_WORD_FIX = { "埋もれた刃": "Crater" };
for (const [w, k] of Object.entries(JA_WORD_FIX)) if (words.ja[w] && gemEn[k]) words.ja[w] = k;

const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const out = {
  source: "scripts/build-skill-grants.mjs が作る (手で書かない)。札の中身は gem-hover-ja/en.json (クライアント 1.0)。名前は MOD の文 (mod-text-ja・unique-mods-ja・blood-mods-100) と 1.0 の stat_descriptions.csd。words = 文の中のスキル名 (文に出た形 → 札の鍵)",
  en: sortObj(en),
  ja: sortObj(ja),
  miss: [...miss].sort(),
  words: { en: sortObj(words.en), ja: sortObj(words.ja) },
};
writeFileSync(join(root, "src/i18n/skill-grants.json"), JSON.stringify(out, null, 1) + "\n");
const noArt = Object.entries(en).filter(([, v]) => !v.art).map(([k]) => k);
console.log(`文の中のスキル名 英語 ${Object.keys(words.en).length}・日本語 ${Object.keys(words.ja).length}`);
console.log(`スキルを付与の名前 ${Object.keys(en).length} (日本語の名前 ${Object.keys(ja).length})、札の無い名前 ${miss.size} ${[...miss].join(" / ")}、絵の無い ${noArt.length} ${noArt.join(" / ")}`);
