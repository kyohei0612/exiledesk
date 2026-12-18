#!/usr/bin/env node
/**
 * poe2db-crawl-match.mjs — poe2db の写し (poe2db-crawl.mjs の取り) と今のエミュのデータを機械で突き合わせる (2026-12-09)
 *
 *   node scripts/poe2db-crawl-match.mjs [--date 2026-12-09]
 *
 * 突き合わせ (読むだけ。src は書き換えない):
 *   A. 品の名前: poe2db の品の頁 (英語) の名前が src/i18n/currency-hover-en.json の鍵に無い → 「エミュに無い」(種類・札の形ごと)
 *   B. 説明文: 英語 = currency-hover-en.json の e、日本語 = currency-hover-ja.json の n・e と、poe2db の札の行 → 「文が違う」
 *   C. ルーン・遺産・ソウルコア・アイドル: src/services/craft-stage/stage-runes.json (部位ごとの効き目 en)・rune-bonded.json (絆)・
 *      src/i18n/augment-rules.json (bound・limit) と poe2db の札 (「部位: 文」「Bonded:」「Socket-bound」「Limited to」) → 「値が違う」
 *   D. MOD の置き場・ベース: audit-poe2db.mjs の結果 (poe2db-audit[-us]-<日付>.json) の「poe2db にあるがこちらに無い」を数える
 *   E. 一覧・品の頁から辿ったベースの札 (manifest.bases) がエミュのベース (stage-bases.json・stage-bases-pob.json) に無い
 * 出力: data-cache/poe2db-crawl-<日付>/match.json と match.md
 * 12-18 から照らしの相手はアプリと同じ 1.0 の重ね (scripts/_poe2db-match-100-entry.ts を束ねて読む。ルーン系 = stage-runes-100.json・
 * 決まり = augment-rules.ts の augmentRule・説明文 = currency-hover-100-*.json)。前は 0.4 の表を直に読み、1.0 で直した所が毎日偽の赤に出ていた
 * (監査の紙 progress/audit-pre100-now.md の 17、リサーチ長)。poe2db の名前は 1.0 の名前 (Rune of Liberation) なので、runeEnNow を逆に引いて表の鍵に戻す
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";
import { readItemPage, keyOfName, normText } from "./_poe2db-card.mjs";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DC = resolve(ROOT, "data-cache");
const DATE = argOf("date", new Date().toLocaleDateString("sv-SE")) // 手元 (日本) の日付;
const crawlDir = resolve(DC, `poe2db-crawl-${DATE}`);
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const manifest = JSON.parse(readFileSync(resolve(crawlDir, "manifest.json"), "utf8"));
const M = await bundleEntry(resolve(ROOT, "scripts/_poe2db-match-100-entry.ts"));
await M.loadHover();
// 1.0 の説明文の表は鍵が内部の名前の物がある (Sanguar Resin = crimsoncopper)。英語名 (n) をならした鍵からも引く
const idOfName = Object.fromEntries(Object.entries(J("src/i18n/currency-hover-100-en.json")).filter(([k, v]) => v?.n && keyOfName(v.n) !== k).map(([k, v]) => [keyOfName(v.n), k]));
const hoverIn = (l, k) => M.hoverOf(l, k) ?? (idOfName[k] ? M.hoverOf(l, idOfName[k]) : null) ?? undefined;
const hoverEn = new Proxy({}, { get: (_, k) => hoverIn("en", String(k)) });
const hoverJa = new Proxy({}, { get: (_, k) => hoverIn("ja", String(k)) });
/** 表の鍵は 0.4 の英語名のまま。1.0 の名前 (runeEnNow) からも引けるようにする */
const keyOfNow = Object.fromEntries(Object.keys(M.RUNES_RAW).map((en) => [M.runeEnNow(en), en]));
const runes = new Proxy(M.RUNES_RAW, { get: (t, k) => t[k] ?? t[keyOfNow[k]] });
const bonded = new Proxy(M.BONDED_RAW, { get: (t, k) => t[k] ?? t[keyOfNow[k]] });
const ruleOf = (en) => M.augmentRule(keyOfNow[en] ?? en);

