<!--
  PriceDetail.vue — カレンシー相場の行を押した時に表の右の欄に出す中身 (A-17b)。
  品の名前・今の値段・7 日の変化・取引の推奨・期間の札・値段の推移の線。
  2026-12-21 オーナー「クリックで忍者よろしく値段の推移見ようか」→ 案 1 (横の欄) を「おすすめ」で。
  推移はサーバーの貯め (price-history.ts)。期間は 48 時間と 7 日だけ (オーナー 12-21「7日までの推移にしようか」)。貯まるまでは 7 日を表の 7 日の線で埋め、48 時間の札は効かない
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { RankedItem } from "../../api/poe2scout";
import { tr } from "../../i18n/lang";
import { currencyJa } from "../../state/display-currency";
import { fmt, fmtPct } from "./format";
import { rankingName } from "./currency-ranking-cache";
import { fetchPriceHistory, spanPoints, sparkPoints, type PriceHistory, type Span } from "./price-history";
import PriceChart from "./PriceChart.vue";

const props = defineProps<{
  item: RankedItem;
  unit: "divine" | "chaos" | "exalted";
  price: number;
  change: number | null;
  /** 表の 7 日の線 (今を 1 とした倍率、A-17) */
  spark?: number[];
  /** 見出しの名前 (無ければカレンシーの名前の引き rankingName)。タブ「ユニーク」が渡す (A-19b) */
  name?: string;
  /** サーバーの推移を読まずに 7 日の線だけで描く (タブ「ユニーク」はサーバーが推移を貯めない、A-19b) */
  noHistory?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();

const hist = ref<PriceHistory | null>(null);
const loading = ref(false);
let token = 0;
watch(
  () => props.item.apiId,
  async (id) => {
    const my = ++token;
    hist.value = null;
    loading.value = true;
    const h = props.noHistory ? null : await fetchPriceHistory(id);
    if (my !== token) return; // 待つ間に別の品を押した
    hist.value = h;
    loading.value = false;
  },
  { immediate: true },
);

/** 神建て → 表示の通貨 */
const scale = computed(() => (props.item.divinePrice > 0 ? props.price / props.item.divinePrice : 1));
const sparkPoints7 = computed(() => sparkPoints(props.spark, props.price));
const series = computed(() => spanPoints(hist.value, scale.value, sparkPoints7.value));

const span = ref<Span>("7d");
const SPANS = computed(() => [
  { id: "48h" as const, label: tr("48 時間", "48 hours") },
  { id: "7d" as const, label: tr("7 日", "7 days") },
].map((s) => ({ ...s, on: series.value[s.id] !== null })));
/** 効かなくなった札を選んでいたら 7 日へ戻す (別の品を押した時) */
watch(series, (s) => { if (s[span.value] === null) span.value = "7d"; });

const points = computed(() => series.value[span.value] ?? []);
const fromServer = computed(() => series.value["7d"] !== sparkPoints7.value);
const note = computed(() =>
  props.noHistory
    ? tr("日ごとの値段 (poe.ninja の 7 日の線)。", "Daily price (poe.ninja 7-day line).")
    : span.value === "48h"
    ? tr("毎時の値段 (poe.ninja の値を ExileDesk のサーバーが毎時に貯めた物)。", "Hourly price (poe.ninja values stored hourly by the ExileDesk server).")
    : fromServer.value
      ? tr("日ごとの値段 (poe.ninja の値を ExileDesk のサーバーが日ごとに貯めた物)。", "Daily price (poe.ninja values stored daily by the ExileDesk server).")
      : series.value["48h"] !== null
        // 48 時間の札がもう押せる時は「貯まってから」を出さない (2027-01-01 ブラック 274 の急がない残り 3、A-17b)
        ? tr("日ごとの値段 (poe.ninja の 7 日の線)。", "Daily price (poe.ninja 7-day line).")
        : tr("日ごとの値段 (poe.ninja の 7 日の線)。48 時間はサーバーに推移が貯まってから。", "Daily price (poe.ninja 7-day line). 48 hours after the server has collected the history."),
);
const rec = computed(() => props.item.bestPay ?? null);
/** 見出しの倍率は選んだ期間の物: 48 時間は線の最初と最後から、7 日は表の 7 日の変化 (要望 a2f0b28e: 48 時間でも「7 日」のままだった) */
const shown = computed(() => {
  if (span.value === "48h") {
    const p = points.value;
    const a = p[0]?.v, b = p[p.length - 1]?.v;
    return { change: a && b !== undefined && p.length >= 2 ? (b / a - 1) * 100 : null, label: tr("48 時間", "48 hours") };
  }
  return { change: props.change, label: tr("7 日", "7 days") };
});
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-start gap-3">
      <img v-if="item.icon" :src="item.icon" :alt="item.text" class="size-12 shrink-0 object-contain" />
      <div class="min-w-0 flex-1">
        <p class="text-[16px] text-[var(--exile-color-text-primary)]">{{ name ?? rankingName(item.text) }}</p>
        <p class="mt-0.5 flex flex-wrap items-baseline gap-x-3 text-[13px] tabular-nums">
          <span class="text-[18px] text-[var(--exile-color-accent-focus)]">{{ fmt(price) }} <span class="text-[12px]">{{ currencyJa(unit) }}</span></span>
          <span v-if="shown.change !== null" :class="shown.change < 0 ? 'text-red-400' : 'text-emerald-400'">{{ fmtPct(shown.change) }} <span class="text-[11px] text-[var(--exile-color-text-tertiary)]">{{ shown.label }}</span></span>
        </p>
        <p v-if="rec" class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("取引の推奨", "Trade in") }} {{ fmt(rec.perUnit) }}{{ tr("/個", "/ea") }} {{ currencyJa(rec.currency) }}</p>
      </div>
      <button type="button" class="g-plain shrink-0 px-2 text-[var(--exile-color-text-secondary)] hover:text-[var(--exile-color-text-primary)]" :title="tr('閉じる', 'Close')" @click="emit('close')">✕</button>
    </div>
    <div v-if="!noHistory" class="flex flex-wrap gap-1">
      <button v-for="s in SPANS" :key="s.id" type="button" class="g-btn sm" :class="span === s.id ? 'on' : ''" :disabled="!s.on" :title="s.on ? undefined : tr('サーバーに推移が貯まってから', 'After the server has collected the history')" @click="span = s.id">{{ s.label }}</button>
    </div>
    <PriceChart :points="points" :unit="currencyJa(unit)" :hourly="span === '48h'" :height="200" />
    <p class="text-[10px] text-[var(--exile-color-text-tertiary)]">{{ loading ? tr("推移を読み込み中…", "Loading history…") : note }}</p>
  </div>
</template>
