/**
 * tree-ess-clash.ts — 「後のエッセンス / 合金と同じ系統が付いて打てない」予測不可の枝 (S-33e2、鍵 ec:<エッセンスの鍵>) の鍵と人の振り分け。
 * オーナー 11-30「エッセンスを打つときにハズレＭＯＤがあると付けれない時があるって話ね。そのルールを元に予測不可枝を出そうか」
 * 「エッセンスでは確定でファミリー見て低ティアファミリーあるなら最終チェック待たずにいけるよな　2重チェックはいいかもだけどどうだろ」
 * 「ハズレMODの枠の横に枝として枠増やすしかないよなまず」。
 * 箱が要るか・起きる率は tree-ess-clash-need。箱は ↩ 作り直し (自動) で持ち、回すとそこで予測不可 (S-33e ⑧ のカード・作り直し) に数える。
 * 人が手を置けば普通の箱。系統が被るかはエンジンの E-56 (essenceHold = essenceTierVerdict)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { familiesOf } from "../../craft-stage/engine";
import { essenceTierVerdict } from "../../craft-stage/apply-essence";
import type { OutKind, TreeBox, TreeDoc } from "./tree-model";
import { essenceHold } from "./tree-hit";

const EC = "ec:";
/** 箱の鍵 (エッセンスの鍵の "/" を道の札の区切りと混ぜない) */
export const clashKey = (ess: string): string => EC + encodeURIComponent(ess);
/** 鍵のエッセンス / 合金の鍵 (この箱でなければ null) */
export const clashEssOf = (k: string | undefined): string | null => (k?.startsWith(EC) ? decodeURIComponent(k.slice(EC.length)) : null);
export const isClashBox = (b: Pick<TreeBox, "out" | "junkKey"> | undefined): boolean => b?.out === "blocked" && !!clashEssOf(b.junkKey);
/** 当たり・狙いが消えた・塞がったの結果は振り分けない (外れ側の結果だけ) */
export const SIDE_OUTS: ReadonlySet<OutKind | "start"> = new Set(["hit", "lost", "blocked"]);

/** 品 item でエッセンス / 合金 ess を塞ぐ普通の MOD (クラフト MOD・未発現は見ない。無ければ undefined)。被るかはエンジンの E-56 */
export function clashModOf(data: PatchData, item: StageItem, ess: string): StageMod | undefined {
  if (!essenceHold(data, item, ess)) return undefined;
  const fams = essenceTierVerdict(data, item, ess)?.families ?? [];
  return [...item.prefixes, ...item.suffixes].find((m) => { const md = data.mods.get(m.modId); return !!md && !m.crafted && !m.unrevealed && familiesOf(md).some((f) => fams.includes(f)); });
}

/**
 * (回す・見本・精査・配置で同じ、tree-outcome の boxOutcomeOf から) 箱 b の手の結果 oc を本線の箱へ振り直す: b の下に鍵 ec:<E> の箱があり、
 * 外れ側の結果で、打つ前に無かった E を塞ぐ普通の MOD が手の後に付いた人。網 (b 自身のエッセンスの鍵の箱) は打つ前に止めるのでここでは見ない
 */
export function clashOutcomeOf<T extends { out: OutKind; hits: unknown[]; junkKey?: string }>(data: PatchData, doc: TreeDoc, b: TreeBox, oc: T, before: StageItem, after: StageItem): T {
  if (!b.hand || SIDE_OUTS.has(oc.out) || !b.outs.some((id) => isClashBox(doc.boxes[id]))) return oc;
  for (const id of b.outs) {
    const c = doc.boxes[id], ess = isClashBox(c) ? clashEssOf(c!.junkKey) : null;
    if (!ess || ess === b.hand.currency) continue;
    if (clashModOf(data, after, ess) && !clashModOf(data, before, ess)) return { ...oc, out: "blocked", hits: [], junkKey: c!.junkKey! };
  }
  return oc;
}
/** 網: エッセンス / 合金の箱 b の下の、その手の鍵の箱 (無ければ undefined) */
export const clashNetOf = (doc: TreeDoc, b: TreeBox): string | undefined => (b.hand ? b.outs.find((id) => isClashBox(doc.boxes[id]) && clashEssOf(doc.boxes[id]!.junkKey) === b.hand!.currency) : undefined);
/** 箱 ecId の打てないエッセンス / 合金の箱 (止まりのカードの段。網はその親、本線は道の先の同じ手の箱で一番浅い物) */
export function clashEssBoxOf(doc: TreeDoc, ecId: string): string | undefined {
  const c = doc.boxes[ecId], ess = clashEssOf(c?.junkKey), p = c?.parent ? doc.boxes[c.parent] : undefined;
  if (!ess || !p) return undefined;
  if (p.hand?.currency === ess) return p.id;
  const todo = p.outs.filter((id) => id !== ecId), seen = new Set<string>();
  while (todo.length && seen.size < 400) {
    const id = todo.shift()!, x = doc.boxes[id];
    if (!x || seen.has(id)) continue;
    seen.add(id);
    if (x.hand?.currency === ess) return id;
    if (!x.hand && x.back && doc.boxes[x.back]) todo.push(x.back);
    todo.push(...x.outs);
  }
  return undefined;
}
