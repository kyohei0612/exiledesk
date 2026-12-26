#!/usr/bin/env node
/**
 * build-waystone-bases.mjs — ウェイストーン (段 1〜16) のベースと MOD (2026-12-26 ジン、ブラック 274 の頼み・オーナー 12-26「ウェイストーン たてて」、E-18g〜E-18j)。
 *
 * 正は poe2db (E-01)。data-cache/poe2db-waystones-2026-12-26/{us,jp}/ = poe2db 2026-12-26 の頁:
 *   Waystones.html (一般の MOD 107 行・冒涜の MOD 19 行の表。英日で同じ並び = 1.0 の文)・Waystone_Tier_N.html (段ごとのタグ map_key_* と DropLevel)。
 * poe2db の表には系統・帯 (どの段で出るか) が無いので、CoE beta 12-24 (data-cache/coe-beta-2026-12-24) の 4 つの部位
 * Waystones (LOW / MID / HIGH / UBER) の MOD の一覧と照らす (CoE の鍵はクライアントの Mods の Id、帯の分け方は poe2db の段のタグと同じ)。
 *   - 帯ごとに 1 部位 (Waystones_low / medium / high / highest)。ベース = 段 (Waystone (Tier N))。どの段がどの帯かは poe2db の段の頁のタグ。
 *   - MOD = 帯 × poe2db の行 (帯ごとに id が違う。同じ文の段が幾つかの帯に出る物は、帯ごとに 1 本ずつ持つ)。段なし・MOD レベル 1・重みはみな同じ 1000。
 *   - CoE の帯の一覧に無い poe2db の行 (レアモンスター +1・投射物・効果範囲 = クライアント 0.x の重み 0) は pools.special (カレンシーで付かない、E-18a と同じ)。
 *   - 冒涜 (保存された背骨) の 19 行は全部の帯の pools.desecrated (CoE は 17 行、poe2db の of Union 2 行は CoE に無いが poe2db が正)。
 * ご褒美 (品の上の 5 つの合計の元) は poe2db の文から読む: 見える行「15% more Waystones found in Area」と、冒涜の隠れた行
 *   「map map item drop chance +% final from map [20]」。5 つ = CoE が品の上に足す stat (*_final_from_map) と同じ。
 * 隠れた行 (「ground fire art variation [1033]」などの生の stat) は文から外す (ご褒美は rewards に持つ)。
 *
 * 出す物: src/services/htc/waystone-bases.json — tablet-bases.json と同じ形 (items・mods・baseInfo) + rewards (MOD の id → ご褒美)。
 *   node scripts/build-waystone-bases.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = resolve(ROOT, "data-cache/poe2db-waystones-2026-12-26");
const COE = resolve(ROOT, "data-cache/coe-beta-2026-12-24");
const rj = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const rdCoe = (f) => JSON.parse(readFileSync(resolve(COE, f), "utf8").replace(/^[a-z]+=/, "").replace(/;\s*$/, ""));
const enBases = rj("data-cache/client-export-gems-detail-1215a/tables/English/BaseItemTypes.json");
const jaBases = rj("data-cache/client-export-gems-detail-1215a/tables/Japanese/BaseItemTypes.json");
const WEIGHT = 1000;
const misses = [];

/** 帯 (poe2db の段のタグ) → 部位の id と CoE の部位の名前 */
const BANDS = [
  { tag: "map_key_low", cls: "Waystones_low", coe: "Waystones (LOW)" },
  { tag: "map_key_medium", cls: "Waystones_medium", coe: "Waystones (MID)" },
  { tag: "map_key_high", cls: "Waystones_high", coe: "Waystones (HIGH)" },
  { tag: "map_key_highest", cls: "Waystones_highest", coe: "Waystones (UBER)" },
];

// ---- poe2db の表 ----
const strip = (s) => String(s ?? "").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]*>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;?/g, " ").replace(/—/g, "-").split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
function table(lang, id) {
  const h = readFileSync(resolve(SRC, lang, "Waystones.html"), "utf8");
  const i = h.indexOf(`id="${id}"`);
  if (i < 0) throw new Error(`${lang}: 表 ${id} が無い`);
  const body = h.slice(h.indexOf("<tbody", i), h.indexOf("</tbody>", i));
  return [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1])).filter((r) => r.length);
}
const usN = table("us", "WaystonesMods"), jpN = table("jp", "ウェイストーンMods");
const usD = table("us", "DesecratedWaystoneMods"), jpD = table("jp", "DesecratedWaystoneMods");
if (usN.length !== 107 || jpN.length !== 107) misses.push(`一般の行の数が 107 でない (${usN.length} / ${jpN.length})`);
if (usD.length !== 19 || jpD.length !== 19) misses.push(`冒涜の行の数が 19 でない (${usD.length} / ${jpD.length})`);

