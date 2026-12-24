#!/usr/bin/env node
/**
 * build-weights-100.mjs — 1.0 の重みが未公開 (poe2db の DropChance 1) の段に、0.4 の公開の重みから推した仮の重みを重ね表 weights-100.json に書く
 * (E-10 の client100 の行、ジン部長 12-11)
 *
 * オーナー 12-11「他の武器MOD今までのMOD解析して仮で値入れた方が良さそう」「出来たら更新差分でしていけばよさそう」(ブラック経由)。
 * db-100.json (poe2db の写し) は 1 のままにして、仮の重みはこの重ね表だけに置く = 後で GGG や有志の数が出たら update-weights-100.mjs で
 * この表に小さな差を当てるだけ。推し方は _weights-guess-100.mjs (A 同じ MOD の公開の段 → B 0.4 の同じ文 → C 0.4 の同じ系統 →
 * X ほかの部位の 0.4 → D 部位の並み)。ジュエルは 1 のまま (表に入れない)。
 * 12-24: ジュエルの一般の 40 段は _weights-w1-1224.mjs が src「ジン 12-24 w1: 仮 D」で入れた (「仮:」で始めないのでここで消えない、E-10)。
 * 表の行の鍵は「MOD の id|段の MOD レベル|段の名前」。src が「仮:」で始まる行だけを作り直し、測った数 (update-weights-100.mjs で入れた行) は残す。
 * 当てるのは client-100.ts (db-100.json の段の重みが 1 = 未公開の時だけ。poe2db が重みを出せば poe2db が勝つ)。
 *   node scripts/build-weights-100.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { guessWeights } from "./_weights-guess-100.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(ROOT, "src/services/htc/weights-100.json");
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync(); // 0.4 (CLIENT100 無し)
const db = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/db-100.json"), "utf8"));
const mods = new Map(db.mods.map((m) => [m.id, m]));
const g = guessWeights(mods, data);
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).rows ?? {} : {};
const rows = Object.fromEntries(Object.entries(prev).filter(([, r]) => !String(r.src).startsWith("仮:")));
let n = 0;
const from = new Map(g.families.map((f) => [`${f.cls}|${f.side}|${f.text}`, f.from]));
for (const m of mods.values()) for (const t of m.tiers) if (t.weightGuess) {
  const k = `${m.id}|${t.ilvl}|${t.name}`;
  if (rows[k]) continue; // 測った数がある
  rows[k] = { w: t.weight, src: `仮:${t.weightGuess}`, from: from.get(`${m.id.split("/")[0]}|${m.type}|${String(m.text ?? "").replace(/[+-]?\(?\d+(?:\.\d+)?(?:[—–-]\d+(?:\.\d+)?)?\)?/g, "#").replace(/\s+/g, " ").trim()}`) ?? "" };
  n++;
}
const sorted = Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, JSON.stringify({
  source: "1.0 の重みが未公開 (poe2db の DropChance 1) の段の重み。src「仮:A〜D・X」= 0.4 から推した仮 (scripts/build-weights-100.mjs)、ほか = 測った数 (scripts/update-weights-100.mjs で入れた物、出どころ付き)。鍵 = MOD の id|段の MOD レベル|段の名前",
  generated: new Date().toISOString().slice(0, 10), byMethod: g.byMethod, rows: sorted,
}, null, 1) + "\n");
console.log(`仮の重み ${n} 段 (${Object.entries(g.byMethod).map(([k, v]) => `${k} ${v}`).join("・")})・測った数 ${Object.keys(rows).length - n} 段 → ${OUT}`);
