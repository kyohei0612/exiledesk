<script setup lang="ts">
/** 札の英字: 開く時だけ暗号から左から読める字に揃う (at ms から 360ms)。開いた後と動きを控える時は字のまま */
import { computed } from "vue";
import { boot } from "../stores/boot";

const props = withDefaults(defineProps<{ text: string; at?: number }>(), { at: 600 });
const G = "ABCDEF0123456789#/<>_=";
const shown = computed(() => {
  const t = boot.t;
  if (!boot.on || t === Infinity) return props.text;
  if (t < props.at) return props.text.replace(/\S/g, " ");
  const p = Math.min(1, (t - props.at) / 360);
  const k = Math.floor(p * props.text.length);
  return props.text.slice(0, k) + [...props.text.slice(k)].map((c, i) => (c === " " ? " " : G[(Math.floor(t / 45) + i * 7) % G.length])).join("");
});
</script>

<template>
  <span :aria-label="text">{{ shown }}</span>
</template>
