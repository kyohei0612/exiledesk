/**
 * _db-100-new-rows.mjs — 1.0 で出た部位で、エミュに置き場の行がまだ無い物の行を作る (build-db-100.mjs から呼ぶ、スイッチ client100)
 *
 * オーナー「あれ、ダガーとかは？剣やら」(12-11、ブラック 269 経由)。1.0 で出た部位 = パッチノート 1.0 の [36] 片手剣・[37] 両手剣・[70] ダガー・[71] トラップ、
 * poe2db 1.0 に部位の頁 (One_Hand_Swords・Two_Hand_Swords・Daggers・Traps) がある。斧・爪・フレイルは poe2db が部位を disabled にしているので入れない。
 *
 * 作り方: 似た部位の行 (種) を写して、MOD の id の頭を新しい部位に替える → build-db-100 のいつもの当て方 (同じ段は値を・poe2db にだけある段は足す・
 * 種にだけある段は外す) で poe2db の頁の形にする。種は poe2db の段と名前・系統の合う数が一番多い行 (片手剣・両手剣 = スピア 152/170、ダガー・トラップ =
 * クォータースタッフ 152/166・46/64)。種から借りるのは MOD の id・stat・タグ・日本語の文の形だけで、段・値は poe2db の物になる。
 *   - 一般の置き場の重みは全部 1 (未公開) にする (poe2db も 1。仮の重みは weights-100.json、2 人の案)
 *   - 冒涜の重みは種の物 (今ある部位と同じ = 冒涜は poe2db でも 1 で、前からの重みのまま)
 *   - エッセンスは種のエッセンスの MOD を写し、poe2db の頁に当たらない物は外す (prune)
 *   - ルーン (トルードの力 = Destruction) の置き場も写す (poe2db の頁の destruction は 9 段で、どの部位も同じ)
 * like = 仮の重みを推す時の似た部位 (_weights-guess-100.mjs の S。手の数・能力値・使い方の近い 0.4 の部位)
 */
export const NEW_ROWS = {
  OneHand_Swords: { seed: "Spears", name: "One Hand Swords", like: ["OneHand_Maces", "Spears"] },
  TwoHand_Swords: { seed: "Spears", name: "Two Hand Swords", like: ["TwoHand_Maces", "Quarterstaves"] },
  Daggers: { seed: "Quarterstaves", name: "Daggers", like: ["Spears", "Quarterstaves"] },
  Traps: { seed: "Quarterstaves", name: "Traps", like: ["Bows", "Crossbows"] },
};
const POOLS = ["normal", "desecrated", "essence", "special"];

/** data (0.4 の PatchData) に新しい部位の行と MOD を足す。返す: { rows: cls → 行 (pools 付き), ids: 新しい行の MOD の id の集まり } */
export function injectNewRows(data) {
  const rows = {}, ids = new Set();
  for (const [cls, { seed, name }] of Object.entries(NEW_ROWS)) {
    const s = data.bases.get(seed);
    if (!s) throw new Error(`種の行が無い: ${seed}`);
    const re = (id) => (id.startsWith(`${seed}/`) ? `${cls}/${id.slice(seed.length + 1)}` : id);
    const clone = (id, g) => {
      const m = data.mods.get(id);
      if (!m) return null;
      const nid = re(id);
      if (!data.mods.has(nid)) data.mods.set(nid, { ...m, id: nid, tiers: m.tiers.map((t) => (g === "normal" && !m.rune ? { ...t, weight: 1 } : { ...t })) });
      ids.add(nid);
      return nid;
    };
    const pool = (p, g) => ({ prefixes: (p?.prefixes ?? []).map((id) => clone(id, g)).filter(Boolean), suffixes: (p?.suffixes ?? []).map((id) => clone(id, g)).filter(Boolean) });
    const pools = {};
    for (const g of POOLS) if (s.pools[g]) pools[g] = pool(s.pools[g], g);
    if (s.pools.rune) pools.rune = Object.fromEntries(Object.entries(s.pools.rune).map(([k, p]) => [k, pool(p, "rune")]));
    const row = { id: cls, name: cls, bases: [], category: cls, class: name, pools };
    data.bases.set(cls, row);
    rows[cls] = row;
  }
  return { rows, ids };
}

/**
 * エッセンスの置き場から poe2db の頁に無い段・MOD を外す (新しい行だけ)。hit = Set("id|段の名前") (当てた段)、names = 頁のエッセンスの名前
 * (アビスのエッセンスは名前が違って当たらないが頁にはあるので残す。今ある部位も外さずに残っている)
 */
export function pruneEssence(row, hit, names, modOf, setMod) {
  const ep = row.pools.essence;
  if (!ep) return 0;
  let n = 0;
  const keep = (id) => {
    const m = modOf(id);
    // アビス: エミュの段の名前は「Perfect Essence of the Abyss」、頁は「Essence of the Abyss」
    const abyss = m?.family === "EssenceAbyss" && names.has("Essence of the Abyss");
    const ts = (m?.tiers ?? []).filter((t) => abyss || hit.has(`${id}|${t.name}`) || names.has(t.name));
    n += (m?.tiers.length ?? 0) - ts.length;
    if (!ts.length) return false;
    if (ts.length !== m.tiers.length) setMod({ ...m, tiers: ts });
    return true;
  };
  row.pools.essence = { prefixes: ep.prefixes.filter(keep), suffixes: ep.suffixes.filter(keep) };
  return n;
}
