/**
 * tree-whittle-shown.ts — 削減の手の下の箱のカードで、数えるための差し替え (box G5・G6) を親の見本へ戻して出す (box G20、スイッチ whittleShown)。
 * 削減の結果の箱の代表の品は、親の見本の外れ・狙いの段を差し替えた品 (tree-whittle の rankVariants) に手を打った物なので、
 * 親のカードと見比べると外れが別の MOD に替わり「MOD が 2 つ増えた / 2 つ消えた」ように見えた (オーナー 12-04 の木 r/ASbfJycl の b129、
 * 共有 progress/chaos-cut.md #2・#4)。出す時だけ、差し替えで入った MOD を親の見本の元の MOD に戻す (回す・割合・判定の品は変えない)。
 * 削減の箱より下の箱にも、道の上の削減の戻しを上から順に当てる (差し替えた外れを持ったまま次の手へ進むので)。
 */
import { modSwapsOf, sameStageMod, undoModSwaps, type ModSwap, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape";
import { aimsOf } from "../../../services/simulator/tree/tree-sample";
import { goalCut, handWhittleSide, isWhittleHand, rankVariants } from "../../../services/simulator/tree/tree-whittle";
import { bandSideOf } from "../../../services/simulator/tree/tree-whittle-scene";
import { flag } from "../../../web/release-flags";

/** 差し替えで入った MOD → 親の見本の元の MOD (エンジンの口 E-113) */
type Pair = ModSwap;
const all = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes];
const MEMO = new WeakMap<TreeDoc, Map<string, Pair[]>>();

/** 削減の手の箱 p の下の箱 id: 子の見本が使った差し替え (差し替えで入って子にも残っている MOD が一番多い出方) と親の元の MOD の組 */
function pairsOf(data: PatchData, doc: TreeDoc, id: string): Pair[] {
  let m = MEMO.get(doc);
  if (!m) MEMO.set(doc, (m = new Map()));
  const had = m.get(id);
  if (had) return had;
  const b = doc.boxes[id], p = b?.parent ? doc.boxes[b.parent] : undefined;
  let out: Pair[] = [];
  if (p?.hand && isWhittleHand(p.hand)) {
    const P = shapeSampleWithNote(data, doc, p.id).item, C = all(shapeSampleWithNote(data, doc, id).item);
    let best: Pair[] = [], score = 0;
    for (const v of rankVariants(data, P, aimsOf(data, doc), p.junkKey, undefined, handWhittleSide(p.hand), bandSideOf(doc, p.id), goalCut(data, doc))) {
      // 組: 同じ MOD の段の差し替え (狙い G5) を先に、残りは同じ側の並び順 (外れ G6)
      const { added, swaps } = modSwapsOf(P, v.item);
      const n = added.filter((x) => C.some((c) => sameStageMod(c, x))).length;
      if (n <= score) continue;
      best = swaps; score = n;
    }
    out = best;
  }
  m.set(id, out);
  return out;
}

/** 箱 boxId のカードに出す品: 道の上の削減の差し替えを上から順に親の見本の MOD へ戻す。スイッチが切れていれば品のまま */
export function whittleShown(data: PatchData, doc: TreeDoc, item: StageItem, boxId?: string): StageItem {
  if (!boxId || !flag("whittleShown")) return item;
  const path: string[] = [];
  for (let id: string | null | undefined = boxId, n = 0; id && n < 400; id = doc.boxes[id]?.parent, n++) path.unshift(id);
  let it = item;
  for (const id of path) {
    const pairs = pairsOf(data, doc, id);
    if (!pairs.length) continue;
    it = undoModSwaps(it, pairs);
  }
  return it;
}
