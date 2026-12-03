/**
 * use-tree-link.ts — 自動の ↩ の戻り先の候補 (同じ中身で手の打てる箱)。
 * 前は下の ＋ を引っ張っている間に箱を「つなげる / つなげない (灰色と理由の文)」に色分けしていたが、引っ張りで人の ↩ を付ける動きは
 * 12-03 に消した (sim-rules-end D5。オーナー「何その挙動知らない。修正して」) ので、候補を選ぶ判定だけ残す。
 */
import { handProblem, sampleOf } from "../../../services/simulator/tree/tree-sample";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { PatchData } from "../../../services/craft-stage/engine";
import { judgeMemo } from "../../../services/simulator/tree/tree-judge";

/**
 * 同じ枠で手の打てる戻り先の候補 (始まりの箱も入る、分かれ目は入れない)。打てない人がいて外した自動の ↩ の付け直しが、浅い 1 つを選ぶのに使う
 * (S-52b・S-193。人が選ぶ「↩ 戻り先を選ぶ (n 個)」は 11-08 夜に無くした)。
 * 戻せるかは「箱どうし」の判定 (中身が同じ箱だけ、box A0・S-62)、手が打てるかはエンジンの入口 (handProblem = canUse)
 */
export function backChoicesOf(d: PatchData, doc: TreeDoc, id: string): string[] {
  const item = sampleOf(d, doc, id, 1).item;
  const j = judgeMemo(d, doc);
  const out: string[] = [];
  for (const b of Object.values(doc.boxes)) {
    if (b.id === id || b.split) continue;
    if (!j.fitsBox(id, b.id)) continue;
    // 始まりの箱は手が無くても戻せる。始めの手がこのアイテムに打てない (レアのまま錬金術の箱へ戻る等) なら外す (10-26 モンキー 7 の 1)
    if (b.out === "start") { if (!b.hand || !handProblem(d, item, b.hand)) out.push(b.id); continue; }
    if (b.hand && !handProblem(d, item, b.hand)) out.push(b.id);
  }
  return out;
}
