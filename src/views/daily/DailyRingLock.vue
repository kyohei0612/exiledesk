<!--
  DailyRingLock.vue — 指輪で押せない投稿のボタン (D-14g、スイッチ dailyNoRing)。灰色のボタンの右上に ! の丸。
  ホバーで訳 (title)、指の端末は押した時に訳をボタンの下に出す (もう一度押すと消える)。押しても投稿へは進まない
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";

defineProps<{ label: string; /** ボタンの形 (g-btn / g-btn-red と大きさ) */ cls?: string }>();
const tip = ref(false);
const why = (): string => tr("指輪は樹海になる可能性が高いため廃止しました", "Rings are no longer accepted because their trees tend to grow far too large");
</script>

<template>
  <span class="daily-ring-lock" data-daily-ring-lock>
    <span class="daily-ring-btn">
      <button type="button" :class="[cls ?? 'g-btn', 'daily-ring-off']" aria-disabled="true" :title="why()" :aria-label="`${label} (${why()})`" @click="tip = !tip">{{ label }}</button>
      <span class="daily-ring-mark" aria-hidden="true">!</span>
    </span>
    <small v-if="tip" class="daily-ring-tip" data-daily-ring-tip role="status">{{ why() }}</small>
  </span>
</template>

<style scoped>
.daily-ring-lock { display: inline-flex; flex-direction: column; align-items: flex-start; }
.daily-ring-btn { position: relative; display: inline-block; }
.daily-ring-off { opacity: 0.45; filter: grayscale(1); cursor: not-allowed; }
.daily-ring-mark { position: absolute; top: -7px; right: -7px; width: 18px; height: 18px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; line-height: 1; color: #fff; background: var(--exile-color-signal-down, #c0392b); box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.6); pointer-events: none; }
.daily-ring-tip { margin-top: 4px; max-width: 280px; font-size: 13px; color: var(--exile-color-signal-down); }
</style>
