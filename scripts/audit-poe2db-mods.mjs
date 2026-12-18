#!/usr/bin/env node
/**
 * audit-poe2db-mods.mjs — MOD の適合性を poe2db (今のページ) と 1 段ずつ全部照らし合わせる (2026-10-09)
 *
 * オーナー「タグが db から読めるなら最初からすべての情報は db から」「まずは MOD 関連の適合性をフルで洗い出さないと」。
 * audit-poe2db.mjs は系統 (付くか付かないか) だけ。こちらは段まで見る:
 *   - 段がある / 無い (系統 + プレ/サフィ + 必要レベル)
 *   - 重み (DropChance。冒涜は poe2db でも 1 = 非公開なので比べない)
 *   - 数値の幅 (poe2db の文の数字とこちらの ranges)
 * 置き場: normal / desecrated / essence (+ perfect_essence) / ルーンで付く MOD (destruction・marksman など)。
 * こちらはエンジンの今の形 (いつも 1.0、E-10 の client100 の行)。
 *
 *   node scripts/audit-poe2db-mods.mjs [--cache <写し>] [--out <出口>]
 *       写しの既定は check-poe2db-100 の控えの cache (poe2db 1.0 の us の写し。audit-poe2db-tags と同じ所)
 * 結果: data-cache/poe2db-mod-audit.json と標準出力の集計。控えと比べて落ちる見張りは scripts/check-poe2db-100.mjs (この台本を回して数を比べる)
 * 12-18 (#17、解析君): 前の --check / --save は 0.4 の控え (audit-poe2db.baseline.json の mods) と 0.4 の写しで比べていて、エンジンが
 *   いつも 1.0 になった後は毎朝 NG (12-18 は 31 か所) の偽の赤だったので外した。毎朝の流れ (poe2db-crawl-all.mjs の 3) は check-poe2db-100 を回す
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";
import { RUNE_POOLS } from "./_htc-base-tags.mjs";
import { pageOf, modsView, famKey, sameNumsScaled, argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (process.argv.includes("--check") || process.argv.includes("--save")) {
  console.log("回らなかった: --check / --save (0.4 の控え) は 12-18 に外した。1.0 の照らしは node scripts/check-poe2db-100.mjs [--cache <写し>] [--save]");
  process.exit(1);
}
const BASE100 = (() => { try { return JSON.parse(readFileSync(resolve(ROOT, "scripts/check-poe2db-100.baseline.json"), "utf8")).cache || ""; } catch { return ""; } })();
const CACHE = resolve(ROOT, argOf("cache", BASE100 || "(写しが決まらない)"));
// 写しが無い作業場では比べる物が無い。0 件を「合っている」と数えない
if (!existsSync(CACHE)) { console.log(`回らなかった: poe2db の写しが無い (${CACHE}。pnpm poe2db:crawl で取るか --cache)`); process.exit(1); }
const { loadPatchSync, jaOfMod, tierDisplayRanges } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();

const RUNE_GROUP = Object.fromEntries(RUNE_POOLS.map((r) => [r.id, r.tag]));
/**
 * poe2db に頁の無い部位 (db-100.json の noPage。トラーサスキャノンの Crossbows_cannon など) は親の頁に並ぶが、その部位にだけある段
 * (砲のグレネードの MOD・砲のルーンの MOD) は poe2db の表に出ないだけなので extra に数えず noPage に分けて並べる (12-18 解析君の照らし #17、ブラック)
 */
