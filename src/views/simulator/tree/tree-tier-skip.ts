/**
 * tree-tier-skip.ts — 手の ☑ の狙いの段を 1 つずつ外す (hand C15、スイッチ tierSkip。オーナー 11-25「選んだボタンを押したら選んだ解除でおｋ→選んでない狙いボタンを押すとまたそこから↑のティアが自動で選ばれる」)。
 * 外した段は狙いの skip (段の T) に入り、当て方はエンジンの skipTiers (tree-ele-any の aimTargetOf が渡す)。
 * 窓 (TreeVeilCheck) は押した段から次の狙いを nextSkipAim で決め、棚 (TreeHandShelf) は useTierSkips で ☑ の狙いを入れ替える。
 */
import { ref, type Ref } from "vue";
import { aimKey, skipOf, type Aim, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import type { PatchData } from "../../../services/craft-stage/engine";

/**
 * 窓で段 tier を押した時の次の狙い (null = 狙いごと外す)。c = 今の ☑ の狙い (tier 以上、skip を除く)。T の数字が小さいほど上の段。
 * ① 今の狙いより下の段 = 狙いをそこへ下げ、外しを空に (前に外した上の段も選び直す)
 * ② 外した上の段 = その段とそれより上を選び直す (下の選んでいる段は残す。例 T1〜T3 で T1 外し → T1 を押す = T1〜T3)
 * ③ 選んでいる段 = その段だけ外す (一番下を外したら、狙いの段を外していない一番下の段へ上げる。全部外れたら狙いごと外す)
 */
export function nextSkipAim(c: Aim, tier: number): Aim | null {
  const sk = skipOf(c), out = (t: number, s: number[]): Aim => { const n: Aim = { ...c, tier: t }; if (s.length) n.skip = s; else delete n.skip; delete n.values; return n; };
  if (tier > c.tier) return out(tier, []);
  if (sk.includes(tier)) return out(c.tier, sk.filter((x) => x > tier));
  const s2 = [...sk, tier];
  let t = c.tier;
  while (t >= 1 && s2.includes(t)) t--;
  return t < 1 ? null : out(t, s2.filter((x) => x < t));
}

/** 窓の「☑ 選んだ」= 狙いの段の中 (tier 以上) で外していない段 */
export const tierChosen = (c: Aim, tier: number): boolean => tier <= c.tier && !c.skip?.includes(tier);

/**
 * 棚の ☑ の段の外し。完成の狙い (候補の一覧から来る札) は MOD ごとの外しを skips に持ち withSkip で札に付ける。窓で選んだ物 (extraAims) は札そのものを入れ替える。
 * 前の手を開いた時は、その手の当たりの箱の札の外しから始める
 */
export function useTierSkips(o: { doc: () => TreeDoc; boxId: string; current: boolean; data: () => PatchData | null; extraAims: Ref<Aim[]>; checked: Ref<string[]>; checkedAims: () => Aim[]; touch: () => void; add: (a: Aim) => void }) {
  const d0 = o.doc();
  const skips = ref<Record<string, number[]>>(!o.current ? {} : Object.fromEntries((d0.boxes[o.boxId]?.outs ?? []).flatMap((id) => { const x = d0.boxes[id]; return x?.out === "hit" && x.aim?.skip?.length && !x.aim.stone ? [[x.aim.modId, skipOf(x.aim)]] : []; })));
  const withSkip = (a: Aim): Aim => { const k = skips.value[a.modId]; return k?.length && !a.stone ? { ...a, skip: [...k] } : a; };
  /** 窓の札 was を nu に替える (☑ は付いたまま) */
  function swap(was: Aim, nu: Aim): void {
    const d = o.data(), all = o.checkedAims();
    const g = d ? (all.find((x) => x.stone && sameAimMod(d, x, was)) ?? all.find((x) => sameAimMod(d, x, was))) : undefined;
    if (!g) { o.add(nu); return; }
    const ix = o.extraAims.value.findIndex((x) => aimKey(x) === aimKey(g));
    // 完成の狙いは段を動かさない (棚は完成形の段の札のまま) ので、上げた分 (nu.tier より下で g.tier まで) は外しで持つ
    const sk = ix >= 0 || nu.tier >= g.tier ? skipOf(nu) : [...skipOf(nu), ...Array.from({ length: g.tier - nu.tier }, (_, i) => nu.tier + 1 + i)];
    const next: Aim = { ...g, tier: ix >= 0 ? nu.tier : g.tier };
    if (sk.length) next.skip = sk; else delete next.skip;
    if (ix >= 0) o.extraAims.value.splice(ix, 1, next);
    else { const rest = { ...skips.value }; if (sk.length) rest[g.modId] = sk; else delete rest[g.modId]; skips.value = rest; }
    o.touch();
    o.checked.value = o.checked.value.map((k) => (k === aimKey(g) ? aimKey(next) : k));
  }
  return { withSkip, swap };
}
