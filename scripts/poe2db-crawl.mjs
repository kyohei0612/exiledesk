#!/usr/bin/env node
/**
 * poe2db-crawl.mjs — poe2db のカレンシー系・お告げ・エッセンス・ルーン / 遺産 / ソウルコア / アイドル・感情・新しい版の頁を
 * 一覧の頁から辿って漏れなく生のまま取る (2026-12-09、オーナー「スクレイピングも機械管理にしよう」)。
 *
 *   node scripts/poe2db-crawl.mjs [--date 2026-12-09] [--refresh] [--wait 1200] [--lang us,jp]
 *
 * 取り方: 一覧の頁 (SEEDS、索引 Modifiers を含む) を取り、その中の品の札 (<a class="whiteitem …|item_currency …|CurrencyItem">) の行き先を
 * 辿って品の頁を取る。品の頁の中の札も、装備のベース (GEAR_CLASS) 以外は深さ 4 まで辿り切る (一覧に出ない置き場を落とさない)。
 * ベースの札は取らずに manifest.bases、札の種類ごとの数は manifest.coverage。1 頁ごとに --wait ミリ秒あける (礼儀)。取れなかった頁は 2 回まで取り直し、だめなら一覧に残す。
 * 既にある頁は取らない (--refresh で全部取り直す)。部位の頁 (MOD の置き場・ベース) は audit-poe2db.mjs --refresh が取る (poe2db-crawl-all.mjs)。
 *
 * 置き場 (data-cache/、git の外):
 *   poe2db-lists-<日付>/<us|jp>/<頁>.html     一覧の頁
 *   poe2db-<種類>-<日付>/<us|jp>/<頁>.html    品の頁 (種類 = 最初に見つけた一覧の種類)
 *   poe2db-crawl-<日付>/manifest.json         取った頁・種類・どの一覧から・取れなかった頁
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATE = argOf("date", new Date().toLocaleDateString("sv-SE")) // 手元 (日本) の日付;
const WAIT = Number(argOf("wait", "1200"));
const REFRESH = process.argv.includes("--refresh");
const LANGS = argOf("lang", "us,jp").split(",");
const UA = "ExileDesk/0.1 pool-audit (+https://github.com/kyohei0612/exiledesk)";
const LOG = argOf("log", "");

/** 種類 → 一覧の頁。前の種類が先に取る (品が 2 つの一覧にあれば前の種類に入る)。version は新しい版・リーグの頁 */
export const SEEDS = [
  ["currency", ["Stackable_Currency", "Currency", "Conquerors_of_Wraeclast_items"]],
  ["omen", ["Omen"]],
  ["essence", ["Essence"]],
  ["augment", ["Augment", "Rune", "Soul_Core", "Idol", "Abyssal_Eye", "Aldurs_Legacy", "Aldurs_Legacies", "Socket-bound_Augments", "Runes_of_Aldur_items"]],
  ["emotion", ["Liquid_Emotions"]],
  ["version", ["Version_1.0.0", "Conquerors_of_Wraeclast_league", "Reforging_Bench", "Crafting", "Items", "Runes_of_Aldur_league", "Modifiers"]],
];
/** 辿る札 (品)。ユニーク・ジェム・パッシブ・MTX・部位の札 (ItemClasses) は辿らない */
export const ITEM_CLASS = /\b(whiteitem|item_currency|CurrencyItem)\b/;
/**
 * 装備のベースの札の種類 (札の 2 つ目の class)。これは品の頁を取らず manifest.bases に名前だけ残す
 * (MOD の置き場とベースは audit-poe2db.mjs の部位の頁で見る)。これ以外の種類は品の頁から先も辿り切る
 * (12-09: 索引 Modifiers にだけ出る Vaal_Siphoner = IncubatorStackable のような新しい種類を落とさない)
 */
export const GEAR_CLASS = /^(Amulet|Ring|Belt|BodyArmour|Boots|Gloves|Helmet|Shield|Buckler|Focus|Quiver|Bow|Crossbow|Spear|Wand|Staff|Warstaff|Sceptre|Talisman|Claw|Dagger|Flail|OneHand\w*|TwoHand\w*)$/;
/** 辿りの深さ (一覧 → 品 = 1 段。品の頁の先は ここまで) */
const MAX_DEPTH = 4;
/** 札の種類 (whiteitem 等を除いた class) */
const kindClassOf = (cls) => cls.split(/\s+/).filter((x) => x && !ITEM_CLASS.test(x)).join(".") || "(none)";
/** 頁の名前 → ファイル名 */
export const fileOf = (slug) => decodeURIComponent(slug).replace(/[^A-Za-z0-9_.,'()-]/g, "_") + ".html";

/** 頁の <a> から品の札の行き先 (同じサイトの相対の名前だけ) → Map(行き先 → 札の種類) */
export function itemLinkMap(html) {
  const out = new Map();
  for (const m of html.matchAll(/<a\s[^>]*>/g)) {
    const tag = m[0];
    const cls = /class="([^"]*)"/.exec(tag)?.[1] ?? "";
    const href = /href="([^"]*)"/.exec(tag)?.[1] ?? "";
    if (!ITEM_CLASS.test(cls) || !href || /^(\/|https?:|#|\?|javascript)/.test(href)) continue;
    const h = href.split("#")[0];
    if (!out.has(h)) out.set(h, kindClassOf(cls));
  }
  return out;
}
export const itemLinks = (html) => [...itemLinkMap(html).keys()];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (s) => { const line = `${new Date().toTimeString().slice(0, 8)} ${s}`; console.log(line); if (LOG) writeFileSync(LOG, line + "\n", { flag: "a" }); };

