#!/usr/bin/env node
/**
 * _base-full-check.mjs — エミュの全ベースを poe2db の部位の頁 (写し) と 1 つずつ照らす (2026-12-24、オーナー「ベースもフルチェクして」、E-10 の正 = poe2db)。
 * 読むだけ (書き換えない)。エミュの形はアプリと同じ関数 (_base-full-check-entry.ts) で読む。
 *   node scripts/_base-full-check.mjs [--us <dir>] [--jp <dir>] [--prev <dir>] [--out <json>]
 * 比べる物: 有無・部位 (頁)・レベル・要求・数 (アーマー / 回避 / ES / ブロック / 物理 / APS / クリ)・暗黙の文・スキル・日本語名・絵・防御の表 (defence-data)・ルーンフォージ版 (ワードと数と要求)。
 * 前の写し (--prev) と比べて、差が「前から」か「poe2db がパッチで変えた」かを分ける
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf } from "./_poe2db-common.mjs";
import { parseDirs, jaNames } from "./_base-full-parse.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const R = (p) => resolve(ROOT, p);
const US = [R(argOf("us", "data-cache/poe2db-pages-us-2026-12-24")), R("data-cache/poe2db-shields-2026-12-24/us")];
const JP = [R(argOf("jp", "data-cache/poe2db-pages-2026-12-24")), R("data-cache/poe2db-shields-2026-12-24/jp")];
const PREV = [R(argOf("prev", "data-cache/poe2db-pages-us-2026-12-22"))];
const OUT = argOf("out", null);

const M = await bundleEntry("scripts/_base-full-check-entry.ts");
const data = M.loadPatchSync();
const info = M.htcBaseInfo();
const db = parseDirs(US), prev = parseDirs(PREV), ja = jaNames(JP);
const DEFB = new Map(M.DEF.bases.map((b) => [b.en, b]));
const RUNE = /^(Runeforged|Runemastered|Runefather's) /;
const SHIELD_PAGE = { Shields_str: "Tower_Shields", Shields_str_dex: "Targes", Shields_str_int: "Crest_Shields" };
const pageOfRow = (row) => SHIELD_PAGE[row] ?? row.replace(/^Body_Armours_ring_/, "Body_Armours_");
const partOf = (row) => (SHIELD_PAGE[row] ? "Shields" : row.replace(/_(str|dex|int|str_dex|str_int|dex_int|str_dex_int|ring_str_dex_int|fire|cold|lightning|chaos|physical|cannon|radius.*|diamond)$/, "").replace(/_(str|dex|int|diamond)$/, ""));
/** 暗黙の文を比べる形に (数の範囲の向き・an / 1・複数形の s・+ の付け方は poe2db の書き方の違いなので揃える) */
const normImp = (t) => (t ?? "").replace(/\s+/g, " ").replace(/\s*%/g, "%").replace(/[—–]/g, "-").replace(/\+\(/g, "(")
  .replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, a, b) => `(${Math.min(a, b)}-${Math.max(a, b)})`).replace(/\ban additional\b/gi, "1 additional")
  .replace(/(\w{3,})s\b/g, "$1").trim().toLowerCase();
/** エミュだけが出す「0 の側」の行 (Twisted Amulet の「0 suffix modifier allowed」など)。poe2db は出さないので比べから外し、別に数える */
const ZERO_SIDE = /^0 (prefix|suffix) modifier/i;
const samePage = (row, page) => row.replace(/_/g, "") === page.replace(/_/g, "") || pageOfRow(row).replace(/_/g, "") === page.replace(/_/g, "") || row.replace(/_(fire|cold|lightning|chaos|physical)$/, "") === page;
const v0 = (x) => (Array.isArray(x) ? x.join("-") : x ?? 0);
const pick = (list, lvl) => list.find((x) => (x.req.level ?? 1) === lvl) ?? [...list].sort((a, b) => (b.req.level ?? 1) - (a.req.level ?? 1))[0];

