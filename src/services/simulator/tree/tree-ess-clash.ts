/**
 * tree-ess-clash.ts — エッセンス / 合金を打つ箱の下の「<エッセンス> が打てない (同じ系統の MOD が付いている)」の枝 (S-33e2、鍵 ec:<エッセンスの鍵>) の鍵と人の振り分け。
 * オーナー 11-30「エッセンスをつける時にそのハズレMODを見て、枝を作る」「案 A」「エッセンスを打った瞬間に確認が入るため事故りにくい」「予測不可でいんじゃない」。
 * 同じ系統の MOD があって打てないかはエンジンの E-56 (essenceHold = essenceTierVerdict) だけで見る (外れ・狙い・クラフト MOD・未発現・固定を問わない)。
 * 箱を出すかの決め (tree-ess-clash-arrive → views の tree-ess-clash-sync)・配置と回す時の送り先 (clashOutcomeOf・tree-run) は全部この clashOn。
 * 箱は手の決まっていない普通の未設定の箱 (予測不可に数えない、オーナー 12-01「未設定だね設定してもらお」)。人が手を置けば普通の箱
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { boxAims, type Aim, type OutKind, type TreeBox, type TreeDoc } from "./tree-model";
import { joinKeys, stripLv } from "./tree-whittle";
import { wayPart, withoutWay } from "./tree-way-part";
import { sameAim } from "./tree-hand-core";
import { essenceHold } from "./tree-hit";
import { isMissMod, missAims, type MissAims } from "./tree-miss";
import { aimHeldOn } from "./tree-aim";
import { midAims } from "./tree-veil";
import { aimsOf } from "./tree-sample";
import { flag, type Flag } from "../../../web/release-flags";

const EC = "ec:";
/**
 * (S-33e2 ①⑦、12-02 オーナー「高貴が打った枝から伸びないとその打てない箱」) スイッチ clashAtCause: すぐ前の手でハズレ MOD が付いて打てなくなる時も、
 * エッセンス / 合金の箱の下でなく、そのハズレ MOD が付いた手の箱の横に「打てない」の箱を出す。表 release-flags-list.ts はデザイン部の持ち場なので名前だけ渡す
 */
export const clashAtCauseOn = (): boolean => flag("clashAtCause" as Flag);
/** 箱の鍵 (エッセンスの鍵の "/" を道の札の区切りと混ぜない) */
export const clashKey = (ess: string): string => EC + encodeURIComponent(ess);
/** 鍵のエッセンス / 合金の鍵 (この箱でなければ null) */
export const clashEssOf = (k: string | undefined): string | null => (k?.startsWith(EC) ? decodeURIComponent(k.slice(EC.length)) : null);
export const isClashBox = (b: Pick<TreeBox, "out" | "junkKey"> | undefined): boolean => b?.out === "blocked" && !!clashEssOf(b.junkKey);

/** 品 item に同じ系統の MOD があってエッセンス / 合金 ess を打てない (エンジンの E-56。塞がる・同格以上で飛ばすの両方) */
export const clashOn = (data: PatchData, item: StageItem, ess: string): boolean => !!essenceHold(data, item, ess);
/**
 * (S-33e2 ⑧、12-02 オーナー「残すMOD設定がでるでしょ？その場合ルール通りならその状態で考え方はネームドMODと同じ挙動でおｋ」) 「打てない」の道の箱 b の手の結果の鍵 `ek:1` (塞ぐ MOD が残る = 印あり) /
 * `ek:0` (消えた = 印なし)。消去・カオスなどで残った人と消えた人を別の箱にする (中身の鍵は外れのまま S-33e3 ③ なので、鍵が無いと 1 箱にまとまり印が代表しだいになった = c3f65d08 の b111 のカオス)。
 * 道の外・打つ前から打てる人は undefined。残る / 消えたはエンジンの E-56 (clashOn) だけで見る
 */
