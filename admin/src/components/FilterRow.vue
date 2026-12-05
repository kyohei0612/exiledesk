<script setup lang="ts" generic="V extends string">
/** 絞り込みの 1 行 (「状態」か「種類」)。札に件数 */
defineProps<{ label: string; options: { value: V; label: string; n?: number }[] }>();
const model = defineModel<V>({ required: true });
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5" role="group" :aria-label="label">
    <span class="w-[34px] text-xs text-ink-2">{{ label }}</span>
    <button
      v-for="o in options"
      :key="o.value"
      class="chip"
      :class="{ on: model === o.value }"
      :aria-pressed="model === o.value"
      @click="model = o.value"
    >{{ o.label }}<span v-if="o.n !== undefined" class="ml-1 tabular-nums">{{ o.n }}</span></button>
  </div>
</template>
