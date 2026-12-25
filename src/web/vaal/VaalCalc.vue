<!--
  VaalCalc.vue — ヴァールの天秤 (Web) の「計算」のタブ = U1 の手順 (U-49g、U1T 12-21・練り直し 12-22 デザイン部長)
  B-3 進むと畳まれる (オーナー 12-22「これで」、案は progress/vaal-page-plans-1222-ab.md): ✓ ジェム → ✓ 値段 (ジェムの値段 3 つだけ、いつも開いて出す = 12-25 オーナー。▾ 閉じる で 1 行の要約、直すで開く) → ● 答え (一番得な道と期待値 + 比べ方)
  → この答えに使った値 (素材の単価・確率の前提、12-23 に値段の段から答えの下へ。オーナー「素材出すのは個々から下じゃね？」)
  → ○ 他の結果も見る → ○ 収支をつける の 1 本道。段の頭の印は vaal-web.css の .vw-flow。
  ジェムを選ぶ前は最初の画面 (ジェム職人になろう！、オーナー 12-22 に見出しを変えた) だけ (「天秤の最初の画面はイイ感じ」なので形はそのまま)
-->
<script setup lang="ts">
import StepGem from "./StepGem.vue";
import StepPrices from "./StepPrices.vue";
import RouteCards from "./RouteCards.vue";
import StepInputs from "./StepInputs.vue";
import RouteMore from "./RouteMore.vue";
import LedgerCard from "./LedgerCard.vue";
import type { VaalWeb } from "./use-vaal-web";

defineProps<{ v: VaalWeb }>();
</script>

<template>
  <div class="vw-calc" :class="{ 'vw-flow': v.g.selected.value }" data-vaal-calc>
    <StepGem :v="v" />
    <template v-if="v.g.selected.value">
      <StepPrices :v="v" />
      <RouteCards :v="v" />
      <StepInputs :v="v" />
      <RouteMore :v="v" />
      <LedgerCard :v="v" />
    </template>
  </div>
</template>
