#!/usr/bin/env node
/**
 * build-mod-text-ja-100.mjs — 1.0 の MOD の文で日本語の表 (mod-text-ja.json・mod-text-ja-htc.json) に無い行を、外の正解から引いて
 * src/i18n/mod-text-ja-100.json (英語 1 行 → 日本語テンプレート) に入れる。mod-text.ts が表の次に引く (ジン 12-15)。
 *
 * 12-15 最終チェック長: 日本語の画面で冒涜の MOD (「Invocated Spells deal … more Damage」ほか) が英語のまま出ていた。
 * 洗い出すと置き場にある MOD の 29 種の文 (範囲のジュエルの 1.0 の新しい MOD・3 属性の部位・ルーン・盾の冒涜など) が英語のままだった。
 * 日本語は頭で書かない。出どころの順:
 *   1. poe2db の jp の頁 (us の頁と同じ並びの行。レベル・系統・側が同じ時だけ。E-01 の正)
 *   2. クライアント 1.0 の mods.ja.json (英語の文で引き、訳がある物だけ。DM の datamine の写し)
 * --check はベースの暗黙 MOD も見る (仕上がりの baseInfo に GAME_EN の外の英語が残ると落ちる。直しは 1.0 の暗黙の辞書 implicits-100.json に足す、12-15 矢筒)。
 * どちらにも訳が無い物 (ゲームの日本語でも英語の行) は英語のまま出す。その行は下の GAME_EN に並べ、見張りは「並べた物の外に英語が残る」で落ちる。
 *
 *   node scripts/build-mod-text-ja-100.mjs            表を作り直す (CLIENT100=1 で回す。台本の中で付ける)
 *   node scripts/build-mod-text-ja-100.mjs --check    作り直した物と表が違う・置き場の MOD に GAME_EN の外の英語が残ると exit 1
 *     [--cache data-cache/poe2db-pages-us-<日付>]       既定は check-poe2db-100 の控えの cache。jp は同じ日付の data-cache/poe2db-pages-<日付>
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf, modsView } from "./_poe2db-common.mjs";

process.env.CLIENT100 = "1";
const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(ROOT, "src/i18n/mod-text-ja-100.json");
const CHECK = process.argv.includes("--check");
const BASE = resolve(ROOT, "scripts/check-poe2db-100.baseline.json");
const US = argOf("cache", (() => { try { return JSON.parse(readFileSync(BASE, "utf8")).cache || ""; } catch { return ""; } })());
const JP = US.replace("poe2db-pages-us-", "poe2db-pages-");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
if (!US || !existsSync(resolve(ROOT, US)) || !existsSync(resolve(ROOT, JP))) { console.log(`回らなかった: poe2db の写しが無い (us ${US} / jp ${JP})`); process.exit(1); }

/** ゲームの日本語でも英語の行 (poe2db jp・クライアント 1.0 の mods.ja.json とも英語。12-15 に照らした)。訳が出たら外す */
const GAME_EN = [
  "Invocated Spells deal #% more Damage", // AbyssModFocusKurgalPrefixInvocationMoreSpellDamage・AbyssModWandKurgalPrefixInvocatedMoreSpellDamage
  "#% more Spell Damage with Spells that cost Life", // AbyssModStaffAmanamuPrefixMoreSpellDamageWithSpellsThatCostLife・…Wand…
  "#% more Spell Damage while wielding a Melee Weapon", // フォーカスのウラマン (poe2db jp も英語)
  "#% chance to double Projectiles of Merging Skills", // ベースの暗黙 MOD: クロスボウ (Esoteric・Extravagant、CrossbowImplicitMergingDoubleProjectiles1。poe2db jp の Crossbows もクライアント 1.0 も英語。poe2db jp でも英語 = E-01 で poe2db に合わせて英語のまま。オーナー 12-15「イ」「dbに合わせるか」、仮の日本語を作らない)
];

