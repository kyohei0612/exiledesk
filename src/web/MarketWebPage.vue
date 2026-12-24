<script setup lang="ts">
/**
 * MarketWebPage.vue — Web の相場のページ (?page=market、U-49h、スイッチ marketWeb)。
 * 外枠は上の切り替えタブ (ModeTabs) だけ (ヴァールの天秤 U-49g と同じ形、12-21 オーナー「タブは見えた状態に」= 戻るボタンをやめた、U-49h)。中身はアプリのカレンシーランキングを embedded で置く (見え方の決まりは app.md の相場の節)
 */
import CurrencyRanking from "../views/CurrencyRanking.vue";
import ModeTabs from "../components/for-share/ModeTabs.vue";
import { closeMarketPage, marketTab } from "./market-page";
import { flag } from "./release-flags";
</script>

<template>
  <div class="flex min-h-0 min-w-0 flex-1 flex-col" data-market-web>
    <!-- 上の切り替えタブ (エミュ・シミュ・デイリー・カレンシー相場・天秤・コスメ)。エミュはこのページを閉じてクラフトへ、ほかは各タブの口が閉じて移る -->
    <div class="px-4 pb-1 pt-4"><ModeTabs :active="null" @pick="(m) => m === 'hand' && closeMarketPage()" /></div>
    <!-- タブ「ユニーク」(A-19b) はスイッチ uniqueWeb の時だけ。中のタブは URL (?page=market / ?page=market-unique) と結ぶ -->
    <CurrencyRanking embedded :unique-on="flag('uniqueWeb')" v-model:tab="marketTab" />
  </div>
</template>
