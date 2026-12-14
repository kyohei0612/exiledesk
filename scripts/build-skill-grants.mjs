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
 *   { source, en: { <文の英語名>: { key, ja, art? } }, ja: { <文の日本語名>: <英語名> }, miss: [札の無い名前] }
 *   引き方: 文から名前を取る (英語 /^Grants Skill:\s*(?:Level [^ ]+ )?(.+)$/、日本語 /^スキルを付与[:：]\s*(?:レベル\s*[^ ]+\s+)?(.+)$/) → en[名前] か ja[名前] → key で gemHoverOf(key)
 *
 *   node scripts/build-skill-grants.mjs   (data-cache/client-export-gems-detail の csd を読むだけ。無くても MOD の文だけで作る。GEM_EXP で別の置き場)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeCsd, parseStatDescriptions } from "./parse-stat-descriptions.mjs";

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

const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const out = {
  source: "scripts/build-skill-grants.mjs が作る (手で書かない)。札の中身は gem-hover-ja/en.json (クライアント 1.0)。名前は MOD の文 (mod-text-ja・unique-mods-ja・blood-mods-100) と 1.0 の stat_descriptions.csd",
  en: sortObj(en),
  ja: sortObj(ja),
  miss: [...miss].sort(),
};
writeFileSync(join(root, "src/i18n/skill-grants.json"), JSON.stringify(out, null, 1) + "\n");
const noArt = Object.entries(en).filter(([, v]) => !v.art).map(([k]) => k);
console.log(`スキルを付与の名前 ${Object.keys(en).length} (日本語の名前 ${Object.keys(ja).length})、札の無い名前 ${miss.size} ${[...miss].join(" / ")}、絵の無い ${noArt.length} ${noArt.join(" / ")}`);