const { loadPatchSync, jaOfModLine, htcBaseInfo } = await bundleEntry("scripts/_mod-text-ja-100-entry.ts");
const data = loadPatchSync();
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};

const NL = "\n";
const HAS_JA = /[぀-ヿ一-鿿]/;
const unmark = (s) => s.replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2").replace(/\[([^\]]+)\]/g, "$1");
/** 範囲 (12—14)・(12-14) */
const RANGE = /\(-?[0-9.]+\s*[—–-]+\s*-?[0-9.]+\)/g;
const TOKEN = /\(-?[0-9.]+\s*[—–-]+\s*-?[0-9.]+\)|-?[0-9]+(?:\.[0-9]+)?/g;
/** mod-text.ts の normalise と同じ (範囲と数字を # に、+ を落とす、空白を詰めて小文字) */
const norm = (s) => unmark(s).replace(RANGE, "#").replace(/[0-9]+(\.[0-9]+)?/g, "#").replace(/[+]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const plainHtml = (s) => String(s).replace(/<br\s*\/?>/g, NL).replace(/<[^>]+>/g, "").replace(/[ \t]+/g, " ").trim();
/** 日本語の行をテンプレートに: 範囲は #、1 つの数は英語の行にも同じ数がある時だけ # (「追加で1個」の 1 は英語に無いので残す) */
const jaTemplate = (ja, en) => {
  const enVals = new Set((unmark(en).match(TOKEN) ?? []).filter((t) => !t.startsWith("(")).map((t) => String(Math.abs(Number(t)))));
  return unmark(ja).replace(TOKEN, (t) => (t.startsWith("(") || enVals.has(String(Math.abs(Number(t)))) ? "#" : t));
};

/** 出どころ 1: poe2db の us と jp の頁を同じ並びで (norm した英語の行 → 日本語テンプレートの組) */
const fromDb = new Map();
const add = (map, k, v, src) => { if (!map.has(k)) map.set(k, new Map()); map.get(k).set(v, src); };
const { readdirSync } = await import("node:fs");
for (const f of readdirSync(resolve(ROOT, US))) {
  if (!f.endsWith(".html") || !existsSync(resolve(ROOT, JP, f))) continue;
  const u = modsView(readFileSync(resolve(ROOT, US, f), "utf8")), j = modsView(readFileSync(resolve(ROOT, JP, f), "utf8"));
  if (!u || !j) continue;
  for (const [g, list] of Object.entries(u)) {
    if (!Array.isArray(list) || !Array.isArray(j[g])) continue;
    list.forEach((e, i) => {
      const je = j[g][i];
      if (!e?.str || !je?.str || je.Level !== e.Level || je.ModGenerationTypeID !== e.ModGenerationTypeID || JSON.stringify(je.ModFamilyList) !== JSON.stringify(e.ModFamilyList)) return;
      const el = plainHtml(e.str).split(NL), jl = plainHtml(je.str).split(NL);
      if (el.length !== jl.length) return;
      el.forEach((x, k) => { if (HAS_JA.test(jl[k])) add(fromDb, norm(x), jaTemplate(jl[k], x), `poe2db jp ${f.replace(".html", "")}/${g}`); });
    });
  }
}
/** 出どころ 2: クライアント 1.0 の mods.en/ja (同じ MOD の id) */
const fromClient = new Map();
if (existsSync(`${DM}/mods100/mods.ja.json`)) {
  const en = JSON.parse(readFileSync(`${DM}/mods100/mods.en.json`, "utf8")), ja = JSON.parse(readFileSync(`${DM}/mods100/mods.ja.json`, "utf8"));
  for (const [id, e] of Object.entries(en)) {
    const jt = ja[id]?.text;
    if (!e?.text || !jt) continue;
    const el = e.text.split(NL), jl = jt.split(NL);
    if (el.length !== jl.length) continue;
    el.forEach((x, k) => { if (HAS_JA.test(jl[k])) add(fromClient, norm(x), jaTemplate(jl[k], x), `client 1.0 ${id}`); });
  }
} else console.log(`注: クライアント 1.0 の写しが無い (${DM})。poe2db jp だけで引く`);
/**
 * 出どころ 3・4: クライアントの stat の文 (stat_descriptions.csd の English ⇄ Japanese、同じ説明の同じ並び)。3 = 1.0 (DM)、4 = 前の版 (data-cache/client-export、
 * 1.0 の写しに無い部位専用の stat はこちらにだけある)。12-17 ジン: 異界の手袋 (ハンドラップの特殊 MOD) の 3 つが英語のままだった
 * (mods.ja の訳はあるが「憤怒1スタック」の 1 を穴に数えて落ちる・英語が 2 行で日本語が 1 行・1.0 で英語の言い回しが変わった)。
 * {0} → # ({0:+d} は日本語で +#)。穴の並びが英語と違う物・日本語が複数行の物は入れない。英語が 2 行の物は 2 行をつないだ鍵 (下の lookup で次の行とつなぐ)
 */
const { decodeCsd, parseStatDescriptions } = await import("./parse-stat-descriptions.mjs");
const PH = /\{(\d+)(?::([^}]*))?\}/g;
const fromCsd = (path) => {
  const map = new Map();
  if (!existsSync(path)) { console.log(`注: stat の文が無い (${path})`); return map; }
  for (const d of parseStatDescriptions(decodeCsd(readFileSync(path))).descriptors) {
    const en = d.langs?.English ?? [], ja = d.langs?.Japanese ?? [];
    if (!en.length || en.length !== ja.length) continue;
    en.forEach((e, k) => {
      const j = ja[k]?.text ?? "";
      if (!HAS_JA.test(j) || j.includes(NL) || JSON.stringify(e.limits) !== JSON.stringify(ja[k].limits)) return;
      const ei = [...e.text.matchAll(PH)].map((x) => x[1]), ji = [...j.matchAll(PH)].map((x) => x[1]);
      if (ei.join() !== ji.join()) return;
      const et = unmark(e.text).replace(PH, "#"), jt = unmark(j).replace(PH, (_m, _i, f) => (f && f.includes("+") ? "+#" : "#"));
      add(map, norm(et), jt, `stat ${d.stats.join(",")}`);
    });
  }
  return map;
};
const fromCsd100 = fromCsd(`${DM}/files/Data@StatDescriptions@stat_descriptions.csd`);
const fromCsdOld = fromCsd(resolve(ROOT, "data-cache/client-export/files/Data@StatDescriptions@stat_descriptions.csd"));

