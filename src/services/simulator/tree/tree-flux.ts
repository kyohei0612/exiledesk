/**
 * tree-flux.ts — 木の耐性のフラックス (S-31h、スイッチ treeFlux)。11-13 オーナー「ハズレモッドには打っても見えないでしょ打てるかもわからんのに。普通に狙いモッドに打つんでしょ、
 * 枝でないかな失敗とかないだろうし。エッセンスみたいなもんやなこれ」: 木の外れの MOD は中身が見えないので数えない。打てるのは狙いの耐性の MOD が付いている時だけ、
 * 結果はカタリストの手と同じ「打った後」の 1 箱 (11-13 オーナー「カタリストは枠出るやろ下に」、tree-outcome)。変え方はエンジン (useReason) のまま、ここは狙いだけの品で打てるかを見るだけ
 */
import { flag, type Flag } from "../../../web/release-flags";
import { aimHits, anyEleIds, useReason, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { tr } from "../../../i18n/lang";
import { isFluxHand } from "./tree-hands";
import type { Aim, TreeDoc } from "./tree-model";
import { aimsOf } from "./tree-sample";
import { sameAimMod } from "./tree-hand-core";
import { markModId, markOf } from "./tree-ele-mark";
import { familiesOf } from "../../craft-stage/engine";
import { isMissMod, missAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
import { goalFluxAims } from "./tree-goal-flux";

export const fluxOn = (key: string | null | undefined): boolean => !!key && isFluxHand(key);

/** 打てるかを見る狙い = 木の当たりの箱の狙い + 完成形の狙い */
export function fluxAims(data: PatchData, doc: TreeDoc): Aim[] {
  const tree = aimsOf(data, doc);
  return [...tree, ...(doc.memoAims ?? []).filter((a) => !tree.some((x) => sameAimMod(data, x, a)))];
}
/**
 * 狙いの MOD だけを残した品 (外れの MOD は木では中身が見えないので数えない。遊びごとの上書き E-107)。
 * 狙いの MOD かはエンジンの aimHits (段は問わない = 下限 0、同じ系統で文も同じ物も)
 */
export function aimOnly(data: PatchData, item: StageItem, aims: readonly Aim[], named?: ReadonlySet<string> | null): StageItem {
  // named = 箱のカードで名前の出ている MOD (☑ の組、発現した MOD も入る)。狙いでなくても中身が見えているので数える (11-14 オーナー「発現MODの、名前ありにも対応させてくれ」)
  // 「いずれか」の狙いは火・冷気・雷のどれで付いても狙いの MOD (スイッチ fluxBtn。前は借りた元素 = 仮の火だけで見て、冷気・雷で付いた品にフラックスが打てなかった。
  // 11-26 オーナー「仮で置いてる火耐性全て削除して…いずれか耐性で処理してくれ」、S-31k ③)
  const ids = [...aims.flatMap((a) => (a.anyEle && flag("fluxBtn" as Flag) ? anyEleIds(data, a.modId) : [a.modId])), ...(named ?? [])];
  const keep = (m: StageMod): boolean => ids.some((modId) => aimHits(m, { modId, minTierIndex: 0 }, { data, sameText: true }));
  return { ...item, prefixes: item.prefixes.filter(keep), suffixes: item.suffixes.filter(keep) };
}
/**
 * フラックスの後の ☑ (名前の印): 狙いの MOD を変えた先も狙いのまま (カードで「外れ MOD」と出さない)。打つ前の品に無く後に付いている完成形の狙いの MOD を足す。
 * 印の付いていた MOD が 1 つも変わっていなければ足さない (外れが変わっただけ = 見ない)
 */
export function fluxAimed(data: PatchData, doc: TreeDoc, prev: ReadonlySet<string>, before: StageItem | null | undefined, item: StageItem): string[] {
  if (!before) return [];
  const on = (it: StageItem, modId: string): boolean => [...it.prefixes, ...it.suffixes].some((m) => aimHits(m, { modId, minTierIndex: 0 }, { data, sameText: true }));
  // 印は札の印 (「いずれか」は ele:<番号>、tree-ele-mark)。品で引く時だけ札の modId に戻す
  const onMark = (it: StageItem, id: string): boolean => { const m = markModId(doc, id); return !!m && on(it, m); };
  if (![...prev].some((id) => onMark(before, id) && !onMark(item, id))) return [];
  return fluxAims(data, doc).filter((a) => !on(before, a.modId) && on(item, a.modId)).map((a) => markOf(doc, a));
}
/**
 * (S-31h ⑤、スイッチ fluxLow) 品がフラックスで変わった MOD で、完成形の狙い (「いずれか」は除く) の系統を段の足りない形で持つ狙いの modId (並べて , つなぎ。無ければ "")。
 * 外れと同じ中身に見えても以後その狙いは付かないので、持つ箱と持たない箱を同じ枠にしない (tree-judge の fitsBox)。カードは名前 +「低ティア」(tree-row-tags)
 */
export function fluxLowKey(data: PatchData, doc: TreeDoc, item: StageItem | null | undefined): string {
  const all = item ? [...item.prefixes, ...item.suffixes].filter((m) => m.convertedBy === "flux" && !m.unrevealed) : [];
  if (!item || !all.length) return "";
  // 完成形に置いたフラックス (S-31k) で変えた狙いに段以上で当たる MOD は、狙いどおりに変わった物なので低い段にしない。持つ箱は外れの箱と別の枠 (印 goalFlux)
  const ok = goalFluxAims(data, doc), okMiss = ok.length ? missAims(data, ok) : null, good = (m: StageMod): boolean => !!okMiss && !isMissMod(m, okMiss, item);
  const conv = all.filter((m) => !good(m)), mark = all.some(good) ? ["goalFlux"] : [];
  // 段の足りない形 = 狙いの系統で、狙いの外れの式 (isMissMod) に当たる変わった MOD (tree-low-tier の holdsLowTier と同じ見方を変わった MOD だけで)
  const low = (a: Aim): boolean => { const fams = new Set(aimFams(data, a)), x = missAims(data, [a]); return conv.some((m) => { const md = data.mods.get(m.modId); return !!md && familiesOf(md).some((f) => fams.has(f)) && isMissMod(m, x, item); }); };
  return [...(doc.memoAims ?? []).filter((a) => !a.anyEle && low(a)).map((a) => a.modId).sort(), ...mark].join(",");
}
/** 棚で打たせない理由: 狙いか名前の出ている (named) 耐性の MOD が無ければ打てない (「外れ MOD」の札の物は数えない)。フラックスでなければ null */
export function fluxBlock(data: PatchData, doc: TreeDoc, item: StageItem | null | undefined, key: string, named?: ReadonlySet<string> | null): string | null {
  if (!fluxOn(key) || !item) return null;
  return useReason(data, aimOnly(data, item, fluxAims(data, doc), named), key, []) ? tr("変えられる耐性 MOD が無い (「外れ MOD」には打たない)", "No resistance mod to convert (not used on junk mods)") : null;
}
