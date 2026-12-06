<script setup lang="ts">
/** 開く時の飾り: 真ん中の点から輪が 3 重に広がる・字の上の縞と光の帯 (開く時だけ)。床の格子はずっと (奥で淡く) */
import { nextTick, onMounted, ref } from "vue";
import { boot } from "../../stores/boot";

const at = ref({ left: "50%", top: "50%" });
onMounted(() => void nextTick(() => {
  const c = document.querySelector<HTMLElement>("[data-core]")?.getBoundingClientRect();
  if (c) at.value = { left: `${c.left + c.width / 2}px`, top: `${c.top + c.height / 2}px` };
}));
</script>

<template>
  <div class="floor" aria-hidden="true"><i /></div>
  <template v-if="boot.on && !boot.reduced">
    <div class="scan" aria-hidden="true" />
    <div class="burst" :style="at" aria-hidden="true"><i style="--k: 0" /><i style="--k: 1" /><i style="--k: 2" /><b /></div>
  </template>
</template>
