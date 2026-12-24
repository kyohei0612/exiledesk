#!/usr/bin/env node
/**
 * _data-101-patch.mjs — ゲームのパッチ 1.0.1 (12-23) をエミュのデータに当てる (2026-12-24、ジン部長)。何度回しても同じ。--dry で数だけ
 *
 * 出どころ: poe2db 12-24 の写し (部位の頁 us = data-cache/poe2db-pages-us-2026-12-24・jp = data-cache/poe2db-pages-2026-12-24、品の頁 data-cache/poe2db-currency-2026-12-24)、
 * パッチノート 1.0.1 (公式の投稿 pathofexile2.com/community/post/24252 は頁が題だけで直に読めず、patchbot.io の写し 2837-101-patch-notes で読んだ)、
 * クライアント 1.0.0.1 (12-11、パッチの前。stat の id と日本語の文だけ)。照らしの紙 = docs/org/emulator/notes/2026-12-24-patch-1.0.1.md
 *
 * 注意: poe2db の頁は 12-22 から値の印が <span class="mod-value"> (前は ')。build-db-100.mjs・build-blood-mods-100.mjs の読みは ' だけなので
 * 12-22 以降の写しで回すと値と雛形が抜ける。この台本は両方を読む。
 *
 *   ① 値 (db-100.json): アミュレットのスペルダメージ増加 6 段・指輪の火 / 冷気 / 雷 / カオスのダメージ増加の下 4 段ずつ (16 段)・
 *      グラスピングメイル (Body_Armours_ring_str_dex_int、指輪の MOD が付く鎧) の同じ 16 段。poe2db us 12-24 の段の値 (パッチノートの数と同じ)
 *   ② 笏の Puppet Master 2 段 (新しい一般のサフィックス Sceptres/DB100_MinionGainPuppetMasterOnCommand_suffix)。値・レベル・名前は poe2db、
 *      stat・日本語・タグはクライアントの PuppetMasterChance1・2 (パッチの前から重み 1 で載っていた行)。poe2db の重みは 1 (未公開) なので
 *      仮の重みを weights-100.json に (E-10 の D = 部位・側の MOD レベル ±10 の中央値)
 *   ③ 出やすさ (db-100.json): poe2db us 12-24 の同じ段に 1 以外の重みがあればその数 (オーナー 12-24「1以外の数字がdbにあるなら合わせておk」=
 *      指輪の火 / 冷気 / 雷 / カオスのダメージ増加・指輪とアミュレットのライフ自動回復)。1 (未公開) の段だけ仮: パッチノートの割合を今の重みに掛ける
 *      (指輪の火 / 冷気 / 雷 / カオスのダメージ増加 ×1.5「roughly 50% more often」・指輪とアミュレットのキャストスピード ×1.25・ライフ自動回復 ×0.8。
 *      グラスピングメイルの同じ MOD も)。掛ける前の重みは db.patch101.weights に残す (poe2db に新しい数が出たらその数に入れ替わる)
 *   ④ ブラッド MOD (blood-mods-100.json): 盾・バックラー・フォーカス・笏の bloodmark の段 (パッチノート「Added Shield, Foci and Buckler modifiers for the Bloodvial of Eldra」、
 *      poe2db 12-24 のバックラー 4・フォーカス 3・笏 2)。盾の頁は poe2db の写しに無いので、バックラーの頁の段のうち spawn の札が shield の 4 段を盾 3 部位にも
 *   ⑤ 新しいエッセンス 2 (db-100.json の MOD・置き場・essenceKeys、vendor の essences.json、説明 currency-hover-100-*、名前 items-ja、絵 client-100-art + public/base-art):
 *      ブラッドバウンドのエッセンス (マーシャル武器 11 頁)・サングアのエッセンス (スタッフ・ワンド)。動きはパーフェクトエッセンスと同じ説明文
 *      (「Removes a random modifier and augments a Rare ... with a new guaranteed modifier」)。stat はクライアントに無い (パッチの後の MOD) ので文だけ
 *   ⑥ コウモリのアイドル (stage-runes-100.json の added・bonded、説明・名前・絵): 靴とセプターの効き目と絆は poe2db us・jp 12-24 の品の頁。stat は文だけ
 *   絵は poe2db の CDN の webp (108px、クライアントの絵が手元に無いため。scratchpad で取って public/base-art に置いた物。クライアントの写しを取り直したら入れ替え)
 *
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/_data-101-patch.mjs [--dry]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { famKey, modsView } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const US = resolve(ROOT, "data-cache/poe2db-pages-us-2026-12-24"), JP = resolve(ROOT, "data-cache/poe2db-pages-2026-12-24");
const ITEM = resolve(ROOT, "data-cache/poe2db-currency-2026-12-24");
const P = {
  db: "src/services/htc/db-100.json", w: "src/services/htc/weights-100.json", blood: "src/services/craft-stage/blood-mods-100.json",
  ess: "src/vendor/poe2htc/data/essences.json", hen: "src/i18n/currency-hover-100-en.json", hja: "src/i18n/currency-hover-100-ja.json",
  ija: "src/i18n/items-ja.json", art: "src/services/htc/client-100-art.json", runes: "src/services/craft-stage/stage-runes-100.json",
};
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const db = J(P.db), W = J(P.w), blood = J(P.blood), ess = J(P.ess), hen = J(P.hen), hja = J(P.hja), ija = J(P.ija), art = J(P.art), runes = J(P.runes);
const MEN = JSON.parse(readFileSync(`${DM}/mods100/mods.en.json`, "utf8")), MJA = JSON.parse(readFileSync(`${DM}/mods100/mods.ja.json`, "utf8"));
const changed = new Set();
const log = [];
const note = (file, line) => { changed.add(file); log.push(line); };

// ---- poe2db の文の読み (' と " の両方)
const dash = (s) => String(s).replace(/<span class=["']ndash["']>—<\/span>/g, "—");
const MV = /<span class=["']mod-value["']>([\s\S]*?)<\/span>/g;
const plain = (s) => String(s).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
/** 値の塊ごとの [min, max] (文の順) */
const valuesOf = (str) => [...dash(str).matchAll(MV)].map((m) => { const n = [...plain(m[1]).matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => Number(x[0])); return n.length >= 2 ? [n[0], n[1]] : [n[0], n[0]]; });
/** 値を # にした文 (poe2db の改行は空白に) */
const templateOf = (str) => plain(dash(str).replace(MV, (_, x) => (/^[+]/.test(plain(x)) ? "+#" : "#"))).replace(/\n/g, " ").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1").replace(/[+]#/g, "+#");
const page = (dir, name) => modsView(readFileSync(`${dir}/${name}.html`, "utf8"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- db-100 の MOD (無ければ今の MOD を写して足す = _db-100-fix-1215.mjs と同じ)
const byId = new Map(db.mods.map((m, i) => [m.id, i]));
let live = null;
const liveData = async () => {
  if (live) return live;
  process.env.CLIENT100 = "1";
  const { bundleEntry } = await import("./_bundle-ts.mjs");
  const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
  return (live = loadPatchSync());
};
const own = async (id) => {
  if (byId.has(id)) return db.mods[byId.get(id)];
  const cur = (await liveData()).mods.get(id);
  if (!cur) throw new Error(`MOD が無い: ${id}`);
  const m = JSON.parse(JSON.stringify(cur));
  byId.set(id, db.mods.push(m) - 1);
  return m;
};
const putMod = (m) => { if (byId.has(m.id)) { const i = byId.get(m.id); if (!same(db.mods[i], m)) { db.mods[i] = m; note(P.db, `MOD を直した ${m.id}`); } } else { byId.set(m.id, db.mods.push(m) - 1); note(P.db, `MOD を足した ${m.id}`); } };
/** 置き場に足す (rows の行は pools の中へ直に、ほかは pools の add へ) */
const addToPool = (cls, group, side, id) => {
  const key = side === "prefix" ? "prefixes" : "suffixes";
  if (db.rows?.[cls]) { const p = (db.rows[cls].pools[group] ??= { prefixes: [], suffixes: [] }); if (!p[key].includes(id)) { p[key].push(id); note(P.db, `置き場 ${cls} ${group} に ${id}`); } return; }
  const g = ((db.pools[cls] ??= {})[group] ??= { add: { prefixes: [], suffixes: [] }, remove: [] });
  if (!g.add[key].includes(id)) { g.add[key].push(id); note(P.db, `置き場 ${cls} ${group} に ${id}`); }
};
const pageOf = (cls) => cls.replace(/^(Wands|Staves|Crossbows)_.*$/, "$1").replace(/^OneHand_/, "One_Hand_").replace(/^TwoHand_/, "Two_Hand_");
const clsOfPage = (pg) => {
  const all = [...Object.keys(db.pools), ...Object.keys(db.rows ?? {})];
  return [...new Set(all.filter((c) => pageOf(c) === pg && !(db.noPage ?? []).includes(c)))];
};

// ① 値
const VALUE_FAMS = [["Amulets", ["SpellDamage"]], ["Rings", ["FireDamagePercentage", "ColdDamagePercentage", "LightningDamagePercentage", "IncreasedChaosDamage"]],
  ["Body_Armours_ring_str_dex_int", ["FireDamagePercentage", "ColdDamagePercentage", "LightningDamagePercentage", "IncreasedChaosDamage"]]];
for (const [pg, fams] of VALUE_FAMS) {
  const rows = page(US, pg).normal;
  for (const fam of fams) {
    const m = await own(`${pg}/${fam}`);
    for (const t of m.tiers) {
      const e = rows.find((r) => r.ModFamilyList.length === 1 && r.ModFamilyList[0] === fam && Number(r.Level) === t.ilvl && r.Name === t.name);
      if (!e) continue;
      const v = valuesOf(e.str);
      if (v.length === 1 && !same(t.ranges, v)) { note(P.db, `値 ${m.id} ${t.name} Lv${t.ilvl}: ${JSON.stringify(t.ranges)} → ${JSON.stringify(v)}`); t.ranges = v; }
    }
  }
}

// ② 笏の Puppet Master
{
  const fam = "MinionGainPuppetMasterOnCommand", id = `Sceptres/DB100_${fam}_suffix`;
  const rows = page(US, "Sceptres").normal.filter((r) => famKey(r.ModFamilyList) === fam && r.ModGenerationTypeID === "2");
  const client = Object.entries(MEN).filter(([k]) => /^PuppetMasterChance\d+$/.test(k));
  const tiers = rows.sort((a, b) => a.Level - b.Level).map((r) => {
    const c = client.find(([, v]) => v.required_level === Number(r.Level) && v.name === r.Name);
    if (!c) throw new Error(`クライアントの行が無い: ${r.Name} Lv${r.Level}`);
    return { name: r.Name, ilvl: Number(r.Level), weight: Number(r.DropChance), ranges: valuesOf(r.str), codes: [c[0]], stats: c[1].stats.map((s) => s.id) };
  });
  const c1 = MEN[tiers[0].codes[0]], j1 = MJA[tiers[0].codes[0]];
  const jaTpl = String(j1.text).replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\((\d+)-(\d+)\)/, "#");
  putMod({ id, group: `DB100_${fam}`, field: `DB100_${fam}`, source: "normal", type: "suffix", categories: [], family: fam, tags: [...c1.implicit_tags],
    text: templateOf(rows[0].str), textJa: jaTpl, tiers, db100: true, patch101: true });
  addToPool("Sceptres", "normal", "suffix", id);
  // 仮の重み (E-10 の D: 同じ部位・側の一般の段 (重み > 0、ルーン・特別な置き場を除く) で MOD レベル ±10 の中央値)
  const data = await liveData();
  const cls = data.bases?.get?.("Sceptres") ?? [...(data.bases?.values?.() ?? [])].find((b) => b.id === "Sceptres");
  const pool = cls?.pools?.normal?.suffixes ?? [];
  const near = (lv) => pool.map((x) => data.mods.get(x)).filter((m) => m && !/\/(Rune_|Special_|DB100_)/.test(m.id))
    .flatMap((m) => m.tiers).filter((t) => t.weight > 1 && Math.abs(t.ilvl - lv) <= 10).map((t) => t.weight).sort((a, b) => a - b);
  for (const t of tiers) {
    const ws = near(t.ilvl);
    const med = ws.length ? (ws.length % 2 ? ws[(ws.length - 1) / 2] : (ws[ws.length / 2 - 1] + ws[ws.length / 2]) / 2) : 0;
    const key = `${id}|${t.ilvl}|${t.name}`;
    const row = { w: med, src: "仮:D", from: `1.0.1 で有効になった段 (パッチノート「Enabled two Puppet Master mods in the core Sceptre mod pool」)。poe2db 12-24 は 1 (未公開)。セプターの一般のサフィックスで MOD レベル ±10 の ${ws.length} 段の中央値` };
    if (!same(W.rows[key], row)) { W.rows[key] = row; changed.add(P.w); log.push(`仮の重み ${key} = ${med} (${ws.length} 段の中央値)`); }
  }
}

// ③ 出やすさ (仮、パッチノートの割合)
{
  const RULES = [
    [/^(Rings|Body_Armours_ring_str_dex_int)\/(FireDamagePercentage|ColdDamagePercentage|LightningDamagePercentage|IncreasedChaosDamage)$/, 1.5, "The increased Fire, Cold, Lightning and Chaos Damage modifiers on Rings can now roll roughly 50% more often."],
    [/^(Rings|Amulets|Body_Armours_ring_str_dex_int)\/IncreasedCastSpeed$/, 1.25, "The Cast Speed Modifiers on Rings and Amulets now appear 25% more often."],
    [/^(Rings|Amulets|Body_Armours_ring_str_dex_int)\/LifeRegeneration$/, 0.8, "The Life Regeneration Modifiers on Rings and Amulets now appear 20% less often."],
  ];
  const prev = db.patch101?.weights ?? {};
  const rec = {};
  const ids = [...(await liveData()).mods.keys()];
  const dbRows = new Map();
  // poe2db us 12-24 の同じ段 (系統 1 つ・レベル・名前) の重み。1 は未公開 (オーナー 12-24「1以外の数字がdbにあるなら合わせておk」)
  const dbWeight = (id, t) => {
    const [cls, fam] = id.split("/");
    if (!dbRows.has(cls)) dbRows.set(cls, existsSync(`${US}/${pageOf(cls)}.html`) ? page(US, pageOf(cls)).normal : []);
    const e = dbRows.get(cls).find((r) => r.ModFamilyList.length === 1 && r.ModFamilyList[0] === fam && Number(r.Level) === t.ilvl && r.Name === t.name);
    const w = e ? Number(e.DropChance) : NaN;
    return Number.isFinite(w) && w !== 1 ? w : null;
  };
  for (const [re, k, why] of RULES) for (const id of ids.filter((x) => re.test(x))) {
    const m = await own(id);
    for (const t of m.tiers) {
      const key = `${id}|${t.ilvl}|${t.name}`;
      // グラスピングメイルのキャストスピードは 1.0.0 で 800 (アミュレットの数) が入っていたが、ほかの指輪の MOD はみな指輪と同じ数で、
      // 鎧は暗黙の ring の札で指輪の MOD を引く (E-13、poe2db の札の並び ring → amulet → default の ring が先に当たる) ので指輪の 1000 に揃える (ブラック 12-24 の指摘)
      const ringFrom = /^Body_Armours_ring_str_dex_int\/IncreasedCastSpeed$/.test(id) ? 1000 : null;
      const from = ringFrom ?? prev[key]?.from ?? t.weight;
      const dw = dbWeight(id, t);
      const to = dw ?? Math.round(from * k);
      rec[key] = dw != null ? { from, to, db: "poe2db us 12-24" } : { from, to, x: k, why };
      if (t.weight !== to) { note(P.db, `重み${dw != null ? " (poe2db)" : " (仮)"} ${key}: ${t.weight} → ${to}${dw != null ? "" : ` (×${k})`}`); t.weight = to; }
    }
  }
  const p101 = { source: "scripts/_data-101-patch.mjs (パッチ 1.0.1。値・新しい段は poe2db 12-24、重みの割合はパッチノート)", weightsNote: "poe2db us 12-24 に 1 以外の重みがある段はその数 (db の印、オーナー 12-24「1以外の数字がdbにあるなら合わせておk」)。1 (未公開) の段だけ仮: パッチノートの割合を 1.0.0 の重み (from) に掛けた (to、x の印)。poe2db に新しい数が出たらその数に入れ替わる", weights: rec };
  if (!same(db.patch101, p101)) { db.patch101 = p101; changed.add(P.db); }
}

// ④ ブラッド MOD
{
  const CLIENT = Object.entries(MEN).filter(([, v]) => v.domain === "unknown_30" && v.generation_type === "suffix");
  const SHIELDS = ["Shields_str", "Shields_str_dex", "Shields_str_int"];
  const want = []; // [頁, us の行, jp の行]
  const MY_PAGES = new Set(["Bucklers", "Foci", "Sceptres", ...SHIELDS]); // 12-14 の表で段が 0 だった頁
  for (const pg of ["Bucklers", "Foci", "Sceptres"]) {
    const us = page(US, pg).bloodmark ?? [], jp = page(JP, pg).bloodmark ?? [];
    for (const e of us) {
      const ej = jp.find((x) => famKey(x.ModFamilyList) === famKey(e.ModFamilyList) && x.Level === e.Level);
      want.push([pg, e, ej]);
      if (pg === "Bucklers" && (e.spawn_no ?? []).includes("shield")) for (const s of SHIELDS) want.push([s, e, ej]);
    }
  }
  const byRow = new Map(blood.mods.map((m) => [m.id, m]));
  for (const [pg, e, ej] of want) {
    const c = CLIENT.find(([, v]) => v.name === e.Name && v.required_level === Number(e.Level) && famKey(v.groups ?? []) === famKey(e.ModFamilyList));
    // stat が毎分 (per_minute) の物は毎分の生の値で持つ (画面は 60 で割る = stat-scale.ts。_db-100-fix-1215.mjs の ② と同じ)
    const perMin = (c?.[1].stats ?? []).some((s) => /per_minute/.test(s.id));
    const text = templateOf(e.str), ranges = valuesOf(e.str).map(([a, b]) => (perMin ? [a * 60, b * 60] : [a, b]));
    const sameRow = blood.mods.find((m) => famKey(m.families) === famKey(e.ModFamilyList) && m.text === text && same(m.ranges, ranges));
    const id = sameRow?.id ?? c?.[0] ?? `Poe2db_${pageOf(pg)}_${text.replace(/[^A-Za-z0-9]/g, "").slice(0, 48)}`;
    let row = byRow.get(id);
    const fresh = { id, families: [...e.ModFamilyList], name: e.Name, level: Number(e.Level), text, ...(ej ? { textJa: templateOf(ej.str) } : {}), ranges, ...(c ? { stats: c[1].stats.map((s) => s.id) } : {}) };
    if (!row) {
      row = { ...fresh, pages: [] };
      blood.mods.push(row); byRow.set(id, row); note(P.blood, `ブラッド MOD を足した ${id} (${text})`);
    } else if (row.pages.every((x) => MY_PAGES.has(x))) { // この台本で足した行 (12-14 の表に無い頁だけの行) は作り直す。前からある行は頁だけ足す
      const next = { ...fresh, pages: row.pages };
      if (!same(row, next)) { Object.keys(row).forEach((k) => delete row[k]); Object.assign(row, next); note(P.blood, `ブラッド MOD を直した ${id}`); }
    }
    if (!row.pages.includes(pg)) { row.pages.push(pg); note(P.blood, `ブラッド MOD ${id} の頁に ${pg}`); }
  }
  blood.patch101 = "1.0.1 (12-24): 盾・バックラー・フォーカス・笏の段を scripts/_data-101-patch.mjs で足した (poe2db 12-24。盾の頁は写しに無く、バックラーの頁の spawn の札 shield の段を盾 3 部位にも)";
  blood.counts.mods = blood.mods.length;
}

// ⑤ 新しいエッセンス
const itemPopup = (lang, name) => {
  const s = readFileSync(`${ITEM}/${lang}/${name}.html`, "utf8");
  const i = s.indexOf("newItemPopup"), j = s.indexOf("itemboximage", i);
  const body = s.slice(i, j);
  const mods = [...body.matchAll(/<div class="explicitMod">([\s\S]*?)<\/div>/g)].map((m) => plain(dash(m[1]).replace(MV, (_, x) => plain(x).replace("—", "-"))).replace(/(.)\s*\n\s*(.)/g, (_, a, b) => (/[ぁ-んァ-ン一-龥、。]/.test(a) || /[ぁ-んァ-ン一-龥]/.test(b) ? a + b : `${a} ${b}`)));
  const stack = /Stack Size: <span[^>]*>([^<]+)<|スタック数: <span[^>]*>([^<]+)</.exec(body);
  return { mods, stack: stack ? (stack[1] ?? stack[2]).trim() : null };
};
const ESSENCES = [
  { en: "Bloodbound Essence", ja: "ブラッドバウンドのエッセンス", shelf: "Bloodbound Essence", page: "Bloodbound_Essence", art: "Currency_Essence_BloodboundEssence", hen: "Martial Weapon", hja: "マーシャル武器に付く" },
  { en: "Essence of the Sanguar", ja: "サングアのエッセンス", shelf: "the Sanguar", page: "Essence_of_the_Sanguar", art: "Currency_Essence_SanguarEssence", hen: "Staff or Wand", hja: "スタッフまたはワンドに付く" },
];
for (const E of ESSENCES) {
  const ids = [];
  const pages = [];
  for (const f of ["Bows", "Crossbows", "Daggers", "One_Hand_Maces", "One_Hand_Swords", "Quarterstaves", "Spears", "Talismans", "Traps", "Two_Hand_Maces", "Two_Hand_Swords", "Staves", "Wands", "Sceptres", "Foci"]) {
    const rows = (page(US, f).perfect_essence ?? []).filter((r) => plain(r.Name) === E.en);
    if (!rows.length) continue;
    pages.push(f);
    const r = rows[0], rj = (page(JP, f).perfect_essence ?? []).find((x) => famKey(x.ModFamilyList) === famKey(r.ModFamilyList) && x.Level === r.Level);
    const fam = r.ModFamilyList[0];
    const side = r.ModGenerationTypeID === "1" ? "prefix" : "suffix";
    const tplJa = rj ? templateOf(rj.str) : null;
    for (const cls of clsOfPage(f)) {
      const id = `${cls}/PerfectEssence_${fam}`;
      putMod({ id, group: `PerfectEssence_${fam}`, field: `PerfectEssence_${fam}`, source: "perfect_essence", type: side, categories: [], family: fam, tags: [],
        text: templateOf(r.str), ...(tplJa && /[ぁ-んァ-ン一-龥]/.test(tplJa) ? { textJa: tplJa } : {}),
        tiers: [{ name: E.en, ilvl: Number(r.Level), weight: 0, ranges: valuesOf(r.str) }], patch101: true });
      addToPool(cls, "essence", side, id);
      const k = `essence:perfect:${id}`;
      if (!same(db.essenceKeys[k], { en: E.en, ja: E.ja })) { db.essenceKeys[k] = { en: E.en, ja: E.ja }; note(P.db, `エッセンスの鍵 ${k}`); }
      ids.push(id);
    }
  }
  const row = { name: E.shelf, tiers: { LESSER: [], NORMAL: [], GREATER: [], PERFECT: ids } };
  const i = ess.essences.findIndex((x) => x.name === E.shelf);
  if (i < 0) { ess.essences.push(row); note(P.ess, `棚のエッセンスを足した ${E.shelf} (${ids.length} 行)`); } else if (!same(ess.essences[i], row)) { ess.essences[i] = row; note(P.ess, `棚のエッセンスを直した ${E.shelf}`); }
  if (ess.count !== ess.essences.length) { ess.count = ess.essences.length; note(P.ess, `エッセンスの数 ${ess.count}`); }
  // 説明 (英日)、名前、絵
  const pu = itemPopup("us", E.page), pj = itemPopup("jp", E.page);
  const key = E.en.toLowerCase().replace(/[^a-z0-9]/g, "");
  const strip = (s) => s.replace(/^[^:：]+[:：]\s*/, "");
  const en = { n: E.en, e: [pu.mods[0]], s: pu.stack ?? "1 / 10", g: [{ h: E.hen, l: [strip(pu.mods[1])] }] };
  const ja = { n: E.ja, e: [pj.mods[0]], s: pj.stack ?? "1 / 10", g: [{ h: E.hja, l: [strip(pj.mods[1])] }] };
  if (!same(hen[key], en)) { hen[key] = en; note(P.hen, `説明 (英) ${key}`); }
  if (!same(hja[key], ja)) { hja[key] = ja; note(P.hja, `説明 (日) ${key}`); }
  if (ija[E.en] !== E.ja) { ija[E.en] = E.ja; note(P.ija, `名前 ${E.en} = ${E.ja}`); }
  if (art.currency[E.en] !== E.art) { art.currency[E.en] = E.art; note(P.art, `絵の鍵 ${E.en} = ${E.art}`); }
  log.push(`  ${E.en}: 頁 ${pages.join("・")} → 行 ${ids.length}`);
}

// ⑥ コウモリのアイドル
{
  const en = "Bat Idol", ja = "コウモリのアイドル", key = "batidol";
  const pu = itemPopup("us", "Bat_Idol"), pj = itemPopup("jp", "Bat_Idol");
  // 品の頁の文 (us・jp 12-24): 効き目 = 靴・セプター、絆 = 靴・セプター
  const EFF = {
    Boots: { catJa: "靴", en: "Drop Blood Ground while moving, dealing 25% of your maximum Life per second as Physical Damage", ja: "移動中に流血領域を生成し毎秒プレイヤーの最大ライフの25%を物理ダメージとして与える" },
    Sceptre: { catJa: "セプター", en: "Minions Leech 8% of Physical Attack Damage as Life", ja: "ミニオンは物理アタックダメージの8%をライフとしてリーチする" },
  };
  const BOND = {
    Boots: { en: "Regenerate 2% of maximum Life per second while Sprinting", ja: "スプリント中に毎秒最大ライフの2%を自動回復する" },
    Sceptre: { en: "Minions Leeching Life from their Hits also causes you to Leech 25% of that much Life", ja: "ミニオンがヒットからライフをリーチするとプレイヤーに同量のライフの25%をリーチが起きる" },
  };
  // 頁の文と照らす (取り違えの見張り)
  const pageText = readFileSync(`${ITEM}/us/Bat_Idol.html`, "utf8").replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  for (const v of [...Object.values(EFF), ...Object.values(BOND)]) if (!pageText.includes(v.en.replace("25% of your maximum", "25% of your maximum"))) throw new Error(`品の頁に無い文: ${v.en}`);
  const text = "靴またはセプターの空のオーグメントソケットにはめて、アイテムに効果を適用する。一度ソケットすると取り外すことはできないが、他のオーグメントアイテムで置き換えることができる。";
  const added = {
    row: { ja, kind: "talisman", tier: null, level: 50, drop: 50, limit: null, bound: false, corruptOk: true, available: true, dds: "Art/2DItems/Currency/TormentedSpiritSocketables/IdolofBat.dds",
      effects: Object.entries(EFF).map(([cat, v]) => ({ cat, catJa: v.catJa, stats: [], ja: v.ja, en: v.en })) },
    rule: { limitId: "GenericLimit1", slots: ["靴", "セプター"], text },
  };
  if (!same(runes.added[en], added)) { runes.added[en] = added; note(P.runes, `アイドルを足した ${en}`); }
  const bond = Object.fromEntries(Object.entries(BOND).map(([cat, v]) => [cat, { ja: v.ja, en: v.en }]));
  if (!same(runes.bonded[en], bond)) { runes.bonded[en] = bond; note(P.runes, `絆 ${en}`); }
  const heN = { n: en, e: ["Place into an empty [Augment] Socket in Boots or a Sceptre to apply its effect to that item. Once socketed it cannot be retrieved but can be replaced by other [Augment] items."], s: "1 / 10" };
  const hjN = { n: ja, e: ["靴またはセプターの空の[Augment|オーグメント]ソケットにはめて、アイテムに効果を適用する。一度ソケットすると取り外すことはできないが、他の[Augment|オーグメント]アイテムで置き換えることができる。"], s: "1 / 10" };
  if (!same(hen[key], heN)) { hen[key] = heN; note(P.hen, `説明 (英) ${key}`); }
  if (!same(hja[key], hjN)) { hja[key] = hjN; note(P.hja, `説明 (日) ${key}`); }
  if (ija[en] !== ja) { ija[en] = ja; note(P.ija, `名前 ${en} = ${ja}`); }
  const ak = "Currency_TormentedSpiritSocketables_IdolofBat";
  if (art.currency[en] !== ak) { art.currency[en] = ak; note(P.art, `絵の鍵 ${en} = ${ak}`); }
  void pu; void pj;
}

// ⑦ 1.0 で出た 4 部位 (片手剣・両手剣・ダガー・トラップ) の冒涜の段の勢力の札 (パッチノート「Fixed a bug where Omen of the Blackblooded, Sovereign and Liege
//    did not work on Swords, Traps and Daggers」。poe2db us 12-23 は部位固有の 12 段に札が無く、12-24 は 18 段すべてに fossil_no の amanamu_mod などが付いた)。
//    札は tags に足す (札の見た目の displayTags には入れない = _db-100-fix-1215.mjs の陣営の扱い)
for (const pg of ["Daggers", "One_Hand_Swords", "Two_Hand_Swords", "Traps"]) {
  const cls = pg.replace(/^One_Hand_/, "OneHand_").replace(/^Two_Hand_/, "TwoHand_");
  for (const e of page(US, pg).desecrated ?? []) {
    const fac = (e.fossil_no ?? []).filter((t) => /^(ulaman|amanamu|kurgal)_mod$/.test(t));
    if (!fac.length || !e.ModFamilyList.length) continue;
    const m = db.mods.find((x) => x.id.startsWith(`${cls}/DB100_`) && x.source === "desecrated" && famKey([x.family]) === famKey(e.ModFamilyList) && x.tiers.some((t) => t.name === e.Name && t.ilvl === Number(e.Level)));
    // DB100_ に無い段は前からの共通の冒涜の MOD (Desecrated_*、札は前から有る)
    if (!m) { if (!db.mods.some((x) => x.id.startsWith(`${cls}/`) && x.source === "desecrated" && fac.every((t) => (x.tags ?? []).includes(t)) && famKey([x.family]) === famKey(e.ModFamilyList))) log.push(`  勢力の札: ${cls} ${e.Name} ${e.ModFamilyList} が db-100 に無い`); continue; }
    const tags = [...new Set([...(m.tags ?? []), ...fac])];
    if (!same(m.tags, tags)) { note(P.db, `勢力の札 ${m.id}: ${fac.join(",")}`); m.tags = tags; }
  }
}

// ⑧ ルーンフォージの精巧なベスト: 回避 187 → 340・エナジーシールド無し (パッチノート「Runeforged Exquisite Vest now grants 340 Evasion (from 187)」
//    「Fixed a bug where Exquisite Vest was gaining Energy Shield when Runeforging」、poe2db us 12-24 Body_Armours_dex「Evasion Rating: 340 … Runic Ward: 142」)
{
  const vest = "Runeforged Exquisite Vest";
  const pageText = readFileSync(`${US}/Body_Armours_dex.html`, "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const seg = pageText.slice(pageText.indexOf(vest), pageText.indexOf(vest) + 200);
  const ev = Number(/Evasion Rating : (\d+)/.exec(seg)?.[1]), ward = Number(/Runic Ward : (\d+)/.exec(seg)?.[1]);
  if (!ev || !ward || /Energy Shield/.test(seg.split("Requires")[0])) throw new Error(`poe2db の ${vest} の数が読めない: ${seg}`);
  // 2 つの表は書き方 (1 行 1 ベース・1 行の JSON) を崩さないよう文字で置き換える
  const RF = "src/services/craft-stage/stage-runeforged.json", DD = "src/services/craft-stage/defence-data.json";
  const swap = (p, re, to, what) => {
    const r = readFileSync(resolve(ROOT, p), "utf8");
    const hits = r.match(re) ?? [];
    if (hits.length !== 1) throw new Error(`${p} の ${vest} の行が 1 つでない (${hits.length})`);
    if (hits[0] === to) return;
    log.push(`${what}: ${hits[0]} → ${to}`); changed.add(p);
    if (!DRY) writeFileSync(resolve(ROOT, p), r.replace(re, to));
  };
  swap(RF, /\{"name":"Runeforged Exquisite Vest"[^}]*\}/g, JSON.stringify({ name: vest, evasion: ev, ward }), `${vest} の表 (stage-runeforged)`);
  const ddRow = /\{"en":"Runeforged Exquisite Vest"[^}]*\}/g;
  const cur = JSON.parse(readFileSync(resolve(ROOT, DD), "utf8").match(ddRow)?.[0] ?? "{}");
  swap(DD, ddRow, JSON.stringify({ ...cur, ev, es: 0 }), `${vest} の守り (defence-data)`);
}

