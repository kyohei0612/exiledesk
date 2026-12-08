<!--
  TreeStripFold.vue — 開いた続きの「≈ 畳む」のボタン (head の箱の左、S-28i ①・S-28h)。押すと畳み直す。
  前の札「消去 × n 段・止まった所 m」(と ↩ の行・✦ の枝・カオスの札) は 12-03 に消した: どの畳みも重ね (TreeFoldStack の「展開」)・直に線・↩ で描き、札は通らなかった (sim-rules-view D17)
-->
<script setup lang="ts">
import { tr } from "../../../i18n/lang";

const p = defineProps<{ head: string; /** (S-28h、スイッチ foldFracChaos) 畳んだ ✦ の枝 / カオスの続き / 同じ流れの列 (③) */ kind?: "frac" | "chaos" | "same"; /** 開いた続きの「≈ 畳む」(箱の左、ツリーの座標) */ fold: { x: number; y: number; inv: number; right?: boolean } }>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
  <button type="button" data-tree-strip-refold :data-box-id="head" class="tap nodrag nopan pointer-events-auto absolute z-[5] w-max -translate-x-full whitespace-nowrap rounded-md border border-dashed border-sky-400/70 bg-[#101820] px-2 text-[12px] leading-7 text-sky-200 hover:bg-sky-500/20"
    :style="{ left: `${fold.right ? fold.x - 6 : fold.x - 10}px`, top: `${fold.right ? fold.y - 26 - 32 * fold.inv : fold.y + 8}px`, scale: String(fold.inv), transformOrigin: 'right top' }" :title="p.kind === 'same' ? tr('同じ流れの列を札へ滑り込ませて畳む', 'Slide the same-flow columns back into one card') : p.kind === 'frac' ? tr('この ✦ の枝を札 1 枚に畳む', 'Fold this ✦ branch into one card') : p.kind === 'chaos' ? tr('カオスの続きを札 1 枚に畳む', 'Fold the repeated chaos into one card') : tr('消去の続きを札 1 枚に畳む', 'Fold the repeated annuls into one card')" @click.stop="emit('toggle')">≈ {{ tr("畳む", "Fold") }}</button>
</template>
