#!/usr/bin/env node
/**
 * _weights-w1-1224.mjs — poe2db も うちも重み 1 (ほぼ出ない) の一般の段 96 に重みを入れる (2026-12-24、ジン部長)。何度回しても同じ。--dry で数だけ
 *
 * オーナー 12-24「直して」(聞いた文「ほとんど出ない 96 段を、普通に出る重みに直しますか？」、ブラック経由)。
 *   グラスピングメイル (Body_Armours_ring_str_dex_int) 56 段 = Craft of Exile beta 12-24 の数。重み 1 の MOD は db-100 に無い (extra-bases の部位) ので weight-overrides.ts の OVERRIDES (E-03) に手で書き、この台本は照らすだけ (data-cache/coe-beta-2026-12-24/data.json、
 *     CoE の更新履歴 12-11 の「Krakenbul の実測」の部位)。CoE と数が違うほかのグラスピングの段は触らない (この台本は重み 1 の段だけ)
 *   ジュエル (Jewels_str・_dex・_int・_diamond) 40 段と時を失ったジュエル (Jewels_radius_*) 38 段 (12-24 オーナー「38 段も直して置いて」) = CoE も 1 なので仮。weights-100.json の今までの決め方 (_weights-guess-100.mjs) の D =
 *     同じ部位・同じ側の公開の段 (重み > 1) のうち MOD レベル ±10 の重みの中央値 (無ければ部位・側の全部の中央値)。
 *     (A 同じ MOD の公開の段は無い = 段 1 つ。B・C の 0.4 は 12-18 に道ごと外した。X 同じ文のほかの部位も全部 1)
 * 置き場: 重ね表 src/services/htc/weights-100.json の行 (鍵 = MOD の id|段の MOD レベル|段の名前)。src は「仮:」で始めない
 *   = build-weights-100.mjs の作り直しで消えない。当てるのは client-100.ts で、db-100.json (poe2db) の重みが 1 の段だけ = poe2db が数を出せば poe2db が勝つ
 *   (行の replaceWhen に印)。
 *   node scripts/_weights-w1-1224.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const OUT = resolve(ROOT, "src/services/htc/weights-100.json");
const COE = resolve(ROOT, "data-cache/coe-beta-2026-12-24");
const GRASP = "Body_Armours_ring_str_dex_int";
const JEWELS = ["Jewels_str", "Jewels_dex", "Jewels_int", "Jewels_diamond", "Jewels_radius_str", "Jewels_radius_dex", "Jewels_radius_int", "Jewels_radius_diamond"];
const W = JSON.parse(readFileSync(OUT, "utf8"));
const DB = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/db-100.json"), "utf8"));
const dbMods = new Map(DB.mods.map((m) => [m.id, m]));
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const d = loadPatchSync();

// CoE の重み (weights-3way-1224 と同じ読み: 側 + 文 (数を外す) | 段の MOD レベル)
const nz = (s) => String(s).replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/\[[^|\]]*\|([^\]]*)\]/g, "$1").replace(/\[([^\]]*)\]/g, "$1").replace(/\([^)]*\)|[#\d.,+\-()%—–]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const rd = (f) => JSON.parse(readFileSync(f, "utf8").replace(/^[a-z]+=/, "").replace(/;\s*$/, ""));
const C = rd(`${COE}/data.json`), L = rd(`${COE}/english.json`);
const grp = Object.fromEntries(C.modgroups.entries.map((g) => [g.id, g])), cm = Object.fromEntries(C.mods.entries.map((m) => [m.id, m]));
const coeGrasp = new Map();
for (const c of C.classes.entries) if (L[c.label] === "Grasping Mail") for (const [id, w] of Object.entries(C.classmods[c.id] || {})) {
  const m = cm[id]; if (!m) continue;
  const k = (grp[m.group].type === 1 ? "prefix" : "suffix") + nz((m.stats || []).map((s) => L[s.label]).join(" ")) + "|" + m.minlvl;
  (coeGrasp.get(k) ?? coeGrasp.set(k, new Set()).get(k)).add(Number(w));
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const DATE = "2026-12-24";
const rows = {};
const miss = [];
const grasp = {}, graspBad = [];
// weight-overrides.ts の OVERRIDES に書いたグラスピングの MOD (この台本が照らす)
const ovr = new Set([...readFileSync(resolve(ROOT, "src/services/htc/weight-overrides.ts"), "utf8").matchAll(/"(Body_Armours_ring_str_dex_int\/[^"]+)"/g)].map((x) => x[1]));
for (const cls of [GRASP, ...JEWELS]) {
  const b = d.bases.get(cls);
  for (const side of ["prefix", "suffix"]) {
    const ids = b.pools.normal?.[side === "prefix" ? "prefixes" : "suffixes"] ?? [];
    const mods = ids.map((x) => d.mods.get(x)).filter(Boolean);
    // 公開の段 = 今のデータで重み > 1 で、この台本の行でない物 (2 回目に回しても同じ数になるように)
    const pub = mods.flatMap((m) => m.tiers.filter((t) => t.weight > 1 && !String(W.rows[`${m.id}|${t.ilvl}|${t.name}`]?.src ?? "").startsWith("ジン 12-24 w1")).map((t) => t));
    for (const m of mods) for (const t of m.tiers) {
      const key = `${m.id}|${t.ilvl}|${t.name}`;
      const mine = String(W.rows[key]?.src ?? "").startsWith("ジン 12-24 w1");
      if (cls === GRASP) {
        // グラスピングの重み 1 の MOD は db-100 に無い (extra-bases の部位) ので重ね表が当たらない。weight-overrides.ts の OVERRIDES (E-03) に手で書き、ここは照らすだけ
        if (dbMods.has(m.id) || !ovr.has(m.id) && t.weight !== 1) continue;
        const s = coeGrasp.get(side + nz(m.text) + "|" + t.ilvl);
        const ws = s ? [...s].filter((x) => x !== 1) : [];
        if (ws.length !== 1) { if (t.weight === 1) miss.push(`${key} CoE ${s ? [...s].join("/") : "無し"}`); continue; }
        if (!ovr.has(m.id) && t.weight === 1 || ovr.has(m.id)) (grasp[m.id] ??= {})[t.ilvl] = ws[0];
        if (t.weight !== ws[0]) graspBad.push(`${key} 今 ${t.weight} / CoE ${ws[0]}`);
        continue;
      }
      const dbT = dbMods.get(m.id)?.tiers.find((x) => x.ilvl === t.ilvl && x.name === t.name);
      if (!dbT || dbT.weight !== 1) continue; // poe2db (db-100) が 1 の段だけ
      if (t.weight !== 1 && !mine) continue; // ほかの重ね (仮の推し・測った数) がある段は触らない
      {
        const near = pub.filter((x) => Math.abs(x.ilvl - t.ilvl) <= 10).map((x) => x.weight);
        const w = median(near.length ? near : pub.map((x) => x.weight));
        if (w == null) { miss.push(`${key} 公開の段なし`); continue; }
        rows[key] = { w, src: `ジン 12-24 w1: 仮 D ${DATE}`, from: `仮 (推定): CoE も poe2db us 12-24 も 1。${cls} の${side === "prefix" ? "プレフィックス" : "サフィックス"}の公開の段 ${near.length || pub.length} 段 (MOD レベル${near.length ? " ±10" : "の全部"}) の重みの中央値 (_weights-guess-100.mjs の D)`, replaceWhen: "poe2db が 1 以外を出したら poe2db (client-100.ts が db-100 の重み 1 の段にだけ当てる)" };
      }
    }
  }
}

const by = {};
for (const [k, r] of Object.entries(rows)) { const g = `${k.split("/")[0]} ${r.w}`; by[g] = (by[g] || 0) + 1; }
// 前のこの台本の行で、今回出なかった物は外す (何度回しても同じ)
let changed = 0;
for (const [k, r] of Object.entries(W.rows)) if (String(r.src).startsWith("ジン 12-24 w1") && !rows[k]) { delete W.rows[k]; changed++; }
for (const [k, r] of Object.entries(rows)) if (JSON.stringify(W.rows[k]) !== JSON.stringify(r)) { W.rows[k] = r; changed++; }
console.log(`行 ${Object.keys(rows).length} (直し ${changed})${DRY ? " --dry、書かない" : ""}`);
console.log("部位 重み → 段", JSON.stringify(by));
for (const x of miss) console.log("  入れない", x);
const gN = Object.values(grasp).reduce((a, o) => a + Object.keys(o).length, 0);
console.log(`グラスピング (weight-overrides.ts の OVERRIDES): MOD ${Object.keys(grasp).length}・段 ${gN}・今の重みが CoE と違う段 ${graspBad.length}`);
for (const x of graspBad) console.log("  違う", x);
if (graspBad.length) for (const [id, o] of Object.entries(grasp)) console.log(`  "${id}": { source: "Craft of Exile (beta, PoE2) ${DATE} / Grasping Mail", byIlvl: ${JSON.stringify(o).replace(/"(\d+)":/g, "$1: ").replace(/,/g, ", ")} },`);
if (!DRY && changed) {
  W.rows = Object.fromEntries(Object.entries(W.rows).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(OUT, JSON.stringify(W, null, 1) + "\n");
}
