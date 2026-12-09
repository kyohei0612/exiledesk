/**
 * pools-100.ts — 1.0.0 で置き場から無くなった MOD・段と、段が 1 つだけの MOD の値の変更 (E-10 の 1.0 の行)。
 *
 * 出どころはパッチノート 1.0.0 の英語の原文 (docs/org/research/notes/poe2-683-craft/list.md の [番号]) だけ。原文で中身まで決まっている物だけを入れる。
 * 品ごとの if は書かず、「どの部位 (category) のどの置き場の、どの文の MOD か」の表と、表を当てる汎用の関数だけを置く。
 * 置き場 (pools) から外すので、打つ処理・MOD の一覧 (modListFor)・シミュの完成の MOD・指名で付ける道 (placeMods) のどれにも出ない。
 * MOD の表 (data.mods) には残す (前の品の貼り付けの読み・× で外す物は id で引く)。段を外す物 (矢筒の最上段) だけは MOD の段から外す
 * (重み 0 では一覧に T1 として残るため)。poe2db の 1.0 で違えばこの表を直す / 消す。patch.ts の applyExtras の最後で当てる
 */
import type { ItemBase, Mod, PatchData, Pool } from "../../vendor/poe2htc/engine/types";

type PoolKind = "normal" | "desecrated" | "essence";
/** 置き場から外す MOD。text = 文 (時を失ったジュエルの「〜 in Radius also grant」は外し、数値と範囲は # にした物) に当てる */
type GoneRule = { ref: string; category?: string; pools?: readonly PoolKind[]; text: RegExp; tag?: string };

