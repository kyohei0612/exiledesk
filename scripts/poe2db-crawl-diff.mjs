#!/usr/bin/env node
/**
 * poe2db-crawl-diff.mjs — poe2db の写し 2 組 (今日と前) を機械で比べる (2026-12-09)
 *
 *   node scripts/poe2db-crawl-diff.mjs [--date 2026-12-09] [--prev 2026-12-08]
 *
 * 比べる物:
 *   1. 部位の頁 (poe2db-pages[-us]-<日付>/): ModsView の行 (増えた・消えた・重み) とベースの札 (増えた・消えた)
 *   2. 一覧の頁 (poe2db-lists-<日付>/、前が古い形なら poe2db-extra-<前>/<頁>_<us|jp>.html): 品の札 (増えた・消えた・札の文字)
 *   3. 品の頁 (poe2db-<種類>-<日付>/): 名前・札の行・ModsView (前の取りが無ければ「前の写し無し」と数えるだけ)
 * --prev を省くと、今日より前で一番新しい写しを種類ごとに選ぶ。
 * 出力: data-cache/poe2db-crawl-<日付>/diff.json と diff.md
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";
import { readItemPage, listEntries, modRows } from "./_poe2db-card.mjs";
import { ITEM_CLASS, fileOf } from "./poe2db-crawl.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DC = resolve(ROOT, "data-cache");
const DATE = argOf("date", new Date().toLocaleDateString("sv-SE")) // 手元 (日本) の日付;
const PREV = argOf("prev", "");
const crawlDir = resolve(DC, `poe2db-crawl-${DATE}`);
const manifest = JSON.parse(readFileSync(resolve(crawlDir, "manifest.json"), "utf8"));

/** prefix-<日付> の dir で今日より前の一番新しい日付 */
function prevDate(prefix) {
  if (PREV) return existsSync(resolve(DC, `${prefix}${PREV}`)) ? PREV : null;
  const ds = readdirSync(DC).map((f) => f.startsWith(prefix) ? f.slice(prefix.length) : null).filter((d) => d && /^\d{4}-\d\d-\d\d$/.test(d) && d < DATE).sort();
  return ds.at(-1) ?? null;
}
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);

