/**
 * tree-ess-clash.ts — エッセンス / 合金を打つ箱の下の「<エッセンス> が打てない (同じ系統の MOD が付いている)」の枝 (S-33e2、鍵 ec:<エッセンスの鍵>) の鍵と人の振り分け。
 * オーナー 11-30「エッセンスをつける時にそのハズレMODを見て、枝を作る」「案 A」「エッセンスを打った瞬間に確認が入るため事故りにくい」「予測不可でいんじゃない」。
 * 同じ系統の MOD があって打てないかはエンジンの E-56 (essenceHold = essenceTierVerdict) だけで見る (外れ・狙い・クラフト MOD・未発現・固定を問わない)。
 * 箱を出すかの決め (tree-ess-clash-arrive → views の tree-ess-clash-sync)・配置と回す時の送り先 (clashOutcomeOf・tree-run) は全部この clashOn。
 * 箱は手の決まっていない普通の未設定の箱 (予測不可に数えない、オーナー 12-01「未設定だね設定してもらお」)。人が手を置けば普通の箱
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import type { OutKind, TreeBox, TreeDoc } from "./tree-model";
import { essenceHold } from "./tree-hit";

const EC = "ec:";
/** 箱の鍵 (エッセンスの鍵の "/" を道の札の区切りと混ぜない) */
export const clashKey = (ess: string): string => EC + encodeURIComponent(ess);
/** 鍵のエッセンス / 合金の鍵 (この箱でなければ null) */
export const clashEssOf = (k: string | undefined): string | null => (k?.startsWith(EC) ? decodeURIComponent(k.slice(EC.length)) : null);
export const isClashBox = (b: Pick<TreeBox, "out" | "junkKey"> | undefined): boolean => b?.out === "blocked" && !!clashEssOf(b.junkKey);

/** 品 item に同じ系統の MOD があってエッセンス / 合金 ess を打てない (エンジンの E-56。塞がる・同格以上で飛ばすの両方) */
export const clashOn = (data: PatchData, item: StageItem, ess: string): boolean => !!essenceHold(data, item, ess);
/** エッセンス / 合金の箱 b の下の「打てない」の箱 (無ければ undefined) */
export const clashNetOf = (doc: TreeDoc, b: TreeBox): string | undefined => (b.hand ? b.outs.find((id) => isClashBox(doc.boxes[id]) && clashEssOf(doc.boxes[id]!.junkKey) === b.hand!.currency) : undefined);
/**
 * (回す・見本・精査・配置で同じ、tree-outcome の boxOutcomeOf から) エッセンス / 合金の箱 b に、同じ系統の MOD を持って着いて打てない人を「打てない」の箱へ。
 * ハズレ MOD が付く手の箱 b (S-33e2 ⑥) では、打つ前は打てたエッセンス / 合金が、この手の後に打てなくなった人を、そのエッセンス / 合金の箱へ。
 * その箱がある時だけ。品が同じ物かは見ない (中身の鍵で覚えた枝でも同じ)
 */
export function clashOutcomeOf<T extends { out: OutKind; hits: unknown[]; junkKey?: string }>(data: PatchData, doc: TreeDoc, b: TreeBox, oc: T, before: StageItem, after: StageItem): T {
  const net = clashNetOf(doc, b);
  if (net && clashOn(data, before, b.hand!.currency)) return { ...oc, out: "blocked", hits: [], junkKey: doc.boxes[net]!.junkKey! };
  if (oc.out === "blocked" || after === before) return oc;
  for (const id of b.outs) {
    const c = doc.boxes[id], ess = isClashBox(c) ? clashEssOf(c!.junkKey) : null;
    if (ess && ess !== b.hand?.currency && clashOn(data, after, ess) && !clashOn(data, before, ess)) return { ...oc, out: "blocked", hits: [], junkKey: c!.junkKey! };
  }
  return oc;
}