export const GONE_POOLS_100: readonly GoneRule[] = [
  // [1448] "Critical Damage Bonus Modifiers can no longer roll on Gloves." (エッセンスで付く物は「roll」でないので外さない)
  { ref: "1448", category: "Gloves", pools: ["normal", "desecrated"], text: /^#% increased Critical Damage Bonus$/ },
  // [1452] "Weapon- and skill-type-specific critical damage bonus modifiers are no longer obtainable on jewels."
  { ref: "1452", category: "Jewels", text: /^#% increased Critical Damage Bonus (?:for Attack Damage|with [A-Z][\w ]*)$|^#% increased Critical Spell Damage Bonus$/ },
  // [1456] "Poison Chance is no longer obtainable from Corruption Implicit Modifiers or Jewels."
  { ref: "1456", category: "Jewels", text: /^#% chance to Poison on Hit$/ },
  // [1468] "Chance to inflict Bleeding on Hit Modifiers can no longer roll on Jewels, Radius Jewels, Mace Corruption Outcomes and Desecration Outcomes."
  { ref: "1468", category: "Jewels", text: /^#% chance to inflict Bleeding on Hit$/ },
  { ref: "1468", pools: ["desecrated"], text: /^#% chance to inflict Bleeding on Hit$/ },
  // [1469] "Chance to Blind on Hit, Daze on Hit, and inflict Incision on Hit Modifiers can no longer roll on Jewels."
  { ref: "1469", category: "Jewels", text: /^#% chance to Blind Enemies on Hit with Attacks$|^#% chance to Daze on Hit$|^#% chance for Attack Hits to apply Incision$/ },
  // [1470] "You can no longer roll Attack Speed with specific Weapon types on Jewels, instead you can only roll increased Attack Speed that applies to all Weapon types."
  { ref: "1470", category: "Jewels", text: /^#% increased Attack Speed with [A-Z]/ },
  // [1471] "Critical Hit Chance Modifiers can no longer roll on Jewels."
  { ref: "1471", category: "Jewels", text: /^#% increased Critical Hit Chance(?: for (?:Attacks|Spells))?$/ },
  // [1474] "The chance to inflict Incision on Hit with Attacks Desecrated Modifier can no longer roll."
  { ref: "1474", pools: ["desecrated"], text: /^#% chance for Attack Hits to apply Incision$/ },
  // [1492] "The of Amanamu Gloves Modifier which granted chance to Daze on Hit can no longer roll."
  { ref: "1492", category: "Gloves", pools: ["desecrated"], text: /^#% chance to Daze on Hit$/, tag: "amanamu_mod" },
];

/** 段を外す物 (段の名前と文で当てる) */
type GoneTier = { ref: string; category: string; tier: string; text: RegExp };
export const GONE_TIERS_100: readonly GoneTier[] = [
  // [1486] "The Cremating added Fire Damage to Attacks Modifier can no longer roll on Quivers." ([1487] Entombing・[1488] Electrocuting も同じ)
  { ref: "1486", category: "Quivers", tier: "Cremating", text: /^Adds # to # Fire damage to Attacks$/i },
  { ref: "1487", category: "Quivers", tier: "Entombing", text: /^Adds # to # Cold damage to Attacks$/i },
  { ref: "1488", category: "Quivers", tier: "Electrocuting", text: /^Adds # to # Lightning damage to Attacks$/i },
];

/**
 * 値の変わった段。from の値の段だけ (段の名前・文・部位の頭・値がみな合う物) を to にする。文に範囲が書き込まれている MOD (ジュエル) は文も直す。
 * 段が幾つもあって「下の段も合わせて」と書かれた物は入れない (poe2db 待ち)
 */
type ValueRule = {
  ref: string; idPrefix: string; source?: Mod["source"]; tier: string; text: string; from: number[][]; to: number[][];
  /** 別の MOD に替わった物: 文・日本語・系統・タグ・stat (クライアントの表) の差し替え */
  swap?: { text: string; textJa: string; family: string; tags: string[]; displayTags: string[]; stat: [string, string] };
};
export const VALUES_100: readonly ValueRule[] = [
  // [1447] "The "of Unmaking" Modifier now grants 35-40% increased Critical Hit Chance (previously 35-38%)."
  { ref: "1447", idPrefix: "", tier: "of Unmaking", text: "#% increased Critical Hit Chance", from: [[35, 38]], to: [[35, 40]] },
  // [1465] "The Bolting Timelost Jewel Modifier now grant 1-2% increased damage with Crossbow attacks (previously 2-3%)."
  { ref: "1465", idPrefix: "Jewels_radius_", tier: "Bolting", text: "#% increased Damage with Crossbows", from: [[2, 3]], to: [[1, 2]] },
  // [1466] "The Perforating Timelost Jewel Modifier now grant 1-2% increased damage with Bow attacks (previously 2-3%)."
  { ref: "1466", idPrefix: "Jewels_radius_", tier: "Perforating", text: "#% increased Damage with Bows", from: [[2, 3]], to: [[1, 2]] },
  // [1467] "The Time-Lost Jewel Modifier that grants Notable Passive Skills in Radius also grant Regenerate a percentage of maximum Life per second now has values of 0.1-0.15% (previously 0.03-0.07%)."
  { ref: "1467", idPrefix: "Jewels_radius_", tier: "Lightless", text: "Regenerate #% of maximum Life per second", from: [[0.03, 0.07]], to: [[0.1, 0.15]] },
  // [1472] "The Desecrated Wand Prefix Modifier providing 27-38% increased Magnitude of Bleeding you inflict has been replaced with a Modifier that provides 74-89% increased Damage Over Time."
  // 日本語はゲームの stat の表 (i18n/mod-lines-ja-en.json の「継続ダメージが{0}%増加する」⇄「{0}% increased Damage over Time」)、
  // 系統と stat はクライアントの表 (extra-bases.json の familyStats の DegenerationDamage = damage_over_time_+%)
  {
    ref: "1472", idPrefix: "Wands", source: "desecrated", tier: "Ulaman's", text: "#% increased Magnitude of Bleeding you inflict", from: [[27, 38]], to: [[74, 89]],
    swap: { text: "#% increased Damage over Time", textJa: "継続ダメージが#%増加する", family: "DegenerationDamage", tags: ["ulaman_mod", "damage"], displayTags: ["damage"], stat: ["base_bleeding_effect_+%", "damage_over_time_+%"] },
  },
];

const RADIUS = /^(?:Notable|Small) Passive Skills in Radius also grant /;
/** 文を当てる形に: 時を失ったジュエルの頭を外し、範囲 (2-3)・数値を # に */
const plain = (text: string | null): string =>
  (text ?? "").replace(RADIUS, "").replace(/\(-?[0-9.]+--?[0-9.]+\)/g, "#").replace(/[0-9]+(?:\.[0-9]+)?/g, "#");
const classOf = (id: string) => id.slice(0, id.indexOf("/"));
const sameRanges = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) => JSON.stringify(a) === JSON.stringify(b);

/** 外す MOD (部位の id → 「置き場:MOD の id」)。表を当てた結果だけを返す (テスト・報告用) */
export function goneIdsIn100(data: PatchData): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const [classId, b] of data.bases) {
    for (const kind of ["normal", "desecrated", "essence"] as const) {
      const pool: Pool | undefined = b.pools[kind];
      if (!pool?.prefixes) continue;
      for (const id of [...pool.prefixes, ...pool.suffixes]) {
        const m = data.mods.get(id);
        if (m && GONE_POOLS_100.some((r) => hits(r, b, kind, m))) {
          if (!out.has(classId)) out.set(classId, new Set());
          out.get(classId)!.add(`${kind}:${id}`);
        }
      }
    }
  }
  return out;
}
const hits = (r: GoneRule, b: ItemBase, kind: PoolKind, m: Mod): boolean =>
  (!r.category || b.category === r.category) && (!r.pools || r.pools.includes(kind)) && (!r.tag || m.tags.includes(r.tag)) && r.text.test(plain(m.text));

/** 別の MOD に替わった MOD の id → stat の [前, 後] (mods100 が当てた物) */
const swappedStats = new Map<string, readonly [string, string]>();
/** 段を外す・値を直す (MOD の表)。外した段の無い MOD・当たらない MOD はそのまま */
function mods100(data: PatchData): Map<string, Mod> {
  const mods = new Map(data.mods);
  const categoryOf = (id: string) => data.bases.get(classOf(id))?.category;
  for (const [id, m] of data.mods) {
    const cat = categoryOf(id);
    const gone = GONE_TIERS_100.filter((g) => g.category === cat && g.text.test(plain(m.text)));
    let next: Mod = m;
    if (gone.length) next = { ...next, tiers: next.tiers.filter((t) => !gone.some((g) => g.tier === t.name)) };
    for (const v of VALUES_100) {
      if (!id.startsWith(v.idPrefix) || (v.source && m.source !== v.source) || plain(m.text) !== v.text) continue;
      const i = next.tiers.findIndex((t) => t.name === v.tier && sameRanges(t.ranges, v.from));
      if (i < 0) continue;
      const tiers = next.tiers.map((t, k) => (k === i ? { ...t, ranges: v.to } : t));
      next = { ...next, tiers, text: rewrite(next.text, v.from, v.to), ...(next.textJa ? { textJa: rewrite(next.textJa, v.from, v.to)! } : {}) };
      if (v.swap) {
        swappedStats.set(id, v.swap.stat);
        next = { ...next, text: v.swap.text, textJa: v.swap.textJa, family: v.swap.family, tags: v.swap.tags, displayTags: v.swap.displayTags };
      }
    }
    if (next !== m) mods.set(id, next);
  }
  return mods;
}
/** 文に書き込まれた範囲「(2-3)」を新しい値に (ジュエルの文) */
const rewrite = (text: string | null, from: number[][], to: number[][]): string | null => {
  let out = text;
  from.forEach((r, k) => { out = out?.replace(`(${r[0]}-${r[1]})`, `(${to[k]![0]}-${to[k]![1]})`) ?? null; });
  return out;
};

/** 1.0 の置き場・段・値にする。patch.ts の applyExtras の最後で当てる */
export function pools100(data: PatchData): PatchData {
  const gone = goneIdsIn100(data);
  const bases = new Map(data.bases);
  for (const [classId, ids] of gone) {
    const b = bases.get(classId)!;
    let pools: ItemBase["pools"] = b.pools;
    for (const kind of ["normal", "desecrated", "essence"] as const) {
      const pool: Pool | undefined = b.pools[kind];
      if (!pool?.prefixes) continue;
      const keep = (list: readonly string[]) => list.filter((x) => !ids.has(`${kind}:${x}`));
      pools = { ...pools, [kind]: { ...pool, prefixes: keep(pool.prefixes), suffixes: keep(pool.suffixes) } };
    }
    bases.set(classId, { ...b, pools });
  }
  return { ...data, bases, mods: mods100({ ...data, bases }) };
}

/** クライアントの表 (mod-stats.json) の stat を 1.0 の物にする (別の MOD に替わった物。patch.ts の filledStatsOf が通す) */
export function swapStatsPools100(modId: string, stats: string[]): string[] {
  const s = swappedStats.get(modId);
  return s ? stats.map((x) => (x === s[0] ? s[1] : x)) : stats;
}
