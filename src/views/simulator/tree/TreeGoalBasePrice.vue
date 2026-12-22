<!--
  TreeGoalBasePrice.vue — 「② 完成の MOD」のページのベースの値段の欄 (run D17b、オーナー 12-22「シミュのモッド一覧のっとこにベース値段デフォは０でいれて任意でかえれるように」)。
  値は結果のまとめ (TreeRunReport の data-tree-run-report-price) と同じ 1 つ = 木の start.price (use-tree の setStartPrice)。どちらで入れても両方に出る。
  回した後に替えても回し直さず 1 個の神へ足し直す (use-tree-run の withStartCost)。0 の間は作り直しの分のベース代が入らない訳を 1 行 (オーナー 12-22「ベース０だとやりなおしクラフトで正しくでないからな」)
-->
<script setup lang="ts">
import { computed } from "vue";
import NumStep from "../../../components/NumStep.vue";
import { startRarity, startsFractured } from "../../../services/simulator/tree/tree-model";
import { tr } from "../../../i18n/lang";
import { useTree } from "./use-tree";
import { useTreeSearch, type TreeSearchKind } from "./use-tree-search";
import { startName } from "./tree-names";
import HomeAppTradeNote from "../../../components/for-share/trade/HomeAppTradeNote.vue";

const t = useTree();
const ts = useTreeSearch();
/** 見せる値 = 回す時に使う値 (入れていなければ 0) */
const priceIn = computed(() => t.startPrice());
/** 取引所で探す (結果のまとめと同じ分け、run D16・D18) */
const searchKind = computed((): TreeSearchKind => (startsFractured(t.doc.value) ? "fractured" : startRarity(t.doc.value) === "normal" ? "white" : "plus"));
</script>

<template>
  <div data-tree-goal-base-price class="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[13px]">
    <h4 class="mb-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-words text-[12px] text-[#a99d86]">{{ tr(`ベースの値段 · ${startName(t.doc.value)}`, `Base price · ${startName(t.doc.value)}`) }}</h4>
    <div class="flex items-center gap-2">
      <NumStep data-ui="tree-goal-base-price" :model-value="priceIn" width="w-24" @update:model-value="t.setStartPrice" /><span>{{ tr("神", "div") }}</span>
      <button type="button" data-ui="tree-goal-base-search" class="g-btn sm ml-auto" :disabled="!ts.can(searchKind)" :title="tr('取引所で探す (開くだけ。値段は手で入れる)', 'Search the trade site (opens it; type the price yourself)')" @click="ts.search(searchKind)">{{ tr("取引所で探す", "Search trade") }}</button>
    </div>
    <HomeAppTradeNote class="mt-1" />
    <!-- (run D17c) 0 の間の 1 行 --><p v-if="priceIn <= 0" data-tree-goal-base-price-zero class="mt-1 break-words text-[12px] leading-snug text-amber-200/80">{{ tr("ベースの値段を入れると、作り直し (やり直しのクラフト) の分も費用に入ります", "Enter the base price to include restarts (re-crafting from a new base) in the cost") }}</p>
  </div>
</template>