/** poe2db の塊 → 比べる形 */
const dbForm = (d) => ({
  lvl: d.req.level ?? 1, req: { level: d.req.level ?? 1, str: d.req.str ?? 0, dex: d.req.dex ?? 0, int: d.req.int ?? 0 },
  armour: d.armour ?? 0, evasion: d.evasion ?? 0, es: d.es ?? 0, block: d.block ?? 0, phys: d.ele ? "(属性)" : v0(d.phys), aps: d.aps ?? 0, crit: d.phys ? d.crit ?? 0 : 0,
  implicits: d.implicits.map(normImp).sort().join(" | "), grants: [...d.grants].sort().join(" + "), art: d.img,
});
const emuForm = (n) => {
  const i = info[n] ?? {}, s = M.baseStatsOf(n) ?? {}, q = M.reqOfItem({ base: n, prefixes: [], suffixes: [] }) ?? {};
  return {
    lvl: i.lvl ?? 0, req: { level: q.level ?? 1, str: q.str ?? 0, dex: q.dex ?? 0, int: q.int ?? 0 },
    armour: v0(s.armour), evasion: v0(s.evasion), es: v0(s.es), block: s.block ?? 0, phys: v0(s.phys), aps: s.aps ?? 0, crit: s.phys ? s.crit ?? 0 : 0,
    implicits: (i.implicits ?? []).flatMap((x) => x.en.split("\n")).filter((l) => !ZERO_SIDE.test(l)).map(normImp).sort().join(" | "), grants: (i.grants ?? []).map((g) => g.en).sort().join(" + "), art: M.baseArtFile(n),
  };
};
const KEYS = ["lvl", "req", "armour", "evasion", "es", "block", "phys", "aps", "crit", "implicits", "grants", "art"];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const res = { bases: [], rune: [], onlyDb: [], notInDb: [], prevChanged: [] };
const emuNames = Object.keys(info).filter((n) => !RUNE.test(n) && M.classOfBase(data, n));
for (const n of emuNames) {
  const row = M.classOfBase(data, n).id;
  const kind = M.UNIQUE_ONLY.has(n) ? "unique" : M.isRemovedBase(n) ? "removed" : "catalog";
  const r = { n, row, part: partOf(row), kind, diffs: [] };
  res.bases.push(r);
  const cand = db.get(n);
  if (!cand) { r.missing = true; res.notInDb.push(`${n} (${row}, ${kind})`); continue; }
  const e = emuForm(n);
  const d = pick(cand, e.lvl), f = dbForm(d);
  if (cand.length > 1 && new Set(cand.map((x) => x.page)).size === 1 && cand.some((x) => x.req.level !== cand[0].req.level)) (res.dup ??= []).push(`${n}: poe2db に同じ英語名で ${cand.map((x) => `Lv${x.req.level ?? 1} ${[x.armour, x.evasion, x.es].filter(Boolean).join("/")}`).join(" と ")} (エミュは Lv${e.lvl} の 1 つ)`);
  if ((info[n].implicits ?? []).some((x) => x.en.split("\n").some((l) => ZERO_SIDE.test(l)))) (res.zeroSide ??= []).push(n);
  if (!cand.some((x) => samePage(row, x.page))) r.diffs.push({ k: "page", emu: row, db: cand.map((x) => x.page).join(",") });
  for (const k of KEYS) {
    if (k === "phys" && f.phys === "(属性)") { r.ele = d.ele; continue; }
    if (!eq(e[k], f[k])) r.diffs.push({ k, emu: e[k], db: f[k] });
  }
  const jg = ja.get(`${d.page}#${d.ord}`), jn = jg?.href === d.href ? jg.ja : null;
  if (!jg || jg.href !== d.href) (res.noJa ??= []).push(n);
  // 暗黙の日本語 (poe2db jp の文と、空白・範囲の書き方を揃えて比べる)
  const nj = (t) => t.replace(/\s+/g, "").replace(/[—–]/g, "-").replace(/\+\(/g, "(").replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, a, b) => `(${Math.min(a, b)}-${Math.max(a, b)})`);
  if (jn) {
    const ej = (info[n].implicits ?? []).flatMap((x) => (x.ja ?? "").split("\n")).filter((l) => l && !/^0/.test(l) && !/^[A-Za-z]/.test(l)).map(nj).sort().join(" | ");
    const dj = jg.imp.filter((l) => !/^スキルを付与/.test(l)).map(nj).sort().join(" | ");
    if (ej !== dj && ej.split(" | ").length === dj.split(" | ").length) r.diffs.push({ k: "implicitJa", emu: ej, db: dj });
  }
  if (jn && jn !== info[n].ja) r.diffs.push({ k: "ja", emu: info[n].ja, db: jn });
  const df = DEFB.get(n);
  if (df && jn && df.ja !== jn) r.diffs.push({ k: "defenceJa", emu: df.ja, db: jn });
  if (df) {
    const want = { ar: f.armour, ev: f.evasion, es: f.es, lvl: f.lvl };
    const have = { ar: df.ar, ev: df.ev, es: df.es, lvl: df.lvl };
    if (!eq(want, have)) r.diffs.push({ k: "defence", emu: have, db: want });
  }
  // 前の写しと比べる (poe2db が変えたか)
  const pc = prev.get(n);
  if (pc) {
    const pf = dbForm(pick(pc, e.lvl));
    const ch = KEYS.filter((k) => !eq(pf[k], f[k]));
    if (ch.length) { r.prevChanged = ch.map((k) => ({ k, prev: pf[k], now: f[k] })); res.prevChanged.push(`${n}: ${ch.map((k) => `${k} ${JSON.stringify(pf[k])}→${JSON.stringify(f[k])}`).join("; ")}`); }
    for (const x of r.diffs) x.when = !ch.includes(x.k) ? "前から" : eq(pf[x.k], x.emu) ? "パッチ" : "パッチ (前も違う)";
  } else for (const x of r.diffs) x.when = "前の写しに無い";
}
// ルーンフォージ版
for (const n of emuNames) for (const v of M.runeforgedOf(n)) {
  const cand = db.get(v.name);
  const r = { n: v.name, from: n, part: partOf(M.classOfBase(data, n).id), diffs: [] };
  res.rune.push(r);
  if (!cand) { r.missing = true; continue; }
  const want = { ward: v.ward, armour: v.armour ?? 0, evasion: v.evasion ?? 0, es: v.es ?? 0 };
  // 同じ名前の版が幾つもある (Grasping Mail・Sacrificial Regalia は 4 つ) ので、ワード・数が一番近い版と比べる
  const score = (x) => (x.ward === v.ward ? 0 : 1000) + Math.abs((x.armour ?? 0) - (v.armour ?? 0)) + Math.abs((x.evasion ?? 0) - (v.evasion ?? 0)) + Math.abs((x.es ?? 0) - (v.es ?? 0));
  const d = [...cand].sort((a, b) => score(a) - score(b))[0];
  const got = { ward: d.ward ?? 0, armour: d.armour ?? 0, evasion: d.evasion ?? 0, es: d.es ?? 0 };
  if (!eq(want, got)) r.diffs.push({ k: "rune", emu: want, db: got });
  const q = M.reqOfItem({ base: v.name, prefixes: [], suffixes: [] }) ?? {};
  const qe = { level: q.level ?? 1, str: q.str ?? 0, dex: q.dex ?? 0, int: q.int ?? 0 }, qd = { level: d.req.level ?? 1, str: d.req.str ?? 0, dex: d.req.dex ?? 0, int: d.req.int ?? 0 };
  if (!eq(qe, qd)) r.diffs.push({ k: "req", emu: qe, db: qd });
  const df = DEFB.get(v.name);
  if (df && !eq({ ar: df.ar, ev: df.ev, es: df.es }, { ar: got.armour, ev: got.evasion, es: got.es })) r.diffs.push({ k: "defence", emu: { ar: df.ar, ev: df.ev, es: df.es }, db: { ar: got.armour, ev: got.evasion, es: got.es } });
  const jg = ja.get(`${d.page}#${d.ord}`), jn = jg?.href === d.href ? jg.ja : null;
  if (jn && df && jn !== df.ja) r.diffs.push({ k: "ja", emu: df.ja, db: jn });
  const pc = prev.get(v.name);
  if (pc) { const pd = pc.find((x) => x.page === d.page && x.ward === d.ward) ?? pc[0]; for (const x of r.diffs) x.when = eq(pd.req, d.req) && pd.evasion === d.evasion && pd.armour === d.armour && pd.es === d.es && pd.ward === d.ward ? "前から" : "パッチ"; }
}
const emuSet = new Set(Object.keys(info));
for (const [n, c] of db) if (!emuSet.has(n) && !RUNE.test(n)) res.onlyDb.push(`${n} (${[...new Set(c.map((x) => x.page))].join(",")}, Lv${c[0].req.level ?? 1})`);

