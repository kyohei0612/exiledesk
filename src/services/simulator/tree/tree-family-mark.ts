/**
 * tree-family-mark.ts — ネームド (S-33n) の元: 人が選んだ狙い (aim の見分けの相手) と、名前を出す系統 (エッセンスの同系統だけ、S-33n ①②)。(スイッチ simFamily は本番に出した後 12-03 に片付けた、sim-rules-box SG-04)
 * 人が選んだ狙い = namedSourcesOf の 1 本 (完成形の狙い・置き石 (発現で選んだ MOD・普通の手の「狙いの MOD を足す」hand C14)・木の手のエッセンス / 合金の MOD (hand G2・無限のエッセンスの能力値)・単体の元素)。
 * 名前を出す系統は木の手のエッセンス / 合金の系統だけ (オーナー 12-02 の 2 本の決め、⑦ R1。前は人が選んだ物すべての系統)。系統の見方は mod-rules の hasFamily・aimFams (E-11)。
 * 印なしの同系統は外れに数え (S-33n3)、☑ して残せば印ありで名前と側で分ける (S-33n4、⑦ R6)。品だけで決まる (道の ☑ の印 aimed は見ない)。エンジンは変えない。
 * MOD 1 つがネームドか外れかの見分けは tree-mod-kind の modKindOf、行の札は tree-row-verdict の rowVerdictOf (S-33n9)
 */
