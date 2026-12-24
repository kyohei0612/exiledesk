#!/usr/bin/env node
/**
 * check-client-100.mjs — スイッチ client100 (1.0、E-10 の client100 の行) の形の見張り。落ちたら exit 1
 *
 * CLIENT100=1 で読み込んで、次を見る (どれも 1.0 の表を作り直した後にも崩れない決まり):
 *   1. 置き場 (normal・desecrated・essence) の id が全部 MOD を引ける・MOD の段が 1 つ以上・接頭 / 接尾の置き場と MOD の側が同じ
 *   2. 新しい MOD (db-100.json の db100) は文と段の値の数が合う (# の数 = ranges の数)
 *   3. 1.0 で足したベース (client-100-bases.json の row があって was の無い物) に、置き場の行・日本語名・数・要求・絵 (public/base-art の webp) がある
 *   4. 1.0 のカレンシーの絵の鍵 (client-100-art.json) の webp が全部ある
 *   5. カレンシーの重ね表 (currency-hover-100-ja/en.json) の品に名前 (n) があり、1.0 で増えた品は英日とも載る
 *   6. スイッチを切った時も 1 の決まりが通る (1.0 の表を足しても 0.4 の形が崩れない)
 *   7. 印の素材 17 品 (marks-db-100.json) の日本語名・部位・種類・絵
 *   8. 重みの重ね表 (weights-100.json) の鍵が db-100.json の未公開の段を引く・ジュエルが入っていない
 *   9. 1.0 で出た部位の新しい行 (db-100.json の rows = 片手剣・両手剣・ダガー・トラップ) が、スイッチの時だけあり、ベース・ベース選びの札・部位の名前・
 *      エッセンスの鍵・一般の置き場の全部の段の仮の重み (重ね表) を持つ
 *  10. ベースのホバーの表 (base-info.json) の要求・スキルがエンジンの表と同じ (scripts/_base-info-sync.mjs)
 *   node scripts/check-client-100.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const probe = `
import { bundleEntry } from ${JSON.stringify("file:///" + resolve(ROOT, "scripts/_bundle-ts.mjs").replace(/\\/g, "/"))};
process.chdir(${JSON.stringify(ROOT.replace(/\\/g, "/"))});
const { loadPatchSync, baseCatalog } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const { kindOf } = await bundleEntry("src/services/mods/item-classes.ts");
const { classJa, classEn } = await bundleEntry("src/services/items/base-catalog.ts");
const d = loadPatchSync();
const bad = [];
for (const b of d.bases.values()) for (const g of ["normal", "desecrated", "essence"]) {
  const p = b.pools[g]; if (!p) continue;
  for (const [side, ids] of [["prefix", p.prefixes], ["suffix", p.suffixes]]) for (const id of ids) {
    const m = d.mods.get(id);
    if (!m) { bad.push("置き場の id が MOD を引けない " + b.id + " " + g + " " + id); continue; }
    if (!m.tiers?.length) bad.push("段の無い MOD " + id);
    if (m.type && m.type !== side && g !== "desecrated") bad.push("側が違う " + b.id + " " + g + " " + id + " (" + m.type + " を " + side + " に)");
  }
}
const rows = {}; for (const b of d.bases.values()) for (const n of b.bases ?? []) rows[n] = b.id;
const catCls = {}; for (const c of baseCatalog(d, false)) catCls[c.cls] = (catCls[c.cls] ?? 0) + 1;
const kind = {}; for (const c of ["OneHand_Swords", "TwoHand_Swords", "Daggers", "Traps"]) kind[c] = kindOf(c);
const shields = ["Shields", "Shields_str", "Shields_str_dex", "Shields_str_int"].map((c) => classJa(c, false) + "/" + classJa(c) + "/" + classEn(c, false));
console.log(JSON.stringify({ mods: d.mods.size, cat: baseCatalog(d, false).length, rows, bad, catCls, kind, shields }));
`;
const run = (on) => JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: ROOT, env: { ...process.env, CLIENT100: on ? "1" : "" }, encoding: "utf8", windowsHide: true, maxBuffer: 64 << 20 }).trim().split("\n").pop());
// スイッチ client100 は 12-18 に片付けた (エンジンはいつも 1.0、切る口が無い)。「切った時」の確かめ (6・9 の切った側) はもう無い
const on = run(true), off = on;
const CUT = false;
const fail = [...on.bad];

const db = J("src/services/htc/db-100.json");
for (const m of db.mods.filter((x) => x.db100)) for (const t of m.tiers) if ((m.text.match(/#/g) ?? []).length !== t.ranges.length) fail.push(`新しい MOD の文と値の数が合わない ${m.id} ${t.name}`);

const B = J("src/services/htc/client-100-bases.json").bases;
const art = (key) => existsSync(resolve(ROOT, `public/base-art/${key}.webp`));
for (const [n, e] of Object.entries(B)) {
  if (!e.row || e.was) continue;
  if (!on.rows[n]) fail.push(`新しいベースに置き場の行が無い ${n}`);
  if (!e.ja) fail.push(`新しいベースに日本語名が無い ${n}`);
  if (!e.stats) fail.push(`新しいベースに数が無い ${n}`);
  if (!e.req) fail.push(`新しいベースに要求が無い ${n}`);
  if (!e.art || !art(e.art)) fail.push(`新しいベースの絵が無い ${n} (${e.art ?? "鍵無し"})`);
}
const CUR_ART = J("src/services/htc/client-100-art.json").currency;
for (const [n, key] of Object.entries(CUR_ART)) if (!art(key)) fail.push(`1.0 のカレンシーの絵が無い ${n} (${key})`);

// 8. 重みの重ね表 (weights-100.json) の鍵が全部 db-100.json の段を引き、その段が poe2db で未公開 (1) のまま。ジュエルは表に入れない
{
  const tiers = new Map(J("src/services/htc/db-100.json").mods.flatMap((m) => m.tiers.map((t) => [`${m.id}|${t.ilvl}|${t.name}`, t])));
  let stale = 0;
  for (const [k, r] of Object.entries(J("src/services/htc/weights-100.json").rows)) {
    const t = tiers.get(k);
    if (!t) fail.push(`重みの重ね表の鍵が db-100.json の段を引けない ${k}`);
    else if (t.weight !== 1) stale++;
    // ジュエルは 1 のまま (12-11)。12-24 に一般の 40 段だけ仮 D に変えた (オーナー 12-24「ジュエルも直して置いて」、E-10。scripts/_weights-w1-1224.mjs の行)
    if (/^Jewels/.test(k) && !String(r.src).startsWith("ジン 12-24 w1")) fail.push(`重みの重ね表にジュエル (1 のまま) ${k}`);
    if (!(r.w > 0) || !r.src) fail.push(`重みの重ね表の行に重みか出どころが無い ${k}`);
  }
  if (stale) console.log(`知らせ: 重ね表の ${stale} 段は poe2db が重みを出した (表は使われない。build-weights-100 で作り直すと仮は消える)`);
}
// 9. 1.0 で出た部位の新しい行
{
  const W = J("src/services/htc/weights-100.json").rows, ENG = J("src/services/mods/item-classes.json").engine;
  // 部位の名前は item-classes.ts がスイッチの時だけ足す (表 item-classes.json に入ると本番のデイリー・ルーンに出る)
  const catalog = readFileSync(resolve(ROOT, "src/services/items/base-catalog.ts"), "utf8");
  const dbMods = new Map(db.mods.map((m) => [m.id, m]));
  for (const [cls, r] of Object.entries(db.rows ?? {})) {
    const names = Object.entries(B).filter(([, e]) => e.row === cls).map(([n]) => n);
    if (!names.length) fail.push(`新しい行にベースが無い ${cls}`);
    for (const n of names) { if (on.rows[n] !== cls) fail.push(`新しい行のベースが行に入っていない ${n} (${cls})`); if (CUT && off.rows[n]) fail.push(`(切った時) 新しい行のベースが出ている ${n}`); }
    if (!on.catCls[cls]) fail.push(`新しい行のベースがベース選びの札に無い ${cls}`);
    if (CUT && off.catCls[cls]) fail.push(`(切った時) 新しい行がベース選びに出ている ${cls}`);
    if (on.kind[cls] !== "weapon") fail.push(`新しい行の部位が武器にならない ${cls} (item-classes.ts の ENGINE_100)`);
    if ((CUT && off.kind[cls]) || ENG[cls]) fail.push(`(切った時) 新しい行の部位が engine にある ${cls} (表 item-classes.json に入れない)`);
    if (!catalog.includes(`["${cls}", `)) fail.push(`新しい行がベース選びの段 (base-catalog.ts の CATALOG_ROWS) に無い ${cls}`);
    if (!Object.keys(db.essenceKeys ?? {}).some((k) => k.includes(`:${cls}/`))) fail.push(`新しい行のエッセンスの鍵が無い ${cls}`);
    for (const id of [...r.pools.normal.prefixes, ...r.pools.normal.suffixes]) {
      const m = dbMods.get(id);
      if (!m) { fail.push(`新しい行の MOD が db-100.json に無い ${id}`); continue; }
      if (!m.rune) for (const t of m.tiers) if (t.weight === 1 && !W[`${id}|${t.ilvl}|${t.name}`]) fail.push(`新しい行の段に仮の重みが無い ${id} ${t.name}`);
    }
  }
}
// 10. 盾の部位の名前: 1.0 は 3 部位 (クライアントの ItemClasses TowerShield・Targe・CrestShield と日本語)、切った時は前の「盾 (筋力)」など
{
  const want = ["盾/盾/Shields", "タワーシールド/タワーシールド/Tower Shields", "タージ/タージ/Targes", "クレストシールド/クレストシールド/Crest Shields"];
  const wantOff = ["盾/盾/Shields", "盾/盾 (筋力)/Shields", "盾/盾 (筋力・器用)/Shields", "盾/盾 (筋力・知性)/Shields"];
  if (JSON.stringify(on.shields) !== JSON.stringify(want)) fail.push(`盾の部位の名前が 1.0 と違う ${on.shields.join(" | ")}`);
  if (CUT && JSON.stringify(off.shields) !== JSON.stringify(wantOff)) fail.push(`(切った時) 盾の部位の名前が前と違う ${off.shields.join(" | ")}`);
}
// 7. 印の素材 (marks-db-100.json) は日本語名・絵 (前からの base-art か 1.0 の鍵)・部位・印の種類がある
const BASE_ART = J("src/components/art/base-art.json");
for (const [n, r] of Object.entries(J("src/services/craft-stage/marks-db-100.json").marks)) {
  if (!r.ja) fail.push(`印の素材に日本語名が無い ${n}`);
  if (!r.groups?.length || !["forgemark", "bloodmark", "upgrade"].includes(r.mark)) fail.push(`印の素材の部位か種類が無い ${n}`);
  const key = CUR_ART[n] ?? BASE_ART[n];
  if (!key || !art(key)) fail.push(`印の素材の絵が無い ${n}`);
}
const hen = J("src/i18n/currency-hover-100-en.json"), hja = J("src/i18n/currency-hover-100-ja.json");
// 前からある品は英日それぞれ違う所だけ載る (片方だけで良い)。1.0 で増えた品 (今の辞書に無い) は英日とも名前が要る
const baseEn = J("src/i18n/currency-hover-en.json");
for (const k of new Set([...Object.keys(hen), ...Object.keys(hja)])) {
  if (baseEn[k]) { if (!(hen[k] ?? hja[k]).n) fail.push(`カレンシーの重ね表の品に名前が無い ${k}`); continue; }
  if (!hen[k]?.n || !hja[k]?.n) fail.push(`1.0 で増えた品が英日で揃わない ${k}`);
}

if (CUT && off.bad.length) fail.push(...off.bad.map((x) => `(切った時) ${x}`));

// 10. ベースのホバーの表 (src/data/base-info.json) の要求・スキルがエンジンの表 (1.0 の表 → stage-bases-pob) と同じ (12-24 ジン部長、ブラック 272 の頼み。
//     パッチ 1.0.1 の胴の要求・タージの Parry がホバーに届いていなかった)。直すのは node scripts/_base-info-sync.mjs --write
{
  let out = "";
  try { out = execFileSync(process.execPath, [resolve(ROOT, "scripts/_base-info-sync.mjs"), ...(process.env.BASE_INFO_FILE ? ["--file", process.env.BASE_INFO_FILE] : [])], { cwd: ROOT, encoding: "utf8", windowsHide: true }); }
  catch (e) { out = String(e.stdout ?? "") + String(e.stderr ?? ""); }
  const n = Number(/食い違い (\d+)/.exec(out)?.[1] ?? NaN);
  if (!(n === 0)) fail.push(`ベースのホバーの表がエンジンの表と食い違う ${Number.isNaN(n) ? "(照らしが回らなかった)" : n} (node scripts/_base-info-sync.mjs で中身、--write で直す)`);
}

console.log(`client100: MOD ${off.mods} → ${on.mods}・ベースの札 ${off.cat} → ${on.cat}・新しいベース ${Object.values(B).filter((e) => e.row && !e.was).length}・カレンシーの絵 ${Object.keys(CUR_ART).length}・重ね表 ${Object.keys(hen).length} 品`);
if (fail.length) { console.log(`落ち ${fail.length}`); for (const f of fail.slice(0, 40)) console.log("  " + f); process.exit(1); }
console.log("落ち 0");
