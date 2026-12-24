#!/usr/bin/env node
/**
 * build-db-100.mjs — poe2db の 1.0 の部位の頁から、エミュの MOD の置き場・段・値・重み・文を 1.0 に合わせる表を作る (スイッチ client100)
 *
 * オーナー 12-11「dbに全て形合わせてくれ」「ゲームクライアントは日本語に使うくらいでいいな」「重みの奴は一旦dbに合わせておk」(ブラック 269 経由)。
 * 形・値・重みの正は poe2db。日本語の文だけクライアント 1.0.0.1 (mods100 の mods.ja.json、段の名前・レベル・系統で当てた行の文)。
 *
 * 部位の行ごと・置き場 (normal / desecrated) ごとに、poe2db の段 (Name・Level・ModGenerationTypeID・ModFamilyList・DropChance・str) と
 * エミュの段 (名前・ilvl・側・系統) を当てる:
 *   - 同じ段 (側・系統・レベル・名前): 値 (str の mod-value の数) と重み (DropChance > 1 の時) と文の言い回しを poe2db に
 *   - レベルだけ違う段 (側・系統・名前が同じ): レベルも
 *   - poe2db にだけある段: 同じ系統・側の MOD があればその段に足す。無ければ新しい MOD (id = 部位/DB100_系統_側、stat はクライアントの行から)
 *   - エミュにだけある段: 外す (MOD の段が全部無くなれば置き場から外す)。属性違いをまとめた頁 (ワンド・スタッフ・クロスボウ) は系統ごと頁に無い時だけ
 * 冒涜の DropChance は poe2db でも 1 (非公開) なので重みは今のまま、新しい冒涜の段は同じ行の冒涜の重みの一番多い値。
 *
 * 日本語 (textJa) の無い MOD は画面では訳の表 (mod-text-ja*.json) から引く。抜けの見張りは build-mod-text-ja-100.mjs --check (画面の引き方で数える。ここの noJa の数は画面の英語の数ではない)。
 *
 *   node scripts/build-db-100.mjs [--cache data-cache/poe2db-pages-us-2026-12-11] [--out src/services/htc/db-100.json]
 * 試し: --cache に 12-09 (0.4) の写しを渡すと、今のエミュとの差 = 0.4 の頃から残っている差だけになる (1.0 の差と分けるのに使う)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf, famKey, modsView, pageOf } from "./_poe2db-common.mjs";
import { injectNewRows, NEW_ROWS, pruneEssence } from "./_db-100-new-rows.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const CACHE = resolve(ROOT, argOf("cache", "data-cache/poe2db-pages-us-2026-12-11"));
const OUT = resolve(ROOT, argOf("out", "src/services/htc/db-100.json"));
const PREV = argOf("prev", "");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const J = (p) => JSON.parse(readFileSync(p, "utf8"));

const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();
// 1.0 で出た部位で行の無い物 (片手剣・両手剣・ダガー・トラップ) を、似た部位の行を写して足す (_db-100-new-rows.mjs)
const NEW = injectNewRows(data);

// クライアント 1.0 の行 (日本語の文と stat): 段の名前・レベル・側・系統で引く
const CM = J(`${DM}/tables/English/Mods.json`), CS = J(`${DM}/tables/English/Stats.json`), CF = J(`${DM}/tables/English/ModFamily.json`);
const MJA = J(`${DM}/mods100/mods.ja.json`), MEN = J(`${DM}/mods100/mods.en.json`);
const clientKey = (name, lvl, side, fams) => `${name}|${lvl}|${side}|${famKey(fams)}`;
const client = new Map();
for (const r of CM) {
  if (!r.Id || (r.GenerationType !== 1 && r.GenerationType !== 2)) continue;
  const fams = (r.Families ?? []).map((f) => CF[f]?.Id).filter(Boolean);
  const k = clientKey(r.Name, r.Level, r.GenerationType === 1 ? "prefix" : "suffix", fams);
  if (!client.has(k)) client.set(k, []);
  client.get(k).push(r);
}
/**
 * 同じ鍵 (段の名前・レベル・側・系統) の行が複数ある時 (冒涜の of Kurgal・Amanamu's は部位ごとに別の行) は、英語の文の形が poe2db と同じ行、
 * その中でも値の幅が同じ行を選ぶ (前は鍵の最初の行で、別の部位の文の日本語・stat を拾っていた)
 */
function clientOf(name, lvl, side, fams, str) {
  const cs = client.get(clientKey(name, lvl, side, fams));
  if (!cs?.length) return undefined;
  if (cs.length === 1) return cs[0];
  const tpl = shape(templateOf(str)), vals = JSON.stringify(valuesOf(str));
  const same = cs.filter((r) => MEN[r.Id]?.text && shape(MEN[r.Id].text) === tpl);
  return same.find((r) => JSON.stringify((MEN[r.Id].stats ?? []).map((x) => [x.min, x.max])) === vals) ?? same[0] ?? cs[0];
}
const statIds = (r) => [1, 2, 3, 4, 5, 6].map((i) => (r[`Stat${i}`] != null ? CS[r[`Stat${i}`]]?.Id : null)).filter(Boolean);

