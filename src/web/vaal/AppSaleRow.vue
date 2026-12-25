<!--
  AppSaleRow.vue — アプリだけ: 値段の行の条件の下に 1 行「出品 7 · 速い 3 時間で売れる (5 件)」(捌き速度) と、手で直した行は「取引所 9.2 神 · 戻す」(12-25 アプリの統一、A-37)
  押すとその条件の売れたリスト。捌き速度の中身・字は前の SalePanel.vue と同じ (services/market-flow の summarizeFlow)
-->
<script setup lang="ts">
import { computed } from "vue";
import { fmtSellTime, flowSentence, summarizeFlow } from "../../services/market-flow";
import { fmtClock } from "../../utils/format-time";
import { watchKey } from "../../views/gem-corrupt/row-query";
import type { SaleKey } from "../../views/gem-corrupt/gem-list";
import type { VaalWeb } from "./use-vaal-web";
import { inUnit, unitFor } from "./one-unit";
import { flowStore, openSold } from "./app-flow";

const props = defineProps<{ v: VaalWeb; rowKey: SaleKey }>();
const g = props.v.g;
const f = computed(() => summarizeFlow(flowStore.value?.states?.[watchKey(g.selected.value?.en ?? "", props.rowKey)]));
const watched = computed(() => !!flowStore.value?.watches?.some((w) => w.key === watchKey(g.selected.value?.en ?? "", props.rowKey)));
const total = computed(() => g.saleInfo.value[props.rowKey]?.total ?? null);
/** 捌き速度の字 (札・売れる時間・件数。根拠が足りない時は件数だけ) */
const speed = computed(() => {
  const x = f.value;
  if (x.label) return `${x.label}${x.thin ? " (根拠 3 件未満)" : ""} · ${fmtSellTime(x.medianMin)}で売れる (${x.gone} 件)`;
  if (x.gone + x.alive > 0) return x.firstLook && x.gone === 0 ? `初回・次回の取得で判定 (${x.alive} 件を記録)` : `${x.gone > 0 ? `${x.gone} 件売れた (${fmtSellTime(x.medianMin)})` : "まだ売れていない"} / ${x.alive} 件並んでいる`;
  return watched.value ? "巡回待ち" : "";
});
const tone = computed(() => (f.value.label ? `is-${f.value.tone}` : ""));
/** 取引所の値 (手で直した行だけ、戻す口と一緒に出す) */
const hand = computed(() => g.typedSale?.value[props.rowKey] != null);
const autoEx = computed(() => g.saleInfo.value[props.rowKey]?.minExalted ?? null);
const recorded = computed(() => g.saleRecordedAt.value[props.rowKey]);
/** 区切りの「·」は前に字がある時だけ (前は取引所の値が無い時に行の頭に浮いていた) */
const before = (n: 1 | 2 | 3): boolean => (n >= 1 && total.value != null) || (n >= 2 && !!speed.value) || (n >= 3 && !!recorded.value);
function backToTrade(): void {
  if (g.typedSale) g.typedSale.value = { ...g.typedSale.value, [props.rowKey]: null };
}
</script>

<template>
  <small class="vw-appflow" data-vaal-app-flow>
    <template v-if="total != null">出品 {{ total }}</template><template v-if="total != null && speed"> · </template><button v-if="speed" type="button" class="vw-lnk vw-appflow-speed" data-ui="vaal-app-flow" :class="tone" :title="`${flowSentence(f)}。押すと記録の一覧`" @click="openSold(rowKey)">{{ speed }}</button><template v-if="recorded">{{ before(2) ? " · " : "" }}記録 {{ fmtClock(recorded) }}</template>
    <!-- 手で直した印は打つ前から場所を取ったまま見せない (打つと出て字が折り返し、下が動いていた。オーナー 12-25「入力しても１ｍｍもずれないでほしい」) -->
    <span :class="{ 'vw-keep-hidden': !hand }" :aria-hidden="!hand">{{ before(3) ? " · " : "" }}<span class="vw-old">手で直した値</span><template v-if="autoEx != null"> (取引所 {{ inUnit(autoEx, unitFor([autoEx])) }})</template> <button type="button" class="vw-lnk" data-ui="vaal-app-back" title="手で直した値を消して、取引所の値に戻す" @click="backToTrade">戻す</button></span>
  </small>
</template>
