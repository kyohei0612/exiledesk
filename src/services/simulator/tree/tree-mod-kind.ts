/**
 * tree-mod-kind.ts — ツリーの MOD は「ネームド / ネームレス (画面の字は外れ MOD)」の 2 本 (S-33n、オーナー 12-02「ネームドルール / ネームレスルール の２つにわけて」)。
 * 品の MOD 1 つが どちらか + どの訳か を返すのは modKindOf 1 か所。どちらかは MOD が何かだけで決まり、☑ の有無・何段目で付いたかでは変わらない (☑ は数えの印 = S-33n3)。
 *
 * ネームド = 人が選んだ狙い (完成形の見本・置き石 S-33/S-33f・木の手のエッセンス / 合金 S-33c・無限のエッセンスの能力値・残したい MOD) に当たる MOD (why "aim") と
 *   エッセンス / 合金と同じ系統の MOD (why "family"。系統で名前を出すのはエッセンスの同系統だけ、tree-family-mark の chosenFamilies)。
 *   印なしも名前のまま外れの色 (S-33n2、札 tree-row-tags の namedMissTag・familyTag)、消える手の候補で最初から ☑ (S-33n3 ②、familyKeepIds)。
 *   決め済みの例外は S-33n6 の 2 つだけ (「いずれか」の札 = anyEleNameOf、「打てない」の道の印 = pathMarkOf)。
 * ネームレス = それ以外 (why "random"。完成形の見本の MOD が低い段で付いた物も)。何の MOD かは見ず側ごとの数だけ (S-33n8)。
 *   ✦ (why "fixed") は種類を変えない (ネームドの ✦ はネームド、12-02)。未発現 (why "veiled") は名前の付け替えをしない別の枠 (S-61・S-60)。
 * 当たるかは外れの式 1 本 (tree-miss の isMissMod)。エンジンは変えない (G-06)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { eleClaimOf, isMissMod, missAims, type MissAims } from "./tree-miss";
import { chosenAimList, chosenFamilies, chosenFamilyOf, chosenMiss, familyMarkOn } from "./tree-family-mark";
import { isEleMod } from "./tree-ele-any";
import { midAims, onceHeld, placedAims } from "./tree-veil";
import type { Aim, TreeBox, TreeDoc } from "./tree-model";

const GONE = new WeakMap<TreeDoc, [number, MissAims]>();
/** (S-27h) 名前の組 = 完成形の狙い・木の手のエッセンス / 合金の MOD (S-33c)・置き石 (S-33・S-33f) の外れの式 (木が変わらない間は 1 回だけ作る) */
const goneNames = (data: PatchData, doc: TreeDoc): MissAims => onceHeld(GONE, doc, () => missAims(data, [...(doc.memoAims ?? []), ...midAims(data, doc), ...placedAims(data, doc)]));
/**
 * (S-27h・S-33n ④) 消えてもいい MOD を名前で出すか: "aim" = 名前の組に当たる MOD か名前の付いた MOD (isNamedMod)、"family" = 名前の組と同じ系統の乱数の MOD
 * (S-33e3 ②、説明は「同じ系統」)、null = 乱数の外れ (「外れ MOD」のまま)・✦・未発現。手の窓 (tree-gone-tags の heldTags)・全部消えてよい消去の箱 (tree-row-tags の chainBox)・
 * ☑ を外した手の次の箱 (tree-gone-named) が同じこれを見る (前は手の窓と消去の箱で別々に組み、消去の箱だけ置き石・☑ した MOD の拾いが違った)。スイッチ goneTag は呼ぶ側
 */
export function goneNameOf(data: PatchData, doc: TreeDoc, m: StageMod, it: StageItem, at?: string): "aim" | "family" | null {
  if (m.fractured || m.unrevealed) return null;
  const named = goneNames(data, doc);
  if (isFamilyMiss(data, doc, m, named, it, at)) return "family";
  return !isMissMod(m, named, it) || isNamedMod(data, doc, m, it, at) ? "aim" : null;
}

/** なぜその種類か: aim = 人が選んだ狙いそのもの / family = その系統の別の MOD / random = 乱数の外れ / fixed = ✦ / veiled = 未発現 */
export type ModWhy = "aim" | "family" | "random" | "fixed" | "veiled";
export interface ModKind {
  /** ネームド (名前で持つ) か外れか (S-33n) */ readonly kind: "named" | "miss";
  readonly why: ModWhy;
  /** 人が選んだ狙いの系統 (aim・family の時。系統の無い狙いは null) */ readonly family: string | null;
}

/**
 * (S-33n) 品の MOD m はネームドか外れか + 訳。スイッチ simFamily は見ない (見るのは下の isNamedMod など、読むのは tree-family-mark の familyMarkOn)。
 * at = 品の箱 id (エッセンスの同系統はその箱までの道で打ったエッセンスだけ、S-33n ②。無ければ木の全部)
 */