export function clashStayKey(data: PatchData, doc: TreeDoc, b: TreeBox, before: StageItem, after: StageItem): string | undefined {
  for (let x: TreeBox | undefined = b, n = 0; x && n < 200; x = doc.boxes[x!.parent ?? ""], n++) {
    if (!isClashBox(x)) continue;
    const e = clashEssOf(x.junkKey);
    return e && clashOn(data, before, e) ? (clashOn(data, after, e) ? "ek:1" : "ek:0") : undefined;
  }
  return undefined;
}
const EK = (p: string): boolean => p === "ek:0" || p === "ek:1";
/** 鍵に clashStayKey の部品があるか */
export const clashStayOf = (k: string | undefined): boolean => !!k && k.split(";").some(EK);
/** 鍵から clashStayKey の部品を外す (無くなれば undefined) */
export const withoutClashStay = (k: string | undefined): string | undefined => (k ? k.split(";").filter((p) => !EK(p)).join(";") || undefined : undefined);
/** 鍵の clashStayKey の部品 (無ければ undefined) */
export const clashStayPart = (k: string | undefined): string | undefined => k?.split(";").find(EK);
/**
 * (スイッチ clashHit、sim-rules-hand G8) 当たり (付いた狙い・打った後) の結果も ek: で分ける。12-07 猫ごたつさんの要望 (874893fb・c971f01f・cac7bb62): 当たりだけ鍵が無く、
 * 塞ぐ MOD が残った人と消えた人が 1 箱に混ざり、代表しだいで残った人が本道へ ↩ して後の合金が打てない・消えた人の行き先が無く止まった。
 * 鍵の並びは狙いの付いた当たりだけ付き方の鍵 (w:、tree-hit-way) の前 = w: はいつも最後。打った後 (札の空の当たり) は外れと同じく後ろへ
 */
export const clashHitOn = (): boolean => flag("clashHit" as Flag);
type HitOc = { out: OutKind; hits: readonly Aim[]; junkKey?: string };
/** 鍵 k に ek を足す (狙いの付いた当たりは付き方の鍵の前) */
export function withClashStay<T extends HitOc>(oc: T, ek: string | undefined): T {
  if (!ek) return oc;
  const w = oc.out === "hit" && oc.hits.length ? wayPart(oc.junkKey) : undefined;
  return { ...oc, junkKey: joinKeys(joinKeys(w ? withoutWay(oc.junkKey) : oc.junkKey, ek), w) };
}
/**
 * 回す時 (tree-outcome の plainOutcomeOf): 当たりの人に ek を足し、付き方の鍵を attach で付けた鍵の当たり (打った後は打った後) の箱が同じ狙いである時だけその鍵。
 * 無ければ null (= 今どおり。洗い出しが 1 通りで ek を外した箱・道の外)
 */