// 1. 部位の頁
function diffClasses(prefix) {
  const pd = prevDate(prefix);
  const A = pd && resolve(DC, `${prefix}${pd}`), B = resolve(DC, `${prefix}${DATE}`);
  if (!A || !existsSync(B)) return { prev: pd, skipped: !existsSync(B) ? "今日の写し無し" : "前の写し無し" };
  const pages = {}, tot = { add: 0, del: 0, weight: 0, baseAdd: 0, baseDel: 0, onlyNow: 0, onlyPrev: 0 };
  const files = [...new Set([...readdirSync(A), ...readdirSync(B)])].filter((f) => f.endsWith(".html")).sort();
  const bases = (h) => new Set([...h.matchAll(/<a class="whiteitem[^"]*" href="([^"]+)"/g)].map((x) => decodeURIComponent(x[1])));
  for (const f of files) {
    const a = read(resolve(A, f)), b = read(resolve(B, f));
    if (!a || !b) { pages[f] = { only: a ? "前だけ" : "今だけ" }; tot[a ? "onlyPrev" : "onlyNow"]++; continue; }
    const ma = modRows(a).rows, mb = modRows(b).rows, ba = bases(a), bb = bases(b);
    const r = { add: [], del: [], weight: [], baseAdd: [], baseDel: [] };
    for (const [k, w] of mb) { if (!ma.has(k)) r.add.push(`${k} | w ${w}`); else if (ma.get(k) !== w) r.weight.push(`${k} | w ${ma.get(k)} → ${w}`); }
    for (const [k, w] of ma) if (!mb.has(k)) r.del.push(`${k} | w ${w}`);
    for (const x of bb) if (!ba.has(x)) r.baseAdd.push(x);
    for (const x of ba) if (!bb.has(x)) r.baseDel.push(x);
    for (const k of Object.keys(r)) tot[k] += r[k].length;
    if (Object.values(r).some((x) => x.length)) pages[f] = r;
  }
  return { prev: pd, files: files.length, tot, pages };
}

// 2. 一覧の頁
function diffLists() {
  const pdNew = prevDate("poe2db-lists-"), pdOld = prevDate("poe2db-extra-");
  const out = {}, tot = { add: 0, del: 0, renamed: 0, noPrev: 0 };
  for (const [key, s] of Object.entries(manifest.seeds)) {
    const [lang, seed] = key.split("/");
    let prevHtml = null, from = null;
    if (pdNew) { prevHtml = read(resolve(DC, `poe2db-lists-${pdNew}/${lang}/${fileOf(seed)}`)); from = prevHtml && `poe2db-lists-${pdNew}`; }
    if (!prevHtml && pdOld) { prevHtml = read(resolve(DC, `poe2db-extra-${pdOld}/${seed}_${lang}.html`)); from = prevHtml && `poe2db-extra-${pdOld}`; }
    if (!prevHtml) { tot.noPrev++; out[key] = { noPrev: true }; continue; }
    const a = listEntries(prevHtml, ITEM_CLASS), b = listEntries(read(resolve(DC, s.file)), ITEM_CLASS);
    const r = { from, add: [], del: [], renamed: [] };
    for (const [h, t] of b) { if (!a.has(h)) r.add.push(`${h} | ${t}`); else if (a.get(h) !== t && a.get(h) && t) r.renamed.push(`${h} | ${a.get(h)} → ${t}`); }
    for (const [h, t] of a) if (!b.has(h)) r.del.push(`${h} | ${t}`);
    for (const k of ["add", "del", "renamed"]) tot[k] += r[k].length;
    out[key] = r;
  }
  return { prev: pdNew ?? pdOld, tot, seeds: out };
}

// 3. 品の頁
function diffItems() {
  const pd = prevDate("poe2db-crawl-");
  const prevMan = pd && JSON.parse(read(resolve(DC, `poe2db-crawl-${pd}/manifest.json`)) ?? "null");
  const out = { changed: {}, added: [], removed: [] }, tot = { changed: 0, added: 0, removed: 0, same: 0, noPrev: 0 };
  const sig = (p) => JSON.stringify({ name: p.name, lines: p.lines, mods: [...p.mods].sort() });
  for (const [key, it] of Object.entries(manifest.items)) {
    const prev = prevMan?.items?.[key];
    if (!prev) { if (prevMan) { out.added.push(key); tot.added++; } else tot.noPrev++; continue; }
    const a = readItemPage(read(resolve(DC, prev.file)) ?? ""), b = readItemPage(read(resolve(DC, it.file)) ?? "");
    if (sig(a) === sig(b)) { tot.same++; continue; }
    const la = new Set(a.lines), lb = new Set(b.lines);
    out.changed[key] = { name: a.name === b.name ? b.name : `${a.name} → ${b.name}`, del: a.lines.filter((x) => !lb.has(x)), add: b.lines.filter((x) => !la.has(x)), modsBefore: a.mods.size, modsNow: b.mods.size };
    tot.changed++;
  }
  if (prevMan) for (const key of Object.keys(prevMan.items ?? {})) if (!manifest.items[key]) { out.removed.push(key); tot.removed++; }
  return { prev: pd, tot, ...out };
}

const result = { date: DATE, classes: { jp: diffClasses("poe2db-pages-"), us: diffClasses("poe2db-pages-us-") }, lists: diffLists(), items: diffItems() };
writeFileSync(resolve(crawlDir, "diff.json"), JSON.stringify(result, null, 1));

// md
const L = [`# poe2db の写しの差 (${DATE}、台本 poe2db-crawl-diff.mjs の出力)`, ""];
for (const lang of ["jp", "us"]) {
  const c = result.classes[lang];
  L.push(`## 部位の頁 (${lang}) 前 = ${c.prev ?? "無し"}`, "");
  if (c.skipped) { L.push(`- 比べていない: ${c.skipped}`, ""); continue; }
  L.push(`- 頁 ${c.files}・MOD 増 ${c.tot.add}・消 ${c.tot.del}・重み ${c.tot.weight}・ベース 増 ${c.tot.baseAdd}・消 ${c.tot.baseDel}・今だけの頁 ${c.tot.onlyNow}・前だけの頁 ${c.tot.onlyPrev}`, "");
  for (const [f, r] of Object.entries(c.pages)) {
    if (r.only) { L.push(`- ${f}: ${r.only}`); continue; }
    L.push(`### ${f}`);
    for (const k of ["add", "del", "weight", "baseAdd", "baseDel"]) for (const x of r[k]) L.push(`- ${k}: ${x}`);
  }
  L.push("");
}
const ls = result.lists;
L.push(`## 一覧の頁 前 = ${ls.prev ?? "無し"}`, "", `- 札 増 ${ls.tot.add}・消 ${ls.tot.del}・文字の変化 ${ls.tot.renamed}・前の写しが無い一覧 ${ls.tot.noPrev}`, "");
for (const [k, r] of Object.entries(ls.seeds)) {
  if (r.noPrev) { L.push(`- ${k}: 前の写し無し`); continue; }
  if (!r.add.length && !r.del.length && !r.renamed.length) continue;
  L.push(`### ${k} (前 ${r.from})`);
  for (const x of r.add) L.push(`- 増: ${x}`);
  for (const x of r.del) L.push(`- 消: ${x}`);
  for (const x of r.renamed) L.push(`- 文字: ${x}`);
}
const it = result.items;
L.push("", `## 品の頁 前 = ${it.prev ?? "無し"}`, "", `- 変化 ${it.tot.changed}・増 ${it.tot.added}・消 ${it.tot.removed}・同じ ${it.tot.same}・前の写し無し ${it.tot.noPrev}`, "");
for (const [k, r] of Object.entries(it.changed)) { L.push(`### ${k} ${r.name}`); for (const x of r.del) L.push(`- 前: ${x}`); for (const x of r.add) L.push(`- 今: ${x}`); if (r.modsBefore !== r.modsNow) L.push(`- ModsView ${r.modsBefore} → ${r.modsNow}`); }
for (const k of it.added) L.push(`- 増: ${k}`);
for (const k of it.removed) L.push(`- 消: ${k}`);
writeFileSync(resolve(crawlDir, "diff.md"), L.join("\n") + "\n");
console.log(`差: 部位 jp MOD +${result.classes.jp.tot?.add ?? "-"} -${result.classes.jp.tot?.del ?? "-"} 重み ${result.classes.jp.tot?.weight ?? "-"} / us +${result.classes.us.tot?.add ?? "-"} -${result.classes.us.tot?.del ?? "-"}・一覧の札 +${ls.tot.add} -${ls.tot.del}・品の頁 変化 ${it.tot.changed} 増 ${it.tot.added} 消 ${it.tot.removed} 前無し ${it.tot.noPrev}`);
