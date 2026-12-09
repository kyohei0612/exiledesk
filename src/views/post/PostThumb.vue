<!--
  PostThumb.vue — 人の記事の自動のサムネ (post.md P-27、スイッチ postThumb)。題から post-thumb.ts の thumbSvg で SVG を作って出す。
  入れ物の幅いっぱい・比は 1200:630。題の字は thumbSvg が全部逃がす (v-html はその文字列だけ)
-->
<script setup lang="ts">
import { computed } from "vue";
import { thumbSvg, type ThumbLang } from "./post-thumb";

const props = defineProps<{ id: string; title: string; tag?: string | null; lang?: ThumbLang; small?: boolean; pick?: string | null }>();
const svg = computed(() => thumbSvg({ id: props.id, title: props.title, tag: props.tag, lang: props.lang, small: props.small, pick: props.pick }));
</script>

<template>
  <span data-post-thumb class="block aspect-[1200/630] overflow-hidden" v-html="svg" />
</template>
