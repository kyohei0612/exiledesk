<!--
  KeepWrap.vue — 文を数の範囲・カッコの中で折らずに出す (utils/keep-chunks.ts、2027-01-01 ブラック 274 の急がない残り 1)。
  かたまりは whitespace-nowrap の span、地の文はそのまま (折り方は親の決まりのまま)。使い方: <KeepWrap :text="文" />
-->
<script setup lang="ts">
import { computed } from "vue";
import { keepChunks } from "../../utils/keep-chunks";

const props = defineProps<{ text: string }>();
const parts = computed(() => keepChunks(props.text ?? ""));
</script>

<template><template v-for="(p, i) in parts" :key="i"><span v-if="p.keep" class="whitespace-nowrap">{{ p.t }}</span><template v-else>{{ p.t }}</template></template></template>
