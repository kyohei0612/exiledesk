#!/usr/bin/env node
/**
 * build-runeforged.mjs — ベース → ルーンフォージ版 (Runeforged ○○) の一覧とワードの値 (E-78、2026-11-08 深夜。12-18 に 1.0 の読み方へ)
 *
 * 正は poe2db (E-01、オーナー 11-08「dbで」・12-18「db 通りでええ」)。1.0 の poe2db は版を属性ごとの部位の頁 (Body_Armours_dex など) に載せ、
 * 0.4 の頃の部位の頁 (Body_Armours) には載せない。頁の品の印 (hover の id) もレシピの頁と合わない物があるので、こう読む (12-18 ジン部長):
 *   - 元のベースと版の組: クライアント 1.0 の BaseItemTypes の Id (<元の Id>Verisium = 版。名前の入れ替わった版もこれで結ぶ)
 *   - 値 (アーマー・回避力・エナジーシールド・ワード): クライアント 1.0 の ArmourTypes (poe2db 1.0 の頁の値と同じ。盾の頁は poe2db が 404)
 *   - レシピの有無: poe2db 1.0 の https://poe2db.tw/us/Runeforging の「版の名前 ← Cost: 元の名前」。ユニークからだけの版・レシピの無い版は入れない (オーナー 11-09「B」)
 *   - ワードの無い版は入れない。同じ元から値の違う版が作れる物 (グラスピングメイル・生贄の正装は 4 つずつ) と、1.0 で名前の揃ったベースの前の名前の行は
 *     クライアントの Id の形 (<元>Verisium) で結べないので、前の表の行を残す
 *
 *   in : <DM>/bases100/tables/English/BaseItemTypes.json・ArmourTypes.json、data-cache/poe2db-runeforged-<日付>/Runeforging.html (--cache。無ければ取る)
 *   out: src/services/craft-stage/stage-runeforged.json  { generated, source, bases: { "<元のベースの英語名>": [{ name, ward, armour?, evasion?, es? }] } }
 *   node scripts/build-runeforged.mjs [--cache data-cache/poe2db-runeforged-2026-12-18]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DAY = new Date().toISOString().slice(0, 10);
const CACHE = resolve(ROOT, argOf("cache", `data-cache/poe2db-runeforged-${DAY}`));
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const OUT = resolve(ROOT, "src/services/craft-stage/stage-runeforged.json");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));

mkdirSync(CACHE, { recursive: true });
const RF = join(CACHE, "Runeforging.html");
if (!existsSync(RF)) {
  const res = await fetch("https://poe2db.tw/us/Runeforging", { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Runeforging: ${res.status}`);
  writeFileSync(RF, await res.text());
}
/** 版の名前 → 元の名前 (ユニークからの物は "!unique") */
const recipe = new Map();
for (const m of readFileSync(RF, "utf8").matchAll(/href="Runeforged_[^"]*">(Runeforged [^<]*)<\/a><\/div><div>Cost: (<(?:span|a) class="UniqueItems|<a class="whiteitem[^"]*"[^>]*>([^<]*)<\/a>)/g)) {
  const s = recipe.get(m[1]) ?? new Set();
  s.add(m[3] && !/^Rune(forged|mastered) /.test(m[3]) ? m[3] : "!unique");
  recipe.set(m[1], s);
}
if (recipe.size < 100) { console.log(`回らなかった: Runeforging の頁からレシピが読めない (${recipe.size})。頁の形が変わった`); process.exit(1); }

const B = J(`${DM}/bases100/tables/English/BaseItemTypes.json`);
const arm = new Map(J(`${DM}/bases100/tables/English/ArmourTypes.json`).map((a) => [a.BaseItemType, a]));
const byId = new Map(B.map((b, i) => [b.Id, i]));
const bases = {}, noRecipe = [], uniqueOnly = [];
B.forEach((v, i) => {
  if (!/Verisium$/.test(v.Id) || !/^Runeforged /.test(v.Name ?? "")) return;
  const oi = byId.get(v.Id.replace(/Verisium$/, ""));
  if (oi == null) return;
  const orig = B[oi].Name, r = recipe.get(v.Name);
  if (!r?.has(orig)) { (r?.has("!unique") ? uniqueOnly : noRecipe).push(`${v.Name} ← ${orig}`); return; }
  const a = arm.get(i);
  if (!a?.Ward) return;
  const o = { name: v.Name };
  if (a.Armour) o.armour = a.Armour;
  if (a.Evasion) o.evasion = a.Evasion;
  if (a.EnergyShield) o.es = a.EnergyShield;
  o.ward = a.Ward;
  const l = (bases[orig] ??= []);
  if (!l.some((x) => JSON.stringify(x) === JSON.stringify(o))) l.push(o);
});
// 前の表の行で、上で結べなかった物 (同じ元から作る幾つもの版・1.0 で名前の揃ったベースの前の名前) は残す
const prev = existsSync(OUT) ? J(OUT).bases ?? {} : {};
let kept = 0;
const made = new Set(Object.entries(bases).flatMap(([b, l]) => l.map((x) => `${b}|${x.name}`)));
for (const [b, l] of Object.entries(prev)) for (const o of l) if (!made.has(`${b}|${o.name}`)) { (bases[b] ??= []).push(o); kept++; }
const names = Object.keys(bases).sort();
writeFileSync(OUT, [
  "{",
  `"generated": ${JSON.stringify(DAY)},`,
  `"source": "元と版はクライアント 1.0 の BaseItemTypes の Id (<元>Verisium)、値は ArmourTypes、レシピの有無は https://poe2db.tw/us/Runeforging の Cost (E-01・E-78)。結べない前の行は残す",`,
  `"bases": {`,
  names.map((n, i) => `${JSON.stringify(n)}: ${JSON.stringify(bases[n])}${i < names.length - 1 ? "," : ""}`).join("\n"),
  "}}",
  "",
].join("\n"));
console.log(`入れない (ユニークからだけ) ${uniqueOnly.length}: ${uniqueOnly.join(", ")}`);
console.log(`入れない (poe2db にレシピが無い) ${noRecipe.length}: ${noRecipe.join(", ")}`);
console.log(`ベース ${names.length} / 版 ${names.reduce((a, n) => a + bases[n].length, 0)} (前の表から残した ${kept})`);