// ⑨ 胴のルーンフォージ版の要求 (stage-bases-pob.json の reqs)。パッチノート「Lowered the attribute requirements of level 54 Body Armours by roughly 8%」は
//    poe2db 12-23 → 12-24 では Lv61・Lv67 の 12 ベースが下がった (元のベースは client-100-bases.json、手伝いが build-db-100-bases.mjs で入れた)。
//    ルーンフォージ版は台本が飛ばすので、poe2db の頁の「Requires」が 12-23 → 12-24 で変わった物だけここで当てる
{
  const PB = "src/services/craft-stage/stage-bases-pob.json", CB = "src/services/htc/client-100-bases.json";
  const cb = J(CB);
  const reqsOf = (dir) => {
    const out = new Map();
    for (const f of ["Body_Armours_str", "Body_Armours_dex", "Body_Armours_int", "Body_Armours_str_dex", "Body_Armours_str_int", "Body_Armours_dex_int", "Body_Armours_str_dex_int"]) {
      const p = `${dir}/${f}.html`;
      if (!existsSync(p)) continue;
      const t = readFileSync(p, "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      for (const m of t.matchAll(/(Rune(?:forged|mastered) [A-Z][A-Za-z' ]+?) (?:Armour :|Evasion Rating :|Energy Shield :|Base Movement Speed:)[^]*?Requires: Level (\d+)((?: , \d+ (?:Str|Dex|Int))*)/g)) {
        const r = { level: Number(m[2]) };
        for (const a of m[3].matchAll(/(\d+) (Str|Dex|Int)/g)) r[a[2].toLowerCase()] = Number(a[1]);
        if (!out.has(m[1])) out.set(m[1], r);
      }
    }
    return out;
  };
  const before = reqsOf(resolve(ROOT, "data-cache/poe2db-pages-us-2026-12-23")), now = reqsOf(US);
  let r = readFileSync(resolve(ROOT, PB), "utf8");
  const pb = JSON.parse(r);
  for (const [name, req] of now) {
    const old = before.get(name);
    if (!old || same(old, req)) continue; // パッチで変わった物だけ
    const cur = pb.reqs[name];
    // 1.0 の表 (client-100-bases.json) に要求を持つ版 (Runeforged Belted Coat など 3) はそちらを直す
    if (!cur && cb.bases[name]?.req && !same(cb.bases[name].req, req)) { log.push(`要求 ${name} (client-100-bases): ${JSON.stringify(cb.bases[name].req)} → ${JSON.stringify(req)}`); cb.bases[name].req = req; changed.add(CB); continue; }
    // エミュは 1.0 の表を先に読むので、stage-bases-pob に行があっても 1.0 の表に要求があればそちらも直す (12-24 手伝いの照らし: Runeforged Arcane Raiment が 121 のままだった)
    if (cur && cb.bases[name]?.req && !same(cb.bases[name].req, req)) { log.push(`要求 ${name} (client-100-bases): ${JSON.stringify(cb.bases[name].req)} → ${JSON.stringify(req)}`); cb.bases[name].req = req; changed.add(CB); }
    if (!cur || same(cur, req)) continue;
    const from = JSON.stringify({ [name]: cur }).slice(1, -1), to = JSON.stringify({ [name]: req }).slice(1, -1);
    if (!r.includes(from)) throw new Error(`${PB} に ${from} が無い`);
    r = r.replace(from, to); log.push(`要求 ${name}: ${JSON.stringify(cur)} → ${JSON.stringify(req)} (poe2db 12-23 ${JSON.stringify(old)})`); changed.add(PB);
  }
  if (changed.has(PB) && !DRY) writeFileSync(resolve(ROOT, PB), r);
  if (changed.has(CB) && !DRY) { const raw = readFileSync(resolve(ROOT, CB), "utf8"); writeFileSync(resolve(ROOT, CB), JSON.stringify(cb) + (raw.endsWith("\n") ? "\n" : "")); }
}

