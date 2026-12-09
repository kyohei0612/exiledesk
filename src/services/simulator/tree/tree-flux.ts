/**
 * tree-flux.ts — 木の耐性のフラックス (S-31h、スイッチ treeFlux)。11-13 オーナー「ハズレモッドには打っても見えないでしょ打てるかもわからんのに。普通に狙いモッドに打つんでしょ、
 * 枝でないかな失敗とかないだろうし。エッセンスみたいなもんやなこれ」: 木の外れの MOD は中身が見えないので数えない。打てるのは狙いの耐性の MOD が付いている時だけ、
 * 結果はカタリストの手と同じ「打った後」の 1 箱 (11-13 オーナー「カタリストは枠出るやろ下に」、tree-outcome)。変え方はエンジン (useReason) のまま、ここは狙いだけの品で打てるかを見るだけ
 */
import { flag } from "../../../web/release-flags";
import { aimHits, anyEleIds, applyCurrency, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { tr } from "../../../i18n/lang";
import { isFluxHand } from "./tree-hands";
import type { Aim, OutKind, TreeDoc } from "./tree-model";
import { aimsOf } from "./tree-sample";
import { isEleMark, markModId, markOf } from "./tree-ele-mark";
import { goalFluxAims } from "./tree-goal-flux";

export const fluxOn = (key: string | null | undefined): boolean => !!key && isFluxHand(key);

/**
 * (sim-rules-hand E6a、1.0 のフラックス = E-73 の 1.0 の行、オーナー 12-09 の仮) エンジンは変えられる耐性から等しく 1 つだけ変える。
 * 木は「ネームドの耐性が変わった」= 今までの打った後の箱、「外れの耐性が変わりネームドは残った」= 外れの箱。どれが変わりうるかはエンジンに乱数を替えて打って集める (自前で数えない)
 */
const FLUX_RNG = 12;
/** 打った前後で無くなった MOD (フラックスで変わった元)。エンジンは変えない MOD をそのまま持ち越すので、同じ物 (参照) が残っているかで見る */
const goneOf = (before: StageItem, after: StageItem): StageMod[] => {
  const left = new Set<StageMod>([...after.prefixes, ...after.suffixes]);
  return [...before.prefixes, ...before.suffixes].filter((m) => !left.has(m));
};
/** ネームドの耐性 = 持ち越した狙い (aims、☑ と木の狙い) + 完成形の狙い (フラックスの変える前も memoAims にある) */
const namedHit = (data: PatchData, doc: TreeDoc, aims: readonly Aim[], m: StageMod): boolean =>
  [...aims, ...(doc.memoAims ?? [])].some((a) => (a.anyEle ? anyEleIds(data, a.modId) : [a.modId]).some((modId) => aimHits(m, { modId, minTierIndex: 0 }, { data, sameText: true })));
/** この品にフラックスを打って変わりうる元の MOD (エンジンの applyCurrency を乱数を替えて打つ。打てなければ空) */
export function fluxFromsOf(data: PatchData, item: StageItem, key: string): StageMod[] {
  const out: StageMod[] = [];
  for (let j = 0; j < FLUX_RNG; j++) {
    const v = (j + 0.5) / FLUX_RNG;
    const r = applyCurrency(data, item, key, () => v);
    const from = r.applied ? r.converted?.mods[0]?.from : undefined;
    if (from && !out.includes(from)) out.push(from);
  }
  return out;
}
/** 1 人の結果: 外れの耐性が変わり、変えられたネームドの耐性が残った時だけ外れ。ほか (ネームドが変わった・ネームドが無かった) は打った後 */
export function fluxJunk(data: PatchData, doc: TreeDoc, aims: readonly Aim[], before: StageItem, after: StageItem, key: string): boolean {
  const gone = goneOf(before, after);
  if (!gone.length || gone.some((m) => namedHit(data, doc, aims, m))) return false;
  return fluxFromsOf(data, before, key).some((m) => namedHit(data, doc, aims, m));
}
/** 手を置く時の結果の箱: 見本のどれかでネームドと外れの両方が変わりうれば 打った後 + 外れ、ほかは打った後 1 つ */
export function fluxOuts(data: PatchData, doc: TreeDoc, aims: readonly Aim[], items: readonly StageItem[], key: string): Array<{ out: OutKind; aim: null }> {
  const both = items.some((it) => { const f = fluxFromsOf(data, it, key); return f.some((m) => namedHit(data, doc, aims, m)) && f.some((m) => !namedHit(data, doc, aims, m)); });
  return both ? [{ out: "any", aim: null }, { out: "junk", aim: null }] : [{ out: "any", aim: null }];
}
/**
 * スイッチ fixedCarry (sim-rules-hand E0b、オーナー 12-06 r/d-943bbbac0d「変換とか付けるとかの時は狙い無しとかっていう概念はないでしょ…そのままついてるMODを次の箱へ写す」):
 * 結果が打つ前に決まる手 (フラックス・ルーン = isFixedHand) は打つ前の ☑ をそのまま写し、変わった MOD は変わった先へ ☑ を引き継ぐ。手の札に「狙い無し」を出さない
 */
export const fixedCarryOn = (): boolean => flag("fixedCarry");

/** 打てるかを見る狙い = 木の当たりの箱の狙い + 完成形の狙い */
export function fluxAims(data: PatchData, doc: TreeDoc): Aim[] {
  const tree = aimsOf(data, doc);
  // 完成形のフラックスで変えた後の狙いも (打った後の ☑ = fluxAimed。見本の形、S-31k ③)
  const goal = [...(doc.memoAims ?? []), ...goalFluxAims(data, doc)];
  // 変えた後の狙い (eleOne の火・冷気・雷など) は借りた元素の「いずれか」と同じ MOD でも印が違うので、印で重ねを見る
  const seen = new Set(tree.map((a) => markOf(doc, a)));
  return [...tree, ...goal.filter((a) => !seen.has(markOf(doc, a)) && !!seen.add(markOf(doc, a)))];
}
/**
 * フラックスの後の ☑ (名前の印): 狙いの MOD を変えた先も狙いのまま (カードで「外れ MOD」と出さない)。打つ前の品に無く後に付いている完成形の狙いの MOD を足す。
 * 印の付いていた MOD が 1 つも変わっていなければ足さない (外れが変わっただけ = 見ない)
 */
export function fluxAimed(data: PatchData, doc: TreeDoc, prev: ReadonlySet<string>, before: StageItem | null | undefined, item: StageItem, more?: readonly Aim[]): string[] {
  if (!before) return [];
  const on = (it: StageItem, modId: string): boolean => [...it.prefixes, ...it.suffixes].some((m) => aimHits(m, { modId, minTierIndex: 0 }, { data, sameText: true }));
  // 「いずれか」の印は火・冷気・雷のどれで付いていても (仮の火だけで見ない、S-31k ③)。印の MOD が変わったか = 打つ前の印の MOD が打った後の品に同じ modId で無い
  // 印は札の印 (「いずれか」は ele:<番号>、tree-ele-mark)。品で引く時だけ札の modId に戻す
  const idsOf = (id: string): string[] => { const m = markModId(doc, id); return !m ? [] : isEleMark(id) ? anyEleIds(data, m) : [m]; };
  const marked = [...before.prefixes, ...before.suffixes].filter((m) => [...prev].some((id) => idsOf(id).some((x) => aimHits(m, { modId: x, minTierIndex: 0 }, { data, sameText: true }))));
  const after = [...item.prefixes, ...item.suffixes];
  if (!marked.some((m) => !after.some((x) => aimHits(x, { modId: m.modId, minTierIndex: 0 }, { data })))) return [];
  // (fixedCarry) 変わった先の候補に木の中身の狙い more (冒涜で ☑ した「いずれか」の火・冷気・雷など) も。前は木の当たりの箱と完成の MOD だけで、冷気 → 火の火耐性が外れになり外れの箱へ ↩ した
  const seen = new Set<string>(), cands = [...fluxAims(data, doc), ...(more ?? [])].filter((a) => !seen.has(markOf(doc, a)) && !!seen.add(markOf(doc, a)));
  return cands.filter((a) => !on(before, a.modId) && on(item, a.modId)).map((a) => markOf(doc, a));
}
/** (S-31k ⑦) 「いずれか」の狙いのある木で、品に火・冷気・雷の耐性 (「いずれか」の狙いの MOD) が付いているか */
function anyEleOn(data: PatchData, doc: TreeDoc, item: StageItem): boolean {
  const ids = fluxAims(data, doc).filter((a) => a.anyEle).flatMap((a) => anyEleIds(data, a.modId));
  return ids.length > 0 && [...item.prefixes, ...item.suffixes].some((m) => ids.some((modId) => aimHits(m, { modId, minTierIndex: 0 }, { data, sameText: true })));
}
/** 棚で打たせない理由 (フラックスの時だけ。打てるかはエンジンが見るので、木の見張りは「いずれか」の 1 つだけ)。打てるなら null */
export function fluxBlock(data: PatchData, doc: TreeDoc, item: StageItem | null | undefined, key: string): string | null {
  if (!fluxOn(key) || !item) return null;
  // 木だけの見張りを置かない = 打てるかはほかのカレンシーと同じくエンジン (handProblem の useReason) だけで、品そのもの (外れ MOD の耐性も) に打つ。
  // 11-26 オーナー「フラックス関係一旦前作ったルール的なやつ削除した方がいいよ…ツリーではフラックス打てるようになったら打てるでしょ」(S-31h ⑥)
  // (S-31k ⑦) 「いずれかの元素耐性」を狙う木では、火・冷気・雷の耐性の付いた品に打たない (いずれか + フラックスの木の道はまだ作っていない)
  if (anyEleOn(data, doc, item)) return tr("「いずれかの元素耐性」にはフラックスを打てない (まだ作っていない)", "Fluxes can't be used on \"any elemental resistance\" yet");
  return null;
}
