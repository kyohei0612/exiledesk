/**
 * use-tree-link.ts — 戻り先を選んでいる間 (下の＋を押した・↩ 戻る)、ツリーの箱を「つなげる / つなげない」に色分けする (2026-10-22 オーナー
 * 「＋を押したら、打つ手の棚と同時にツリーの箱をつなげる / つなげない (灰色、理由はエンジンから) で色分けし、箱を押せばそこへつなぐ」)。
 * つなげる = その箱の手を、選んでいる箱の見本にエンジンで打てる (tree-sample の handProblem = エンジンの入口の canUse)。理由はエンジンの断りの文
 */
import { computed, type Ref } from "vue";
import { handProblem, sampleOf } from "../../../services/simulator/tree/tree-sample";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { PatchData } from "../../../services/craft-stage/engine";
import { judgeMemo } from "../../../services/simulator/tree/tree-judge";
import { craftStage as s } from "../../../state/craft-stage";
import { tr } from "../../../i18n/lang";

/** 箱ごとの答え: null = つなげる、文字 = つなげない理由。選んでいない時は空 */
export function useTreeLink(doc: Ref<TreeDoc>, from: Ref<string | null>) {
  return computed((): Map<string, string | null> => { const d = s.data.value; return from.value && d ? backLinkOf(d, doc.value, from.value) : new Map(); });
}
/** 箱 id から戻せるか (useTreeLink の中身。戻り先の候補 backChoicesOf と自動の付け直しも同じ判定) */
export function backLinkOf(d: PatchData, docv: TreeDoc, id: string): Map<string, string | null> {
  {
    const out = new Map<string, string | null>(), doc = { value: docv };
    const item = sampleOf(d, doc.value, id, 1).item;
    // 戻せるかは「箱どうし」の判定 (中身が同じ箱だけ、S-50b・S-62)
    const j = judgeMemo(d, doc.value);
    const fits = (to: string): boolean => j.fitsBox(id, to);
    const diff = tr("中身が違う: この箱の見本と、ここから来る人の狙いの組・外れ・✦・レアリティ・ルーン・ソケットのどれかが違う (同じ中身の箱だけ選べる)", "Different contents: the targets, misses, fractures, rarity, runes or sockets differ from the runs coming in (only boxes with the same contents can be picked)");
    for (const b of Object.values(doc.value.boxes)) {
      if (b.id === id) { out.set(b.id, tr("自分の箱", "This box itself")); continue; }
      // 分かれ目 (打たずに分ける) は手が無くてもつなげる (どの形でも行の箱へ分かれる、10-22)
      if (b.split) { out.set(b.id, null); continue; }
      // 始まりの箱は帯の「↩ 始めに戻る」と同じ (setBack の "start")。箱だけ手の打てる / 打てないで灰色にしていて、押しても黙って何も起きなかった (10-25 モンキー 4 本目)
      // 10-26 モンキー 7 の 1: 始めの手がこのアイテムに打てない (レアのまま錬金術の箱へ戻る等) なら理由付きでつなげない。「↩ 始めに戻る」も同じ理由で押せない形に (黙って何も起きない、は理由の文で避ける)
      if (b.out === "start") {
        if (!fits(b.id)) { out.set(b.id, diff); continue; }
        const why = b.hand ? handProblem(d, item, b.hand) : null;
        out.set(b.id, why ? tr(`1 段目へ戻ると、1 段目の手が打てない: ${why}`, `Back to step 1, its craft can't be used: ${why}`) : null);
        continue;
      }
      if (!b.hand) { out.set(b.id, tr("この箱にはまだ打つ手が無い", "This box has no craft yet")); continue; }
      // 中身が違う箱へは戻せない (10-26 オーナー「その選択肢が出てくるのは前提狙いMODの状態でなんかする時やろ」、箱どうしの判定 fitsBox)
      if (!fits(b.id)) { out.set(b.id, diff); continue; }
      const why = handProblem(d, item, b.hand);
      out.set(b.id, why ? tr(`この箱の手が打てない: ${why}`, `Its craft can't be used here: ${why}`) : null);
    }
    return out;
  }
}
/**
 * 同じ枠で手の打てる戻り先の候補 (始まりの箱も入る、分かれ目は入れない)。打てない人がいて外した自動の ↩ の付け直しが、浅い 1 つを選ぶのに使う
 * (S-52b・S-193。人が選ぶ「↩ 戻り先を選ぶ (n 個)」は 11-08 夜に無くした)
 */
export const backChoicesOf = (d: PatchData, doc: TreeDoc, id: string): string[] => [...backLinkOf(d, doc, id)].filter(([to, why]) => why === null && !doc.boxes[to]?.split).map(([to]) => to);