// ⑩ 元から持つスキル (Grants Skill): タージは Raise Shield でなく Parry、トラップは Shrapnel Trap (壺・導管などの 2 つ持ちも poe2db どおり)。
//    poe2db 12-24 の頁 (Targes = poe2db-shields-2026-12-24/us、Traps = 部位の頁)。12-24 ブラックが公式トレードで見た (Baroque / Mammoth Targe = Parry・Clay Trap = Shrapnel Trap)。
//    剣・ダガーの Parry は入れない (トレードの白い Commander Sword に行が無い)。書く所 = 1.0 の表 client-100-bases.json の grants (貼り付けの読み) と
//    base-info.json の skills (ベースのホバーの表示)
{
  const { parseDirs } = await import(new URL("./_base-full-parse.mjs", import.meta.url).href);
  const CB = "src/services/htc/client-100-bases.json", BI = "src/data/base-info.json";
  const cb = J(CB), biRaw = readFileSync(resolve(ROOT, BI), "utf8"), bi = JSON.parse(biRaw);
  let nCb = 0, nBi = 0;
  for (const [dir, file] of [[resolve(ROOT, "data-cache/poe2db-shields-2026-12-24/us"), "Targes"], [US, "Traps"]]) {
    if (!existsSync(`${dir}/${file}.html`)) throw new Error(`写しが無い ${dir}/${file}.html`);
    for (const [name, blocks] of parseDirs([dir])) {
      const b = blocks.find((x) => x.page === file) ?? blocks[0];
      if (!b || b.page !== file || /^Rune(forged|mastered)|\[DNT/.test(name)) continue;
      const want = b.grants;
      if (!want.length) continue;
      if (!bi[name] && !cb.bases[name]) { log.push(`!! スキル ${name}: エミュにベースが無い`); continue; }
      const g = want.map((en) => ({ en }));
      if (!same(cb.bases[name]?.grants, g)) { cb.bases[name] = { ...(cb.bases[name] ?? {}), grants: g }; nCb++; log.push(`スキル ${name} (client-100-bases): ${want.join(" + ")}`); }
      if (bi[name] && !same(bi[name].skills, want)) { log.push(`スキル ${name} (base-info): ${JSON.stringify(bi[name].skills ?? [])} → ${JSON.stringify(want)}`); bi[name].skills = want; nBi++; }
    }
  }
  if (nCb) { changed.add(CB); if (!DRY) { const raw = readFileSync(resolve(ROOT, CB), "utf8"); writeFileSync(resolve(ROOT, CB), JSON.stringify(cb) + (raw.endsWith("\n") ? "\n" : "")); } }
  if (nBi) { changed.add(BI); if (!DRY) writeFileSync(resolve(ROOT, BI), JSON.stringify(bi) + (biRaw.endsWith("\n") ? "\n" : "")); }
}

for (const k of [...Object.values(art.currency)]) if (/IdolofBat|BloodboundEssence|SanguarEssence/.test(k) && !existsSync(resolve(ROOT, `public/base-art/${k}.webp`))) log.push(`!! 絵が無い public/base-art/${k}.webp`);

console.log(`直し ${log.length}${DRY ? " (--dry、書かない)" : ""}・ファイル ${[...changed].join(" ")}`);
for (const l of log) console.log("  " + l);
if (process.argv.includes("--reformat")) { changed.add(P.blood); changed.add(P.ess); } // 書き方だけ元の形に戻す時
if (!DRY) {
  const out = { [P.db]: db, [P.w]: W, [P.blood]: blood, [P.ess]: ess, [P.hen]: hen, [P.hja]: hja, [P.ija]: ija, [P.art]: art, [P.runes]: runes };
  // 書き方は元のファイルの形に合わせる (1 行 = db-100・items-ja・currency-hover、字下げ = ほか)
  const raw = (p) => readFileSync(resolve(ROOT, p), "utf8");
  for (const p of changed) {
    if (!(p in out)) continue; // ⑧ の表は文字の置き換えでもう書いた
    const r = raw(p);
    const eol = r.includes("\r\n") ? "\r\n" : "\n";
    const indent = /^\{\r?\n( +)"/.exec(r)?.[1]?.length ?? 0;
    let s;
    if (p === P.blood) { // build-blood-mods-100.mjs と同じ形 (頭の鍵は 1 行ずつ、mods は 1 行に 1 つ)
      const { mods, ...head } = out[p];
      s = `{\n${Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}\n "mods": [\n${mods.map((m) => `  ${JSON.stringify(m)}`).join(",\n")}\n ]\n}`;
    } else s = indent ? JSON.stringify(out[p], null, indent) : JSON.stringify(out[p]);
    writeFileSync(resolve(ROOT, p), (s + (/\r?\n$/.test(r) ? "\n" : "")).replace(/\n/g, eol));
  }
}