export function modKindOf(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null, at?: string): ModKind {
  if (m.unrevealed) return { kind: "miss", why: "veiled", family: null };
  const aim = !isMissMod(m, chosenMiss(data, doc), it);
  const family = chosenFamilyOf(data, doc, m, at);
  // ✦ は MOD の種類を変えない (オーナー 12-02「ネームドがネームレスになるルールって存在しなくない？」): ネームドを ✦ で固定した物はネームドのまま、ネームレスの ✦ だけ外れ (S-33n7)
  if (m.fractured) return { kind: aim || family ? "named" : "miss", why: "fixed", family };
  if (aim) return { kind: "named", why: "aim", family };
  return family ? { kind: "named", why: "family", family } : { kind: "miss", why: "random", family: null };
}

/**
 * (S-33e3 ⑦) 名前の付いた MOD か = ネームドの aim・family (✦・未発現は外)。外れに数える時も「外れ MOD」に名前を替えず、名前のまま外れの色で出す。スイッチの外は false
 */
export function isNamedMod(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null, at?: string): boolean {
  if (!familyMarkOn()) return false;
  const w = modKindOf(data, doc, m, it, at).why;
  return w === "aim" || w === "family";
}
/** (S-33e3 ②) 名前を出す同じ系統の外れか = ネームドの family で、この見方の狙い miss にも当たらない物。スイッチの外は false */
export function isFamilyMiss(data: PatchData, doc: TreeDoc, m: StageMod, miss: MissAims, it: StageItem, at?: string): boolean {
  return familyMarkOn() && modKindOf(data, doc, m, it, at).why === "family" && isMissMod(m, miss, it);
}
/**
 * (S-33n3 ②) 消える手の残したい MOD の ☑ に出せる MOD の modId = 品に付いているネームド全部 (✦・未発現の外)。今までの候補 (☑ の印など) に無い物も選べ、
 * 既定で ☑ (use-hand-keep の defaults、⑦ R1)。スイッチの外は空
 */
export function familyKeepIds(data: PatchData, doc: TreeDoc, it: StageItem, at?: string): Set<string> {
  const out = new Set<string>();
  if (!familyMarkOn()) return out;
  for (const m of [...it.prefixes, ...it.suffixes]) if (modKindOf(data, doc, m, it, at).kind === "named" && !m.fractured) out.add(m.modId);
  return out;
}
/**
 * (S-10h2 ④・S-33n、オーナー 12-02「他のネームドと同じ扱いで表示。仮MODは置かない」) 品の MOD m が「いずれか」の元素耐性として名前を出す物なら、その「いずれか」の札。
 * claimed = 人が選んだ「いずれか」が取った当たり (札は番号つき)、false = 「いずれか」の系統の余分の元素耐性 (札は番号なし)。
 * 名前は「いずれかの元素耐性 (幅)」で、具体の元素と値 (見本の乱数) は出さない。単体の火・冷気・雷などほかの狙いに当たる MOD・元素耐性でない MOD は null。
 * 取り合いは人が選んだ狙い全部 (chosenMiss) でエンジンの割り当て (eleClaimOf)。it が無い時 (前の箱の品の MOD) は系統だけで見る
 */
export function anyEleNameOf(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null): { aim: Aim; claimed: boolean } | null {
  if (m.unrevealed || !isEleMod(data, m.modId)) return null;
  const list = chosenAimList(data, doc);
  if (!list.some((a) => a.anyEle)) return null;
  if (it) {
    const miss = chosenMiss(data, doc), t = eleClaimOf(it, miss).get(m), g = t ? list[miss.targets.indexOf(t)] : undefined;
    if (g?.anyEle) return { aim: g, claimed: true };
    if (!isMissMod(m, miss, it)) return null; // 「いずれか」でない狙い (単体の元素など) に当たる = その狙いの名前
  }
  const f = chosenFamilyOf(data, doc, m), a = f ? chosenFamilies(data, doc).get(f) : undefined;
  return a?.anyEle ? { aim: a, claimed: false } : null;
}
/**
 * (S-33e2 ⑧・S-33g ⑧) ネームドの例外の印を下の箱へ受け継ぐ道の鍵: 箱 id から上へ辿って最初の印の箱 (isMark) が id そのものか、
 * その印の MOD がまだ品に残る (holds) なら印の箱の鍵 (junkKey)、ほかは null。「打てない」の道 (ec:) と低ティアの道 (lt:) が同じ形で使う
 */
export function pathMarkOf(doc: TreeDoc, id: string, isMark: (b: TreeBox) => boolean, holds: (mark: TreeBox) => boolean): string | null {
  for (let b = doc.boxes[id], n = 0; b && n < 200; b = doc.boxes[b.parent ?? ""], n++) {
    if (!isMark(b)) continue;
    return b.id === id || holds(b) ? b.junkKey ?? null : null;
  }
  return null;
}
