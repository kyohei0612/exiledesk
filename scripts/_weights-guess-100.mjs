/**
 * _weights-guess-100.mjs — 1.0 で重みが未公開 (poe2db の DropChance 1) の新しい段に、0.4 の公開の重みから仮の重みを推す (E-10 の client100 の行、ジン部長 12-11)
 *
 * オーナー 12-11「過程の値入れてもよさそうだけどね流石に。ジュエルは１としてもさ、他の武器MOD今までのMOD解析して仮で値入れた方が良さそうだけどね」(ブラック経由)。
 * ジュエル (Jewels*) は 1 のまま。冒涜は前から同じ行の冒涜の重み (build-db-100 の desW) なので触らない。
 * 推した段には tier.weightGuess = 推し方 を付ける (GGG が重みを出したら build-db-100 を回し直すと poe2db の値で上書きされ、印も消える = 取り直せる)。
 * 推し方 (上から順に、当たった物で決める。どれも「段の MOD レベル (ilvl) が一番近い公開の段の重み」):
 *   A 同じ MOD の公開の段 (同じ 1.0 の MOD の中で、重みが 1 でない段)
 *   B 0.4 の同じ文の MOD (同じ部位の 0.4 の一般の置き場。側は問わない = スペルスキルのレベルのようにサフィックスからプレフィックスに移った物も前の MOD)
 *   C 0.4 の同じ系統の MOD (同じ部位・同じ側。文の言い回しが替わった物 = 着火の確率 → Flammability など)
 *   S 似た部位の 0.4 の同じ文 / 同じ系統の MOD (1.0 で出た部位 = 片手剣・両手剣・ダガー・トラップだけ。似た部位は _db-100-new-rows.mjs の like。取り方は X と同じ)
 *   X ほかの部位の 0.4 の同じ文 / 同じ系統の MOD (側が同じ物。MOD ごとに一番近い段の重みを取り、その中央値)
 *   D 部位の並み (1.0 の同じ部位・同じ側の公開の段のうち、MOD レベルが ±10 以内の段の重みの中央値。無ければ部位・側の全部の中央値。
 *     1.0 で出た部位は公開の段が無いので似た部位の段で)
 * 1 つの MOD の中で段の重みが段を上がるほど増えないように (公開の重みの形 = 上の段ほど少ない) は見ない。推した値そのままを使い、2 人目の読みで隣と比べる
 */
import { NEW_ROWS } from "./_db-100-new-rows.mjs";

const NUM = /[+-]?\(?\d+(?:\.\d+)?(?:[—–-]\d+(?:\.\d+)?)?\)?/g;
const shape = (t) => String(t ?? "").replace(NUM, "#").replace(/\s+/g, " ").trim();
const famKeyOf = (m) => [...(m.families ?? [m.family])].filter(Boolean).sort().join("+");
const nearest = (tiers, ilvl) => {
  let best = null;
  for (const t of tiers) if (t.weight > 1 && (!best || Math.abs(t.ilvl - ilvl) < Math.abs(best.ilvl - ilvl) || (Math.abs(t.ilvl - ilvl) === Math.abs(best.ilvl - ilvl) && t.ilvl < best.ilvl))) best = t;
  return best;
};
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

/**
 * mods: build-db-100 の出す MOD (Map id → Mod、1.0 で直した・新しい物)。data: 0.4 の PatchData (data.mods・data.bases の pools.normal)
 * 返す: { count, byMethod: { A, B, C, X, D }, families: [{ cls, side, fam, text, method, from, n }] }
 */
