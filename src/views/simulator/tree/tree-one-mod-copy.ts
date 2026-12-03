/**
 * tree-one-mod-copy.ts — (S-28n ④ の例外、スイッチ backAll) 1 MOD に戻る ↩ の箱の写しの札は、戻り先の手を替える。
 * オーナー 12-01 案 1「1 MOD の時だけ元の箱を替える」: 消去で 1 MOD に止まって戻った ↩ の箱で写しの札を押したら、
 * その ↩ の箱だけの手 (印 ownBack で 2 箱残し) にせず、戻り先 (消去が止まった 1 MOD の箱) の手の窓を開く
 * = 1 MOD の枠ごとに箱も手も 1 つ (end D12・S-51d)、その下の 1 MOD の ↩ の箱の群は 1 回だけ。
 * 1 MOD 以外の ↩ の箱は今のまま (その箱だけの手、end A2 ②・11-28「C 戻るなら2箱やな」)。
 */
import { backAllOn } from "../../../services/simulator/tree/tree-last-one";
import { isAnnulHand } from "./tree-annul-chain";
import { frameOfDoc } from "../../../services/simulator/tree/tree-frame";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { PatchData } from "../../../services/craft-stage/engine";

/** 写しの札 (↩ の箱 id、戻り先 to) を押した時に手の窓を開く箱 */
export function copyPickOf(data: PatchData | null | undefined, doc: TreeDoc, id: string, to: string): string {
  if (!data || !backAllOn()) return id;
  // 戻り先が消去の結果の箱 (消去の止まり) の時だけ
  const t = doc.boxes[to], up = t?.parent ? doc.boxes[t.parent]?.hand : null;
  if (!t || !isAnnulHand(up)) return id;
  const item = frameOfDoc(data, doc).frames.get(id)?.item;
  if (!item) return id;
  // 数えるのは消せる MOD だけ (消去の止まりと同じ: ✦ と残すと決めた MOD を引く、end D12 ①・extendAnnul)
  const kept = (m: { modId: string }): boolean => (up.keep ?? []).some((a) => sameAimMod(data, a, { modId: m.modId, tier: 1 }));
  const mods = [...item.prefixes, ...item.suffixes].filter((m) => !m.fractured && !kept(m)).length;
  return mods <= 1 ? to : id;
}
