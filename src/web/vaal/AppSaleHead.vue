<!--
  AppSaleHead.vue — アプリだけ: 値段の段の頭の「↻ 取引所から取り直す · 何分前」・売れたリスト・自動ジェム監視に入れる (12-25 アプリの統一 A-37、モック progress/owner-snaps/vaal-app-unify/mock-1280.png でオーナーの OK)
  取引所の門番・間隔 (A-40) は use-gem-sale.ts のまま。ここは押す口と状態の字だけ (前の SalePanel.vue の頭と同じ動き)
-->
<script setup lang="ts">
import { computed, onActivated, onDeactivated, onMounted, onUnmounted, watch } from "vue";
import { tradeLock, tradeRefetch } from "../../state/trade-lock";
import SoldListDialog from "../../components/SoldListDialog.vue";
import WatchToggleButton from "../../components/WatchToggleButton.vue";
import { SALE_KEYS, SALE_KEY_LABEL, watchKey } from "../../views/gem-corrupt/row-query";
import type { VaalWeb } from "./use-vaal-web";
import { agoText, fetchedAt, flowStore, nowMs, reloadFlow, soldOnly, soldOpen, startFlow, stopFlow, openSold } from "./app-flow";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
onMounted(startFlow);
onActivated(startFlow);
onDeactivated(stopFlow);
onUnmounted(stopFlow);
// 取り終えたら記録を読み直し、時刻を覚える (前の SalePanel と同じ)
watch(() => g.pricing.value, (now, prev) => {
  if (prev && !now) {
    fetchedAt.value = Date.now();
    void reloadFlow();
  }
});
watch(() => g.selected.value?.en, () => (fetchedAt.value = null));
/** 中止 / 再開 / 取り直す (オーナー 2026-09-27「使ってたら中止ボタン、動いてたやつは再開ボタン」) */
const refetch = computed(() => tradeRefetch("gem-corrupt", g.pricing.value, "↻ 取引所から取り直す"));
function onRefetch(): void {
  if (refetch.value.action === "stop") tradeLock.stop("gem-corrupt");
  else void g.fetchSalePrices(true);
}
const when = computed(() => (g.pricing.value ? "取得中…" : fetchedAt.value ? agoText(fetchedAt.value, nowMs.value) : g.retryWhenFree.value ? "待ちが明けたら取る" : ""));
const soldKeys = computed(() => {
  const en = g.selected.value?.en ?? "";
  return (soldOnly.value ? [soldOnly.value] : SALE_KEYS).map((k) => ({ key: watchKey(en, k), label: SALE_KEY_LABEL[k] }));
});
const soldTitle = computed(() => `${g.selected.value?.ja ?? ""}${soldOnly.value ? ` · ${SALE_KEY_LABEL[soldOnly.value]}` : ""}`);
</script>

<template>
  <div class="vw-apphead" data-vaal-app-head>
    <button type="button" class="vw-trade vw-refetch" :class="{ on: refetch.action === 'stop' }" :disabled="!g.selected.value || refetch.disabled" data-ui="vaal-app-refetch" title="3 条件の最安を取引所から取り直す" @click="onRefetch">{{ refetch.label }}</button>
    <span v-if="when" class="vw-dim" data-vaal-app-when>{{ when }}</span>
    <button type="button" class="vw-lnk" data-ui="vaal-app-sold" title="このジェムの追跡記録 (売れた出品の値段・出品者・寿命、追跡中の出品) を一覧で見る" @click="openSold(null)">売れたリスト</button>
    <WatchToggleButton v-if="g.selected.value" :gem-en="g.selected.value.en" :name-ja="g.selected.value.ja" class="text-[11px] py-0.5" />
  </div>
  <p v-if="g.priceError.value" class="vw-old vw-age" data-vaal-app-error>{{ g.priceError.value }}</p>
  <SoldListDialog :open="soldOpen" :title="soldTitle" :keys="soldKeys" :store="flowStore" @close="soldOpen = false" />
</template>
