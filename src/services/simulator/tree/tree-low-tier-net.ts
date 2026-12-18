/**
 * tree-low-tier-net.ts — 「<狙い> 低ティア MOD」の箱 (S-33g ⑤、鍵 lt:<modId>) が要るかの決めと見本。
 * 12-03 オーナー (要望 8ae7e05d ごめんねさん)「今回予測不可MODは8段目のハズレMODの状態で狙いMODを決めると低ティアが出現します。本来その場合の箱も出現するべき」。
 * 要る = 狙い A を ☑ した、低い段で止める手 (エッセンス / 合金・消して付け直す手でない = 回す時の止まり lowTierStopOf と同じ) の箱に、
 * A の系統を段の足りない形で持った品が着きうる時 (着いた人は以後 A が付かず止まる)。11-28 の 3 本目の箱 (☑ したその手で低い段が付いた人まで送った) は
 * 「必要のない所にもつけてる」で 11-29 にやめたので、その手で付いた人 (外れ MOD と同じ扱い、S-33g ①) では出さず、道の上で A を ☑ した手がある時も出さない
 * (☑ した手で付いた低い段は後でも止めない)。着きうる品は、箱の代表とほかの形、無ければ道を上へ 1 段ずつ (消して付け直す手の箱より上へは遡らない)、
 * その手を代表に当てたエンジンの枝のうち A の低い段を持って道の次の箱へ行く物を、道の手をエンジンで当てて (低い段が残る枝) この箱まで運んだ物
 * (「打てない」の枝 S-33e2 ⑦ の運び tree-ess-clash-carry と同じ見方)。品は全部エンジンの枝 (自前で MOD を足さない)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import type { Aim, TreeBox, TreeDoc } from "./tree-model";
import { effectOf, engineOmens } from "./tree-hands";
import { stepOutsShared } from "./tree-step-memo";
import { aimHeldOn } from "./tree-aim";
import { holdsLowTier, lowTierKey, lowTierPicked } from "./tree-low-tier";
import { toward, type FrameOf } from "./tree-ess-clash-carry";

/** 低い段で止める手か (エッセンス / 合金は「打てない」の枝 S-33e2、消して付け直す手は低い段を付け直せる = S-33g ①) */
// リフォージの手 (城塞の素材など、印 marks) は結果が当たりと外れ (自動の失敗) だけ (hand I6a) なので低ティアの箱を出さない (猫ごたつさん c9f34060 の残り)
const stopsLow = (b: TreeBox | undefined): boolean => !!b?.hand && !b.hand.marks && effectOf(b.hand.currency) !== "essence" && effectOf(b.hand.currency) !== "swap";

/** path[j] の箱から道を下り path[0] まで、A の低い段を残したまま運んだ品 (着けなければ null) */
function carry(data: PatchData, doc: TreeDoc, path: readonly string[], j: number, item: StageItem, a: Aim, frameOf: FrameOf): StageItem | null {
  let it = item;
  for (let i = j; i >= 1; i--) {
    const b = doc.boxes[path[i]!]!;
    if (!b.hand) return null;
    const next = toward(data, doc, b, it, frameOf(b.id)?.aimed, new Set([path[i - 1]!]), (o) => holdsLowTier(data, o.item, a))?.[0];
    if (!next) return null;
    it = next.item;
  }
  return holdsLowTier(data, it, a) ? it : null;
}

/** 箱 id に A の低い段を持って着きうる品 (無ければ null) */
function arriveLow(data: PatchData, doc: TreeDoc, path: readonly string[], a: Aim, frameOf: FrameOf): StageItem | null {
  const f = frameOf(path[0]!);
  if (!f) return null;
  const own = [f.item, ...((f as { alts?: readonly StageItem[] }).alts ?? [])].find((it) => holdsLowTier(data, it, a));
  if (own) return own;
  for (let k = 1; k < path.length; k++) {
    const x = doc.boxes[path[k]!]!, fx = frameOf(x.id);
    if (!x.hand) continue;
    if (fx) {
      const outs = toward(data, doc, x, fx.item, fx.aimed, new Set([path[k - 1]!]), (o) => holdsLowTier(data, o.item, a)) ?? [];
      for (const o of outs.slice(0, 3)) { const it = carry(data, doc, path, k - 1, o.item, a, frameOf); if (it) return it; }
    }
    if (effectOf(x.hand.currency) === "swap") break; // 消して付け直す手より上は見ない (S-33e2 ⑦ と同じ)
  }
  return null;
}

/** 着いた品 it に箱 b の手を当て、☑ のどれも付かず A の低い段が残る枝の一番重い物 (= 止まる人の品。無ければ null) */
function stopItemOf(data: PatchData, b: TreeBox, it: StageItem, picked: readonly Aim[], a: Aim): StageItem | null {
  const s = stepOutsShared(data, it, b.hand!.currency, engineOmens(b.hand!));
  if (!Array.isArray(s)) return it; // 枝の多すぎる手・見本の出せない手は着いた品のまま
  const o = [...s].filter((x) => !x.void && holdsLowTier(data, x.item, a) && !picked.some((p) => aimHeldOn(data, x.item, p))).sort((x, y) => y.p - x.p)[0];
  return o ? o.item : null;
}

/** 箱 id の手の下に要る低ティアの箱: 鍵 lt:<modId> → 見本 (止まる人の手の後の品) */
export function lowTierNeeds(data: PatchData, doc: TreeDoc, id: string, frameOf: FrameOf): Map<string, StageItem> {
  const out = new Map<string, StageItem>(), b = doc.boxes[id];
  if (!b || !stopsLow(b)) return out;
  const picked = lowTierPicked(doc, b);
  if (!picked.length) return out;
  const path: string[] = [];
  for (let x: TreeBox | undefined = b; x; x = x.parent ? doc.boxes[x.parent] : undefined) path.push(x.id);
  for (const a of picked) {
    if (out.has(lowTierKey(a))) continue;
    // 道の上で A を ☑ した手がある = その手で付いた低い段は後でも止めない (S-33g ①、回す時の okLow)
    if (path.slice(1).some((p) => { const x = doc.boxes[p]; return !!x?.hand && lowTierPicked(doc, x).some((y) => lowTierKey(y) === lowTierKey(a)); })) continue;
    const arrived = arriveLow(data, doc, path, a, frameOf);
    const rep = arrived ? stopItemOf(data, b, arrived, picked, a) : null;
    if (rep) out.set(lowTierKey(a), rep);
  }
  return out;
}
