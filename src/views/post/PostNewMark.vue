<!--
  PostNewMark.vue — 新しい記事の印 (post.md P-29)。金の灯りの印 (sparkles) と「NEW」の札。脈打つ光はゆっくり 3 回 (動きを減らす設定では止める)。
  small = 記事の行に付ける小さな札。行の金の縁は class post-new-glow (下の CSS、置くのは欄の側)
-->
<script setup lang="ts">
import Icon from "../../components/ui/Icon.vue";
defineProps<{ small?: boolean }>();
</script>

<template>
  <span data-post-new class="post-new-mark" :class="small ? 'post-new-mark-sm' : ''"><Icon v-if="!small" name="sparkles" class="size-3.5" />NEW</span>
</template>

<style>
.post-new-mark {
  display: inline-flex; align-items: center; gap: 3px; border-radius: 999px; padding: 0 7px; font-size: 10px; font-weight: 700; line-height: 1.7; letter-spacing: 0.04em;
  color: #1a1206; background: linear-gradient(180deg, #ffe39a, #e0a93a); box-shadow: 0 0 0 1px rgb(255 217 138 / 0.6), 0 0 10px rgb(255 196 90 / 0.65);
  animation: post-new-pulse 1.6s ease-in-out 3;
}
.post-new-mark-sm { padding: 0 5px; font-size: 9px; box-shadow: 0 0 0 1px rgb(255 217 138 / 0.5), 0 0 6px rgb(255 196 90 / 0.5); }
.post-new-glow { box-shadow: inset 0 0 0 1px rgb(255 205 110 / 0.55), 0 0 12px rgb(255 190 80 / 0.25); background: rgb(255 200 90 / 0.06); animation: post-new-row 1.6s ease-in-out 3; }
@keyframes post-new-pulse { 50% { box-shadow: 0 0 0 1px rgb(255 217 138 / 0.9), 0 0 18px rgb(255 196 90 / 0.95); filter: brightness(1.15); } }
@keyframes post-new-row { 50% { box-shadow: inset 0 0 0 1px rgb(255 205 110 / 0.9), 0 0 18px rgb(255 190 80 / 0.45); } }
@media (prefers-reduced-motion: reduce) { .post-new-mark, .post-new-glow { animation: none; } }
</style>
