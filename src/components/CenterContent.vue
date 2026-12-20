<script setup lang="ts">
import { computed, type Component } from "vue";
import CurrencyRanking from "../views/CurrencyRanking.vue";
import Settings from "../views/Settings.vue";
// ヴァールの天秤はジェムコラプトの賭け・自動ジェム監視の 2 タブ (VaalScales.vue)。
// 2026-12-21 (G-07): クラフト計算機・火力チェック・PoB を開く・スキン・クラフトステージは消した
import VaalScales from "../views/VaalScales.vue";
import TradeHistory from "../views/TradeHistory.vue";

const props = defineProps<{ activeNav: string }>();

// 2026-05-22: <keep-alive> でナビ切替時にコンポーネントを unmount せず、行き来しても再 fetch されないようメモリ保持する。
const currentView = computed<Component | undefined>(() => {
  switch (props.activeNav) {
    // ユニーク装備価格推移 (旧 unique-trend) は 2026-10-03 からカレンシーランキングのタブ
    case "econ-currency":
      return CurrencyRanking;
    case "settings":
      return Settings;
    case "vaal-scales":
      return VaalScales;
    case "trade-history":
      return TradeHistory;
    default:
      return undefined;
  }
});
</script>

<template>
  <!-- 2026-09-12 オーナー指示: 画面内スクロールは無し、アプリ全体 (main) だけがスクロールする -->
  <main class="flex-1 overflow-y-auto">
    <keep-alive>
      <component :is="currentView" />
    </keep-alive>
  </main>
</template>
