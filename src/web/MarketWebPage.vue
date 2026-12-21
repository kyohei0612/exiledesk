<script setup lang="ts">
/**
 * MarketWebPage.vue — Web の相場のページ (?page=market、U-49h、スイッチ marketWeb)。
 * 外枠は戻るボタンだけ (ヴァールの天秤 U-49g と同じ形)。中身はアプリのカレンシーランキングを embedded で置く (見え方の決まりは app.md の相場の節)
 */
import { tr } from "../i18n/lang";
import CurrencyRanking from "../views/CurrencyRanking.vue";
import { closeMarketPage } from "./market-page";
</script>

<template>
  <div class="flex min-h-0 min-w-0 flex-1 flex-col" data-market-web>
    <div class="flex items-center gap-3 px-4 pb-1 pt-3">
      <button type="button" class="g-btn sm" @click="closeMarketPage">{{ tr("← クラフトへ戻る", "← Back to crafting") }}</button>
    </div>
    <CurrencyRanking embedded />
  </div>
</template>
