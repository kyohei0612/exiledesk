#!/usr/bin/env node
/**
 * build-essence-families-from-client.mjs — エッセンス・パーフェクトエッセンス・合金の MOD の系統 (ModFamily) をクライアントに合わせる (E-11a、2026-12-05)
 *
 * 背景 (オーナー 12-05「修正して。エッセンスのファミリーも同じように洗ってくれ」):
 *   迅速の合金 (Swift Alloy) の指輪の攻撃速度 (AlloyAttackSpeedRing1) と手袋の詠唱速度 (AlloyCastSpeedGloves1) は、
 *   クライアントの Mods で系統を 2 つ (IncreasedCastSpeed + IncreasedAttackSpeed) 持つ。vendor の取り込み (poe2db の部位ごとのページ) は
 *   1 つ目の系統しか持たず、手袋で普通の攻撃速度と同居できてしまっていた (ゲームでは同居しない)。
 *
 * ここでは**クライアントの系統をそのまま**読む: エッセンスの置き場 (essence / perfect_essence) の MOD ごとに、
 *   1. 段の codes (クライアントの MOD の id) があればその行の Families。codes が複数で系統が割れる時は、id が Alloy / Essence で
 *      始まる行 (エッセンスそのものの MOD。ほかは系統で結んだ普通の MOD) だけを見る。それでも割れれば書かない (残りに出す)
 *   2. codes が無ければ EssenceMods (エッセンス × 部位 → MOD) を、段の名前 (= エッセンスの名前) と部位で結び、stats が同じ行の Families
 *   で系統を出し、こちらの family / families より**多い**物 (こちらの系統を全部含む) だけを書く。違う物・結べない物は書かず残りに出す。
 *   手で表を書かない。
 *
 * 入力: data-cache/client-export-mods (Mods・ModFamily・Stats)、data-cache/client-export (Mods・EssenceMods・Essences・
 *       EssenceTargetItemCategories・ItemClasses・BaseItemTypes)、vendor の mods.json と直しの表 (poe2db-pool-fixes*.json)
 * 出力: src/services/htc/essence-families.json (`essence-families.ts` が patch の読み込みで MOD に families を載せる)
 *
 * Usage: node scripts/build-essence-families-from-client.mjs [--cache <data-cache のある所>] [--check]
 *   --check: 書かずに、今の表と違えば 1 で終わる
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "src/services/htc/essence-families.json");
const args = process.argv.slice(2);
const ci = args.indexOf("--cache");
const CACHE = ci >= 0 ? resolve(args[ci + 1]) : resolve(ROOT, "data-cache");
const CHECK = args.includes("--check");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));

const MD = resolve(CACHE, "client-export-mods/tables/English");
const ED = resolve(CACHE, "client-export/tables/English");
if (!existsSync(MD) || !existsSync(ED)) {
  console.error(`クライアントの書き出しが無い: ${MD} / ${ED} (--cache で本体の data-cache を指す)`);
  process.exit(2);
}
const Mfull = J(resolve(MD, "Mods.json"));
const FAM = J(resolve(MD, "ModFamily.json"));
const STATS = J(resolve(MD, "Stats.json"));
const Mlite = J(resolve(ED, "Mods.json")); // EssenceMods の Mod の番号はこの表の _index
const BIT = J(resolve(ED, "BaseItemTypes.json"));
const ESS = J(resolve(ED, "Essences.json"));
const TC = J(resolve(ED, "EssenceTargetItemCategories.json"));
const IC = J(resolve(ED, "ItemClasses.json"));
const EM = J(resolve(ED, "EssenceMods.json"));

const fullById = new Map(Mfull.map((r) => [r.Id, r]));
const statIdsOf = (r) => [r.Stat1, r.Stat2, r.Stat3, r.Stat4].filter((s) => s != null).map((s) => STATS[s]?.Id);
const famsOfRow = (r) => r.Families.map((i) => FAM[i].Id);

// 部位 (id の頭) → クライアントの ItemClass の番号。属性違い (_dex・_cold など) は外して名前で引く
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, "");
const ALIAS = { quarterstaves: "warstaves" };
function classesOf(prefix) {
  const k = norm(prefix.split("_").filter((p) => !/^(dex|int|str|chaos|cold|fire|lightning|physical|ring)$/.test(p)).join("_"));
  return IC.map((c, i) => [i, norm(c.Name)]).filter(([, n]) => n === k || n === ALIAS[k]).map(([i]) => i);
}
const essRows = EM.map((r) => ({
  ess: BIT[ESS[r.Essence]?.BaseItemType]?.Name,
  classes: TC[r.TargetItemCategory]?.ItemClasses ?? [],
  mods: [r.Mod, ...(r.OutcomeMods ?? [])].filter((m) => m != null).map((i) => fullById.get(Mlite[i]?.Id)).filter(Boolean),
}));

// MOD の集まり: vendor → 自動の直し → 手の直し (後の物が同じ id を上書きする。patch.ts の当てる順と同じ)
const all = new Map();
for (const m of Object.values(J(resolve(ROOT, "src/vendor/poe2htc/data/mods.json")).mods)) all.set(m.id, m);
for (const f of ["src/services/htc/poe2db-pool-fixes.json", "src/services/htc/poe2db-pool-fixes-hand.json"]) {
  for (const m of J(resolve(ROOT, f)).mods ?? []) all.set(m.id, m);
}
const modStats = J(resolve(ROOT, "src/services/htc/mod-stats.json"));

const families = {};
const rest = [];
let seen = 0, same = 0;
for (const m of [...all.values()].sort((a, b) => a.id.localeCompare(b.id))) {
  if (m.source !== "essence" && m.source !== "perfect_essence") continue;
  seen++;
  const ours = m.families ?? (m.family ? [m.family] : []);
  const codes = [...new Set(m.tiers.flatMap((t) => t.codes ?? []))];
  let rows = codes.map((c) => fullById.get(c)).filter(Boolean);
  let how = "codes";
  if (rows.length) {
    const sets = new Set(rows.map((r) => famsOfRow(r).sort().join("+")));
    if (sets.size > 1) rows = rows.filter((r) => /^(Alloy|Essence)/.test(r.Id));
  } else {
    how = "EssenceMods";
    const names = new Set(m.tiers.map((t) => t.name));
    const cls = classesOf(m.id.split("/")[0]);
    const cands = essRows.filter((r) => names.has(r.ess) && r.classes.some((c) => cls.includes(c))).flatMap((r) => r.mods);
    const ourStats = (modStats[m.id]?.stats ?? []).flat();
    rows = cands.filter((r) => { const s = statIdsOf(r); return ourStats.length > 0 && s.length === ourStats.length && s.every((x) => ourStats.includes(x)); });
    if (!rows.length) rows = cands.filter((r) => famsOfRow(r).some((f) => ours.includes(f)));
    if (!rows.length && ours.length) {
      // EssenceMods に載らない特別なエッセンス (アビス・デリリウム・ヒステリー・狂気): こちらの系統を持ち、stats が同じ
      // (stats が無ければ id に Essence を含む) クライアントの行。全部の系統が揃う時だけ使う (下の sets.length === 1)
      how = "系統と stats";
      const withFam = Mfull.filter((r) => r.Families.some((i) => FAM[i].Id === ours[0]));
      rows = withFam.filter((r) => {
        if (!ourStats.length) return /Essence/.test(r.Id);
        const s = statIdsOf(r);
        return s.length === ourStats.length && s.every((x) => ourStats.includes(x));
      });
      // stats も Essence の名前も無い時は、その系統を持つ品の MOD (Domain 1・プレ / サフィ) 全部
      if (!rows.length) rows = withFam.filter((r) => r.Domain === 1 && (r.GenerationType === 1 || r.GenerationType === 2));
    }
  }
  const sets = [...new Set(rows.map((r) => famsOfRow(r).sort().join("+")))];
  if (sets.length !== 1) { rest.push(`${m.id}\t${how}\t${sets.length ? "系統が割れる " + sets.join(" / ") : "クライアントの行と結べない"}`); continue; }
  const game = sets[0].split("+");
  if (game.length === ours.length && game.every((g) => ours.includes(g))) { same++; continue; }
  if (game.length > ours.length && ours.every((o) => game.includes(o))) {
    // 並びはこちらの 1 つ目 (family) を先に、残りはクライアントの並び
    const order = rows[0] ? famsOfRow(rows[0]) : game;
    families[m.id] = [...ours, ...order.filter((g) => !ours.includes(g))];
  } else rest.push(`${m.id}\t${how}\t系統が違う ours=${ours.join("+")} game=${game.join("+")}`);
}

const out = {
  note: "エッセンス・パーフェクトエッセンス・合金の MOD の系統をクライアントの Mods の Families に合わせる (E-11a)。scripts/build-essence-families-from-client.mjs が作る、手で書かない",
  families,
};
const text = JSON.stringify(out, null, 2) + "\n";
console.log(`エッセンスの置き場の MOD ${seen} 件: 合う ${same}・足す ${Object.keys(families).length}・残り ${rest.length}`);
for (const [id, f] of Object.entries(families)) console.log(`  足す ${id} → ${f.join(" + ")}`);
for (const r of rest) console.log(`  残り ${r}`);
if (CHECK) {
  const now = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (now !== text) { console.error("essence-families.json が今のクライアントと違う (--check なしで作り直す)"); process.exit(1); }
} else writeFileSync(OUT, text);