// まとめ
const parts = new Map();
for (const r of res.bases) {
  const p = parts.get(r.part) ?? { seen: 0, ok: 0, diff: 0, missing: 0 };
  p.seen++; if (r.missing) p.missing++; else if (r.diffs.length) p.diff++; else p.ok++;
  parts.set(r.part, p);
}
console.log("部位 | 見た | 合った | 差あり | poe2db に無い");
for (const [k, p] of [...parts].sort()) console.log(`${k} | ${p.seen} | ${p.ok} | ${p.diff} | ${p.missing}`);
const byKey = {};
for (const r of res.bases) for (const x of r.diffs) (byKey[x.k] ??= []).push(`${r.n} [${r.kind}] ${x.when}: ${JSON.stringify(x.emu)} → ${JSON.stringify(x.db)}`);
for (const [k, l] of Object.entries(byKey)) { console.log(`\n== ${k} ${l.length}`); for (const s of l.slice(0, 40)) console.log("  " + s.slice(0, 230)); }
const rd = res.rune.filter((r) => r.diffs.length), rm = res.rune.filter((r) => r.missing);
console.log(`\n== ルーンフォージ ${res.rune.length} 差 ${rd.length} 無い ${rm.length}`);
for (const r of rd.slice(0, 30)) console.log("  " + `${r.n}: ${r.diffs.map((x) => `${x.k} ${x.when ?? ""} ${JSON.stringify(x.emu)}→${JSON.stringify(x.db)}`).join("; ")}`.slice(0, 230));
console.log(`\n== poe2db に無い ${res.notInDb.length}: ${res.notInDb.join(", ")}`.slice(0, 1500));
console.log(`\n== poe2db にだけ ${res.onlyDb.length}: ${res.onlyDb.join(", ")}`.slice(0, 2500));
console.log(`\n== 同名の別ベース ${res.dup?.length ?? 0}`); for (const s of res.dup ?? []) console.log("  " + s);
console.log(`== 0 の側の行 ${res.zeroSide?.length ?? 0}: ${(res.zeroSide ?? []).join(", ")}`);
console.log(`== jp の並びが合わない ${res.noJa?.length ?? 0}: ${(res.noJa ?? []).slice(0, 30).join(", ")}`);
console.log(`\n== poe2db 12-22 → 12-24 で変わった ${res.prevChanged.length}`); for (const s of res.prevChanged.slice(0, 40)) console.log("  " + s.slice(0, 230));
if (OUT) writeFileSync(OUT, JSON.stringify(res, null, 1));
