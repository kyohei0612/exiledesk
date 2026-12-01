/**
 * build-family-names.mjs — MOD の系統 (family) の正式名の足し (2026-12-01、オーナー「ジンの中になければ poe2db から取得するように大事です」)
 *
 * エンジンの MOD データの family はほぼゲームの正式名 (Strength など) だが、クライアントから足したルーンの特殊 MOD
 * (extra-bases.json、build-htc-bases-from-client.mjs) は系統の鍵を `Rune_<タグ>_<系統>` と作っている (普通の MOD と塞ぎ合わないため)。
 * その鍵の正式名を poe2db の部位のページ (ModsView の ModFamilyList) から取り、src/components/for-share/mod-list/family-names.json に書く。
 * 引き当て: 同じ部位のページの、spawn_no にそのタグがあり、文 (str)・段の名前 (Name)・MOD レベル (Level)・プレ / サフィが合う行。
 * family の鍵は変えない (塞ぐ決まりはエンジンのまま)。画面は for-share/mod-list/family-names.ts から読む (データの持ち場 services/htc は見張りが止めるので、今はデザインの置き場。ジン部長へ移すかは頼み)。
 *   node scripts/build-family-names.mjs [ページの控えのフォルダ]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = process.argv[2] ?? null;
const extra = JSON.parse(readFileSync(`${ROOT}/src/services/htc/extra-bases.json`, "utf8"));
const runeMods = extra.mods.filter((m) => /^Rune_[a-z]+_/.test(m.family));
const byClass = new Map();
for (const m of runeMods) {
  const cls = m.id.split("/")[0];
  byClass.set(cls, [...(byClass.get(cls) ?? []), m]);
}

async function page(cls) {
  const file = CACHE ? `${CACHE}/${cls}.html` : null;
  if (file && existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(`https://poe2db.tw/us/${cls}`, { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = res.ok ? await res.text() : "";
  if (file) { mkdirSync(CACHE, { recursive: true }); writeFileSync(file, html); }
  await new Promise((r) => setTimeout(r, 400));
  return html;
}

/** 文の形 (印・HTML を外し、数と幅を # に) = poe2db の str と MOD の text を比べる */
const shape = (s) => s.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1").replace(/\([^)]*\d[^)]*\)|[+-]?\d+(\.\d+)?/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
/** start の { に合う } までの JSON の文 (文字列の中の括弧は数えない) */
function objAt(html, start) {
  let depth = 0, inStr = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (inStr) { if (c === "\\") i++; else if (c === "\"") inStr = false; continue; }
    if (c === "\"") inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return html.slice(start, i + 1);
  }
  return "";
}
/** ModsView の 1 行 ({"type":…,"Level":…}) → 要る欄だけ */
function rowsOf(html) {
  const out = [];
  for (const mt of html.matchAll(/\{"type":"[^"]*","Level":"\d+"/g)) {
    try {
      const o = JSON.parse(objAt(html, mt.index));
      if (o.ModFamilyList && o.Name) out.push({ name: o.Name, level: Number(o.Level), gen: o.ModGenerationTypeID, spawn: o.spawn_no ?? [], fams: o.ModFamilyList, text: shape(o.str ?? "") });
    } catch { /* 文に引っかかった切れ端は飛ばす */ }
  }
  return out;
}

const names = {};
const misses = new Set(runeMods.map((m) => m.family));
for (const [cls, mods] of byClass) {
  if (mods.every((m) => names[m.family])) continue;
  const rows = rowsOf(await page(cls));
  for (const m of mods) {
    if (names[m.family]) continue;
    const tag = m.family.split("_")[1];
    const gen = m.type === "prefix" ? "1" : "2";
    const hit = rows.find((r) => r.gen === gen && r.spawn.includes(tag) && r.text === shape(m.text) && m.tiers.some((t) => t.name.replace(/’/g, "'") === r.name.replace(/’/g, "'") && t.ilvl === r.level));
    if (hit) { names[m.family] = hit.fams; misses.delete(m.family); }
  }
}
const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(`${ROOT}/src/components/for-share/mod-list/family-names.json`, `${JSON.stringify({
  generated: new Date().toISOString().slice(0, 10),
  source: "poe2db.tw の部位のページ (ModsView の ModFamilyList)。scripts/build-family-names.mjs",
  names: sorted,
}, null, 1)}\n`);
console.log(`系統 ${Object.keys(names).length} / ${Object.keys(names).length + misses.size}、取れない ${misses.size}: ${[...misses].join(" ")}`);
