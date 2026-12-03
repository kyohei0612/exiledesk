/**
 * tree-whittle-refill.ts — 開き直しても削減の結果の箱は手を置いた時と同じ (box G19、スイッチ whittleRefill)。
 * 組み直しの途中で削減の手を置いた時は見本の形がまだ違い、「外れ (冒涜) が消えた」などの結果の箱が欠けて、その下の保存の決めが黙って落ちた (要望 497b2edc)。
 * 組み直しの終わりに、下に置き場の無い保存の決めが残る削減の箱だけ、手を置く時と同じ数え (possibleOutsOf) で数え直し、欠けた結果の箱 (当たり以外) を足す。
 * 保存の決めの無い箱・保存に無い結果は足さない (置いた時の木に戻すだけ)
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { possibleOutsOf } from "../../../services/simulator/tree/tree-outcome";
import { isWhittleHand } from "../../../services/simulator/tree/tree-whittle";
import { holdDocSig } from "../../../services/simulator/tree/tree-sample";

/** 結果の箱の比べの鍵 (削減の手前の枠 `l:` は 1 つの結果を割った物なので外す) */
const outKey = (out: string, junkKey: string | undefined): string => `${out}|${(junkKey ?? "").split(";").filter((s) => s && !s.startsWith("l:")).join(";")}`;

/** want = 下に置き場の無い保存の決めが残る箱か。返すのは足した結果の箱 */
export function refillWhittleOuts(data: PatchData, d: TreeDoc, want: (id: string) => boolean): string[] {
  const added: string[] = [];
  for (const b of Object.values(d.boxes)) {
    if (!b.hand || !isWhittleHand(b.hand) || !want(b.id)) continue;
    const l = holdDocSig(d, () => possibleOutsOf(data, d, b.id, b.hand!, null, []), true);    if (!l) continue;
    const have = new Set(b.outs.map((o) => outKey(d.boxes[o]!.out, d.boxes[o]!.junkKey)));
    for (const e of l) {
      const k = outKey(e.out, e.junkKey);
      if (e.out === "hit" || have.has(k)) continue;
      have.add(k);
      added.push(addOut(d, b.id, e.out, e.junkKey));
    }
  }
  return added;
}