export function clashHitOf<T extends HitOc>(data: PatchData, doc: TreeDoc, b: TreeBox, oc: T, w: string | undefined, before: StageItem, after: StageItem, attach: (x: T, w: string | undefined) => T): T | null {
  if (oc.out !== "hit" || !clashHitOn()) return null;
  const ek = clashStayKey(data, doc, b, before, after);
  if (!ek) return null;
  const r = attach(withClashStay(oc, ek), w), k = stripLv(r.junkKey);
  return b.outs.some((id) => { const c = doc.boxes[id]; return !!c && stripLv(c.junkKey) === k && (oc.hits.length ? c.out === "hit" && boxAims(c).some((x) => oc.hits.some((a) => sameAim(data, a, x))) : c.out === "any" || c.out === "hit"); }) ? r : null;
}
/** 組み直しの札 (tree-rebuild の savedKeyOf): ek の部品を外した札 (この直しより前の保存の当たりの決めを、残る / 消えたで分かれた箱の両方へ) */
export const clashHitBare = (tail: string): string | null => (/[[;]ek:[01]/.test(tail) ? tail.replace(/;ek:[01]/, "").replace(/\[ek:[01];?/, "[").replace(/\[\]/, "") : null);
/** エッセンス / 合金の箱 b の下の「打てない」の箱 (無ければ undefined) */
export const clashNetOf = (doc: TreeDoc, b: TreeBox): string | undefined => (b.hand ? b.outs.find((id) => isClashBox(doc.boxes[id]) && clashEssOf(doc.boxes[id]!.junkKey) === b.hand!.currency) : undefined);
/**
 * (回す・見本・精査・配置で同じ、tree-outcome の boxOutcomeOf から) エッセンス / 合金の箱 b に、同じ系統の MOD を持って着いて打てない人を「打てない」の箱へ。
 * ハズレ MOD が付く手の箱 b (S-33e2 ⑦) では、この手で新しく付いたのがハズレ MOD だけ (名前の付いた MOD = 狙い・冒涜・未発現・クラフト・✦ が無い) で、
 * 打つ前は打てたエッセンス / 合金がこの手の後に打てなくなった人を、そのエッセンス / 合金の箱へ (枝を出す決め tree-ess-clash-carry と同じ見方 missOnlyAdded)。
 * 前は狙いが付いた当たりの人まで送り、当たりの箱の下が誰も来ない箱になって、手を置いた直後の木と開き直した木で自動の ↩ が食い違った (12-01 出しの見張り R-06c、fb-93f57291)。
 * その箱がある時だけ。品が同じ物かは見ない (中身の鍵で覚えた枝でも同じ)
 */
export function clashOutcomeOf<T extends { out: OutKind; hits: unknown[]; junkKey?: string }>(data: PatchData, doc: TreeDoc, b: TreeBox, oc: T, before: StageItem, after: StageItem): T {
  const net = clashNetOf(doc, b);
  if (net && clashOn(data, before, b.hand!.currency)) return { ...oc, out: "blocked", hits: [], junkKey: doc.boxes[net]!.junkKey! };
  if (oc.out === "blocked" || after === before) return oc;
  for (const id of b.outs) {
    const c = doc.boxes[id], ess = isClashBox(c) ? clashEssOf(c!.junkKey) : null;
    if (ess && ess !== b.hand?.currency && clashOn(data, after, ess) && !clashOn(data, before, ess) && missOnlyAdded(data, doc, before, after)) return { ...oc, out: "blocked", hits: [], junkKey: c!.junkKey! };
  }
  return oc;
}
/** 品 it に MOD m (段は問わない) がまだ付いているか (当たりの判定 aimHeldOn = エンジンの aimHeldIn。段を問わない札の段 99) */
const heldAny = (data: PatchData, it: StageItem, m: StageMod): boolean => aimHeldOn(data, it, { modId: m.modId, tier: 99 });
/**
 * 「ハズレ MOD」の名前で出ない物 (発現した冒涜・クラフト・✦・木の手のエッセンスの MOD。エッセンスの MOD かは当たりの式 = エンジンの aimHits で見る)。
 * 未発現の冒涜はネームレス (S-33n ②) なので入れない = 未発現だけが付いた手も「ハズレ MOD が付いた」に数える (⑦ R7)
 */
export const namedMod = (m: StageMod, mid: MissAims, it: StageItem): boolean => !m.unrevealed && (!!(m.fractured || m.crafted || m.desecrated) || !isMissMod(m, mid, it));
/** before → after で新しく付いた MOD に名前の付いた物が無く、ハズレ MOD がある (S-33e2 ⑦ の「ハズレ MOD が付いた」) */
export function missOnlyAdded(data: PatchData, doc: TreeDoc, before: StageItem, after: StageItem): boolean {
  const n = [...after.prefixes, ...after.suffixes].filter((m) => !heldAny(data, before, m));
  const mid = missAims(data, midAims(data, doc)), x = missAims(data, aimsOf(data, doc));
  return !n.some((m) => namedMod(m, mid, after)) && n.some((m) => isMissMod(m, x, after));
}
