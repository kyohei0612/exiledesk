/**
 * tree-family-mark.ts — ネームド (S-33n) の元: 人が選んだ狙い (aim の見分けの相手) と、名前を出す系統 (エッセンスの同系統だけ、S-33n ①②)。スイッチ simFamily。
 * 人が選んだ狙い = 完成形の狙い・置き石 (発現で選んだ MOD・普通の手の「狙いの MOD を足す」S-33f)・木の手のエッセンス / 合金の MOD (S-33c・無限のエッセンスの能力値)・残したい MOD に ☑ した MOD。
 * 名前を出す系統は木の手のエッセンス / 合金の系統だけ (オーナー 12-02 の 2 本の決め、⑦ R1。前は人が選んだ物すべての系統)。系統の見方は mod-rules の hasFamily・aimFams (E-11)。
 * 印なしの同系統は外れに数え (S-33n3)、☑ して残せば印ありで名前と側で分ける (S-33n4、⑦ R6)。品だけで決まる (道の ☑ の印 aimed は見ない)。エンジンは変えない。
 * MOD 1 つがネームドか外れかの見分け (isNamedMod・isFamilyMiss・familyKeepIds) は tree-mod-kind の modKindOf
 */
import { flag } from "../../../web/release-flags";
import type { PatchData, StageMod } from "../../craft-stage/engine";
import { hasFamily } from "../../mods/mod-rules";
import { missAims, type MissAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
import { essAims, midAims, onceHeld, placedAims } from "./tree-veil";
import type { Aim, TreeDoc } from "./tree-model";

/** (S-33e3) スイッチ simFamily (読むのはここ 1 か所) */
export const familyMarkOn = (): boolean => flag("simFamily");
const FAMS = new WeakMap<TreeDoc, [number, ReadonlyMap<string, Aim>]>(), CHOSEN = new WeakMap<TreeDoc, [number, MissAims]>(), LIST = new WeakMap<TreeDoc, [number, Aim[]]>();
/** 人が選んだ狙いの札 */
const chosenAims = (data: PatchData, doc: TreeDoc): Aim[] =>
  [...(doc.memoAims ?? []), ...placedAims(data, doc), ...midAims(data, doc), ...Object.values(doc.boxes).flatMap((b) => [...(b.hand?.keep ?? []), ...(b.handBack?.keep ?? [])])];
/** 人が選んだ狙いの札の並び (chosenMiss の targets と同じ番号。「いずれか」が取った札を引く tree-mod-kind の anyEleNameOf が使う) */
export const chosenAimList = (data: PatchData, doc: TreeDoc): readonly Aim[] => onceHeld(LIST, doc, () => chosenAims(data, doc));
/**
 * 名前を出す系統 → その系統を持つ最初の札 (木が変わらない間は 1 回だけ作る = onceHeld)。系統で名前を出すのは「エッセンスの同系統」だけ (S-33n ①②、⑦ R1):
 * 木の手のエッセンス / 合金で付きうる MOD (essAims、完成形にある物・無限のエッセンスの能力値も) の系統。見本・置き石・足した狙い・残したい MOD の同系統はネームレス。
 * 「いずれか」の系統の余分の元素耐性は決め済みの例外で「いずれか」の札 (S-33n6 ①、tree-mod-kind の anyEleNameOf) なので、その系統も入れる
 */
export const chosenFamilies = (data: PatchData, doc: TreeDoc): ReadonlyMap<string, Aim> => onceHeld(FAMS, doc, () => {
  const out = new Map<string, Aim>();
  for (const a of [...essAims(data, doc), ...chosenAims(data, doc).filter((x) => x.anyEle)]) for (const f of aimFams(data, a)) if (!out.has(f)) out.set(f, a);
  return out;
});
/** 選んだ狙いそのもの (段を満たす同じ MOD) の外れの式。これに当たらない MOD がネームドの aim (tree-mod-kind の modKindOf。☑ の無い狙いの MOD は今どおり外れ MOD、S-82c) */
export const chosenMiss = (data: PatchData, doc: TreeDoc): MissAims => onceHeld(CHOSEN, doc, () => missAims(data, chosenAimList(data, doc)));
/** 品の MOD m が名前を出す系統 (エッセンスの同系統・「いずれか」の系統、chosenFamilies) なら、その系統 (無ければ null) */
export function chosenFamilyOf(data: PatchData, doc: TreeDoc, m: StageMod): string | null {
  const md = data.mods.get(m.modId);
  if (!md) return null;
  for (const f of chosenFamilies(data, doc).keys()) if (hasFamily(md, f)) return f;
  return null;
}
