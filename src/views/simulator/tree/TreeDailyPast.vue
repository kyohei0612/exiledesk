<!--
  TreeDailyPast.vue — デイリーの順位から開いた木の上の 1 行 (recipe C1・D-50h): 提出した時の数 (順位と同じ)。写しが無く打ち方から組み直した木は注記も。
  打ち方が開いた時と変わったら出さない (今の決まりの木)。中身は tree-built の dailyPastOf。
  出さなくなった後も同じ高さの空きを残す (木が上へ跳ねない、recipe C1 ③・スイッチ dailyPastKeep。中身は dailyPastGap、見えない同じ文で高さを取る)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../../i18n/lang";
import { dailyPastGap, dailyPastOf } from "../../../services/simulator/tree/tree-built";
import { useTree } from "./use-tree";

const shown = computed(() => dailyPastOf(useTree().doc.value));
const gap = computed(() => (shown.value ? null : dailyPastGap(useTree().doc.value)));
const past = computed(() => shown.value ?? gap.value);
</script>

<template>
  <p v-if="past" data-tree-daily-past :data-gap="gap ? '' : undefined" :aria-hidden="gap ? 'true' : undefined" :class="gap ? 'invisible' : ''" class="m-0 border-l-2 border-[var(--exile-color-border-brass)] pl-2 text-[12px] leading-snug text-[var(--exile-color-text-secondary)]">
    <span class="text-[var(--exile-color-text-title)]">{{ tr(`提出した時の数: 完成 1 個あたり ${past.cost} 神・完成率 ${past.rate}% (順位と同じ)`, `At submission: ${past.cost} div per finished item, ${past.rate}% finished (same as the ranking)`) }}</span>
    <span v-if="past.rebuilt" class="ml-2">{{ tr("このツリーは打ち方から組み直しています。提出した時と箱の形・数が違う事があります (順位の数は提出した時の物)。", "This tree was rebuilt from its steps. Its boxes and numbers may differ from when it was submitted (the ranking shows the numbers at submission).") }}</span>
  </p>
</template>
