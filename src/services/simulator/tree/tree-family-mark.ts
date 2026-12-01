/**
 * tree-family-mark.ts — 人が選んだ狙いと同じ系統の MOD に名前の印 (S-33e3 仮、スイッチ simFamily。オーナー 12-01「外れMODではなくネームドMODとして扱ってくれ同じ系統ファミリーは。
 * 消去選択で即ハズレMODになるから」、12-02 手の窓の「狙いを足す」= S-33f も入れる)。
 * 人が選んだ狙い = 完成形の狙い・置き石 (発現で選んだ MOD・普通の手の「狙いの MOD を足す」S-33f)・木の手のエッセンス / 合金の MOD (S-33c)・残したい MOD に ☑ した MOD。
 * その系統 (E-11、系統の見方は mod-rules の hasFamily・aimFams = エンジンの occupiedFamiliesOf) の MOD が乱数で付いても、数え (当たり外れ) は外れのまま (体の外れの数は変えない)、
 * 名前は出し続ける (カード・手の窓)。中身の鍵 (枠) には入れない (S-33e3 ③、12-02: 外れの箱は外れ全部を 1 つで受けるので、入れると枠が見本の乱数で決まり 30 人回しが止まり・開き直しで木が変わった)。
 * 完全に消えるまで (品に付いている間ずっと) 印は付く = 品だけで決まる (道の ☑ の印 aimed は見ない)。エンジンは変えない
 */
import { flag, type Flag } from "../../../web/release-flags";
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { hasFamily } from "../../mods/mod-rules";
import { isMissMod, missAims, type MissAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
import { midAims, onceHeld, placedAims } from "./tree-veil";
import type { Aim, TreeDoc } from "./tree-model";

/** (S-33e3) スイッチ simFamily (読むのはここ 1 か所)。表 release-flags-list.ts はデザイン部の持ち場なので、表に載るまでは名前だけ渡す (tree-flux の eleNoFlux と同じ) */
export const familyMarkOn = (): boolean => flag("simFamily" as Flag);
const FAMS = new WeakMap<TreeDoc, [number, ReadonlyMap<string, Aim>]>(), CHOSEN = new WeakMap<TreeDoc, [number, MissAims]>();
/** 人が選んだ狙いの札 */
const chosenAims = (data: PatchData, doc: TreeDoc): Aim[] =>
  [...(doc.memoAims ?? []), ...placedAims(data, doc), ...midAims(data, doc), ...Object.values(doc.boxes).flatMap((b) => [...(b.hand?.keep ?? []), ...(b.handBack?.keep ?? [])])];
/** 人が選んだ狙いの系統 → その系統を持つ最初の札 (木が変わらない間は 1 回だけ作る = onceHeld) */
export const chosenFamilies = (data: PatchData, doc: TreeDoc): ReadonlyMap<string, Aim> => onceHeld(FAMS, doc, () => {
  const out = new Map<string, Aim>();
  for (const a of chosenAims(data, doc)) for (const f of aimFams(data, a)) if (!out.has(f)) out.set(f, a);
  return out;
});
/** 選んだ狙いそのもの (段を満たす同じ MOD) は「別の MOD」でない = この印の外 (☑ の無い狙いの MOD は今どおり外れ MOD、S-82c) */
const chosenMiss = (data: PatchData, doc: TreeDoc): MissAims => onceHeld(CHOSEN, doc, () => missAims(data, chosenAims(data, doc)));
/** 品の MOD m が人の選んだ狙いの系統なら、その系統 (無ければ null) */
export function chosenFamilyOf(data: PatchData, doc: TreeDoc, m: StageMod): string | null {
  const md = data.mods.get(m.modId);
  if (!md) return null;
  for (const f of chosenFamilies(data, doc).keys()) if (hasFamily(md, f)) return f;
  return null;
}
/** 名前を出す同じ系統の外れか (スイッチの外・✦・未発現は false。外れかは外れの式 1 本 isMissMod) */
export function isFamilyMiss(data: PatchData, doc: TreeDoc, m: StageMod, miss: MissAims, it: StageItem): boolean {
  return familyMarkOn() && !m.fractured && !m.unrevealed && isMissMod(m, miss, it) && isMissMod(m, chosenMiss(data, doc), it) && !!chosenFamilyOf(data, doc, m);
}
/**
 * (S-33e3 ④、12-02 オーナー「ネームドはすべて消える可能性がある手を置いたらハズレＭＯＤに名前変えるんじゃなくてオレンジ色で表示させたらおｋじゃん」)
 * 名前の付いた MOD か = 人が選んだ狙い (完成形・置き石・S-33f・エッセンス / 合金・残したい MOD) に当たる MOD か、その系統の MOD。
 * 外れに数える時も「外れ MOD」に名前を替えず、名前のまま外れの色で出す (数えは変えない、見た目だけ)。スイッチの外・✦・未発現は false
 */
export function isNamedMod(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null): boolean {
  return familyMarkOn() && !m.fractured && !m.unrevealed && (!isMissMod(m, chosenMiss(data, doc), it) || !!chosenFamilyOf(data, doc, m));
}
/**
 * (S-33e3 ⑧、12-02 オーナー「選べる」) 消去などの残したい MOD の ☑ に出せる名前の付いた MOD の modId (人が選んだ狙いの系統の MOD。☑ の無い狙いそのものも)。
 * 今までの候補に無い物は既定の ☑ には入れない (数えは外れのまま、☑ した時だけ残したい MOD = 名前の印、tree-row-tags の keepExtrasOf)。スイッチの外は空
 */
export function familyKeepIds(data: PatchData, doc: TreeDoc, it: StageItem): Set<string> {
  const out = new Set<string>();
  if (!familyMarkOn()) return out;
  for (const m of [...it.prefixes, ...it.suffixes]) if (!m.fractured && !m.unrevealed && chosenFamilyOf(data, doc, m)) out.add(m.modId);
  return out;
}
