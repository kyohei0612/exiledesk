#!/usr/bin/env node
/**
 * build-client-100-bases.mjs — クライアント 1.0.0.1 の装備のベースを、エミュのベースの表との差だけにして出す (スイッチ client100、E-10 の client100 の行)
 *
 * オーナー 12-11「まずｄｂと合わせて、追加されてるベースのアイコンやカレンシーのアイコン、説明すべて同じにして」(ブラック 269 経由)。
 * ベースの同じ物はクライアントの Id で見る (1.0 は英語名が入れ替わる: Falchion → Slaughter Blade、Dark Blade → Falchion など)。
 *   in : <DM>/bases100/tables (1.0 の BaseItemTypes 英日・ItemClasses・ArmourTypes・WeaponTypes・ShieldTypes・AttributeRequirements・ItemInherentSkills・SkillGems・Mods)
 *        <DM>/mods100/mods.{en,ja}.json (1.0 の MOD の文、build-mods-from-client.mjs を MODS_EXPORT_DIR で回した物)
 *        <DM>/art100/tables (1.0 の BaseItemTypes の ItemVisualIdentity → DDS)
 *        data-cache/client-export-baseinfo (前の書き出し、Id → 前の英語名)、エミュのデータ (loadPatchSync・extra-bases・stage-bases・stage-bases-pob・base-art)
 *   out: src/services/htc/client-100-bases.json
 *        { bases: { 英語名: 変わった所だけ (新しいベースは全部) }, gone: [1.0 に無いエミュのベース], noRow: [置き場の行の無いベース] }
 *        変わった所 = row (新しいベースの置き場の行)・cls・ja・lvl・implicits・implicitStats・grants・limits・stats (stage-bases の形)・req・art・was (前の英語名)
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/build-client-100-bases.mjs
 * ルーンフォージ版 (Runeforged) もふつうのベースと同じに名前の付け替え (1.0 の Runeforged Mail Coat → Runeforged Belted Coat など)・新しいベース (両手剣の版) を出す
 * (ワードの値は別の表 stage-runeforged.json、E-78。12-18 解析君の照らし #17)。ルーンマスター版は前からある物の名前の付け替えだけ、Runefather's は入れない (E-78 の決め)。ジュエル・フラスコも入れない
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bundleEntry } from "./_bundle-ts.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const N = (lang, t) => J(`${DM}/bases100/tables/${lang}/${t}.json`);
const nb = N("English", "BaseItemTypes"), nbj = N("Japanese", "BaseItemTypes"), ncls = N("English", "ItemClasses");
const nMods = N("English", "Mods");
const TAGS = J(`${DM}/tables/English/Tags.json`); // BaseItemTypes の Tags は番号
const ob = J(resolve(ROOT, "data-cache/client-export-baseinfo/tables/English/BaseItemTypes.json"));
const men = J(`${DM}/mods100/mods.en.json`), mja = J(`${DM}/mods100/mods.ja.json`);
const art = J(`${DM}/art100/tables/English/BaseItemTypes.json`), vis = J(`${DM}/art100/tables/English/ItemVisualIdentity.json`);

const { loadPatchSync, htcBaseInfo } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();
const rowOf = new Map();
for (const cls of data.bases.values()) for (const n of cls.bases ?? []) rowOf.set(n, cls.id);
const info = htcBaseInfo(); // 今の画面と同じ baseInfo (1.0 のパッチノートの暗黙 implicits-100 も当たった物)
const stage = J(resolve(ROOT, "src/services/craft-stage/stage-bases.json")).bases;
for (const [n, v] of Object.entries(J(resolve(ROOT, "src/services/craft-stage/stage-bases-100.json")).bases)) if (stage[n]) stage[n] = { ...stage[n], ...v }; // baseStatsOf と同じ重ね
const reqs = J(resolve(ROOT, "src/services/craft-stage/stage-bases-pob.json")).reqs;
const artMap = J(resolve(ROOT, "src/components/art/base-art.json"));

const EQUIP = /^(Ring|Amulet|Belt|Helmet|Gloves|Boots|Body Armour|Shield|TowerShield|Targe|CrestShield|Buckler|Focus|Quiver|Claw|Dagger|Wand|One Hand Sword|One Hand Axe|One Hand Mace|Sceptre|Spear|Flail|Bow|Staff|Two Hand Sword|Two Hand Axe|Two Hand Mace|Warstaff|Crossbow|Talisman|TrapTool)$/;
/** stage-bases の cls (前のクライアントの ItemClasses の Id)。1.0 で盾が 3 つに分かれた (エミュの置き場の行は前から能力値で分かれている = 塔 str・タージ str_dex・紋章 str_int) */
const STAGE_CLS = { TowerShield: "Shield", Targe: "Shield", CrestShield: "Shield" };
const RUNE = /^(Runeforged|Runemastered|Runefather's) /;
const RUNE_SKIP = /^Runefather's /;
/** ルーンマスター版は前からエミュにある物の名前の付け替えだけ (新しい版は足さない、E-78 の決め) */
const runemasteredNew = (b) => /^Runemastered /.test(b.Name) && !info[oById.get(b.Id)] && !info[b.Name];
/** 文の [鍵|表示] を表示に。「減少」の幅はクライアントの文が (15-10) と逆に並ぶ (stat が負) ので小さい方を先に (poe2db 1.0・ゲームの表示と同じ) */
const strip = (t) => (t ?? "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1")
  .replace(/\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)/g, (m, a, b) => (Number(a) > Number(b) ? `(${b}-${a})` : m));
