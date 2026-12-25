#!/usr/bin/env node
/**
 * build-tablet-bases.mjs — 石板 (Precursor Tablet、1.0 は 8 種) のベースと MOD (2026-12-25 ジン、要望 d5d9e213・オーナー「石板から進めて」)。
 *
 * 正は poe2db (E-01)。data-cache/poe2db-tablets-2026-12-25/{us,jp}/<種>_Tablet.html = poe2db の石板の頁 8 枚 × 英日。
 * 頁の ModsView の normal が置き場 (接頭 13 本は全種共通、接尾は共通 + 種ごと)。段なし・MOD レベル 1・DropChance 1
 * (poe2db「重みはゲームのファイルから取れない」= 公表なし。CoE も 1)。日本語の文は jp の頁の同じ並びの行 (系統と側が一致するのを確かめる)。
 * 暗黙 (「マップに◯◯を足す」「使える回数 10」) は頁のカードの implicitMod。日本語のベース名はクライアント 1.0 の BaseItemTypes。
 *
 * 出す物: src/services/htc/tablet-bases.json — jewel-bases.json と同じ形 (items・mods・baseInfo)。重みは他の部位と同じ尺度の 1000 にそろえる (みな同じ)。
 *   node scripts/build-tablet-bases.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = resolve(ROOT, "data-cache/poe2db-tablets-2026-12-25");
const rj = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const enBases = rj("data-cache/client-export-gems-detail-1215a/tables/English/BaseItemTypes.json");
const jaBases = rj("data-cache/client-export-gems-detail-1215a/tables/Japanese/BaseItemTypes.json");

/** poe2db の頁 → 部位の id (種ごとに接尾の置き場が違うので、ベース 1 つ = 部位 1 つ) */
const PAGES = {
  Breach_Tablet: "Tablets_breach", Expedition_Tablet: "Tablets_expedition", Delirium_Tablet: "Tablets_delirium", Ritual_Tablet: "Tablets_ritual",
  Irradiated_Tablet: "Tablets_irradiated", Overseer_Tablet: "Tablets_overseer", Abyss_Tablet: "Tablets_abyss", Temple_Tablet: "Tablets_temple",
};
const WEIGHT = 1000;
const misses = [];

// poe2db は「(30—20)% reduced」のように幅を大 → 小で書く行がある (reduced の行)。値の幅は小 → 大にそろえる (文の意味は同じ)
const strip = (s) => String(s ?? "").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]*>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;?/g, " ").replace(/—/g, "-").replace(/\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)/g, (m, a, b) => (Number(a) > Number(b) ? `(${b}-${a})` : m))
  .replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
const modsView = (html) => JSON.parse(html.match(/new ModsView\((\{[\s\S]*?\})\);/)[1]);
/** カードの暗黙 (1 つ目の implicitMod = ベースの物。2 つ目以降はユニークの物) */
const implicitOf = (html) => { const m = html.match(/class="implicitMod"[^>]*>([\s\S]*?)<\/div>/); return m ? strip(m[1]).split("\n") : []; };
/** 文面の (a-b) を順に数値の幅に。幅の無い数 (1 additional) は幅に入れない (値は文のまま) */
const rangesOf = (t) => [...String(t).matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const hashOf = (t) => { let h = 5381; for (const ch of String(t)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };

const items = [];
const mods = new Map();
const baseInfo = {};
for (const [page, cls] of Object.entries(PAGES)) {
  const usHtml = readFileSync(resolve(SRC, "us", `${page}.html`), "utf8");
  const jpHtml = readFileSync(resolve(SRC, "jp", `${page}.html`), "utf8");
  const us = modsView(usHtml), jp = modsView(jpHtml);
  const name = us.baseitem.Code;
  if (us.normal.length !== jp.normal.length) misses.push(`${page}: 英日の行の数が違う ${us.normal.length} / ${jp.normal.length}`);
  const pools = { normal: { prefixes: [], suffixes: [] }, desecrated: { prefixes: [], suffixes: [] }, essence: { prefixes: [], suffixes: [] } };
  us.normal.forEach((e, i) => {
    const j = jp.normal[i];
    const side = e.ModGenerationTypeID === "1" ? "prefix" : e.ModGenerationTypeID === "2" ? "suffix" : null;
    if (!side) { misses.push(`${page}: 側が分からない行 ${e.Name}`); return; }
    if (!j || j.ModGenerationTypeID !== e.ModGenerationTypeID || (j.ModFamilyList ?? []).join() !== (e.ModFamilyList ?? []).join()) misses.push(`${page}: 日本語の行が合わない ${i} ${e.ModFamilyList}`);
    const text = strip(e.str);
    const families = e.ModFamilyList ?? [];
    const id = `${cls}/${families[0] ?? "Mod"}_${hashOf(text)}`;
    if (mods.has(id)) { misses.push(`${page}: id がぶつかる ${id}`); return; }
    if (e.DropChance !== 1 || String(e.Level) !== "1") misses.push(`${page}: 重み・レベルが 1 でない ${id} (${e.DropChance} / ${e.Level})`);
    mods.set(id, {
      id, source: "normal", type: side, family: families[0], ...(families.length > 1 ? { families } : {}),
      tags: [], displayTags: [], text, textJa: strip(j?.str ?? ""),
      tiers: [{ name: e.Name ?? "", ilvl: 1, weight: WEIGHT, ranges: rangesOf(text), stats: [] }],
      weightSource: "poe2db-equal",
    });
    pools.normal[side === "prefix" ? "prefixes" : "suffixes"].push(id);
  });
  // ベースの日本語名: クライアント 1.0 の同じ行 (poe2db の ItemType = クライアントの Id)
  const idx = enBases.findIndex((r) => r.Id === us.baseitem.ItemType);
  const ja = idx >= 0 ? jaBases[idx]?.Name : null;
  if (!ja || jaBases[idx]?.Id !== us.baseitem.ItemType) misses.push(`${page}: クライアントに日本語名が無い (${us.baseitem.ItemType})`);
  const ie = implicitOf(usHtml), ij = implicitOf(jpHtml);
  if (!ie.length || ie.length !== ij.length) misses.push(`${page}: 暗黙が読めない (${ie.length} / ${ij.length})`);
  baseInfo[name] = { cls, ja: ja ?? name, lvl: 65, implicits: ie.map((en, k) => ({ en, ja: ij[k] ?? en })) };
  items.push({ id: cls, name, bases: [name], category: "Tablets", pools, limits: { prefixes: 2, suffixes: 2, crafted: 0 } });
}
if (misses.length) {
  console.log(`NG: ${misses.length} 件`);
  for (const m of misses.slice(0, 40)) console.log("   " + m);
  process.exit(1);
}
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: "poe2db 2026-12-25 の石板の頁 8 枚 (us / jp の ModsView・カードの暗黙) + クライアント 1.0 の日本語のベース名",
  items, mods: [...mods.values()], baseInfo,
};
writeFileSync(resolve(ROOT, "src/services/htc/tablet-bases.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`石板: 部位 ${items.length}・MOD ${mods.size}`);
for (const it of items) console.log(`  ${it.id} (${it.name} / ${baseInfo[it.name].ja}): 接頭 ${it.pools.normal.prefixes.length}・接尾 ${it.pools.normal.suffixes.length}・暗黙 ${baseInfo[it.name].implicits.map((x) => x.ja).join(" / ")}`);
