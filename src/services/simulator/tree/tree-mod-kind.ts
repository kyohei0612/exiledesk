/**
 * tree-mod-kind.ts — ツリーの MOD は「ネームド / 外れ」の 2 種類 (S-33n、オーナー 12-02「今ツリーってネームドＭＯＤとハズレＭＯＤ2種類しかないはずだけど決まりとして」)。
 * 品の MOD 1 つが どちらか + どの訳か を返すのは modKindOf 1 か所。行の札 (tree-row-tags・tree-gone-tags・tree-gone-named) と
 * 数えの判定 (tree-judge の道の印) の名前の見分けはここを通る。挙動は前と同じ (12-02 の整理は置き場を寄せただけ)。
 *
 * 入口 1 ネームド = 人が選んだ狙い (完成形・置き石 S-33/S-33f・木の手のエッセンス / 合金 S-33c・残したい MOD) に当たる MOD (why "aim") とその系統の MOD (why "family")。
 *   その下の例外 (名前のまま出すが、数えはその決まりのとおり):
 *   - ☑ の無い / ☑ を外した狙い = 名前のまま外れの色で外れに数える (S-33e3 ⑦、札 tree-row-tags の namedMissTag)・次の箱で「消えてもいい」(S-33e3 ⑨、tree-gone-named)
 *   - 手の窓で消えうる候補・全部消えてよい消去の箱・☑ を外した手の次の箱 = 名前 + 「消えてもいい」(S-27h・S-27i・S-33e3 ⑨)。
 *     名前を出すかの拾い方は goneNameOf 1 か所 (12-02 に揃えた、S-33n ④。札は tree-row-tags の goneRowOf)
 *   - 同じ系統の乱数の MOD = 名前 + 「同じ系統」、数えと中身の鍵は外れ 1 つ (S-33e3 ②③、isFamilyMiss)
 *   - 完成形の狙いの低い段 = 「P<n> 以下 … 低ティア MOD」の行 (S-33g ④、lowGoalOf)・止まり (S-33g ①、tree-low-tier)・古い低ティアの道の印 (S-33g ⑧、pathMarkOf)
 *   - エッセンス / 合金を塞ぐ MOD = 「打てない」の印を品に残る間ずっと受け継ぐ (S-33e2 ⑧、pathMarkOf・tree-ess-clash の clashOn / clashStayKey)
 *   - 完成形に無いエッセンスの MOD = 残したい MOD で選ばれなければ外れ (S-33c、tree-row-tags の cutEssenceOf)
 * 入口 2 外れ = それ以外 (why "random")。何の MOD かは見ず側ごとの数だけ (S-60・S-161)。✦ (why "fixed") と未発現 (why "veiled") は名前の付け替えをしない別の枠 (S-61・S-60)。
 * 系統はエンジンの系統 (E-11、mod-rules の hasFamily)、当たるかは外れの式 1 本 (tree-miss の isMissMod)。エンジンは変えない (G-06)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { hasFamily } from "../../mods/mod-rules";
import { eleClaimOf, isMissMod, missAims, type MissAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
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
export function goneNameOf(data: PatchData, doc: TreeDoc, m: StageMod, it: StageItem): "aim" | "family" | null {
  if (m.fractured || m.unrevealed) return null;
  const named = goneNames(data, doc);
  if (isFamilyMiss(data, doc, m, named, it)) return "family";
  return !isMissMod(m, named, it) || isNamedMod(data, doc, m, it) ? "aim" : null;
}

/** なぜその種類か: aim = 人が選んだ狙いそのもの / family = その系統の別の MOD / random = 乱数の外れ / fixed = ✦ / veiled = 未発現 */
export type ModWhy = "aim" | "family" | "random" | "fixed" | "veiled";
export interface ModKind {
  /** ネームド (名前で持つ) か外れか (S-33n) */ readonly kind: "named" | "miss";
  readonly why: ModWhy;
  /** 人が選んだ狙いの系統 (aim・family の時。系統の無い狙いは null) */ readonly family: string | null;
}

/** (S-33n) 品の MOD m はネームドか外れか + 訳。スイッチ simFamily は見ない (見るのは下の isNamedMod など、読むのは tree-family-mark の familyMarkOn) */
export function modKindOf(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null): ModKind {
  if (m.unrevealed) return { kind: "miss", why: "veiled", family: null };
  const aim = !isMissMod(m, chosenMiss(data, doc), it);
  if (m.fractured) return { kind: aim ? "named" : "miss", why: "fixed", family: null };
  const family = chosenFamilyOf(data, doc, m);
  if (aim) return { kind: "named", why: "aim", family };
  return family ? { kind: "named", why: "family", family } : { kind: "miss", why: "random", family: null };
}

/**
 * (S-33e3 ⑦) 名前の付いた MOD か = ネームドの aim・family (✦・未発現は外)。外れに数える時も「外れ MOD」に名前を替えず、名前のまま外れの色で出す。スイッチの外は false
 */
export function isNamedMod(data: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null): boolean {
  if (!familyMarkOn()) return false;
  const w = modKindOf(data, doc, m, it).why;
  return w === "aim" || w === "family";
}
/** (S-33e3 ②) 名前を出す同じ系統の外れか = ネームドの family で、この見方の狙い miss にも当たらない物。スイッチの外は false */
export function isFamilyMiss(data: PatchData, doc: TreeDoc, m: StageMod, miss: MissAims, it: StageItem): boolean {
  return familyMarkOn() && modKindOf(data, doc, m, it).why === "family" && isMissMod(m, miss, it);
}
/**
 * (S-33e3 ⑧) 消去などの残したい MOD の ☑ に出せる名前の付いた MOD の modId (人が選んだ狙いの系統を持つネームド。☑ の無い狙いそのものも)。
 * 今までの候補に無い物は既定の ☑ には入れない (tree-row-tags の keepExtrasOf)。スイッチの外は空
 */
export function familyKeepIds(data: PatchData, doc: TreeDoc, it: StageItem): Set<string> {
  const out = new Set<string>();
  if (!familyMarkOn()) return out;
  for (const m of [...it.prefixes, ...it.suffixes]) if (modKindOf(data, doc, m, it).family) out.add(m.modId);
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
/** (S-33g ④) 完成形の狙いの系統で段の足りない MOD なら、その完成形の狙い (「いずれか」は見ない)。行を低ティアの形にするかは呼ぶ側 (tree-row-tags の lowRow) */
export function lowGoalOf(data: PatchData, doc: TreeDoc, m: StageMod): Aim | undefined {
  const md = data.mods.get(m.modId);
  return (doc.memoAims ?? []).find((a) => !a.anyEle && aimFams(data, a).some((f) => !!md && hasFamily(md, f)) && isMissMod(m, missAims(data, [a])));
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
