<!--
  RateHeader.vue — 基準レート帯: 神→高貴 / 神→カオス / カオス→高貴 を各行に分け、過去 7 日グラフ + %
  CurrencyRanking.vue から切り出し (2026-09-07)。3 行は同型なので rows 配列で描画。
  決まり: A-14 (値はランキングで選んだリーグのレート = 親が渡す divinePrice / chaosDivinePrice)
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { currencyJa } from "../../state/display-currency";
import { computed } from "vue";
import type { ItemTrend } from "../../api/poe2scout";
import { fmt } from "../../views/currency/format";
import Sparkline from "./Sparkline.vue";

const props = defineProps<{
  divinePrice: number;
  chaosDivinePrice: number;
  divineIcon: string;
  chaosIcon: string;
  exaltedIcon: string;
  divineVsExalted: ItemTrend | null;
  divineVsChaos: ItemTrend | null;
  chaosVsExalted: ItemTrend | null;
}>();

interface RateRow {
  key: string;
  fromIcon: string;
  fromLabel: string;
  value: number;
  toIcon: string;
  toLabel: string;
  trend: ItemTrend | null;
  /** 3 行目 (カオス→高貴) は補助扱いで淡色 */
  muted: boolean;
}
/** 向きを入れ替えた線 (値は逆数、変化率は 最初/最後 - 1) */
function invertTrend(t: ItemTrend | null): ItemTrend | null {
  if (!t || t.spark.length < 2 || t.spark.some((v) => !(v > 0))) return null;
  const first = t.spark[0];
  const last = t.spark[t.spark.length - 1];
  return { spark: t.spark.map((v) => 1 / v), changePct: (first / last - 1) * 100 };
}
/** 値が 1 未満の行は向きを入れ替えて出す (「1 カオス = 0.3 高貴」→「1 高貴 = 3.3 カオス」) */
function readable(r: RateRow): RateRow {
  if (!(r.value > 0) || r.value >= 1) return r;
  return {
    ...r,
    fromIcon: r.toIcon,
    fromLabel: r.toLabel,
    toIcon: r.fromIcon,
    toLabel: r.fromLabel,
    value: 1 / r.value,
    trend: invertTrend(r.trend),
  };
}
const rows = computed<RateRow[]>(() => ([
  {
    key: "d-e",
    fromIcon: props.divineIcon,
    fromLabel: currencyJa("divine"),
    value: props.divinePrice,
    toIcon: props.exaltedIcon,
    toLabel: currencyJa("exalted"),
    trend: props.divineVsExalted,
    muted: false,
  },
  {
    key: "d-c",
    fromIcon: props.divineIcon,
    fromLabel: currencyJa("divine"),
    value: props.chaosDivinePrice,
    toIcon: props.chaosIcon,
    toLabel: currencyJa("chaos"),
    trend: props.divineVsChaos,
    muted: false,
  },
  {
    key: "c-e",
    fromIcon: props.chaosIcon,
    fromLabel: currencyJa("chaos"),
    value: props.divinePrice / props.chaosDivinePrice,
    toIcon: props.exaltedIcon,
    toLabel: currencyJa("exalted"),
    trend: props.chaosVsExalted,
    muted: true,
  },
] as RateRow[]).map(readable));
</script>

<template>
  <!-- 自分の枠は持たない (右の 1 つの枠の中、表の上。2026-10-09 オーナー「右の枠に合体させて 2 枠」) -->
  <div class="g-plain mb-3 border-b border-[rgba(150,120,70,0.35)] pb-3">
    <div class="flex items-center justify-between mb-1.5">
      <span class="text-[10px] uppercase tracking-wider text-[var(--exile-color-text-secondary)] font-display">{{ tr("基準レート", "Base rates") }}</span>
      <span class="text-[10px] text-[var(--exile-color-text-tertiary)]">{{ tr("過去7日", "Last 7 days") }}</span>
    </div>
    <div v-if="divinePrice > 1" class="flex flex-col gap-1.5">
      <div
        v-for="r in rows"
        :key="r.key"
        class="flex items-center gap-1 text-sm tabular-nums"
        :class="r.muted ? 'text-[var(--exile-color-text-secondary)]' : ''"
      >
        <span class="text-[var(--exile-color-text-secondary)]">1</span>
        <img v-if="r.fromIcon" :src="r.fromIcon" :alt="r.fromLabel" :class="r.muted ? 'w-4 h-4' : 'w-5 h-5'" class="object-contain" loading="lazy" />
        <span class="text-[10px] text-[var(--exile-color-text-secondary)]">{{ r.fromLabel }}</span>
        <span class="text-[var(--exile-color-text-secondary)]">=</span>
        <span :class="r.muted ? 'text-[var(--exile-color-text-primary)]' : 'text-[var(--exile-color-accent-focus)] font-semibold'">{{ fmt(r.value) }}</span>
        <img v-if="r.toIcon" :src="r.toIcon" :alt="r.toLabel" class="w-4 h-4 object-contain" loading="lazy" />
        <span class="text-[10px] text-[var(--exile-color-text-secondary)]">{{ r.toLabel }}</span>
        <Sparkline v-if="r.trend && r.trend.spark.length >= 2" :trend="r.trend" :width="60" :height="16" class="ml-2" />
      </div>
    </div>
    <span v-else class="text-sm text-[var(--exile-color-text-tertiary)] italic">{{ tr("神価格は未確定（1 神 = 1 高貴 仮置き）", "Divine price not known yet (1 div = 1 ex for now)") }}</span>
  </div>
</template>
