<script setup lang="ts">
/** 計器の数: 開く時は 700〜1250ms で 0 から数え上がり、その後の増減は 0.3 秒で動く (動きを控える時は動かさない) */
import { computed, toRef } from "vue";
import { useTransition } from "@vueuse/core";
import { boot, easeOut } from "../stores/boot";

const props = withDefaults(defineProps<{ value: number; pad?: number }>(), { pad: 1 });
const tw = useTransition(toRef(props, "value"), { duration: 320, disabled: computed(() => boot.reduced) });
const n = computed(() => (boot.on && boot.t !== Infinity ? props.value * easeOut((boot.t - 700) / 550) : tw.value));
const text = computed(() => String(Math.round(n.value)).padStart(props.pad, "0"));
</script>

<template>
  <span class="tabular-nums" :aria-label="String(value)">{{ text }}</span>
</template>
