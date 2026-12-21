<!--
  VaalCalc.vue — ヴァールの天秤 (Web) の「計算」のタブ = U1 の手順 (U-49g、U1T 12-21 デザイン部長)
  ① ジェム → ② 値段 → ③ 道を比べる → ④ 収支 を上から 1 列に。段の札はページの上の帯 (VaalWebPage) に付いて来る
-->
<script setup lang="ts">
import StepGem from "./StepGem.vue";
import StepPrices from "./StepPrices.vue";
import RouteCards from "./RouteCards.vue";
import LedgerCard from "./LedgerCard.vue";
import type { VaalWeb } from "./use-vaal-web";

defineProps<{ v: VaalWeb }>();
</script>

<template>
  <div class="vw-calc" data-vaal-calc>
    <StepGem :v="v" />
    <StepPrices :v="v" />
    <RouteCards :v="v" />
    <LedgerCard :v="v" />
  </div>
</template>