/** 生の stat の行 (「map pack size +% final from map [16]」) */
const RAW = /^[a-z][a-z0-9 +%_]*\[-?\d+\]$/;
/** ご褒美 5 つ (CoE の ItemProperties: MOREWAYSTONES・ITEMRARITYPOE2・PACKSIZEPOE2・MONSTERRARITY・MONSTEREFFECTIVENESS) */
const REWARDS = [
  ["waystone", /^(\d+)% more Waystones found in Area$/, /^map map item drop chance \+% final from map \[(\d+)\]$/],
  ["rarity", /^(\d+)% more Rarity of Items found in this Area$/, /^map item drop rarity \+% final from map \[(\d+)\]$/],
  ["packSize", /^(\d+)% more Pack size$/, /^map pack size \+% final from map \[(\d+)\]$/],
  ["monsterRarity", /^(\d+)% more Magic and Rare Monsters$/, /^map number of magic and rare packs \+% final and rare monster modifiers chance \+% final from map \[(\d+)\]$/],
  ["effectiveness", /^Monsters have (\d+)% more Effectiveness$/, /^map monster potency \+% final from map \[(\d+)\]$/],
];
function rewardsOf(lines) {
  const out = {};
  for (const l of lines) for (const [k, a, b] of REWARDS) { const m = l.match(a) ?? l.match(b); if (m) out[k] = (out[k] ?? 0) + Number(m[1]); }
  return out;
}
/** ご褒美の行 (一般の MOD の poe2db の文と同じ書き方。英日) */
const REWARD_TEXT = {
  waystone: { en: (n) => [`${n}% more Waystones found in Area`], ja: (n) => [`エリアで見つかるウェイストーンの量が${n}%上昇する`] },
  rarity: { en: (n) => [`${n}% more Rarity of Items found in this Area`], ja: (n) => [`エリアで見つかるアイテムのレアリティが${n}%上昇する`] },
  packSize: { en: (n) => [`${n}% more Pack size`], ja: (n) => [`パックサイズが${n}%上昇する`] },
  monsterRarity: { en: (n) => [`${n}% more Magic and Rare Monsters`, `Rare Monsters have ${n}% more chance of Monster Modifiers`], ja: (n) => [`マジックおよびレアモンスターの数が${n}%上昇する`, `レアモンスターはモンスターモッドを持つ確率が${n}%上昇する`] },
  effectiveness: { en: (n) => [`Monsters have ${n}% more Effectiveness`], ja: (n) => [`モンスターはエフェクティブが${n}%上昇する`] },
};
const rewardLines = (rw, lang) => Object.keys(REWARD_TEXT).flatMap((k) => (rw[k] ? REWARD_TEXT[k][lang](rw[k]) : []));
// 幅は小 → 大にそろえる (「(24-20)% reduced」= poe2db は reduced の行を大 → 小で書く。文の意味は同じ、tablet と同じ)
const fixRange = (l) => l.replace(/\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g, (m, a, b) => (Number(a) > Number(b) ? `(${b}-${a})` : m));
const visible = (lines) => lines.filter((l) => !RAW.test(l)).map(fixRange);
const rangesOf = (t) => [...String(t).matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);