import type { PatchData, StageMod } from "../../craft-stage/engine";
import { hasFamily } from "../../mods/mod-rules";
import { missAims, type MissAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
import { essAims, essenceModsOf, infiniteModsOf, midAims, onceHeld, placedAims, singleEleAims } from "./tree-veil";
import { goalFluxAims, treeFluxAims } from "./tree-goal-flux";
import type { Aim, TreeDoc } from "./tree-model";

const FAMS = new WeakMap<TreeDoc, [number, ReadonlyMap<string, Aim>]>(), CHOSEN = new WeakMap<TreeDoc, [number, MissAims]>(), LIST = new WeakMap<TreeDoc, [number, Aim[]]>(), SOURCES = new WeakMap<TreeDoc, [number, NamedSources]>();
/** (S-33n ①・S-33n9) ネームドの元の札 (種類ごと)。goal = 完成形の見本 (フラックスで変えた後の形も、S-31k ③)、stone = 置き石・足した狙い (hand F13・hand C14・hand G3)、mid = 木の手のエッセンス / 合金の MOD のうち完成形に無い物 (hand G2)、single = 手の窓で選んだ単体の元素 (S-10h2 ⑧) */
export interface NamedSources { readonly goal: readonly Aim[]; readonly stone: readonly Aim[]; readonly mid: readonly Aim[]; readonly single: readonly Aim[] }
/**
 * (S-33n9) ネームドの元の札の 1 本。ここに無い札はネームドを作らない: 残したい MOD の ☑ は選べるのがもうネームドの物だけなので入れない
 * (前は木の全部の手の keep を入れ、ある枝で ☑ して残した同じ系統の MOD と同じ MOD が、エッセンスを打っていない別の枝で乱数で付いてもネームドになった = 洗いの K7)。
 * 系統で名前を出す元 (エッセンスの同系統、その道だけ) は下の chosenFamilies。中身の鍵の札 (tree-judge の contentRaw) と札の判定 (tree-row-verdict) もここから引く
 */
export const namedSourcesOf = (data: PatchData, doc: TreeDoc): NamedSources => onceHeld(SOURCES, doc, () => ({
  goal: [...(doc.memoAims ?? []), ...goalFluxAims(data, doc), ...treeFluxAims(data, doc)], stone: placedAims(data, doc), mid: midAims(data, doc), single: singleEleAims(doc),
}));
/** ネームドの元の札を 1 列に (chosenMiss の targets と同じ番号) */
const chosenAims = (data: PatchData, doc: TreeDoc): Aim[] => { const s = namedSourcesOf(data, doc); return [...s.goal, ...s.stone, ...s.mid, ...s.single]; };
/** 人が選んだ狙いの札の並び (chosenMiss の targets と同じ番号。「いずれか」が取った札を引く tree-mod-kind の anyEleNameOf が使う) */
export const chosenAimList = (data: PatchData, doc: TreeDoc): readonly Aim[] => onceHeld(LIST, doc, () => chosenAims(data, doc));
/**
 * 名前を出す系統 → その系統を持つ最初の札 (木が変わらない間は 1 回だけ作る = onceHeld)。系統で名前を出すのは「エッセンスの同系統」だけ (S-33n ①②、⑦ R1):
 * 木の手のエッセンス / 合金で付きうる MOD (essAims、完成形にある物・無限のエッセンスの能力値も) の系統。見本・置き石・足した狙い・残したい MOD の同系統はネームレス。
 * 「いずれか」の系統の余分の元素耐性は決め済みの例外で「いずれか」の札 (S-33n6 ①、tree-mod-kind の anyEleNameOf) なので、その系統も入れる
 * (札を引くためだけ。「同じ系統」の札には数えない = tree-mod-kind の modKindOf が why "aim" にする、box A3)
 */
export const chosenFamilies = (data: PatchData, doc: TreeDoc, at?: string): ReadonlyMap<string, Aim> => {
  if (at === undefined) return onceHeld(FAMS, doc, () => famsOf(data, essAims(data, doc), doc));
  const had = onceHeld(PATH_FAMS, doc, () => new Map<string, ReadonlyMap<string, Aim>>());
  let r = had.get(at);
  if (!r) had.set(at, (r = famsOf(data, pathEssAims(data, doc, at), doc)));
  return r;
};
const PATH_FAMS = new WeakMap<TreeDoc, [number, Map<string, ReadonlyMap<string, Aim>>]>();
const famsOf = (data: PatchData, ess: readonly Aim[], doc: TreeDoc): ReadonlyMap<string, Aim> => {
  const out = new Map<string, Aim>();
  for (const a of [...ess, ...chosenAims(data, doc).filter((x) => x.anyEle)]) for (const f of aimFams(data, a)) if (!out.has(f)) out.set(f, a);
  return out;
};
/**
 * (S-33n ②、12-02 シミュ部長) 箱 at までの道 (親を辿った手) で打ったエッセンス / 合金で付きうる MOD。「同じ系統」はその道で付けたエッセンスの同系統だけ
 * (前は木の全部の手から拾い、エッセンスを打っていない隣の枝の筋力にも「同じ系統」が付いた)
 */
function pathEssAims(data: PatchData, doc: TreeDoc, at: string): Aim[] {
  const out = new Map<string, Aim>();
  for (let b = doc.boxes[at], n = 0; b?.parent && n < 200; b = doc.boxes[b.parent], n++) {
    const h = doc.boxes[b.parent]?.hand;
    for (const k of [...essenceModsOf(data, h?.currency), ...infiniteModsOf(h?.currency)]) out.set(k, { modId: k, tier: 99 });
  }
  return [...out.values()];
}
/** 選んだ狙いそのもの (段を満たす同じ MOD) の外れの式。これに当たらない MOD がネームドの aim (tree-mod-kind の modKindOf。☑ の無い狙いの MOD は今どおり外れ MOD、hand C0) */
export const chosenMiss = (data: PatchData, doc: TreeDoc): MissAims => onceHeld(CHOSEN, doc, () => missAims(data, chosenAimList(data, doc)));
/** 品の MOD m が名前を出す系統 (エッセンスの同系統・「いずれか」の系統、chosenFamilies) なら、その系統 (無ければ null)。at = 箱 id (その箱までの道のエッセンスだけで見る。無ければ木の全部) */
export function chosenFamilyOf(data: PatchData, doc: TreeDoc, m: StageMod, at?: string): string | null {
  const md = data.mods.get(m.modId);
  if (!md) return null;
  for (const f of chosenFamilies(data, doc, at).keys()) if (hasFamily(md, f)) return f;
  return null;
}
