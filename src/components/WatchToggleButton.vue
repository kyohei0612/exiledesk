<!--
  WatchToggleButton.vue — 自動ジェム監視に入れる / 外すボタン (2026-09-26)
  ヴァールの天秤 (アプリ) の計算のタブのジェムの名前の ★ の隣に置く (自動ジェム監視へ足す口はここだけ、A-41。12-27 に値段の段の頭から移した)。
  「監視へ +」⇔「監視中 ✓」で幅が変わらない: 2 つの字を同じ升に重ね、今でない方は場所を取ったまま見せない (オーナー 12-27「１ｍｍもずれないでほしい」)。押した時の動き (枠が埋まっていれば入れ替え先を聞く・
  外せば「最近外した」に置く) は [[watch-replace.ts]] の toggleWatchGem。
-->
<script setup lang="ts">
import { isManualGem } from "../state/watch-settings";
import { toggleWatchGem } from "../state/watch-replace";

defineProps<{ gemEn: string; nameJa: string }>();
</script>

<template>
  <button data-ui="watch-toggle"
    type="button"
    class="watch-toggle shrink-0 whitespace-nowrap px-1 rounded border transition-colors"
    :class="isManualGem(gemEn)
      ? 'border-[var(--exile-color-border-subtle)] text-[var(--exile-color-text-tertiary)] hover:text-rose-300'
      : 'border-[var(--exile-color-border-brass)] text-[var(--exile-color-accent-focus)] hover:bg-[var(--exile-color-bg-elevated)]'"
    :title="isManualGem(gemEn) ? '自動ジェム監視から外す' : `${nameJa} を自動ジェム監視に入れて、3 条件の最安を取ります`"
    @click.stop="toggleWatchGem(gemEn)"
  >
    <span :class="{ 'watch-toggle-off': isManualGem(gemEn) }" :aria-hidden="isManualGem(gemEn)">監視へ +</span>
    <span :class="{ 'watch-toggle-off': !isManualGem(gemEn) }" :aria-hidden="!isManualGem(gemEn)">監視中 ✓</span>
  </button>
</template>

<style scoped>
.watch-toggle { display: inline-grid; justify-items: center; align-items: center; align-content: center; }
.watch-toggle > span { grid-area: 1 / 1; }
.watch-toggle-off { visibility: hidden; }
</style>