// ---- CoE の帯の一覧 ----
const C = rdCoe("data.json"), L = rdCoe("english.json");
const grp = Object.fromEntries(C.modgroups.entries.map((g) => [g.id, g]));
const coeMods = Object.fromEntries(C.mods.entries.map((m) => [m.id, m]));
/** 文を比べる形 (数・印・[a|b] の飾りを外した小文字の行の集まり) */
const norm = (l) => String(l).replace(/\[[^|\]]*\|([^\]]*)\]/g, "$1").replace(/\[([^\]]*)\]/g, "$1").replace(/[#\d.,+\-()%]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const rangeSig = (lines) => rangesOf(lines.join("\n")).flatMap(([a, b]) => [Math.abs(a), Math.abs(b)]).sort((a, b) => a - b).join(",");
const coeByBand = {};
for (const b of BANDS) {
  const c = C.classes.entries.find((x) => L[x.label] === b.coe);
  if (!c) { misses.push(`CoE に ${b.coe} が無い`); continue; }
  coeByBand[b.cls] = Object.keys(C.classmods[c.id] ?? {}).map((id) => coeMods[id]).filter(Boolean).map((m) => {
    const lines = (m.stats ?? []).flatMap((s) => String(L[s.label] ?? "").split(/\\n|\n/));
    const ranges = (m.stats ?? []).flatMap((s) => (s.range[0] === s.range[1] ? [] : [Math.abs(s.range[0]), Math.abs(s.range[1])]));
    return { key: m.key, side: grp[m.group]?.type === 1 ? "prefix" : "suffix", family: `Waystone_${m.group}`, lines: new Set(lines.map(norm).filter(Boolean)), ranges: ranges.sort((a, b) => a - b).join(",") };
  });
}

// ---- poe2db の行 → CoE の MOD (文の集まりが同じ + 数が同じ。同じ文の行が幾つもあれば、CoE の鍵の後ろの段の数で) ----
const rows = usN.map((r, i) => {
  const en = strip(r[2]), ja = strip(jpN[i]?.[2]);
  const side = /Prefix/.test(r[1]) ? "prefix" : /Suffix/.test(r[1]) ? "suffix" : null;
  if (!side) misses.push(`一般 ${i}: 側が読めない ${r[1]}`);
  return { i, side, en, ja, vis: visible(en), visJa: visible(ja), rewards: rewardsOf(en) };
});
const rowSet = (row) => new Set(row.vis.map(norm).filter(Boolean));
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
/** 帯 → その帯で引ける poe2db の行と CoE の鍵 */
const bandRows = {};
const usedRows = new Set();
for (const b of BANDS) {
  bandRows[b.cls] = [];
  for (const cm of coeByBand[b.cls] ?? []) {
    if (/^MapAbyss/.test(cm.key)) continue; // 冒涜 (背骨) の物は下で
    const cands = rows.filter((r) => r.side === cm.side && sameSet(rowSet(r), cm.lines));
    // 候補が 1 つならそれ。幾つもあれば幅のある数 (poe2db の「(5-9)」と CoE の範囲の min ≠ max) が同じ物、まだ幾つもあれば鍵の後ろの段の数で
    let hit = cands.length === 1 ? cands : cands.filter((r) => rangeSig(r.vis) === cm.ranges);
    if (hit.length > 1) {
      const tier = Number(cm.key.match(/(\d+)$/)?.[1]);
      hit = Number.isFinite(tier) && hit.length >= tier ? [hit[tier - 1]] : [];
    }
    if (hit.length !== 1) { misses.push(`${b.cls}: poe2db の行が決まらない ${cm.key} (候補 ${cands.length}・数が合う ${hit.length})`); continue; }
    bandRows[b.cls].push({ row: hit[0], key: cm.key, family: cm.family });
    usedRows.add(hit[0].i);
  }
}
// CoE の帯に無い行 (空の行 0 を除く) = カレンシーで付かない (special)
const special = rows.filter((r) => !usedRows.has(r.i) && r.vis.length);
// クライアント 0.x の Mods で重み 0 かを照らす (Id の頭で引く)
const CM = rj("data-cache/client-export-mods/tables/English/Mods.json");
const CT = rj("data-cache/client-export-mods/tables/English/Tags.json");
const zeroKeys = new Set(CM.filter((m) => m.Domain === 6 && /^Map/.test(m.Id) && (m.SpawnWeight_Values ?? []).every((v) => !v)).map((m) => m.Id));
for (const r of special) {
  const ok = [/Rare Monsters have 1 additional Modifiers/, /additional Projectiles/, /increased Area of Effect/].some((re) => re.test(r.en.join("\n")));
  if (!ok) misses.push(`一般 ${r.i}: CoE の帯に無いのに、重み 0 と分かっている行でない ${r.vis[0]}`);
}
if (!["MapRareMonstersAdditionalModifier1", "MapMonsterAdditionalProjectiles2", "MapMonsterAdditionalProjectiles3", "MapMonsterIncreasedAreaOfEffect1"].every((k) => zeroKeys.has(k))) misses.push("クライアント 0.x の重み 0 の照らしが合わない");
void CT;

// ---- 冒涜 (保存された背骨) ----
const coeAbyss = (coeByBand.Waystones_low ?? []).filter((m) => /^MapAbyss/.test(m.key));
const desRows = usD.map((r, i) => {
  const en = strip(r[2]), ja = strip(jpD[i]?.[2]);
  const side = /Prefix/.test(r[1]) ? "prefix" : /Suffix/.test(r[1]) ? "suffix" : null;
  const vis = visible(en);
  // CoE の行はご褒美の行も持つので、poe2db の見える行が全部入っている物のうち行の一番少ない物 (アビスの数 (2-3) は蹂躙 (14-18) の行にも入る)
  // → 言葉の重なり (Jaccard) が一番多い物。文が少し違う (改行の位置・「an additional Incubator Queen」と「1 additional Incubator Queens」) ので行では比べない
  const words = (ls) => new Set(ls.join(" ").split(/[^a-z]+/).filter((w) => w.length > 2));
  const vw = words(vis.map(norm));
  const score = (m) => { const cw = words([...m.lines].filter((l) => !/waystones found|pack size|rarity of items|magic and rare monsters|effectiveness|increased magic monsters|increased rare monsters/.test(l))); const inter = [...vw].filter((w) => cw.has(w)).length; return inter / (vw.size + cw.size - inter || 1); };
  const best = vw.size ? coeAbyss.filter((m) => m.side === side).map((m) => ({ m, s: score(m) })).sort((a, b) => b.s - a.s)[0] : undefined;
  const cm = best && best.s >= 0.5 ? best.m : undefined;
  // ご褒美は隠れた stat の行 (生の名前) なので、一般の MOD と同じ書き方の行を足す (of Union は見える行が無い)
  const rw = rewardsOf(en);
  return { i, side, name: strip(r[0]).join(" "), en, ja, vis: [...vis, ...rewardLines(rw, "en")], visJa: [...visible(ja), ...rewardLines(rw, "ja")], rewards: rw, key: cm?.key ?? null };
});
{
  const keys = desRows.flatMap((r) => (r.key ? [r.key] : []));
  if (new Set(keys).size !== keys.length || keys.length !== coeAbyss.length) misses.push(`冒涜の行と CoE の鍵が 1 対 1 でない (${keys.length} / ${coeAbyss.length})`);
}
for (const b of BANDS.slice(1)) {
  const a = (coeByBand[b.cls] ?? []).filter((m) => /^MapAbyss/.test(m.key)).map((m) => m.key).sort().join();
  if (a !== coeAbyss.map((m) => m.key).sort().join()) misses.push(`${b.cls}: CoE の冒涜の一覧が帯で違う`);
}

// ---- 出す ----
const hashOf = (t) => { let h = 5381; for (const ch of String(t)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const mods = new Map();
const rewards = {};
function put(id, o, rw) {
  if (mods.has(id)) { misses.push(`id がぶつかる ${id}`); return; }
  mods.set(id, o);
  if (Object.keys(rw).length) rewards[id] = rw;
}
const modOf = (id, source, side, family, vis, visJa, name) => ({
  id, source, type: side, family, tags: [], displayTags: [], text: vis.join("\n"), textJa: visJa.join("\n"),
  tiers: [{ name: name ?? "", ilvl: 1, weight: WEIGHT, ranges: rangesOf(vis.join("\n")), stats: [] }],
  weightSource: "poe2db-equal",
});
const items = [];
const baseInfo = {};
// 段の頁: タグ・DropLevel
const tiersOf = {};
for (let t = 1; t <= 16; t++) {
  const h = readFileSync(resolve(SRC, "us", `Waystone_Tier_${t}.html`), "utf8").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const tags = h.match(/ Tags (.*?) Icon/)?.[1]?.split(",").map((x) => x.trim()) ?? [];
  const drop = Number(h.match(/DropLevel (\d+)/)?.[1]);
  const area = Number(h.match(/Area Level: (\d+)/)?.[1]);
  const band = BANDS.find((b) => tags.includes(b.tag));
  if (!band || !drop || !area) { misses.push(`段 ${t}: タグ・レベルが読めない`); continue; }
  const en = `Waystone (Tier ${t})`;
  const k = enBases.findIndex((r) => r.Id === `Metadata/Items/Maps/MapKeyTier${t}`);
  const ja = k >= 0 && jaBases[k]?.Id === enBases[k].Id ? jaBases[k].Name : null;
  if (!ja || enBases[k].Name !== en) misses.push(`段 ${t}: クライアント 1.0 のベース名が無い`);
  (tiersOf[band.cls] ??= []).push(en);
  baseInfo[en] = { cls: band.cls, ja: ja ?? en, lvl: drop, areaLevel: area, waystoneTier: t, implicits: [] };
}
for (const b of BANDS) {
  const pools = { normal: { prefixes: [], suffixes: [] }, desecrated: { prefixes: [], suffixes: [] }, essence: { prefixes: [], suffixes: [] }, special: { prefixes: [], suffixes: [] } };
  const sk = (s) => (s === "prefix" ? "prefixes" : "suffixes");
  for (const { row, key, family } of bandRows[b.cls]) {
    const id = `${b.cls}/${key}`;
    put(id, modOf(id, "normal", row.side, family, row.vis, row.visJa), row.rewards);
    pools.normal[sk(row.side)].push(id);
  }
  for (const row of special) {
    const id = `${b.cls}/Special_${hashOf(row.vis.join("\n"))}`;
    put(id, { ...modOf(id, "normal", row.side, `WaystoneSpecial_${hashOf(row.vis[0])}`, row.vis, row.visJa), tiers: [{ name: "", ilvl: 1, weight: 0, ranges: rangesOf(row.vis.join("\n")), stats: [] }] }, row.rewards);
    pools.special[sk(row.side)].push(id);
  }
  for (const row of desRows) {
    const id = `${b.cls}/Desecrated_${row.key ?? `Union_${hashOf(row.en.join("\n"))}`}`;
    put(id, modOf(id, "desecrated", row.side, `WaystoneDesecrated_${row.key ?? hashOf(row.en.join("\n"))}`, row.vis, row.visJa, row.name), row.rewards);
    pools.desecrated[sk(row.side)].push(id);
  }
  const bases = tiersOf[b.cls] ?? [];
  items.push({ id: b.cls, name: `Waystones (${b.tag})`, bases, category: "Waystones", pools, limits: { prefixes: 3, suffixes: 3, crafted: 0 } });
}
// 照らし: 一般の行の使い残し (special と空の行 0 を除いて全部どこかの帯に出る)
const left = rows.filter((r) => r.vis.length && !usedRows.has(r.i) && !special.includes(r));
if (left.length) misses.push(`どの帯にも出ない行 ${left.length}`);
for (const r of rows) if (r.vis.length && !Object.keys(r.rewards).length && !special.includes(r)) misses.push(`一般 ${r.i}: ご褒美が読めない`);
if (misses.length) {
  console.log(`NG: ${misses.length} 件`);
  for (const m of misses.slice(0, 40)) console.log("   " + m);
  process.exit(1);
}
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: "poe2db 2026-12-26 の Waystones の頁 (英日の MOD の表 107 + 冒涜 19)・段 1〜16 の頁 (タグ・DropLevel)、帯の一覧と系統は CoE beta 12-24、日本語のベース名はクライアント 1.0",
  items, mods: [...mods.values()], baseInfo, rewards,
};
writeFileSync(resolve(ROOT, "src/services/htc/waystone-bases.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`ウェイストーン: 部位 ${items.length}・MOD ${mods.size} (poe2db の一般 ${usN.length} 行のうち帯に出る ${usedRows.size}・付かない ${special.length}、冒涜 ${desRows.length} 行、CoE に無い冒涜 ${desRows.filter((r) => !r.key).length})`);
for (const it of items) console.log(`  ${it.id}: 段 ${it.bases.length}・接頭 ${it.pools.normal.prefixes.length}・接尾 ${it.pools.normal.suffixes.length}・冒涜 ${it.pools.desecrated.prefixes.length}/${it.pools.desecrated.suffixes.length}・付かない ${it.pools.special.prefixes.length + it.pools.special.suffixes.length}`);