async function get(lang, slug, path) {
  if (!REFRESH && existsSync(path)) return { html: readFileSync(path, "utf8"), cached: true };
  let last = "";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`https://poe2db.tw/${lang}/${slug}`, { headers: { "User-Agent": UA, "Accept-Language": lang === "jp" ? "ja" : "en" } });
      await sleep(WAIT * (i + 1));
      if (r.status === 404) return { status: 404 };
      if (!r.ok) { last = `HTTP ${r.status}`; continue; }
      const html = await r.text();
      writeFileSync(path, html);
      return { html, cached: false };
    } catch (e) { last = String(e?.message ?? e); await sleep(WAIT * 3); }
  }
  return { error: last };
}

async function main() {
  const crawlDir = resolve(ROOT, `data-cache/poe2db-crawl-${DATE}`);
  mkdirSync(crawlDir, { recursive: true });
  const manifest = { date: DATE, startedAt: new Date().toISOString(), seeds: {}, items: {}, bases: {}, coverage: {}, failed: [], notFound: [] };
  let fetched = 0, cached = 0;
  for (const lang of LANGS) {
    const listDir = resolve(ROOT, `data-cache/poe2db-lists-${DATE}/${lang}`);
    mkdirSync(listDir, { recursive: true });
    const kindOf = new Map(); // fileOf(slug) → { slug, kind, from, cls, depth }
    const bases = (manifest.bases[lang] = {}); // 装備のベースの札 (取らない) 行き先 → 種類
    const cover = (manifest.coverage[lang] = {}); // 札の種類 → { items, bases }
    /** 札を足す。装備のベースは bases へ、それ以外は取る列へ */
    const add = (links, kind, from, depth) => {
      for (const [slug, cls] of links) {
        if (GEAR_CLASS.test(cls)) { bases[slug] = cls; continue; }
        const f = fileOf(slug);
        if (!kindOf.has(f)) kindOf.set(f, { slug, kind, from, cls, depth });
      }
    };
    for (const [kind, seeds] of SEEDS) {
      for (const seed of seeds) {
        const r = await get(lang, seed, resolve(listDir, fileOf(seed)));
        if (r.status === 404) { manifest.notFound.push(`${lang}/${seed}`); continue; }
        if (r.error) { manifest.failed.push({ lang, slug: seed, kind: "list", error: r.error }); say(`エラー 一覧 ${lang}/${seed} ${r.error}`); continue; }
        r.cached ? cached++ : fetched++;
        const links = itemLinkMap(r.html);
        (manifest.seeds[`${lang}/${seed}`] = { kind, file: `poe2db-lists-${DATE}/${lang}/${fileOf(seed)}`, links: links.size });
        add(links, kind, seed, 1);
      }
      say(`${lang} 一覧 ${kind} 済み (品の札 計 ${kindOf.size})`);
    }
    // 品の頁を取り、その中の札 (ベース以外) も深さ MAX_DEPTH まで辿り切る。列は取りながら伸びる
    let n = 0;
    for (const it of kindOf.values()) {
      const { slug, kind, from, cls, depth } = it;
      const dir = resolve(ROOT, `data-cache/poe2db-${kind}-${DATE}/${lang}`);
      mkdirSync(dir, { recursive: true });
      const r = await get(lang, slug, resolve(dir, fileOf(slug)));
      n++;
      if (r.status === 404) { manifest.notFound.push(`${lang}/${slug}`); continue; }
      if (r.error) { manifest.failed.push({ lang, slug, kind, error: r.error }); say(`エラー ${lang}/${slug} ${r.error}`); continue; }
      r.cached ? cached++ : fetched++;
      manifest.items[`${lang}/${slug}`] = { kind, from, cls, depth, file: `poe2db-${kind}-${DATE}/${lang}/${fileOf(slug)}` };
      (cover[cls] ??= { items: 0, bases: 0 }).items++;
      if (depth < MAX_DEPTH) add(itemLinkMap(r.html), kind, `${from} > ${slug}`, depth + 1);
      if (n % 100 === 0) say(`${lang} 品の頁 ${n} / ${kindOf.size}`);
    }
    for (const c of Object.values(bases)) (cover[c] ??= { items: 0, bases: 0 }).bases++;
    const deeper = [...kindOf.values()].filter((x) => x.depth > 1).length;
    say(`${lang} 品の頁 済み ${n} (うち品の頁の先から ${deeper}・ベースの札 ${Object.keys(bases).length}・取れなかった 計 ${manifest.failed.length})`);
  }
  manifest.finishedAt = new Date().toISOString();
  manifest.counts = { lists: Object.keys(manifest.seeds).length, items: Object.keys(manifest.items).length, fetched, cached, failed: manifest.failed.length, notFound: manifest.notFound.length };
  writeFileSync(resolve(crawlDir, "manifest.json"), JSON.stringify(manifest, null, 1));
  say(`取り 済み: 一覧 ${manifest.counts.lists}・品 ${manifest.counts.items}・新しく取った ${fetched}・写しから ${cached}・取れなかった ${manifest.counts.failed}・無い頁 ${manifest.counts.notFound}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