/** 比べ用に文をならす (大小・記号・空白) */
const cmp = (s) => normText(s).toLowerCase().replace(/[.,;:'’"()、。\s]/g, "");
/** 部位の名前をならす (poe2db は複数形・All Equipment、こちらは単数・All) */
const catKey = (s) => String(s).toLowerCase().replace(/^all equipment$/, "all").split(/\s+/).map((w) => w.replace(/(?<!s)s$/, "")).join(" ");
/** 札の行で説明文ではない物 (性質・使い方) */
const PROP = /^(Stackable Currency$|スタック可能(な)?カレンシー$|Stack Size|Limited to|Requires|Maximum Item Level|Minimum Modifier Level|Item Level|Socket-bound|Bonded:|スタックサイズ|制限|必要|最大アイテムレベル|最小モッドレベル|ソケットバウンド|絆:)/i;
const HELP = /^(Right click|Shift click|Place into|Can be|Travel to|右クリック|シフトクリック)/i;

/** ルーン系の札 → { 部位 → 文 }・絆・bound・limit */
function runeCard(lines) {
  const eff = {}, bond = {};
  let cur = eff, last = null, bound = false, limit = null, level = null;
  for (const l of lines) {
    if (/^Bonded:?$/i.test(l)) { cur = bond; last = null; continue; }
    if (/^Socket-bound$/i.test(l)) { bound = true; continue; }
    let m = /^Limited to: (\d+)/.exec(l); if (m) { limit = Number(m[1]); continue; }
    m = /^Requires: Level (\d+)/.exec(l); if (m) { level = Number(m[1]); continue; }
    if (PROP.test(l) || HELP.test(l)) continue;
    m = /^([A-Z][A-Za-z ,]{2,60}?): (.+)$/.exec(l);
    if (m) { last = catKey(m[1].replace(/,/g, "")); cur[last] = cur[last] ? `${cur[last]}, ${m[2]}` : m[2]; }
    else if (last) cur[last] += ` ${l}`; // 札の折り返し (1 つの文が 2 行に)
  }
  return { eff, bond, bound, limit, level };
}

const pages = {};
for (const [key, it] of Object.entries(manifest.items)) {
  const [lang, slug] = key.split("/");
  const p = resolve(DC, it.file);
  if (!existsSync(p)) continue;
  (pages[slug] ??= { kind: it.kind })[lang] = readItemPage(readFileSync(p, "utf8"));
}

const out = { missing: {}, hoverOnly: [], nameJa: [], textEn: [], textJa: [], runeMissing: [], runeDiff: [], ruleDiff: [], skipped: [] };
let checked = 0;
for (const [slug, pg] of Object.entries(pages)) {
  const us = pg.us, jp = pg.jp;
  if (!us?.name) { out.skipped.push(slug); continue; }
  checked++;
  const k = keyOfName(us.name);
  const tag = `${pg.kind}/${us.cls || "札なし"}`;
  if (!hoverEn[k] && runes[us.name]) out.hoverOnly.push(us.name);
  else if (!hoverEn[k]) { (out.missing[tag] ??= []).push(`${us.name} (${slug})${jp?.name && jp.name !== us.name ? ` / ${jp.name}` : ""} | ${us.lines.filter((l) => !HELP.test(l)).join(" / ").slice(0, 300)}`); }
  else if (/Currency/.test(us.cls)) {
    // B. 説明文 (カレンシーの札だけ。ウェイストーン・ブリーチストーン等は札の書き方が違い、クラフトの外)
    const dbEn = us.lines.filter((l) => !PROP.test(l) && !/^[A-Za-z ]+: [\d/ ()%+-]+$/.test(l));
    const ourEn = (hoverEn[k].e ?? []).map(normText);
    const dbJoined = cmp(dbEn.join(" ")), ourJoined = cmp(ourEn.join(" "));
    if (ourJoined && dbJoined && !dbJoined.includes(ourJoined) && !ourJoined.includes(dbJoined)) out.textEn.push({ name: us.name, ours: ourEn.join(" / "), db: dbEn.join(" / ") });
    if (jp?.name && hoverJa[k]) {
      if (jp.name !== us.name && cmp(jp.name) !== cmp(hoverJa[k].n)) out.nameJa.push({ name: us.name, ours: hoverJa[k].n, db: jp.name });
      const dbJa = jp.lines.filter((l) => !PROP.test(l) && !/^[^:：]+[:：] [\d/ ()%+-]+$/.test(l));
      const ourJa = (hoverJa[k].e ?? []).map(normText);
      const a = cmp(dbJa.join(" ")), b = cmp(ourJa.join(" "));
      if (jp.name !== us.name && a && b && !a.includes(b) && !b.includes(a)) out.textJa.push({ name: us.name, ours: ourJa.join(" / "), db: dbJa.join(" / ") });
    }
  }
  // C. ルーン系 (augment の一覧から来た物、またはこちらのルーンの表にある物)
  if (!runes[us.name] && (pg.kind !== "augment" || !/Currency/.test(us.cls))) continue;
  const db = runeCard(us.lines);
  if (!Object.keys(db.eff).length && !runes[us.name]) continue;
  const r = runes[us.name];
  if (!r) { out.runeMissing.push({ name: us.name, slug, ja: jp?.name !== us.name ? jp?.name : null, eff: db.eff, bond: db.bond, bound: db.bound, limit: db.limit, level: db.level }); continue; }
  const ours = {};
  for (const e of r.effects ?? []) ours[catKey(e.cat)] = ours[catKey(e.cat)] ? `${ours[catKey(e.cat)]}, ${e.en}` : e.en;
  const oursB = Object.fromEntries(Object.entries(bonded[us.name] ?? {}).map(([c, v]) => [catKey(c), v.en]));
  // 部位の名前の付け方 (poe2db は「Weapon」「Foci」、こちらは「Martial or Caster Weapon」「Focus」)・文の並び・複数形・注の [1] で
  // 食い違わないよう、効き目の文を 1 つずつの袋にして、片方にだけある文を出す (部位は添えるだけ)
  const statKey = (s) => cmp(s.replace(/\[\d+\]/g, "").replace(/\//g, " ")).replace(/s(?=[^a-z]|$)/g, "");
  const bag = (obj) => { const m = new Map(); for (const [c, v] of Object.entries(obj)) for (const s of String(v).split(/, (?=[+\-(\dA-Z])/)) m.set(statKey(s), `${c}: ${s.trim()}`); return m; };
  const diffs = [];
  for (const [label, a, b] of [["", bag(ours), bag(db.eff)], ["絆 ", bag(oursB), bag(db.bond)]]) {
    const onlyOurs = [...a].filter(([k]) => !b.has(k)).map(([, v]) => v), onlyDb = [...b].filter(([k]) => !a.has(k)).map(([, v]) => v);
    if (onlyOurs.length || onlyDb.length) diffs.push({ cat: `${label}効き目`, ours: onlyOurs.join(" / ") || null, db: onlyDb.join(" / ") || null });
  }
  if (diffs.length) out.runeDiff.push({ name: us.name, ja: r.ja, diffs });
  // bound はエンジンが augmentRule だけで決める (表の行の bound は読まない。1.0 のソケットバウンドは augment-rules.ts の boundIn100)
  const rule = ruleOf(us.name);
  const rd = [];
  const ourBound = rule ? !!rule.bound : !!r.bound;
  if (ourBound !== db.bound) rd.push(`bound こちら ${ourBound} / db ${db.bound}`);
  const ourLimit = rule?.limit?.n ?? r.limit ?? null;
  if (db.limit != null && ourLimit !== db.limit) rd.push(`limit こちら ${ourLimit} / db ${db.limit}`);
  if (db.level != null && r.level !== db.level) rd.push(`level こちら ${r.level} / db ${db.level}`);
  if (rd.length) out.ruleDiff.push({ name: us.name, ja: r.ja, diffs: rd });
}

// D. 置き場・ベース (audit-poe2db.mjs の結果)
const pool = {};
for (const lang of ["jp", "us"]) {
  const p = resolve(DC, `poe2db-audit${lang === "us" ? "-us" : ""}-${DATE}.json`);
  if (!existsSync(p)) { pool[lang] = null; continue; }
  const rep = JSON.parse(readFileSync(p, "utf8"));
  let baseMissing = [], poolMissing = 0, poolExtra = 0;
  for (const [pg, o] of Object.entries(rep.pages ?? {})) {
    baseMissing.push(...(o.bases?.missing ?? []).map((n) => `${pg}: ${n}`));
    for (const x of Object.values(o.pools ?? {})) for (const y of Object.values(x)) { poolMissing += y.missing.length; poolExtra += y.extra.length; }
  }
  pool[lang] = { baseMissing, poolMissing, poolExtra };
}

// E. 品の頁・一覧から辿ったベースの札 (manifest.bases、取らない) がエミュのベース (stage-bases.json・stage-bases-pob.json) に無い
const sb = J("src/services/craft-stage/stage-bases.json").bases, sp = J("src/services/craft-stage/stage-bases-pob.json");
const ourBases = new Set([...(Array.isArray(sb) ? sb.map((x) => x[0]) : Object.keys(sb)), ...Object.keys(sp.socketLimits ?? {}), ...Object.keys(sp.req ?? {})].map(keyOfName));
const baseCards = new Map();
for (const b of Object.values(manifest.bases ?? {})) for (const [slug, cls] of Object.entries(b)) baseCards.set(slug, cls);
const baseNotOurs = [...baseCards].filter(([slug]) => !ourBases.has(keyOfName(decodeURIComponent(slug)))).map(([slug, cls]) => `${cls}: ${decodeURIComponent(slug).replace(/_/g, " ")}`).sort();

/** エミュに無い品の数は札の形がカレンシー (CurrencyPopup) の物だけ数える (ベース・ユニークの札は D の置き場の照らしで見る) */
const missingCount = Object.entries(out.missing).filter(([t]) => /Currency/.test(t)).reduce((a, [, x]) => a + x.length, 0);
const summary = { checked, missing: missingCount, hoverOnly: out.hoverOnly.length, runeMissing: out.runeMissing.length, runeDiff: out.runeDiff.length, ruleDiff: out.ruleDiff.length, textEn: out.textEn.length, textJa: out.textJa.length, nameJa: out.nameJa.length, pool, baseCards: baseCards.size, baseNotOurs: baseNotOurs.length, coverage: manifest.coverage ?? null };
writeFileSync(resolve(crawlDir, "match.json"), JSON.stringify({ date: DATE, summary, ...out, baseNotOurs }, null, 1));

const L = [`# poe2db × エミュのデータ (${DATE}、台本 poe2db-crawl-match.mjs の出力)`, "",
  `- 見た品 ${checked}・エミュに無い品 (カレンシーの札) ${missingCount}・ルーン系でエミュの表に無い ${out.runeMissing.length}・ルーン系の効き目が違う ${out.runeDiff.length}・bound / limit / level が違う ${out.ruleDiff.length}`,
  `- 説明文が違う 英 ${out.textEn.length}・日 ${out.textJa.length}・日本語の名前が違う ${out.nameJa.length}`];
for (const lang of ["jp", "us"]) L.push(pool[lang] ? `- 置き場 (${lang}): poe2db にあってこちらに無い系統 ${pool[lang].poolMissing}・こちらだけ ${pool[lang].poolExtra}・こちらに無いベース ${pool[lang].baseMissing.length}` : `- 置き場 (${lang}): poe2db-audit の結果が無い`);
L.push(`- 辿ったベースの札 ${baseCards.size}・うちエミュのベース (stage-bases・stage-bases-pob) に無い ${baseNotOurs.length}`);
for (const lang of Object.keys(manifest.coverage ?? {})) L.push(`- 札の種類ごと (${lang}、取った頁 / ベースの札): ${Object.entries(manifest.coverage[lang]).sort().map(([c, v]) => `${c} ${v.items}/${v.bases}`).join("・")}`);
L.push("", `## A0. ルーンの表 (stage-runes.json) にはあるが説明文 (currency-hover) に無い (${out.hoverOnly.length})`, out.hoverOnly.join("・"));
L.push("", "## A. エミュに無い品 (種類/札の形)");
for (const [t, xs] of Object.entries(out.missing).sort()) { L.push(`### ${t} (${xs.length})`); for (const x of xs) L.push(`- ${x}`); }
L.push("", "## C1. ルーン系でエミュの表 (stage-runes.json) に無い");
for (const x of out.runeMissing) L.push(`- ${x.name}${x.ja ? ` / ${x.ja}` : ""} | bound ${x.bound} limit ${x.limit} level ${x.level} | ${Object.entries(x.eff).map(([c, v]) => `${c}: ${v}`).join(" / ")}${Object.keys(x.bond).length ? ` | 絆 ${Object.entries(x.bond).map(([c, v]) => `${c}: ${v}`).join(" / ")}` : ""}`);
L.push("", "## C2. ルーン系の効き目が違う (こちら → poe2db)");
for (const x of out.runeDiff) { L.push(`### ${x.name} (${x.ja})`); for (const d of x.diffs) L.push(`- ${d.cat}: ${d.ours ?? "(無し)"} → ${d.db ?? "(無し)"}`); }
L.push("", "## C3. bound・limit・level が違う");
for (const x of out.ruleDiff) L.push(`- ${x.name} (${x.ja}): ${x.diffs.join("・")}`);
L.push("", "## B. 説明文が違う (英)");
for (const x of out.textEn) L.push(`- ${x.name}: こちら「${x.ours}」 / db「${x.db}」`);
L.push("", "## B. 説明文が違う (日)");
for (const x of out.textJa) L.push(`- ${x.name}: こちら「${x.ours}」 / db「${x.db}」`);
L.push("", "## B. 日本語の名前が違う");
for (const x of out.nameJa) L.push(`- ${x.name}: こちら ${x.ours} / db ${x.db}`);
for (const lang of ["jp", "us"]) if (pool[lang]?.baseMissing.length) { L.push("", `## D. こちらに無いベース (${lang})`); for (const x of pool[lang].baseMissing) L.push(`- ${x}`); }
if (baseNotOurs.length) { L.push("", "## E. 辿ったベースの札でエミュのベースに無い"); for (const x of baseNotOurs) L.push(`- ${x}`); }
writeFileSync(resolve(crawlDir, "match.md"), L.join("\n") + "\n");
console.log(`突き合わせ: 見た品 ${checked}・エミュに無い ${missingCount}・ルーン系 表に無い ${out.runeMissing.length}・効き目が違う ${out.runeDiff.length}・bound 等 ${out.ruleDiff.length}・文 英 ${out.textEn.length} 日 ${out.textJa.length}`);
