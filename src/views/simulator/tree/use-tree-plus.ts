/**
 * use-tree-plus.ts — 箱の下の ＋ (SimTreePage から分けた、2026-10-24。500 行の決まり)。
 * ＋ は押すだけ = 次に打つ手の窓 (sim-rules-end D5)。押したまま動かすとやめる (窓は出さない)。
 * 長押しで引っ張って箱の上で離すと人の ↩ を付ける動きと横の ＋ は 12-03 に消した (オーナー「何その挙動知らない。修正して」)。
 * 保存にある前の版の人の ↩ は読むだけ (tree-model の back はそのまま)。
 */
import { computed, shallowRef, type Ref } from "vue";
import type { TreeBox as Box } from "../../../services/simulator/tree/tree-model";
import { gesture } from "./use-gesture";
import { touchSlop } from "./plus-tap";

/** 渡す物のうち使うのは viewOnly と startLink だけ (ほかは use-tree-surface.ts が渡したまま。そちらの片付けは別、12-03) */
export function useTreePlus(o: { viewOnly: Ref<boolean>; startLink: (b: Box) => void; [k: string]: unknown }) {
  /** 引っ張りは無くなったので いつも null (use-tree-surface.ts が読むので形だけ残す) */
  const plus = shallowRef<{ id: string; target: string | null } | null>(null);
  function onPlus(b: Box, _kind: "next", e: PointerEvent): void {
    if (o.viewOnly.value) { o.startLink(b); return; } // 引いて見るだけの時も下の＋は押せる (S-147c)
    // (S-147q) 指の時は画面の上で 9pt。マウスは今の 5。動かしたら窓は出さない
    gesture(e, { slop: touchSlop(e), onTap: () => o.startLink(b) });
  }
  const plusLine = computed((): string | null => null);
  return { plus, onPlus, plusLine };
}