const clsOf = (b) => ncls[b.ItemClass]?.Id;
const byBase = (t) => new Map(N("English", t).map((r) => [r.BaseItemType, r]));
const armour = byBase("ArmourTypes"), weapon = byBase("WeaponTypes"), shield = byBase("ShieldTypes"), attr = byBase("AttributeRequirements");
const sg = N("English", "SkillGems"), inh = new Map(N("English", "ItemInherentSkills").map((r) => [r.BaseItemType, r]));
const oById = new Map(ob.map((b) => [b.Id, b.Name]));
const artById = new Map(art.map((b) => [b.Id, vis[b.ItemVisualIdentity]?.DDSFile]));
const artId = (file) => file?.replace(/^Art\/2DItems\//, "").replace(/\.dds$/, "").replace(/[^A-Za-z0-9]+/g, "_");
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const nz = (n) => (n ? n : undefined);
const clean = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };

/** 1.0 の数値を stage-bases の形に (build-craft-stage-bases.mjs と同じ読み) */
function statsOf(i, b) {
  const a = armour.get(i), w = weapon.get(i), s = shield.get(i);
  return clean({
    cls: STAGE_CLS[clsOf(b)] ?? clsOf(b), lvl: b.DropLevel,
    armour: a ? nz(a.Armour) : undefined, evasion: a ? nz(a.Evasion) : undefined, es: a ? nz(a.EnergyShield) : undefined,
    block: s ? nz(s.Block) : undefined,
    phys: w?.DamageMax ? [w.DamageMin, w.DamageMax] : undefined,
    aps: w?.Speed ? Math.round((1000 / w.Speed) * 100) / 100 : undefined,
    crit: w ? nz(w.CritChance / 100) : undefined,
  });
}
/** 要求 (PoB の形 = level はドロップレベル、能力値は 0 なら無し) */
function reqOf(i, b) {
  const r = attr.get(i);
  return clean({ level: b.DropLevel || undefined, str: nz(r?.ReqStr), dex: nz(r?.ReqDex), int: nz(r?.ReqInt) });
}
/** 暗黙の文と stat (文の無い表示だけの MOD = パリィなどは落とす) */
function implicitsOf(b) {
  const lines = [], st = [];
  for (const mi of b.Implicit_Mods ?? []) {
    const id = nMods[mi]?.Id, e = men[id], j = mja[id];
    if (!e?.text) continue;
    // 値が 0 だけの行はゲームも poe2db 1.0 も出さない (メダリオントラップの「Recover 0% of maximum Life on Kill」)
    if (e.stats?.length && e.stats.every((x) => !x.min && !x.max)) continue;
    lines.push({ en: strip(e.text), ja: strip(j?.text ?? e.text) });
    st.push({ stats: (e.stats ?? []).map((x) => [x.id, x.min, x.max]), tags: e.implicit_tags ?? [] });
  }
  return { lines, st };
}
const KEEP_GRANTS = new Set(["Raise Shield", "Spear Throw", "Parry"]);
const grantsOf = (i, old) => {
  const names = (inh.get(i)?.SkillsGranted ?? []).map((s) => nb[sg[s]?.BaseItemType]?.Name).filter(Boolean);
  // 盾の Raise Shield・スピアの Spear Throw・バックラーの Parry は 1.0 の表から消えて見える (表の形の読み違いの見込み、確かめていない) ので今のまま残す
  for (const g of old ?? []) if (KEEP_GRANTS.has(g.en) && !names.includes(g.en)) names.push(g.en);
  return names.map((en) => clean({ level: old?.find((g) => g.en === en)?.level, en }));
};
/** 枠の増減の暗黙 (「-1 Prefix Modifier allowed」) */
function limitsOf(lines) {
  const t = lines.map((l) => l.en).join("\n");
  const p = /([+-]\d+) Prefix Modifiers? allowed/.exec(t), s = /([+-]\d+) Suffix Modifiers? allowed/.exec(t);
  return p || s ? { prefixes: 3 + Number(p?.[1] ?? 0), suffixes: 3 + Number(s?.[1] ?? 0) } : undefined;
}