export function guessWeights(mods, data) {
  const out = { count: 0, byMethod: { A: 0, B: 0, C: 0, S: 0, X: 0, D: 0 }, families: [] };
  const modOf = (id) => mods.get(id) ?? data.mods.get(id);
  // 0.4 の部位ごとの一般の置き場の MOD
  const old = new Map();
  for (const [cls, b] of data.bases) {
    const p = b.pools?.normal;
    if (!p) continue;
    if (/^Jewels/.test(cls)) continue; // ジュエルは段が 1 つで、どの段にも一番近い段として拾われやすいので元に入れない (2 人目の読み)
    old.set(cls, [...p.prefixes.map((id) => ["prefix", id]), ...p.suffixes.map((id) => ["suffix", id])].map(([side, id]) => ({ side, m: data.mods.get(id) })).filter((x) => x.m && !x.m.rune));
  }
  // ほかの部位の 0.4 の MOD (文の形 / 側と系統で引く)
  const byText = new Map(), byFam = new Map();
  for (const [cls, list] of old) for (const { side, m } of list) {
    const kt = `${side}|${shape(m.text)}`, kf = `${side}|${famKeyOf(m)}`;
    if (!byText.has(kt)) byText.set(kt, new Map()); byText.get(kt).set(m.id, m);
    if (!byFam.has(kf)) byFam.set(kf, new Map()); byFam.get(kf).set(m.id, m);
    void cls;
  }
  const across = (list, ilvl) => median(list.map((m) => nearest(m.tiers, ilvl)?.weight).filter((w) => w != null));
  // 1.0 の部位・側の公開の段 (直した MOD は 1.0 の中身で、ほかは 0.4 のまま)
  const pub = new Map();
  // 推した値 (weightGuess) は「公開の段」に入れない (並べる順で並みが変わらないように、2 人目の読み)
  const pubOf = (cls, side) => {
    const k = `${cls}|${side}`;
    if (pub.has(k)) return pub.get(k);
    const ts = [];
    for (const { side: s, m } of old.get(cls) ?? []) if (s === side) for (const t of (modOf(m.id) ?? m).tiers) if (t.weight > 1 && !t.weightGuess) ts.push(t);
    for (const m of mods.values()) if (m.db100 && m.id.startsWith(`${cls}/`) && m.type === side) for (const t of m.tiers) if (t.weight > 1 && !t.weightGuess) ts.push(t);
    pub.set(k, ts);
    return ts;
  };
  for (const [id, m] of mods) {
    const cls = id.split("/")[0];
    if (/^Jewels/.test(cls) || /_des(_|$)/.test(id) || m.source === "desecrated") continue;
    const ones = m.tiers.filter((t) => t.weight === 1);
    if (!ones.length) continue;
    const side = m.type;
    const fam = famKeyOf(m);
    const base = data.bases.has(cls.replace(/_(fire|cold|lightning|chaos|physical)$/, "")) ? cls.replace(/_(fire|cold|lightning|chaos|physical)$/, "") : cls;
    const oldMods = (old.get(cls) ?? old.get(cls.replace(/_(fire|cold|lightning|chaos|physical)$/, "")) ?? []).filter((x) => x.m.id !== id);
    const sameText = oldMods.filter((x) => shape(x.m.text) === shape(m.text));
    const sameFam = oldMods.filter((x) => x.side === side && famKeyOf(x.m) === fam);
    const like = NEW_ROWS[cls]?.like ?? [];
    const likeMods = like.flatMap((c) => old.get(c) ?? []);
    let method = null, from = "";
    const tiers = m.tiers.map((t) => {
      if (t.weight !== 1) return t;
      let w = null, how = null;
      const a = nearest(m.tiers, t.ilvl);
      if (a) { w = a.weight; how = "A"; from = "同じ MOD の公開の段"; }
      if (w == null) {
        const b = nearest(sameText.flatMap((x) => x.m.tiers), t.ilvl);
        if (b) {
          w = b.weight; how = "B"; from = `0.4 の ${sameText[0].m.id}`;
          // 側を越えて移った MOD (0.4 のサフィックス → 1.0 のプレフィックスのスペルスキルのレベル) は、置き場の中の割合を保つ = 1.0 の新しい側の公開の重みの合計 ÷ 0.4 の元の側の合計を掛け、25 で丸める (2 人目の読み)
          const os = sameText[0].side;
          if (os !== side) {
            const sum = (ts) => ts.reduce((a, x) => a + x.weight, 0);
            const now = sum(pubOf(base, side)), was = sum((old.get(base) ?? []).filter((x) => x.side === os).flatMap((x) => x.m.tiers.filter((tt) => tt.weight > 1)));
            if (now > 0 && was > 0) { w = Math.max(25, Math.round((w * now) / was / 25) * 25); from += ` (${os === "suffix" ? "サフィックス" : "プレフィックス"}から移った分、置き場の割合を保つ × ${(now / was).toFixed(2)})`; }
          }
        }
      }
      if (w == null) { const c = nearest(sameFam.flatMap((x) => x.m.tiers), t.ilvl); if (c) { w = c.weight; how = "C"; from = `0.4 の ${sameFam[0].m.id}`; } }
      if (w == null && likeMods.length) {
        const lt = likeMods.filter((x) => x.side === side && shape(x.m.text) === shape(m.text)), lf = likeMods.filter((x) => x.side === side && famKeyOf(x.m) === fam);
        const pick = lt.length ? lt : lf;
        const x = pick.length ? across(pick.map((y) => y.m), t.ilvl) : null;
        if (x != null) { w = x; how = "S"; from = `似た部位 (${like.join("・")}) の 0.4 の${lt.length ? "同じ文" : "同じ系統"} ${pick.length} MOD の中央値`; }
      }
      if (w == null) {
        const xs = [...(byText.get(`${side}|${shape(m.text)}`)?.values() ?? [])], xf = [...(byFam.get(`${side}|${fam}`)?.values() ?? [])];
        const x = xs.length ? across(xs, t.ilvl) : xf.length ? across(xf, t.ilvl) : null;
        if (x != null) { w = x; how = "X"; from = `ほかの部位の 0.4 の${xs.length ? "同じ文" : "同じ系統"} ${(xs.length ? xs : xf).length} MOD の中央値`; }
      }
      if (w == null) {
        // 並みは属性の変種 (Wands_fire など) を外した元の部位で取る (変種の間で同じ値に、2 人目の読み)
        let all = pubOf(base, side);
        if (!all.length && like.length) all = like.flatMap((c) => pubOf(c, side));
        const near10 = all.filter((x) => Math.abs(x.ilvl - t.ilvl) <= 10).map((x) => x.weight);
        w = median(near10.length ? near10 : all.map((x) => x.weight));
        how = "D"; from = `${base} の${side === "prefix" ? "プレフィックス" : "サフィックス"}の並み`;
      }
      if (w == null) return t;
      out.count++; out.byMethod[how]++; method = method && method !== how ? `${method}+${how}` : how;
      return { ...t, weight: w, weightGuess: how };
    });
    mods.set(id, { ...m, tiers });
    if (method) out.families.push({ cls, side, fam, text: shape(m.text), method, from, n: ones.length, w: tiers.filter((t) => t.weightGuess).map((t) => `L${t.ilvl}:${t.weight}`).join(" ") });
  }
  return out;
}
