<!--
  Sparkline.vue — 7 日トレンドの折れ線 + 変化率 (下落=赤 / 上昇=緑)
  CurrencyRanking.vue から切り出し (2026-09-07)。基準レート行とテーブル行で共用。
-->
<script setup lang="ts">
import { computed } from "vue";
import type { ItemTrend } from "../../api/poe2scout";
import { fmtPct, sparkPath } from "../../views/currency/format";
import { tr } from "../../i18n/lang";

const props = withDefaults(defineProps<{ trend: ItemTrend; width?: number; height?: number; /** 札の期間 (24 時間で描いた行は「直近 24 時間」) */ spanLabel?: string }>(), {
  width: 72,
  height: 20,
  spanLabel: undefined,
});
const span = computed(() => props.spanLabel ?? tr("過去7日間", "Last 7 days"));
const down = computed(() => props.trend.changePct < 0);
</script>

<template>
  <div class="flex items-center justify-end gap-1" :title="`${span} ${fmtPct(trend.changePct)}`">
    <svg :width="width" :height="height" viewBox="0 0 72 20" preserveAspectRatio="none" class="shrink-0 overflow-visible">
      <!-- なだらかな線で、色は少し落とす (細かいギザギザが全部の行に並んでチカチカした。2026-10-09) -->
      <path
        :d="sparkPath(trend.spark)"
        fill="none"
        :stroke="down ? 'var(--exile-color-signal-error)' : 'var(--exile-color-signal-success)'"
        stroke-opacity="0.75"
        stroke-width="1.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </svg>
    <span
      class="text-xs tabular-nums w-14 text-right whitespace-nowrap"
      :class="down ? 'text-[var(--exile-color-signal-error)]' : 'text-[var(--exile-color-signal-success)]'"
      >{{ fmtPct(trend.changePct) }}</span
    >
  </div>
</template>