// 1.0 の装備のベース。同じ名前が複数ある (ふつう版と残酷版、1.0 で Steeltoe Boots が Studded Boots に揃った) 物は、
// 前も同じ名前だった行 (今のエミュの物と同じベース) を先に、無ければドロップレベルの高い行を 1 つ
// 前のクライアントにあってエミュが前から外していたベース (黄金の品など、置き場の行に無い) は入れない (skipped)
const pick = new Map(), skipped = [];
const clsWithRow = new Set(nb.filter((b) => rowOf.has(oById.get(b.Id))).map(clsOf)); // 置き場の行のある部位 (剣・短剣などは無い = noRow へ)
nb.forEach((b, i) => {
  if (!b.Name || !EQUIP.test(clsOf(b) ?? "") || /\[DNT|\[UNUSED/i.test(b.Name) || RUNE_SKIP.test(b.Name) || runemasteredNew(b)) return;
  // 開発用の剣 (Keyblade = TwoHandSwordDev) とスキルで呼び出す剣 (Energy Blade = StormBlade、ドロップしない・クラフトしない) は入れない
  if (/\/(TwoHandSwordDev|StormBlade(One|Two)Hand)$/.test(b.Id)) return;
  const was = oById.get(b.Id);
  if (was && was === b.Name && !rowOf.has(was) && clsWithRow.has(clsOf(b))) { skipped.push(b.Name); return; }
  const cur = pick.get(b.Name);
  const score = (x) => (oById.get(x.b.Id) === x.b.Name ? 1e6 : 0) + (x.b.DropLevel ?? 0);
  if (!cur || score({ b }) > score(cur)) pick.set(b.Name, { b, i });
});
const rows = [...pick.values()];
// 新しいベースの置き場の行: 同じ 1.0 の部位・同じ能力値の組の、前からあるベースの行で一番多い物
const sib = new Map();
for (const { b, i } of rows) {
  const was = oById.get(b.Id), row = was && rowOf.get(was);
  if (!row) continue;
  const r = attr.get(i), k = `${clsOf(b)}|${!!r?.ReqStr}${!!r?.ReqDex}${!!r?.ReqInt}`;
  const m = sib.get(k) ?? new Map(); m.set(row, (m.get(row) ?? 0) + 1); sib.set(k, m);
}
const top = (m) => [...m].sort((a, c) => c[1] - a[1])[0][0];
const sibRow = (b, i) => {
  const r = attr.get(i), m = sib.get(`${clsOf(b)}|${!!r?.ReqStr}${!!r?.ReqDex}${!!r?.ReqInt}`);
  if (m) return top(m);
  // 同じ能力値の組が無い (豪華なクロスボウ) → 同じ部位の行で一番多い物
  const all = new Map();
  for (const [k, v] of sib) if (k.startsWith(`${clsOf(b)}|`)) for (const [row, c] of v) all.set(row, (all.get(row) ?? 0) + c);
  return all.size ? top(all) : null;
};
const sibCls = (row) => Object.entries(info).find(([n]) => rowOf.get(n) === row)?.[1].cls;
/**
 * 1.0 で出た部位で、エミュに置き場の行がまだ無い物 (片手剣・両手剣・ダガー・トラップ、パッチノート 1.0 の [36][37][70][71]・poe2db 1.0 に部位の頁)。
 * 行は db-100.json の rows (scripts/build-db-100.mjs が poe2db の頁から作る) で、スイッチ client100 の時だけ出る。
 * 斧・爪・フレイルは poe2db が部位を disabled (ゲームに無い) にしているので入れない (noRow のまま)
 */
const NEW_ROWS_100 = { "One Hand Sword": "OneHand_Swords", "Two Hand Sword": "TwoHand_Swords", Dagger: "Daggers", TrapTool: "Traps" };

const out = {}, noRow = [], counts = { all: rows.length, fresh: 0, renamed: 0, ja: 0, lvl: 0, implicits: 0, grants: 0, stats: 0, req: 0, art: 0 };
for (const { b, i } of rows) {
  // 前の書き出しに同じ Id が無くても、同じ名前がエミュにあれば同じベース (黄金の品は同じ名前の行が複数ある)
  const was = oById.get(b.Id) ?? (rowOf.has(b.Name) ? b.Name : undefined);
  const oldRow = was ? rowOf.get(was) : null;
  // 杖・スタッフは 1.0 のタグ (<属性>_implicit_skill) の属性の行に (Searing Wand = 火・Druidic Staff = 物理。名前では分けない)
  const el = (b.Tags ?? []).map((t) => TAGS[t]?.Id ?? t).map((t) => /^(fire|cold|lightning|chaos|physical)_implicit_skill$/.exec(t)?.[1]).find(Boolean);
  const row0 = oldRow ?? sibRow(b, i) ?? NEW_ROWS_100[clsOf(b)] ?? null;
  const row = row0 && el && /^(Wands|Staves)$/.test(row0) && data.bases.has(`${row0}_${el}`) ? `${row0}_${el}` : row0;
  const ja = nbj[i]?.Name ?? b.Name;
  if (!row) { noRow.push({ en: b.Name, ja, cls: clsOf(b) }); continue; }
  const old = was && rowOf.get(was) ? info[was] : null;
  const fresh = !old || was !== b.Name || rowOf.get(b.Name) !== row;
  const prev = fresh ? null : old; // 名前で引いた今のエミュの行 (同じ Id・同じ名前の時だけ比べる)
  const { lines, st } = implicitsOf(b);
  const e = {};
  if (fresh) { e.row = row; e.cls = old?.cls ?? sibCls(row) ?? (Object.values(NEW_ROWS_100).includes(row) ? row : undefined); if (was && was !== b.Name) { e.was = was; counts.renamed++; } else counts.fresh++; }
  if (!prev || prev.ja !== ja) { e.ja = ja; if (prev) counts.ja++; }
  if (!prev || prev.lvl !== b.DropLevel) { e.lvl = b.DropLevel; if (prev) counts.lvl++; }
  const oldLines = (prev?.implicits ?? []).map((l) => ({ en: l.en, ja: l.ja }));
  if (!prev || !same(oldLines, lines)) {
    e.implicits = lines; e.implicitStats = st;
    const lim = limitsOf(lines); if (!same(lim, prev?.limits)) e.limits = lim ?? null;
    if (prev) counts.implicits++;
  }
  const g = grantsOf(i, old?.grants);
  if (!same((prev?.grants ?? []).map((x) => x.en), g.map((x) => x.en))) { e.grants = g; if (prev) counts.grants++; }
  const s = statsOf(i, b), os = prev ? stage[b.Name] : null;
  if (!same(os, s)) { e.stats = s; if (prev) counts.stats++; }
  const rq = reqOf(i, b), orq = prev ? reqs[b.Name] : null;
  if (!same(clean({ level: orq?.level, str: orq?.str, dex: orq?.dex, int: orq?.int }), rq)) { e.req = rq; if (prev) counts.req++; }
  const a = artId(artById.get(b.Id));
  if (a && artMap[b.Name] !== a) { e.art = a; counts.art++; }
  if (Object.keys(e).length) out[b.Name] = e;
}
/**
 * ルーンフォージ版は置き場の行・ワードを別の表 (stage-runeforged.json、E-78) で持つが、暗黙は 1.0 の BaseItemTypes に合わせる
 * (12-18 解析君の照らし #17: 0.4 の暗黙のままだった。poe2db 1.0 とクライアント 1.0 は同じ)。同じ名前の版が幾つもあって暗黙が違う物は決めずに外す
 */
const runeRows = new Map();
// 1.0 で名前の変わった版 (Runeforged Torment Jacket → Runeforged Reckoner Jacket) はクライアントの Id で今の名前に当てる (名前の付け替えはしない)
nb.forEach((b) => {
  // 名前の付け替えと新しい版は上の道 (out に入る) が出すので、ここは今の名前のまま暗黙だけ変わる版
  const n = !b.Name || !RUNE.test(b.Name) || out[b.Name] ? null : info[b.Name] ? b.Name : null;
  if (n) (runeRows.get(n) ?? runeRows.set(n, []).get(n)).push(b);
});
for (const [name, bs] of runeRows) {
  const all = bs.map(implicitsOf);
  if (all.some((x) => !same(x.lines, all[0].lines))) { counts.runeAmbiguous = (counts.runeAmbiguous ?? 0) + 1; continue; }
  const { lines, st } = all[0];
  if (same((info[name].implicits ?? []).map((l) => ({ en: l.en, ja: l.ja })), lines)) continue;
  const lim = limitsOf(lines);
  out[name] = clean({ implicits: lines, implicitStats: st, limits: same(lim, info[name].limits) ? undefined : (lim ?? null) });
  counts.runeImplicits = (counts.runeImplicits ?? 0) + 1;
}
// 1.0 に無いエミュのベース (名前で。ルーンフォージ版・ジュエル・ユニーク用の名前は別)
const names = new Set(rows.map((r) => r.b.Name));
const gone = Object.keys(info).filter((n) => rowOf.has(n) && !names.has(n) && !RUNE.test(n) && !/Jewel/.test(info[n].cls ?? "") && !/Jewel/.test(rowOf.get(n)));
counts.skipped = skipped.length; counts.gone = gone.length; counts.noRow = noRow.length; counts.changed = Object.keys(out).length;
const file = resolve(ROOT, "src/services/htc/client-100-bases.json");
writeFileSync(file, JSON.stringify({
  source: "クライアント 1.0.0.1 (BaseItemTypes 英日・ArmourTypes・WeaponTypes・ShieldTypes・AttributeRequirements・ItemInherentSkills・Mods の文・ItemVisualIdentity)。エミュのベースの表との差だけ。scripts/build-client-100-bases.mjs",
  generated: "2026-12-11", counts, gone, noRow, skipped, bases: out,
}) + "\n");
console.log(counts);
const nr = {}; for (const r of noRow) nr[r.cls] = (nr[r.cls] ?? 0) + 1; console.log("置き場の行が無い", nr);
console.log("無くなる", gone.length, gone.slice(0, 30).join(", "));
console.log("前から外していた", skipped.length, skipped.join(", "));