const MERGED = new Set(["Wands", "Staves", "Crossbows"]);
const sideOf = (id) => (String(id) === "1" ? "prefix" : String(id) === "2" ? "suffix" : null);
const plain = (s) => String(s).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").trim();
/** 値の塊の中の — (span) を先に外す (入れ子の span で塊が切れないように) */
// poe2db の頁は 12-22 から印の引用符が " (前は ')。どちらも読む (12-24 ジン部長、G-48 の印 = オーナー 12-24「進めて」)
const dash = (str) => String(str).replace(/<span class=["']ndash["']>—<\/span>/g, "—");
/** str の mod-value の塊ごとの値の幅 (並びは文の順) */
function valuesOf(str) {
  const out = [];
  for (const m of dash(str).matchAll(/<span class=["']mod-value["']>([\s\S]*?)<\/span>(?=[^<]*(?:<|$))/g)) {
    const t = m[1].replace(/<span class=["']ndash["']>—<\/span>/g, "—").replace(/<[^>]+>/g, "");
    const nums = [...t.matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => Number(x[0]));
    if (!nums.length) continue;
    out.push(nums.length >= 2 ? [nums[0], nums[1]] : [nums[0], nums[0]]);
  }
  return out;
}
/** 文の雛形 (値の塊を # に。+ / - の付き方はそのまま) */
const templateOf = (str) =>
  plain(dash(str).replace(/<span class=["']mod-value["']>([\s\S]*?)<\/span>/g, (_, t) => {
    const s = t.replace(/<[^>]+>/g, "");
    return s.replace(/\(?-?\d+(?:\.\d+)?(?:—-?\d+(?:\.\d+)?)?\)?/, "#");
  }));
const strip = (x) => (x ?? "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1");
const jaTemplate = (ja, ranges) => {
  let out = strip(ja);
  for (const [a, b] of ranges) {
    const opts = a === b ? [String(a), String(Math.abs(a))] : [`(${a}-${b})`, `(${Math.abs(b)}-${Math.abs(a)})`, `(${Math.abs(a)}-${Math.abs(b)})`];
    const hit = opts.find((o) => out.includes(o));
    if (!hit) return null;
    out = out.replace(hit, "#");
  }
  return out;
};
/** 英語の形 (印を外し、数の塊を # に) → クライアントの MOD の日本語の形と stat (エッセンスの文が変わった段に使う) */
const shape = (s) => strip(s).replace(/\(?-?\d+(?:\.\d+)?(?:[-—]-?\d+(?:\.\d+)?)?\)?/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
const EN_SHAPE = new Map();
for (const [id, v] of Object.entries(MEN)) {
  if (v.domain !== "item" || !v.text || !MJA[id]?.text || MJA[id].text === v.text) continue;
  const k = shape(v.text);
  if (!EN_SHAPE.has(k)) EN_SHAPE.set(k, []);
  EN_SHAPE.get(k).push({ jaRaw: strip(MJA[id].text), ja: strip(MJA[id].text).replace(/\(?-?\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?\)?/g, "#"), stats: v.stats.map((s) => s.id), ranges: v.stats.map((s) => [s.min, s.max]) });
}
/** エミュの符号に合わせる (エミュが reduced を負の値で持つ段) */
const signLike = (ours, v) => (ours?.some((x) => x[0] < 0) && v.every((x) => x[0] >= 0) ? v.map(([a, b]) => [-b, -a]) : v);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const norm = (t) => (t ?? "").replace(/#|\(?-?[\d.]+(?:-[\d.]+)?\)?/g, "#").replace(/\b(increased|reduced)\b/g, "inc").replace(/\s+/g, " ").trim();
/** 行の並びによらない文の比べ (poe2db は「+# to Armour」を先に、エミュは「#% increased Armour」を先に書く物がある) */
const normLines = (t) => (t ?? "").split("\n").map(norm).sort().join("\n");
/** 単位の倍率 (エミュの生の値 = poe2db の表示 × k。毎分 = 毎秒 × 60、万分率 = % × 100、ミリ秒 = 秒 × 1000) */
const KS = [1, 60, 100, 1000, 0.1, 10];
const near = (a, b) => Math.abs(a - b) <= 0.011 * Math.max(1, Math.abs(b));
/**
 * poe2db の値の塊をエミュの段の ranges の並びに。行ごとに文 (正規化) で対応させ、無理なら文の順。倍率は今の値に一番近い物。
 * 返す: { ranges, same } (same = 今と同じ)。数が合わなければ null
 */
function mapValues(text, oldRanges, str) {
  const lines = dash(str).split(/<br\s*\/?>/);
  const dbLines = lines.map((l) => ({ n: norm(templateOf(l)), v: valuesOf(l) }));
  let cand = null;
  const emu = (text ?? "").split("\n");
  if (emu.length === dbLines.length && emu.length > 1) {
    const left = [...dbLines];
    const out = [];
    for (const l of emu) { const i = left.findIndex((d) => d.n === norm(l)); if (i < 0) { cand = null; break; } out.push(...left[i].v); left.splice(i, 1); cand = out; }
  }
  if (!cand || cand.length !== oldRanges.length) cand = dbLines.flatMap((d) => d.v);
  if (cand.length !== oldRanges.length) return null;
  const ranges = cand.map((r, i) => {
    const o = oldRanges[i];
    const abs = (x) => Math.abs(x);
    // 倍率: 端の値がそのまま合う物、無ければ今の値との比に (対数で) 一番近い物 (値が変わった段でも毎分 × 60 などは比が大きく離れる)
    const ratio = abs(o[1]) && abs(r[1]) ? abs(o[1]) / abs(r[1]) : 1;
    const k = KS.find((k2) => near(abs(r[0]) * k2, abs(o[0])) || near(abs(r[1]) * k2, abs(o[1]))) ?? KS.reduce((best, k2) => (Math.abs(Math.log(ratio / k2)) < Math.abs(Math.log(ratio / best)) ? k2 : best), 1);
    let v = [r[0] * k, r[1] * k].map((x) => Math.round(x * 100) / 100);
    if (o[0] < 0 && v[0] >= 0) v = [-v[1], -v[0]];
    return v;
  });
  const same = ranges.every((r, i) => near(r[0], oldRanges[i][0]) && near(r[1], oldRanges[i][1]));
  return { ranges, same };
}

function run(cacheDir) {
  const mods = new Map(); // 直した・新しい MOD (id → Mod)
  const pools = {}; // cls → g → { add: {prefixes, suffixes}, remove: [] }
  const counts = { value: 0, level: 0, weight: 0, text: 0, addTier: 0, newMod: 0, newTier: 0, dropTier: 0, dropMod: 0, noStat: 0, noJa: 0, pages: 0, noPage: 0 };
  const weightSrc = { db100: 0, keep: 0, carry: 0, none: 0 };
  const notes = { noJa: [], noStat: [], dropped: [], essMiss: [], essOnlyEmu: [], essTextSkip: [], essSide: [] };
  const modOf = (id) => mods.get(id) ?? data.mods.get(id);
  const setMod = (m) => mods.set(m.id, m);
  const noPage = []; // poe2db に頁 (ModsView) の無い部位の行 = 1.0 の値はクライアントの表 (client-100.json) で当てる
  const fx = (cls, g) => ((pools[cls] ??= {})[g] ??= { add: { prefixes: [], suffixes: [] }, remove: [] });

  const pages = new Map();
  for (const cls of data.bases.keys()) if (!/_cannon$/.test(cls)) { const p = pageOf(cls); pages.set(p, [...(pages.get(p) ?? []), cls]); }

  for (const [pg, classes] of pages) {
    const path = resolve(cacheDir, `${pg}.html`);
    if (!existsSync(path)) { counts.noPage++; noPage.push(...classes); continue; }
    const mv = modsView(readFileSync(path, "utf8"));
    if (!mv) { counts.noPage++; noPage.push(...classes); continue; }
    counts.pages++;
    for (const cls of classes) {
      const b = data.bases.get(cls);
      for (const g of ["normal", "desecrated"]) {
        const pool = b.pools[g];
        if (!pool) continue;
        const db = (mv[g] ?? []).filter((e) => sideOf(e.ModGenerationTypeID) && e.ModFamilyList?.length);
        if (!db.length) continue;
        const ours = [];
        for (const side of ["prefix", "suffix"]) for (const id of pool[side === "prefix" ? "prefixes" : "suffixes"]) {
          const m = modOf(id);
          if (!m || (g === "normal" && m.rune) || m.source !== g) continue;
          m.tiers.forEach((t, ti) => ours.push({ id, side, t, ti, fams: m.families ?? [m.family] }));
        }
        const famOk = (e, o) => o.side === sideOf(e.ModGenerationTypeID) && famKey(o.fams) === famKey(e.ModFamilyList);
        const used = new Set(), done = new Set();
        const desW = (() => { const c = new Map(); for (const o of ours) c.set(o.t.weight, (c.get(o.t.weight) ?? 0) + 1); return [...c].sort((a, c2) => c2[1] - a[1])[0]?.[0] ?? 1; })();
        const edits = new Map(); // id → tiers (直した段の並び)
        const tiersFor = (id) => edits.get(id) ?? edits.set(id, [...modOf(id).tiers]).get(id);
        const apply = (e, o) => {
          used.add(o);
          done.add(e);
          const ts = tiersFor(o.id);
          const i = ts.findIndex((t) => t.name === o.t.name && t.ilvl === o.t.ilvl);
          if (i < 0) return;
          let t = ts[i];
          const mv2 = ambiguous(e) && !textEq(e, o) ? null : mapValues(modOf(o.id).text, t.ranges, e.str);
          if (mv2 && !mv2.same) { t = { ...t, ranges: mv2.ranges }; counts.value++; }
          else if (!mv2 && t.ranges.length) counts.valueSkip = (counts.valueSkip ?? 0) + 1;
          if (Number(e.Level) !== t.ilvl) { t = { ...t, ilvl: Number(e.Level) }; counts.level++; }
          const dw = Number(e.DropChance);
          if (g === "normal") {
            if (Number.isFinite(dw) && dw > 1) { if (dw !== t.weight) { t = { ...t, weight: dw }; counts.weight++; } weightSrc.db100++; } else weightSrc.keep++;
          }
          ts[i] = t;
          const m = modOf(o.id), tpl = templateOf(e.str);
          const hashes = (tpl.match(/#/g) ?? []).length;
          // poe2db に説明の無い stat (「minion area of effect +% [3,6]」) と、# の数が段の値の数と合わない文は当てない
          if (m.text && normLines(tpl) !== normLines(m.text) && !mods.get(o.id)?.textSet && !/\[[\d.,-]+\]/.test(tpl) && hashes === t.ranges.length && !ambiguous(e)) {
            const c = clientOf(e.Name, Number(e.Level), o.side, e.ModFamilyList, e.str);
            const ja = c && MJA[c.Id]?.text && MJA[c.Id].text !== MEN[c.Id]?.text ? jaTemplate(MJA[c.Id].text, valuesOf(e.str)) : null;
            const { textJa: _old, ...rest } = m; // 文が替わるので前の文の日本語は残さない
            setMod({ ...rest, text: tpl, ...(ja ? { textJa: ja } : {}), textSet: true });
            counts.text++;
          }
        };
        // 0) 文と値まで同じ段 (属性違いをまとめた頁で、同じ名前・系統の別の属性の段に当てないため) → 1) 同じ段 → 2) レベル違い
        // 同じ名前・レベル・系統・側の段が頁に 2 つ以上 (属性違いをまとめた頁の火 / 冷気 / … の版) = どれか決められないので、文の合う段にだけ値と文を当てる
        const dup = new Map(); for (const e of db) { const k = `${e.Name}|${e.Level}|${e.ModGenerationTypeID}|${famKey(e.ModFamilyList)}`; dup.set(k, (dup.get(k) ?? 0) + 1); }
        const ambiguous = (e) => dup.get(`${e.Name}|${e.Level}|${e.ModGenerationTypeID}|${famKey(e.ModFamilyList)}`) > 1;
        const textEq = (e, o) => normLines(templateOf(e.str)) === normLines(modOf(o.id).text);
        for (const e of db) { const o = ours.find((x) => !used.has(x) && famOk(e, x) && x.t.ilvl === Number(e.Level) && x.t.name === e.Name && textEq(e, x) && mapValues(modOf(x.id).text, x.t.ranges, e.str)?.same); if (o) apply(e, o); }
        for (const e of db) { if (done.has(e)) continue; const o = ours.find((x) => !used.has(x) && famOk(e, x) && x.t.ilvl === Number(e.Level) && x.t.name === e.Name && textEq(e, x)); if (o) apply(e, o); }
        for (const e of db) {
          if (done.has(e)) continue; const o = ours.find((x) => !used.has(x) && famOk(e, x) && x.t.ilvl === Number(e.Level) && x.t.name === e.Name); if (o) apply(e, o); }
        for (const e of db) { if (done.has(e)) continue; const o = ours.find((x) => !used.has(x) && famOk(e, x) && x.t.name === e.Name); if (o) apply(e, o); }
        for (const e of db) { if (done.has(e)) continue; const o = ours.find((x) => !used.has(x) && famOk(e, x) && x.t.ilvl === Number(e.Level)); if (o) apply(e, o); }
        // 3) poe2db にだけある段
        for (const e of db) {
          if (done.has(e)) continue;
          const side = sideOf(e.ModGenerationTypeID);
          const c = clientOf(e.Name, Number(e.Level), side, e.ModFamilyList, e.str);
          const dw = Number(e.DropChance);
          // 重みが隠し (1) の段は、同じ名前・側・系統でエミュにあって外れる段の重みを引き継ぐ (名前だけ同じ別の MOD からは取らない)
          const carry = Number.isFinite(dw) && dw > 1 ? null : ours.find((x) => !used.has(x) && x.side === side && x.t.name === e.Name && famKey(x.fams) === famKey(e.ModFamilyList) && x.t.weight > 0);
          // poe2db の DropChance が 1 = 1.0 の重みはまだ公開されていない (オーナー 12-11「重みはまだ公開されてないからdbも１じゃないかな」)。引き継ぐ物が無ければ poe2db の 1 のまま (仮。差の紙の「未公開」)
          const weight = g === "desecrated" ? desW : Number.isFinite(dw) && dw > 1 ? dw : carry ? carry.t.weight : Number.isFinite(dw) ? dw : 0;
          const tier = { name: e.Name, ilvl: Number(e.Level), weight, ranges: valuesOf(e.str), ...(c ? { stats: statIds(c) } : {}) };
          // 属性違いをまとめた頁: 属性の部位 (Wands_fire など) には、文がほかの属性を名指しする段を入れない
          const el = /_(fire|cold|lightning|chaos|physical)$/.exec(cls)?.[1];
          const named = /\b(Fire|Cold|Lightning|Chaos|Physical)\b/.exec(templateOf(e.str))?.[1]?.toLowerCase();
          if (MERGED.has(pg) && el && named && named !== el && /Spell Skills|Spell Damage/.test(templateOf(e.str))) continue;
          // poe2db の spawn_no = 重み 0 になるタグ。no_<属性>_spell_mods は「その属性でない」杖・スタッフに付くタグ (火の杖は no_cold / no_lightning / no_chaos / no_physical を持つ)
          // = 属性の部位には、ほかの属性の no_ を spawn_no に持つ段を入れない (of Power・ウィザー・ディケイなど名指しの無い物も)
          if (MERGED.has(pg) && el && (e.spawn_no ?? []).some((x) => { const m = /^no_(fire|cold|lightning|chaos|physical)_spell_mods$/.exec(x); return m && m[1] !== el; })) continue;
          if (g === "normal") { const k = Number.isFinite(dw) && dw > 1 ? "db100" : carry ? "carry" : `none_db${Number.isFinite(dw) ? dw : "空"}`; weightSrc[k] = (weightSrc[k] ?? 0) + 1; if (k.startsWith("none") && (weightSrc.ex ??= []).length < 4) weightSrc.ex.push(`${pg} ${e.Name} Lv${e.Level} DropChance=${e.DropChance}`); }
          const sib = ours.find((x) => famOk(e, x) && normLines(modOf(x.id).text) === normLines(templateOf(e.str)));
          if (sib) { const ts = tiersFor(sib.id); ts.push(tier); counts.addTier++; continue; }
          // 同じ系統でも文の違う物 (火 / 冷気 / … のスペルスキルのレベル) は別の MOD。属性を名指しする文は id に属性を入れる (部位で中身が替わらないように)、ほかは _2, _3 …
          const id0 = `${cls}/DB100_${famKey(e.ModFamilyList)}_${side}${g === "desecrated" ? "_des" : ""}${named ? `_${named}` : ""}`;
          let id = id0, cur = mods.get(id);
          for (let n = 2; cur && normLines(cur.text) !== normLines(templateOf(e.str)); n++) { id = `${id0}_${n}`; cur = mods.get(id); }
          if (cur) { setMod({ ...cur, tiers: [...cur.tiers, tier].sort((a, b2) => a.ilvl - b2.ilvl) }); counts.newTier++; continue; }
          const ja = c && MJA[c.Id]?.text && MJA[c.Id].text !== MEN[c.Id]?.text ? jaTemplate(MJA[c.Id].text, tier.ranges) : null;
          if (!c) { counts.noStat++; notes.noStat.push(`${cls} ${g} ${side} ${e.ModFamilyList.join("+")} ${e.Name} Lv${e.Level}`); }
          if (!ja) { counts.noJa++; notes.noJa.push(`${id} | ${templateOf(e.str)}`); }
          setMod({
            id, group: `DB100_${famKey(e.ModFamilyList)}`, field: `DB100_${famKey(e.ModFamilyList)}`, source: g, type: side, categories: [],
            family: e.ModFamilyList[0], ...(e.ModFamilyList.length > 1 ? { families: e.ModFamilyList } : {}),
            tags: (e.mod_no ?? []).map((x) => /data-tag="([^"]+)"/.exec(x)?.[1]).filter(Boolean),
            text: templateOf(e.str), ...(ja ? { textJa: ja } : {}), tiers: [tier], db100: true,
          });
          fx(cls, g).add[side === "prefix" ? "prefixes" : "suffixes"].push(id);
          counts.newMod++;
        }
        // 4) エミュにだけある段
        const dbFams = new Set(db.map((e) => `${sideOf(e.ModGenerationTypeID)}|${famKey(e.ModFamilyList)}`));
        for (const o of ours) {
          if (used.has(o)) continue;
          if (MERGED.has(pg) && dbFams.has(`${o.side}|${famKey(o.fams)}`)) continue; // 属性違いをまとめた頁: 系統が頁にあれば残す
          const ts = tiersFor(o.id);
          const i = ts.findIndex((t) => t.name === o.t.name && t.ilvl === o.t.ilvl);
          if (i >= 0) { ts.splice(i, 1); counts.dropTier++; notes.dropped.push(`${o.id} ${o.t.name} Lv${o.t.ilvl}`); }
        }
        for (const [id, ts] of edits) {
          const m = modOf(id);
          if (!ts.length) { fx(cls, g).remove.push(id); counts.dropMod++; continue; }
          const sorted = [...ts].sort((a, c2) => a.ilvl - c2.ilvl);
          if (eq(sorted, m.tiers)) continue;
          // 文に範囲を書き込んだ MOD (ジュエルの「(10-20)% increased Armour」= # が無い・段 1 つ) は文の範囲も新しい値に
          let next = { ...m, tiers: sorted };
          if (!/#/.test(m.text ?? "#") && m.tiers.length === 1 && sorted.length === 1) {
            const fmt = (r) => (r[0] === r[1] ? String(r[0]) : `(${r[0]}-${r[1]})`);
            const swap = (t) => { if (!t) return t; let out = t; m.tiers[0].ranges.forEach((r, k) => { const nr = sorted[0].ranges[k]; if (nr && !eq(r, nr)) out = out.replace(fmt(r), fmt(nr)); }); return out; };
            const text = swap(m.text), textJa = swap(m.textJa);
            if (text !== m.text || textJa !== m.textJa) { next = { ...next, text, ...(textJa ? { textJa } : {}) }; counts.textRange = (counts.textRange ?? 0) + 1; }
          }
          setMod(next);
        }
      }
      const hit = essencePass(cls, b, mv);
      if (NEW.rows[cls]) counts.newRowEssDrop = (counts.newRowEssDrop ?? 0) + pruneEssence(b, hit, new Set([...(mv.essence ?? []), ...(mv.perfect_essence ?? [])].map((e) => (/href="([^"]+)"/.exec(e.Name)?.[1] ?? String(e.Name)).replace(/_/g, " "))), modOf, setMod);
    }
  }
  /**
   * エッセンス (poe2db の essence・perfect_essence の組): 段の名前 = エッセンスの名前で、エミュのエッセンスの置き場の段に当てる。
   * 値が変わった段は値を、文が変わった段 (魔術のエッセンス = increased → more など) は文・値・stat・日本語 (クライアントの同じ英語の形の MOD) を替える。
   * poe2db にだけある段・エミュにだけある段は外さず notes.essMiss・notes.essOnlyEmu に残す (置き場はクライアントの essence-families と一緒に見る)
   */
  function essencePass(cls, b, mv) {
    const ep = b.pools.essence;
    if (!ep) return;
    const ids = [...ep.prefixes, ...ep.suffixes];
    const hitNames = new Set();
    for (const e of [...(mv.essence ?? []), ...(mv.perfect_essence ?? [])]) {
      const nm = (/href="([^"]+)"/.exec(e.Name)?.[1] ?? String(e.Name)).replace(/_/g, " ");
      const side = sideOf(e.ModGenerationTypeID);
      let hit = null;
      const fk = famKey(e.ModFamilyList ?? []);
      // 0) 側と系統まで同じ → 1) 側が同じ → 2) 名前だけ (1.0 で接頭 / 接尾が替わった段。段が 1 つの MOD だけ置き場ごと動かす)
      for (const pass of [0, 1, 2]) {
        for (const id of ids) {
          const m = modOf(id);
          if (!m || (pass < 2 && m.type !== side) || (pass === 2 && m.tiers.length !== 1) || (pass === 0 && famKey(m.families ?? [m.family]) !== fk)) continue;
          const i = m.tiers.findIndex((t) => t.name === nm && !hitNames.has(`${id}|${t.name}`));
          if (i >= 0) { hit = { id, i }; break; }
        }
        if (hit) break;
      }
      if (!hit) { counts.essMiss = (counts.essMiss ?? 0) + 1; notes.essMiss.push(`${cls} ${nm} Lv${e.Level} ${templateOf(e.str)}`); continue; }
      hitNames.add(`${hit.id}|${nm}`);
      const m = modOf(hit.id), t = m.tiers[hit.i], tpl = templateOf(e.str);
      let nt = t, nm2 = m;
      if (m.type !== side) {
        nm2 = { ...m, type: side };
        fx(cls, "essence").remove.push(hit.id);
        fx(cls, "essence").add[side === "prefix" ? "prefixes" : "suffixes"].push(hit.id);
        counts.essSide = (counts.essSide ?? 0) + 1;
        notes.essSide.push(`${hit.id} ${nm}: ${m.type} → ${side}`);
      }
      // 値の無い文 (+3 → +2 のように数が文の中) も文の替わりとして扱う
      // 新しい部位の行 (種から写した MOD) で値の数が poe2db と違う段 (スピアの「Adds 1 to #」→ 両手剣の「Adds (1—2) to (17—25)」) も文の替わりとして扱う
      const countDiff = NEW.ids.has(hit.id) && valuesOf(e.str).length !== t.ranges.length;
      if (!countDiff && normLines(tpl) === normLines(m.text) && !mods.get(hit.id)?.textSet && !(t.ranges.length === 0 && plain(dash(e.str)).replace(/\s+/g, " ") !== m.text.replace(/\s+/g, " "))) {
        const mv2 = mapValues(m.text, t.ranges, e.str);
        if (mv2 && !mv2.same) { nt = { ...t, ranges: mv2.ranges }; counts.essValue = (counts.essValue ?? 0) + 1; }
      } else {
        // (文の替わる段。レベルは下で)
        const ranges = valuesOf(e.str);
        if ((tpl.match(/#/g) ?? []).length !== ranges.length || /\[[\d.,-]+\]/.test(tpl)) { counts.valueSkip = (counts.valueSkip ?? 0) + 1; continue; }
        // 文を替えるのはクライアントに同じ英語の形の MOD がある時だけ (poe2db のまとめた表示「力・器用・知性のどれか」などは本当の文ではない)
        const cs = EN_SHAPE.get(shape(tpl));
        if (!cs) { counts.essTextSkip = (counts.essTextSkip ?? 0) + 1; notes.essTextSkip.push(`${hit.id} ${nm}: ${m.text} → ${tpl}`); continue; }
        // 数が文の中の段 (値の幅が無い) は、その数と同じ値のクライアントの MOD の日本語をそのまま
        const lit = ranges.length ? null : [...tpl.matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => [Math.abs(Number(x[0])), Math.abs(Number(x[0]))]);
        const exact = lit ? cs.find((x) => JSON.stringify(x.ranges.slice(0, lit.length).map((r) => r.map(Math.abs))) === JSON.stringify(lit)) : cs.find((x) => JSON.stringify(x.ranges.slice(0, ranges.length)) === JSON.stringify(ranges));
        if (lit && !exact) { counts.essTextSkip = (counts.essTextSkip ?? 0) + 1; notes.essTextSkip.push(`${hit.id} ${nm}: ${m.text} → ${tpl} (同じ数の日本語が無い)`); continue; }
        const c = exact ?? (cs.every((x) => JSON.stringify(x.stats) === JSON.stringify(cs[0].stats)) ? cs[0] : { ja: cs[0].ja, stats: null });
        const { stats: _s, ...bare } = t;
        nt = { ...bare, ranges, ...(c.stats ? { stats: c.stats } : {}) };
        const { textJa: _old, ...rest } = nm2;
        const ja = lit ? exact.jaRaw : c?.ja;
        nm2 = { ...rest, text: tpl, ...(ja ? { textJa: ja } : {}), textSet: true };
        if (!ja) { counts.noJa++; notes.noJa.push(`${hit.id} | ${tpl}`); }
        counts.essText = (counts.essText ?? 0) + 1;
      }
      if (Number(e.Level) && Number(e.Level) !== nt.ilvl) { nt = { ...nt, ilvl: Number(e.Level) }; counts.essLevel = (counts.essLevel ?? 0) + 1; }
      if (nt !== t || nm2 !== m) setMod({ ...nm2, tiers: nm2.tiers.map((x, i) => (i === hit.i ? nt : x)) });
    }
    for (const id of ids) { const m = modOf(id); for (const t of m?.tiers ?? []) if (/Essence|Alloy/.test(t.name) && !hitNames.has(`${id}|${t.name}`) && (mv.essence ?? []).length) notes.essOnlyEmu.push(`${id} ${t.name}`); }
    return hitNames;
  }
  for (const gs of Object.values(pools)) for (const [g, x] of Object.entries(gs)) if (!x.add.prefixes.length && !x.add.suffixes.length && !x.remove.length) delete gs[g];
  for (const [cls, gs] of Object.entries(pools)) if (!Object.keys(gs).length) delete pools[cls];
  return { mods, pools, counts, weightSrc, notes, noPage };
}
const cur = run(CACHE);
let { mods, pools, counts, weightSrc, notes, noPage } = cur;
/**
 * --prev <12-09 の写し>: 0.4 の頃の poe2db でも同じ差 (エミュが前から持っている違い = 決めて残した物) は当てない。
 * MOD は 0.4 の結果と全く同じ物を外す。置き場の足す / 外すも 0.4 の結果にある物を外す。外した数は counts.prevSame
 */
if (PREV) {
  const prev = run(resolve(ROOT, PREV));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let n = 0;
  for (const [id, m] of mods) if (prev.mods.has(id) && same(prev.mods.get(id), m)) { mods.delete(id); n++; }
  for (const [cls, gs] of Object.entries(pools)) for (const [g, x] of Object.entries(gs)) {
    const px = prev.pools[cls]?.[g];
    if (!px) continue;
    // 足し: 0.4 の結果にも同じ id があり、中身も同じ (上で表から外れた) 時だけ外す (1.0 で中身の替わった新しい MOD = ジュエルの of Potency などは残す)
    for (const k of ["prefixes", "suffixes"]) { const before = x.add[k].length; x.add[k] = x.add[k].filter((id) => mods.has(id) || !px.add[k].includes(id)); n += before - x.add[k].length; }
    // 外し: 0.4 の結果にもある外しでも、同じ文の MOD を足す時は残す (系統の名前替わり = 冒涜ワンドの継続ダメージ。外しだけ消えると 2 つ並ぶ)
    const addedText = new Set([...x.add.prefixes, ...x.add.suffixes].map((id) => normLines((mods.get(id) ?? data.mods.get(id))?.text ?? "")));
    const before = x.remove.length; x.remove = x.remove.filter((id) => !px.remove.includes(id) || addedText.has(normLines(data.mods.get(id)?.text ?? ""))); n += before - x.remove.length;
  }
  // 足すのを外した新しい MOD は表からも外す
  const added = new Set(Object.values(pools).flatMap((gs) => Object.values(gs).flatMap((x) => [...x.add.prefixes, ...x.add.suffixes])));
  for (const [id, m] of mods) if (m.db100 && !added.has(id)) { mods.delete(id); n++; }
  for (const gs of Object.values(pools)) for (const [g, x] of Object.entries(gs)) if (!x.add.prefixes.length && !x.add.suffixes.length && !x.remove.length) delete gs[g];
  for (const [cls, gs] of Object.entries(pools)) if (!Object.keys(gs).length) delete pools[cls];
  counts = { ...counts, prevSame: n, prevCounts: prev.counts };
}
// 当てた後の数 (上の counts は 0.4 と同じ差を外す前の数)。外す段の控えも、実際に当たる MOD (表にある・置き場から外す) の物だけ
{
  const removed = new Set(Object.values(pools).flatMap((gs) => Object.values(gs).flatMap((x) => x.remove)));
  notes.dropped = notes.dropped.filter((l) => { const id = l.split(" ")[0]; return mods.has(id) || removed.has(id); });
  const all = Object.values(pools).flatMap((gs) => Object.values(gs));
  counts = { ...counts, after: { mods: mods.size, newMods: [...mods.values()].filter((m) => m.db100).length, poolAdd: all.reduce((a, x) => a + x.add.prefixes.length + x.add.suffixes.length, 0), poolRemove: all.reduce((a, x) => a + x.remove.length, 0), droppedTiers: notes.dropped.length } };
}
// 重みが未公開 (1) の段はここでは 1 のまま。仮の重みは別の重ね表 weights-100.json (scripts/build-weights-100.mjs) が持つ (オーナー 12-11、更新を小さな差にする)
/**
 * 新しい部位の行 (片手剣・両手剣・ダガー・トラップ): 置き場の足し・外しを行に畳んで rows に出す (client-100.ts が行ごと足す)。
 * 行の置き場にある MOD は直していない物 (種から写したまま) も表に入れる (0.4 のデータには無い MOD なので)
 */
const rows = {};
for (const [cls, row] of Object.entries(NEW.rows)) {
  const pools2 = { ...row.pools };
  for (const [g, x] of Object.entries(pools[cls] ?? {})) {
    const drop = new Set(x.remove), cur2 = pools2[g] ?? { prefixes: [], suffixes: [] };
    pools2[g] = { prefixes: [...new Set([...cur2.prefixes.filter((id) => !drop.has(id)), ...x.add.prefixes])], suffixes: [...new Set([...cur2.suffixes.filter((id) => !drop.has(id)), ...x.add.suffixes])] };
  }
  delete pools[cls];
  const all = [...Object.entries(pools2).filter(([g]) => g !== "rune").flatMap(([, p]) => [...p.prefixes, ...p.suffixes]), ...Object.values(pools2.rune ?? {}).flatMap((p) => [...p.prefixes, ...p.suffixes])];
  for (const id of all) if (!mods.has(id)) mods.set(id, data.mods.get(id));
  rows[cls] = { ...row, pools: pools2 };
}
// 新しい行のエッセンスの鍵 (essence:<段>:<id> → エッセンスの名前)。種の鍵を写し、段 (名前) が行の MOD に残っている物だけ (essence-key-table.ts が読む)
const essenceKeys = {};
{
  const src = { ...J(resolve(ROOT, "src/services/htc/essence-keys.json")).keys, ...(J(resolve(ROOT, "src/services/htc/poe2db-pool-fixes.json")).essenceKeys ?? {}), ...(J(resolve(ROOT, "src/services/htc/poe2db-pool-fixes-hand.json")).essenceKeys ?? {}) };
  for (const [cls, r] of Object.entries(rows)) {
    const seed = NEW_ROWS[cls].seed;
    for (const id of [...r.pools.essence.prefixes, ...r.pools.essence.suffixes]) {
      const m = mods.get(id), sid = `${seed}/${id.slice(cls.length + 1)}`;
      for (const [k, v] of Object.entries(src)) {
        const mm = /^essence:([a-z]+):(.+)$/.exec(k);
        if (mm && mm[2] === sid && (m.tiers.some((t) => t.name === v.en) || m.family === "EssenceAbyss")) essenceKeys[`essence:${mm[1]}:${id}`] = v;
      }
    }
  }
  counts.newRowEssenceKeys = Object.keys(essenceKeys).length;
}
counts.newRows = Object.fromEntries(Object.entries(rows).map(([cls, r]) => [cls, Object.fromEntries(Object.entries(r.pools).filter(([g]) => g !== "rune").map(([g, p]) => [g, p.prefixes.length + p.suffixes.length]))]));
const outMods = [...mods.values()].map(({ textSet, ...m }) => m);
writeFileSync(OUT, JSON.stringify({
  source: `poe2db の部位の頁 (${CACHE.replace(/^.*[\\/]data-cache[\\/]/, "data-cache/")})。日本語の文と新しい MOD の stat はクライアント 1.0.0.1。scripts/build-db-100.mjs が作る (手で書かない)`,
  generated: new Date().toISOString().slice(0, 10), counts, weightSrc, noPage: [...noPage, ...[...data.bases.keys()].filter((c) => /_cannon$/.test(c))], mods: outMods, pools, rows, essenceKeys,
}) + "\n");
// 控え (外した段・日本語の無い文・エッセンスの合わない段) は画面の束に入れず紙の側に
writeFileSync(resolve(ROOT, "docs/org/emulator/notes/2026-12-11-db-100-notes.json"), JSON.stringify({ source: "scripts/build-db-100.mjs の控え (db-100.json と同じ回し)", counts, weightSrc, notes }, null, 1) + "\n");
console.log(counts, "重みの出どころ", weightSrc);
console.log(`→ ${OUT} (MOD ${outMods.length})`);
