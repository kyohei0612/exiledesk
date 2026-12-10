<script setup lang="ts">
/**
 * 抽選までの輪 (1 周 = 16:10 から次の 16:10 までの 1 日。青緑 = 過ぎた分、黄の弧 = 手が止まる 15:50〜16:10)。
 * 止まっている間は黄の弧が光り、輪の字は「止め中 あと m:ss」。開く時は輪が伸びる (boot)。
 */
import { computed } from "vue";
import { jstMin, LOT_FROM, LOT_TO, lotteryHold } from "../../stores/app";
import { boot, easeOut } from "../../stores/boot";

withDefaults(defineProps<{ size?: number }>(), { size: 104 });
const R = 40;
const C = 2 * Math.PI * R;
const DAY = 1440;
const HOLD = LOT_TO - LOT_FROM;
const since = computed(() => (jstMin.value - LOT_TO + DAY) % DAY);
const grow = computed(() => (boot.on && boot.t !== Infinity ? easeOut((boot.t - 700) / 550) : 1));
const arc = computed(() => `${C * Math.min(since.value, DAY - HOLD) / DAY * grow.value} ${C}`);
const zone = { strokeDasharray: `${C * HOLD / DAY} ${C}`, strokeDashoffset: `${-C * (1 - HOLD / DAY)}` };
const mmss = (m: number) => { const s = Math.max(0, Math.round(m * 60 * grow.value)); const h = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); return h ? `${h}:${String(mm).padStart(2, "0")}` : `${mm}:${String(s % 60).padStart(2, "0")}`; };
const left = computed(() => (lotteryHold.value ? mmss(LOT_TO - jstMin.value) : mmss((LOT_FROM - jstMin.value + DAY) % DAY)));
</script>

<template>
  <svg class="lotsvg" :width="size" :height="size" viewBox="0 0 104 104" role="img" :aria-label="lotteryHold ? `切り替えの前後で止め中、あと ${left}` : `手が止まるまで ${left}`">
    <circle class="tk" cx="52" cy="52" r="47" />
    <circle class="zone" :class="{ now: lotteryHold }" cx="52" cy="52" :r="R" :style="zone" />
    <circle class="arc" cx="52" cy="52" :r="R" :style="{ strokeDasharray: arc }" />
    <text x="52" y="52" font-size="18" :style="lotteryHold ? 'fill: var(--ui-warn)' : ''">{{ left }}</text>
    <text x="52" y="69" font-size="12" style="fill: var(--ui-ink-2)">{{ lotteryHold ? "止め中" : "止めまで" }}</text>
  </svg>
</template>