const NO_PAGE = new Set(JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/db-100.json"), "utf8")).noPage ?? []);


const sideOf = (id) => (id === "1" ? "prefix" : id === "2" ? "suffix" : null);
/** poe2db の文の数字 (タグを外した文から。絶対値で並べる。mod-value の中に ndash の span が入れ子なので文ごと読む) */
const dbNums = (str) => [...plain(str).matchAll(/\d+(?:\.\d+)?/g)].map((x) => Number(x[0])).sort((a, b) => a - b);
// 画面の単位 (stat-scale.ts の tierDisplayRanges: 万分率 → %、ms → 秒、0.1 m → m など) で比べる (2026-10-20 J5b。前は生の値に 1 つの倍率を掛けていて、単位の違う値を 2 つ持つ MOD を食い違いにしていた)
const ourNums = (t) => tierDisplayRanges(t).flatMap((r) => (Number(r[0]) === Number(r[1]) ? [Number(r[0])] : [Number(r[0]), Number(r[1])])).map((x) => Math.abs(x)).sort((a, b) => a - b);
/**
 * こちらの数字が poe2db の文の数字に全部入っていれば同じと見る (文には「1 体ごとに」「+1」の固定の数字も入る)。
 * 単位違い (毎分の自動回復 = 毎秒 × 60、リーチの万分率 = % × 100、ミリ秒、0.1 m) も同じと見る
 */
/** 数字の無い文の MOD (盾スキルは完全アーマー破壊 など) は値 1 の印だけ持つ。poe2db の文にも数字が無ければ同じ */
const flagOnly = (ours, db) => db.length === 0 && ours.every((x) => x === 1);
const sameNums = (ours, db) => flagOnly(ours, db) || sameNumsScaled(ours, db);
const plain = (s) => String(s).replace(/<br\s*\/?>/g, " / ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** こちらの 1 部位・1 置き場の段 (side・系統・レベルで引けるように) */
function ourTiers(b, group) {
  let pools;
  if (group === "normal") pools = [b.pools.normal];
  else if (group === "desecrated") pools = [b.pools.desecrated];
  else if (group === "essence") pools = [b.pools.essence];
  else pools = Object.entries(b.pools.rune ?? {}).filter(([id]) => RUNE_GROUP[id] === group).map(([, p]) => p);
  const out = [];
  for (const p of pools) for (const side of ["prefix", "suffix"]) for (const id of p?.[side === "prefix" ? "prefixes" : "suffixes"] ?? []) {
    const m = data.mods.get(id);
    if (!m) continue;
    if (group === "normal" && m.rune) continue;
    for (const t of m.tiers) out.push({ m, t, side, fams: m.families ?? [m.family] });
  }
  return out;
}

const pages = new Map();
for (const cls of data.bases.keys()) { const p = pageOf(cls); pages.set(p, [...(pages.get(p) ?? []), cls]); }
const GROUPS = { normal: ["normal"], desecrated: ["desecrated"], essence: ["essence", "perfect_essence"], ...Object.fromEntries(RUNE_POOLS.map((r) => [r.tag, [r.tag]])) };

const report = { generated: new Date().toISOString(), pages: {} };
let pagesRead = 0;
const total = {};
const bump = (k, n = 1) => (total[k] = (total[k] ?? 0) + n);
for (const [pg, classes] of pages) {
  const path = resolve(CACHE, `${pg}.html`);
  if (!existsSync(path)) { report.pages[pg] = { error: "写しが無い (audit-poe2db.mjs で取る)" }; continue; }
  const mv = modsView(readFileSync(path, "utf8"));
  if (!mv) continue;
  pagesRead++;
  const out = {};
  for (const [group, dbGroups] of Object.entries(GROUPS)) {
    const db = dbGroups.flatMap((g) => mv[g] ?? []).filter((e) => sideOf(e.ModGenerationTypeID) && e.ModFamilyList?.length);
    const ours = classes.flatMap((c) => ourTiers(data.bases.get(c), group).map((x) => ({ ...x, cls: c })));
    if (!db.length && !ours.length) continue;
    const used = new Set();
    const issues = { missing: [], extra: [], weight: [], values: [], noPage: [] };
    for (const e of db) {
      const side = sideOf(e.ModGenerationTypeID);
      const k = famKey(e.ModFamilyList);
      const lvl = Number(e.Level);
      const cand = ours.filter((o) => o.side === side && o.t.ilvl === lvl && (famKey(o.fams) === k || e.ModFamilyList.includes(o.m.family)));
      const label = `${side === "prefix" ? "P" : "S"} ${e.ModFamilyList.join("+")} Lv${lvl} ${plain(e.Name)} | ${plain(e.str)}`;
      if (!cand.length) { issues.missing.push(label); continue; }
      cand.forEach((o) => used.add(o));
      const n = dbNums(e.str);
      // 属性違いのページ (ワンド・スタッフ) は数値の合う方を採る
      const hit = cand.find((o) => sameNums(ourNums(o.t), n)) ?? cand[0];
      if (!sameNums(ourNums(hit.t), n)) issues.values.push(`${label} | こちら ${hit.m.id} ${JSON.stringify(hit.t.ranges)}`);
      const dw = Number(e.DropChance);
      if (group !== "desecrated" && Number.isFinite(dw) && dw !== hit.t.weight) issues.weight.push(`${label} | db ${dw} / こちら ${hit.t.weight} (${hit.m.id})`);
    }
    for (const o of ours) if (!used.has(o)) issues[NO_PAGE.has(o.cls) ? "noPage" : "extra"].push(`${o.side === "prefix" ? "P" : "S"} ${o.fams.join("+")} Lv${o.t.ilvl} ${o.m.id} (${o.cls}) | ${jaOfMod(o.m)} ${JSON.stringify(o.t.ranges)} w${o.t.weight}`);
    for (const [k, v] of Object.entries(issues)) { bump(`${group}.${k}`, v.length); if (!v.length) delete issues[k]; }
    bump(`${group}.db段`, db.length);
    if (Object.keys(issues).length) out[group] = issues;
  }
  report.pages[pg] = out;
  const s = Object.entries(out).map(([g, x]) => `${g}: ${Object.entries(x).map(([k, v]) => `${k} ${v.length}`).join(" ")}`).join(" / ");
  console.log(`${pg.padEnd(26)} ${s || "一致"}`);
}
report.total = total;
const OUT = argOf("out", "data-cache/poe2db-mod-audit.json");
writeFileSync(resolve(ROOT, OUT), JSON.stringify(report, null, 1));
console.log("\n合計", total);
console.log(`→ ${OUT}`);
// 控えと比べるのは check-poe2db-100.mjs (この出口の pages を部位・置き場・種類ごとに数える)
if (!pagesRead) { console.log("回らなかった: 読めたページが 0 (写しの中身が読めない)"); process.exit(1); }