/** 英語の行の穴 (# と書かれた数) と、日本語のテンプレートの # の数 (fillModText が英語の並びで埋める) */
const holesEn = (s) => (unmark(s).replace(RANGE, "#").match(/#|[0-9]+(?:\.[0-9]+)?/g) ?? []).length;
const holesJa = (s) => (s.match(/#/g) ?? []).length;
/** 置き場に入っている MOD の id */
const pooled = new Set();
for (const b of data.bases.values()) {
  const p = b.pools ?? {};
  // special・otherworldly も MOD 一覧に出る (12-17 ジン: 異界の手袋の英語の行が見張りに掛からなかった)
  for (const pool of [p.normal, p.desecrated, p.essence, p.special, p.otherworldly, ...Object.values(p.rune ?? {})]) for (const id of [...(pool?.prefixes ?? []), ...(pool?.suffixes ?? [])]) pooled.add(id);
}

const out = {};
const left = new Map(); // 英語のまま残る行 → 置き場にあるか
const plainLine = (l) => unmark(l).replace(RANGE, "#");
/** 英語 1 行を外の正解 (poe2db jp → クライアント 1.0 の mods → stat の文 1.0 → stat の文 前の版) で引く。穴の数が合う訳が 1 つだけの時 */
const lookup = (line) => {
  const n = norm(line), key = plainLine(line);
  const pick = (map) => { const c = map.get(n); if (!c) return null; const ok = [...c.keys()].filter((t) => holesJa(t) === holesEn(key)); return ok.length === 1 ? ok[0] : null; };
  return pick(fromDb) ?? pick(fromClient) ?? pick(fromCsd100) ?? pick(fromCsdOld);
};
for (const m of data.mods.values()) {
  if (!m.text || m.textJa) continue;
  // 文全体で引ける MOD (2 行に割れた 1 文) は行ごとに見ない
  if (m.text.includes(NL) && prev[plainLine(m.text)] == null && jaOfModLine(m.text)) continue;
  const lines = m.text.split(NL);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const key = plainLine(line);
    if (out[key]) continue;
    // 表 (mod-text-ja / -htc) で引ける行は入れない。前に入れた行は作り直す
    if (prev[key] == null && jaOfModLine(line)) continue;
    const ja = lookup(line);
    if (ja) { out[key] = ja; continue; }
    // 1 文が 2 行に割れた物 (「…dealing a」「tenth of …」)。2 行をつないだ鍵で入れる (mod-text.ts の jaOfModAlways が次の行とつないで引く)
    const next = lines[i + 1];
    const pair = next != null ? `${key}${NL}${plainLine(next)}` : null;
    if (pair && (out[pair] || (prev[pair] == null && jaOfModLine(`${line}${NL}${next}`)))) { i++; continue; }
    const jaPair = pair ? lookup(`${line} ${next}`) : null;
    if (jaPair) { out[pair] = jaPair; i++; continue; }
    left.set(key, (left.get(key) ?? false) || pooled.has(m.id));
  }
}
// ベースの暗黙 MOD (12-15 最終チェック長: 日本語の画面のベース選びで貫通の矢筒の暗黙 MOD が英語のままだった)。
// 直しはこの表でなく 1.0 の暗黙の辞書 src/services/htc/implicits-100.json に足す (オーナー「あそこは暗黙MODって辞書登録ね」)。
// ここは見張りだけ: 仕上がり (アプリと同じ baseInfo) の暗黙 MOD で日本語の無い物 = 画面に英語で出る行
const baseLeft = new Map(); // 行 → ベースの名前
for (const [b, i] of Object.entries(htcBaseInfo())) for (const set of [i.implicits ?? [], ...(i.implicitVariants ?? [])]) for (const x of set) {
  if (!HAS_JA.test(x.ja ?? "") && !baseLeft.has(plainLine(x.en || x.ja))) baseLeft.set(plainLine(x.en || x.ja), b);
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
const leftPooled = [...left].filter(([, p]) => p).map(([k]) => k);
const unknown = leftPooled.filter((k) => !GAME_EN.includes(k));
const unknownBase = [...baseLeft].filter(([k]) => !GAME_EN.includes(k));
console.log(`表 ${Object.keys(sorted).length} 行 (前 ${Object.keys(prev).length}) / 英語のまま: 置き場にある ${leftPooled.length} 行 (ゲームも英語 ${leftPooled.length - unknown.length}・外 ${unknown.length})、置き場に無い ${left.size - leftPooled.length} 行 / ベースの暗黙 MOD ${baseLeft.size} 行 (外 ${unknownBase.length})`);
for (const k of unknown) console.log(`  英語のまま (出どころに訳が無い): ${k}`);
for (const [k, b] of unknownBase) console.log(`  ベースの暗黙 MOD が英語のまま (${b}、implicits-100.json に足す): ${k}`);
if (CHECK) {
  const same = JSON.stringify(sorted) === JSON.stringify(prev);
  if (!same) console.log(`表が作り直しと違う: node scripts/build-mod-text-ja-100.mjs で作り直す`);
  process.exit(same && unknown.length === 0 && unknownBase.length === 0 ? 0 : 1);
}
writeFileSync(OUT, JSON.stringify(sorted, null, 1) + NL);
console.log(`書いた: ${OUT}`);
