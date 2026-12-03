/**
 * tree-mod-kind.ts — ツリーの MOD は「ネームド / ネームレス (画面の字は外れ MOD)」の 2 本 (S-33n、オーナー 12-02「ネームドルール / ネームレスルール の２つにわけて」)。
 * 品の MOD 1 つが どちらか + どの訳か を返すのは modKindOf 1 か所。どちらかは MOD が何かだけで決まり、☑ の有無・何段目で付いたかでは変わらない (☑ は数えの印 = S-33n3)。
 *
 * ネームド = ネームドの元の札 (tree-family-mark の namedSourcesOf: 完成形の見本・置き石 hand F13/hand C14・木の手のエッセンス / 合金 hand G2・無限のエッセンスの能力値・単体の元素) に当たる MOD (why "aim") と
 *   エッセンス / 合金と同じ系統の MOD (why "family"。系統で名前を出すのはエッセンスの同系統だけ、tree-family-mark の chosenFamilies)。
 *   行の札・☑ の候補は全部 tree-row-verdict の rowVerdictOf (種類 × 印 × 場面の表 1 枚、S-33n9) が引く。ここは種類と訳だけ。
 *   決め済みの例外は S-33n6 の 2 つだけ (「いずれか」の札 = anyEleNameOf、「打てない」の道の印 = pathMarkOf)。
 * ネームレス = それ以外 (why "random"。完成形の見本の MOD が低い段で付いた物も)。何の MOD かは見ず側ごとの数だけ (S-33n8)。
 *   ✦ (why "fixed")・フラックスは種類を変えない (ネームドの ✦ はネームド、フラックスで替わった先はその MOD 自身で決める、12-02)。未発現 (why "veiled") は名前の付け替えをしない別の枠 (box D3・S-60)。
 * 当たるかは外れの式 1 本 (tree-miss の isMissMod)。エンジンは変えない (G-06)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { eleClaimOf, isMissMod } from "./tree-miss";
import { chosenAimList, chosenFamilies, chosenFamilyOf, chosenMiss } from "./tree-family-mark";
import { isEleMod } from "./tree-ele-any";
import { lowTierHeldAim } from "./tree-low-tier";
import type { Aim, TreeBox, TreeDoc } from "./tree-model";

/** なぜその種類か: aim = 人が選んだ狙いそのもの / family = その系統の別の MOD / lowTier = 低ティアの道の低ティア MOD (S-33g ⑨) / random = 乱数の外れ / fixed = ✦ / veiled = 未発現 */
export type ModWhy = "aim" | "family" | "lowTier" | "random" | "fixed" | "veiled";
export interface ModKind {
  /** ネームド (名前で持つ) か外れか (S-33n) */ readonly kind: "named" | "miss";
  readonly why: ModWhy;
  /** 人が選んだ狙いの系統 (aim・family の時。系統の無い狙いは null) */ readonly family: string | null;
}

/**
 * (S-33n) 品の MOD m はネームドか外れか + 訳。
 * at = 品の箱 id (エッセンスの同系統はその箱までの道で打ったエッセンスだけ、S-33n ②。無ければ木の全部)
 */
export function modKindOf(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null, at?: string): ModKind {
  if (m.unrevealed) return { kind: "miss", why: "veiled", family: null };
  const aim = !isMissMod(m, chosenMiss(data, doc), it);
  const family = chosenFamilyOf(data, doc, m, at);
  // ✦ は MOD の種類を変えない (オーナー 12-02「ネームドがネームレスになるルールって存在しなくない？」): ネームドを ✦ で固定した物はネームドのまま、ネームレスの ✦ だけ外れ (S-33n7)
  if (m.fractured) return { kind: aim || family ? "named" : "miss", why: "fixed", family };
  if (aim) return { kind: "named", why: "aim", family };
  // (S-33g ⑨、スイッチ lowTierNet) 低ティアの箱とその下で、その箱の狙いと同じ MOD を低い段で持つ間はネームド (オーナー 12-03「そいつだけの処理で決めてあげた方が良さそうだね最後まで」)
  if (lowTierHeldAim(data, doc, m, it, at)) return { kind: "named", why: "lowTier", family };
  if (!family) return { kind: "miss", why: "random", family: null };
  // (box A3) 「いずれか」の系統で余った元素耐性は「いずれか」の札の名前だけ (why "aim" = 印なしなら名前 + 外れの色)。同じ系統の札 (小札「同じ系統」) には数えない。
  // エッセンスの同系統と重なる系統は chosenFamilies がエッセンスの札を先に持つので「同じ系統」のまま
  return chosenFamilies(data, doc, at).get(family)?.anyEle ? { kind: "named", why: "aim", family } : { kind: "named", why: "family", family };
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
