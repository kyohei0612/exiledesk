#!/usr/bin/env node
/**
 * _db-100-drop-gone.mjs — poe2db の新しい写しの部位の頁から消えた段を、db-100.json の「1.0 で新しい MOD」(id に DB100_) から外す (スイッチ client100)
 *
 * build-db-100.mjs は今のエンジンのデータ (1.0 を当てた後) と突き合わせるので、新しい写しで作り直すと同じ表にならない。
 * そこで「poe2db が後から消した段」だけを表から抜く手直しをこの台本でする (ジン部長 12-14、poe2db 12-13 の差: us の部位の頁で
 * 発火 (IgniteChanceIncrease)・凍結 (FreezeDamageIncrease)・感電 (ShockChanceIncrease) のサフィックス 3 段が杖・スタッフ以外の 44 枚から消えた)。
 *
 * 見る物: DB100_ の MOD の各段 (名前・レベル・系統) が、--cache の写しのその部位の頁の ModsView (normal・desecrated) にあるか。
 * 頁の無い部位 (写しに頁が無い・ModsView が無い = 盾の 404 など) は見ない (消えたのか取れなかったのか分からないため)。
 * 段が全部消えた MOD は mods・pools の add・rows の置き場から外し、仮の重みの表 weights-100.json の同じ鍵の行も外す。
 *
 *   node scripts/_db-100-drop-gone.mjs --cache data-cache/poe2db-pages-us-2026-12-13 [--only <系統の正規表現>] [--dry]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf, famKey, modsView, pageOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const CACHE = resolve(ROOT, argOf("cache", ""));
const ONLY = argOf("only", "");
const DRY = process.argv.includes("--dry");
const DB_PATH = resolve(ROOT, "src/services/htc/db-100.json");
const W_PATH = resolve(ROOT, "src/services/htc/weights-100.json");
if (!existsSync(CACHE)) throw new Error(`写しが無い: ${CACHE}`);

const db = JSON.parse(readFileSync(DB_PATH, "utf8"));
const wt = JSON.parse(readFileSync(W_PATH, "utf8"));

const pageCache = new Map();
/** 部位の頁の段の鍵の集まり (名前|レベル|系統)。頁が無い・ModsView が無い時は null */
function tiersOnPage(cls) {
  const page = pageOf(cls);
  if (pageCache.has(page)) return pageCache.get(page);
  const f = resolve(CACHE, `${page}.html`);
  let set = null;
  if (existsSync(f)) {
    const mv = modsView(readFileSync(f, "utf8"));
    if (mv) {
      set = new Set();
      for (const g of ["normal", "desecrated"]) for (const e of mv[g] ?? []) set.add(`${e.Name}|${Number(e.Level)}|${famKey(e.ModFamilyList ?? [])}`);
    }
  }
  pageCache.set(page, set);
  return set;
}

const gone = new Set(), skipped = new Set(), partial = [];
for (const m of db.mods) {
  if (!m.db100 || !m.id.includes("/DB100_")) continue;
  if (ONLY && !new RegExp(ONLY).test(m.family ?? "")) continue;
  const cls = m.id.split("/")[0];
  const set = tiersOnPage(cls);
  if (!set) { skipped.add(pageOf(cls)); continue; }
  const missing = m.tiers.filter((t) => !set.has(`${t.name}|${t.ilvl}|${m.family}`));
  if (missing.length === m.tiers.length) gone.add(m.id);
  else if (missing.length) partial.push(`${m.id}: ${missing.map((t) => `${t.name} Lv${t.ilvl}`).join("・")}`);
}

const wKeys = Object.keys(wt.rows).filter((k) => gone.has(k.split("|")[0]));
console.log(`外す MOD ${gone.size} (段 ${db.mods.filter((m) => gone.has(m.id)).reduce((n, m) => n + m.tiers.length, 0)})・仮の重みの行 ${wKeys.length}`);
const byFam = {};
for (const id of gone) { const f = id.split("/DB100_")[1]; byFam[f] = (byFam[f] ?? 0) + 1; }
console.log("系統ごと:", byFam);
if (partial.length) console.log(`一部の段だけ消えた MOD ${partial.length} (外していない、紙で見る):\n  ${partial.join("\n  ")}`);
if (skipped.size) console.log(`頁が無いので見なかった部位: ${[...skipped].join("・")}`);
if (DRY) process.exit(0);

db.mods = db.mods.filter((m) => !gone.has(m.id));
const strip = (arr) => (Array.isArray(arr) ? arr.filter((id) => !gone.has(id)) : arr);
for (const groups of Object.values(db.pools)) for (const g of Object.values(groups)) {
  if (g.add) { g.add.prefixes = strip(g.add.prefixes); g.add.suffixes = strip(g.add.suffixes); }
}
for (const r of Object.values(db.rows ?? {})) for (const p of Object.values(r.pools ?? {})) {
  if (p && typeof p === "object") for (const k of Object.keys(p)) p[k] = strip(p[k]);
}
for (const k of wKeys) delete wt.rows[k];
db.dropped100 = [...(db.dropped100 ?? []), { cache: argOf("cache", ""), at: new Date().toISOString().slice(0, 10), mods: [...gone] }];
writeFileSync(DB_PATH, JSON.stringify(db) + "\n"); // db-100.json は build-db-100.mjs と同じ 1 行の形
writeFileSync(W_PATH, JSON.stringify(wt, null, 1) + "\n");
const left = JSON.stringify(db).split("/DB100_").length - 1;
console.log(`→ db-100.json (MOD ${db.mods.length}、DB100_ の参照 ${left})・weights-100.json (行 ${Object.keys(wt.rows).length})`);
