<!--
  VaalScales.vue — ヴァールの天秤 (2026-10-03 統合)
  オーナー「被ってる機能・要らん機能を整理、似た物は一緒に。今は器用貧乏」の決定分。
  12-25 アプリの統一 (オーナー「アプリ版もUIウェブ版に統一して」): 中身は Web の天秤と同じ部品の 1 ページ (web/vaal/VaalAppPage.vue)。
  上のタブ (計算 / ★ お気に入り / 履歴 + 右端に 自動ジェム監視) はそのページの中。ここの帯は 4 画面と同じ題だけ (帯の見た目は components/ui/TabBar.vue)。
  どのタブを開いているかは今まで通り state/app-nav.ts の vaalScalesTab (他の画面から「ジェムコラプトのタブへ」と飛べるように)。
  中の枠 (data-vaal-scroller) がこの画面の唯一のスクロール。自動ジェム監視と計算で位置を分けて覚えて戻す (2026-10-10)。
-->
<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import TabBar from "../components/ui/TabBar.vue";
import { vaalScalesTab, type VaalScalesTab } from "../state/app-nav";
import VaalAppPage from "../web/vaal/VaalAppPage.vue";
const scroller = ref<HTMLElement | null>(null);
const scrollOf = new Map<VaalScalesTab, number>();
watch(vaalScalesTab, async (next, prev) => {
  if (scroller.value && prev) scrollOf.set(prev, scroller.value.scrollTop);
  await nextTick();
  if (scroller.value) scroller.value.scrollTop = scrollOf.get(next) ?? 0;
});
</script>

<template>
  <!-- 背景は各タブの view が自分で塗る (元の画面のまま)。ここは題の帯だけ -->
  <div class="h-full flex flex-col overflow-hidden bg-[var(--exile-color-bg-canvas)] text-[var(--exile-color-text-primary)]">
    <TabBar art="vaal" title="ヴァールの天秤" />
    <div class="flex-1 min-h-0 flex p-4">
      <div ref="scroller" data-vaal-scroller class="g-panel flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <VaalAppPage />
      </div>
    </div>
  </div>
</template>
