#!/usr/bin/env node
/**
 * build-vaal-upgrades.mjs — 生贄のオーブで上がるコラプトエンチャント (2026-09-29)
 *
 * カマサ / コペック / ヤオマックの生贄のオーブは「コラプトエンチャントをアップグレードし、ランダムな MOD を 1 個取り除く」
 * (クライアントの説明文)。上がった先はクライアントの Mods に `CorruptionUpgrade<名前>` (implicit_tags に upgraded_corruption_mod)
 * として別にあり、元のエンチャントとは groups[0] で対応する。
 *   in : data-cache/mods.{en,ja}.json (build-mods-from-client.mjs)、src/i18n/mods-bundle.json (EN / JA の文面)、src/i18n/vaal-enchants.json
 *   out: src/services/craft-stage/vaal-upgrades.json ({ 元のエンチャント id: { id, en, ja, stats } })
 *   node scripts/build-vaal-upgrades.mjs
 * 1.0 (12-18、監査 pre100 #12): MOD の既定は 1.0 のクライアント (DM/mods100)。文は 1.0 の文 (日本語が英語のままの時は mods-bundle)。9 月の物で作る時は DM=old
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const DM = process.env.DM === "old" ? null : (process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11");
const mods = J(DM ? `${DM}/mods100/mods.en.json` : "data-cache/mods.en.json");
const modsJa = J(DM ? `${DM}/mods100/mods.ja.json` : "data-cache/mods.ja.json");
const HAS_JA = /[぀-ヿ一-鿿]/;
// 日本語がどこにも無い時 (1.0 の CorruptionUpgradeChanceToPierce1 は表の日本語も英語のまま、12-18) は前の表の日本語 (1.0 の訳 mod-text-ja-100 の「…の確率で敵を貫通する」と同じ)
const prevOut = (() => { try { return J("src/services/craft-stage/vaal-upgrades.json"); } catch { return {}; } })();
const bundle = J("src/i18n/mods-bundle.json");
const enchants = J("src/i18n/vaal-enchants.json").mods;
const strip = (s) => String(s ?? "").replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").replace(/\[([^|\]]+)\]/g, "$1");
const byGroup = new Map();
for (const [id, m] of Object.entries(mods)) {
  if (!id.startsWith("CorruptionUpgrade") || !(m.implicit_tags ?? []).includes("upgraded_corruption_mod")) continue;
  byGroup.set(m.groups?.[0] ?? id, id);
}
const out = {};
let miss = 0;
for (const [id, e] of Object.entries(enchants)) {
  if (e.domain !== "item") continue;
  const up = byGroup.get(e.group);
  if (!up) { miss++; continue; }
  const b = bundle[up] ?? {};
  const m = mods[up];
  const en = DM && m.text ? m.text.replace(/\n/g, " ") : (b.text_en ?? m.text ?? up);
  const ja = DM && HAS_JA.test(modsJa[up]?.text ?? "") ? modsJa[up].text.replace(/\n/g, " ") : (b.text_ja ?? modsJa[up]?.text ?? b.text_en ?? m.text ?? up);
  const jaS = HAS_JA.test(strip(ja)) ? strip(ja) : (prevOut[id]?.ja ?? strip(ja));
  out[id] = { id: up, en: strip(en), ja: jaS, stats: m.stats.map((s) => ({ id: s.id, min: s.min, max: s.max })) };
}
writeFileSync(resolve(ROOT, "src/services/craft-stage/vaal-upgrades.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`上がり先 ${Object.keys(out).length} 件 (上がり先の無いエンチャント ${miss})`);
