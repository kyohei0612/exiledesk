<script setup lang="ts">
/** 数の増減の動き (目次の件数・札の件数)。prefers-reduced-motion の時は動かさない */
import { computed, toRef } from "vue";
import { usePreferredReducedMotion, useTransition } from "@vueuse/core";

const props = defineProps<{ value: number }>();
const reduced = usePreferredReducedMotion();
const shown = useTransition(toRef(props, "value"), {
  duration: 320,
  disabled: computed(() => reduced.value === "reduce"),
});
</script>

<template>
  <span class="tabular-nums">{{ Math.round(shown) }}</span>
</template>
