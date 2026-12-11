/**
 * build-client-100.mjs — クライアント 1.0 の MOD の値・段のレベルの差を、エミュの MOD の段に当てる表を作る (E-10 の 1.0 の行、スイッチ client100)
 *
 * 読む物: 9 月の書き出し (data-cache/client-export-mods・client-export の BaseItemTypes) と、1.0 の書き出し (引数のフォルダー、
 * ふつうは ExileDesk の外の datamine-2026-12-11。tables/English の Mods・Tags・Stats と bases100/tables/English の BaseItemTypes)。
 * エミュのデータはアプリと同じ applyExtras を通した物 (本番の形 = client100 は切れたまま)。重みは読まない・書かない (重みは poe2db 待ち)。
 *
 * 当て方 (品ごとの if は書かない):
 *  - 一般 MOD (装備): 部位の行ごとに部位のタグ (下の CLASS_TAGS) で spawn を評価し、段の名前・プレ / サフィ・stat の組が同じで
 *    その部位に付く 1.0 の行を探す。レベルと値が今の段と同じなら変わらない。違えば値・レベルを直す行。
 *    見つからない段 (= 1.0 で付かない・別の stat の MOD に作り替え) は直さず「作り替え」として数えるだけ (新しい MOD の重みと文が要るので poe2db 待ち)。
 *    試し: 同じ判定を 9 月の書き出しで回すと、差は 1.0 で前に直した 1 段 (of Unmaking) だけ (12-11)。
 *  - ジュエル (Domain 11): 段の名前・前の値 (時を失ったジュエルは JewelRadius の行) が合う段を 1.0 の値に。文に範囲が書き込まれた物 (ジュエルの MOD) は文も直す。
 *  - 冒涜 (Domain 28): 段の名前・レベル 65・前の値・部位 (Id の Focus / 1HMace / 2HMace ほか) が合う段だけ。
 * 出力: src/services/htc/client-100.json (client-100.ts が読み込みで重ねる)。数は標準出力と表の counts に。
 *
 *   node scripts/build-client-100.mjs [1.0 の書き出しのフォルダー]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { bundleEntry } from "./_bundle-ts.mjs";

const DM = (process.argv[2] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11").replace(/\\/g, "/").replace(/\/$/, "") + "/";
const OUT = "src/services/htc/client-100.json";
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const { loadPatchSync } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
const data = loadPatchSync();

const NEW = { mods: J(DM + "tables/English/Mods.json"), tags: J(DM + "tables/English/Tags.json"), stats: J(DM + "tables/English/Stats.json"), bases: J(DM + "bases100/tables/English/BaseItemTypes.json") };
const OLD = { mods: J("data-cache/client-export-mods/tables/English/Mods.json"), tags: J("data-cache/client-export-mods/tables/English/Tags.json"), stats: J("data-cache/client-export-mods/tables/English/Stats.json") };
const statsOf = (r, S) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (r["Stat" + i] != null ? [S[r["Stat" + i]]?.Id, r["Stat" + i + "Value"]] : null)).filter(Boolean);
/** 1.0 で綴りだけ直った段の名前 (1.0 → 前)。表の names (前 → 1.0) で client-100.ts が段の名前も 1.0 の物にする (オーナー 12-11「全部DBに合わせるでいいかも」) */
const RENAME = { Smouldering: "Smoldering", Galvanising: "Galvanizing", Imaginative: "Imagninative", "of Resonating": "Resonating" };
const canon = (n) => RENAME[n] ?? n;
const negRev = (rs) => rs.map(([a, b]) => [-b, -a]);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- 一般 MOD (装備) ----
const ARM = (main, cid) => [main, "armour", cid.split("_").filter((x) => ["str", "dex", "int"].includes(x)).join("_") + "_armour"];
const W1 = ["weapon", "one_hand_weapon", "onehand"], W2 = ["weapon", "two_hand_weapon", "twohand"];
/** 部位の行 → 部位のタグ (クライアントのベースの Tags は継ぎ足しの分だけなので、部位の分はここで持つ) */
const CLASS_TAGS = {
  Amulets: ["amulet"], Belts: ["belt"], Rings: ["ring"], Foci: ["focus", "armour"], Quivers: ["quiver"], Sceptres: ["sceptre", "scepter"],
  Bows: ["bow", "ranged", ...W2], Crossbows: ["crossbow", "ranged", ...W2], OneHand_Maces: ["mace", ...W1], TwoHand_Maces: ["mace", ...W2],
  Quarterstaves: ["warstaff", ...W2], Spears: ["spear", ...W1], Staves: ["staff", ...W2], Wands: ["wand", ...W1, "ranged"], Talismans: ["talisman", ...W2],
  Bucklers: ["shield", "armour", "dex_shield", "buckler"],
};
const classTags = (cid, cat) => {
  if (cat === "Shields") return ["shield", "armour", cid.replace("Shields_", "") + "_shield"];
  if (CLASS_TAGS[cat]) return [...CLASS_TAGS[cat], ...(cid === "Crossbows_cannon" ? ["cannon"] : [])];
  const main = { Body_Armours: "body_armour", Boots: "boots", Gloves: "gloves", Helmets: "helmet" }[cat];
  if (main) return [...ARM(main, cid), ...(cid.includes("_ring_") ? ["ring", "genesis_tree_caster", "genesis_tree_minion"] : [])];
  return null;
};
const byKey = new Map();
for (const r of NEW.mods) {
  if (r.Domain !== 1 || (r.GenerationType !== 1 && r.GenerationType !== 2)) continue;
  const st = statsOf(r, NEW.stats);
  const k = `${r.GenerationType}|${canon(r.Name)}|${st.map((s) => s[0]).sort().join("+")}`;
  if (!byKey.has(k)) byKey.set(k, []);
  byKey.get(k).push({ r, st });
}
const baseTags = new Map();
for (const b of NEW.bases) if (b.Name && !baseTags.has(b.Name)) baseTags.set(b.Name, b.Tags.map((t) => NEW.tags[t]?.Id));
const weightFor = (r, tags) => {
  for (let i = 0; i < r.SpawnWeight_Tags.length; i++) if (tags.has(NEW.tags[r.SpawnWeight_Tags[i]]?.Id)) return r.SpawnWeight_Values[i];
  return 0;
};
// ---- 文の言い回し (オーナー 12-11「説明すべて同じにして」): 当たった 1.0 の行の文 (mods100 = build-mods-from-client.mjs を MODS_EXPORT_DIR で回した物) を
// エミュの形 (値は #、印なし) にして、今の文と言い回しが違う MOD だけ texts に。値の入る所は段の値の「(a-b)」か 1 つの数だけを # にする (秒数などの決まった数はそのまま)
const MEN = J(DM + "mods100/mods.en.json"), MJA = J(DM + "mods100/mods.ja.json");
const strip = (x) => (x ?? "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1");
const template = (text, ranges) => {
  let out = strip(text);
  for (const [a, b] of ranges) {
    const tok = a === b ? String(Math.abs(a)) : `(${Math.min(Math.abs(a), Math.abs(b))}-${Math.max(Math.abs(a), Math.abs(b))})`;
    const alt = a === b ? null : `(${a}-${b})`;
    if (alt && out.includes(alt)) out = out.replace(alt, "#");
    else if (out.includes(tok)) out = out.replace(tok, "#");
    else return null; // 値の所が見つからない (文の作りが違う) → 当てない
  }
  return out;
};
const texts = {}; // modId → { en?, ja? }
const textSeen = new Set();
function wording(id, m, t, c) {
  if (textSeen.has(id)) return;
  textSeen.add(id);
  const v = t.stats.map((s) => c.st.find((x) => x[0] === s)[1]);
  const en = MEN[c.r.Id]?.text ? template(MEN[c.r.Id].text, v) : null, ja = MJA[c.r.Id]?.text ? template(MJA[c.r.Id].text, v) : null;
  const e = {};
  // 数の書き方 (エミュは段で変わらない数を文に書く) と increased / reduced (エミュが符号を返した段) だけの違いは言い回しの違いにしない
  const norm = (x) => x.replace(/\(-?[\d.]+--?[\d.]+\)|-?[\d.]+|#/g, "#").replace(/\b(increased|reduced)\b/g, "inc").replace(/\b(more|less)\b/g, "more");
  if (en && m.text && norm(en) !== norm(m.text)) { e.en = en; if (ja && ja !== en) e.ja = ja; } // 日本語の無い文 (クライアントが英語のまま) は ja を入れない = 紙に並べる
  if (e.en || e.ja) texts[id] = e;
}
const tiers = []; // { mod, name, ilvl, from, to, toIlvl?, cid }
const counts = { value: 0, level: 0, rebuilt: 0, jewel: 0, jewelText: 0, desecrated: 0 };
const rebuilt = new Map(); // MOD の系統 → 部位 (作り替えで当てなかった物、紙用)
for (const [cid, b] of data.bases) {
  const ct = classTags(cid, b.category);
  const name = (b.bases ?? []).find((n) => baseTags.has(n));
  if (!ct || !name) continue;
  const tags = new Set([...baseTags.get(name), ...ct, "default"]);
  for (const id of [...(b.pools.normal?.prefixes ?? []), ...(b.pools.normal?.suffixes ?? [])]) {
    const m = data.mods.get(id);
    if (!m || m.source !== "normal") continue;
    m.tiers.forEach((t) => {
      if (!t.stats?.length) return;
      const k = `${m.type === "prefix" ? 1 : 2}|${canon(t.name)}|${[...t.stats].sort().join("+")}`;
      const cands = (byKey.get(k) ?? []).filter((c) => weightFor(c.r, tags) > 0);
      const vals = (c) => t.stats.map((s) => c.st.find((x) => x[0] === s)[1]);
      const same = (c) => c.r.Level === t.ilvl && (eq(vals(c), t.ranges) || eq(negRev(vals(c)), t.ranges));
      if (cands.length) wording(id, m, t, cands.find(same) ?? cands.find((x) => x.r.Level === t.ilvl) ?? cands[0]);
      if (cands.some(same)) return;
      if (!cands.length) {
        counts.rebuilt++;
        const fam = id.slice(id.indexOf("/") + 1);
        if (!rebuilt.has(fam)) rebuilt.set(fam, new Set());
        rebuilt.get(fam).add(cid);
        return;
      }
      const c = cands.find((x) => x.r.Level === t.ilvl) ?? cands[0];
      const v = vals(c);
      const to = t.ranges.some((x) => x[0] < 0) !== v.some((x) => x[0] < 0) ? negRev(v) : v; // エミュが符号を返した段 (faster ほか)
      if (c.r.Level !== t.ilvl) counts.level++;
      if (!eq(to, t.ranges)) counts.value++;
      tiers.push({ mod: id, name: t.name, ilvl: t.ilvl, from: t.ranges, to, ...(c.r.Level !== t.ilvl ? { toIlvl: c.r.Level } : {}), cid: c.r.Id });
    });
  }
}

// ---- ジュエル (Domain 11) と冒涜 (Domain 28): 前の行 (Id が同じ) と 1.0 の行で値が違う物を、名前と前の値で当てる ----
const oldById = new Map(OLD.mods.map((r) => [r.Id, r]));
const changed = (dom) => NEW.mods.filter((r) => r.Domain === dom && (r.GenerationType === 1 || r.GenerationType === 2)).flatMap((r) => {
  const o = oldById.get(r.Id);
  if (!o) return [];
  const a = statsOf(r, NEW.stats), b = statsOf(o, OLD.stats);
  // stat の組が同じで値だけ違う物 (stat が替わった物は文が要るので入れない)
  if (eq(a, b) || !eq(a.map((s) => s[0]), b.map((s) => s[0]))) return [];
  return [{ r, o, from: b.map((s) => s[1]), to: a.map((s) => s[1]) }];
});
const RANGE_TEXT = (rs) => rs.map(([a, b]) => (a === b ? `${a}` : `(${a}-${b})`));
for (const { r, o, from, to } of changed(11)) {
  const radius = /^JewelRadius/.test(r.Id);
  for (const [id, m] of data.mods) {
    if (!id.startsWith("Jewels_") || id.startsWith("Jewels_radius_") !== radius) continue;
    m.tiers.forEach((t) => {
      if (canon(t.name) !== canon(o.Name)) return;
      const flip = !eq(t.ranges, from) && eq(t.ranges, negRev(from));
      if (!eq(t.ranges, from) && !flip) return;
      const nt = flip ? negRev(to) : to;
      const text = m.tiers.length === 1 && !!m.text?.includes(RANGE_TEXT(t.ranges)[0]); // 段が 1 つで文に範囲が書き込まれたジュエル
      tiers.push({ mod: id, name: t.name, ilvl: t.ilvl, from: t.ranges, to: nt, cid: r.Id, ...(text ? { text: true } : {}) });
      counts.jewel++;
      if (text) counts.jewelText++;
    });
  }
}
/** 冒涜の行の部位 (Id の頭の AbyssMod の次) → エミュの部位の category */
const DES_CLASS = { Focus: "Foci", "1HMace": "OneHand_Maces", "2HMace": "TwoHand_Maces", Wand: "Wands", Staff: "Staves", Gloves: "Gloves", Boots: "Boots", Helmet: "Helmets", Amulet: "Amulets", Ring: "Rings", Belt: "Belts" };
for (const { r, o, from, to } of changed(28)) {
  const head = /^AbyssMod([0-9A-Z][0-9a-z]*[A-Za-z]*?)(?:Ulaman|Amanamu|Kurgal)/.exec(r.Id)?.[1];
  const cat = DES_CLASS[head];
  if (!cat) continue;
  for (const [id, m] of data.mods) {
    if (m.source !== "desecrated" || data.bases.get(id.slice(0, id.indexOf("/")))?.category !== cat) continue;
    m.tiers.forEach((t) => {
      if (t.name !== o.Name || t.ilvl !== o.Level || !eq(t.ranges, from)) return;
      tiers.push({ mod: id, name: t.name, ilvl: t.ilvl, from: t.ranges, to, cid: r.Id });
      counts.desecrated++;
    });
  }
}

// 同じ MOD の id を幾つもの部位の行が持つ (Staves と Staves_fire ほか) ので 1 つに。行の形 [名前, レベル, 前, 後, 後のレベル (同じなら 0), 文も直すか (0/1)]
const byMod = {};
const seen = new Set();
for (const t of tiers.sort((a, b) => a.mod.localeCompare(b.mod) || a.ilvl - b.ilvl)) {
  const k = `${t.mod}|${t.name}|${t.ilvl}|${JSON.stringify(t.from)}`;
  if (seen.has(k)) continue;
  seen.add(k);
  (byMod[t.mod] ??= []).push([t.name, t.ilvl, t.from, t.to, t.toIlvl ?? 0, t.text ? 1 : 0]);
}
const rows = Object.values(byMod).reduce((n, a) => n + a.length, 0);
const out = {
  source: `クライアント 1.0.0.1 (12-11 に手元の Steam から書き出し、${DM.replace(/^.*\/(datamine-[^/]+)\/$/, "$1")}) × 9 月の書き出し。scripts/build-client-100.mjs が作る。手で書かない。重みは入れない (poe2db 待ち)`,
  counts: { ...counts, rows },
  names: Object.fromEntries(Object.entries(RENAME).map(([to, from]) => [from, to])),
  rebuilt: Object.fromEntries([...rebuilt].map(([k, v]) => [k, [...v].sort()])),
  mods: byMod,
  texts,
};
writeFileSync(OUT, JSON.stringify(out) + "\n");
console.log(`文の言い回し ${Object.keys(texts).length} MOD (英 ${Object.values(texts).filter((x) => x.en).length}・日 ${Object.values(texts).filter((x) => x.ja).length})`);
console.log(`${OUT}: MOD ${Object.keys(byMod).length}・段 ${rows} 行`, JSON.stringify(counts), "作り替え (当てない) の系統", rebuilt.size);
