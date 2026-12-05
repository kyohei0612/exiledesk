<script setup lang="ts">
/** 詳細の上の [‹ 前] [次 ›] (いま絞り込んだ一覧の中で) */
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
defineProps<{ index: number; total: number; label: string }>();
const emit = defineEmits<{ prev: []; next: [] }>();
</script>

<template>
  <div class="mb-2.5 flex items-center gap-2 text-xs text-ink-2">
    <button class="btn" :disabled="index <= 0" @click="emit('prev')"><ChevronLeft :size="14" />前 <span class="kbd">k</span></button>
    <span class="tabular-nums">{{ index + 1 }} / {{ total }} ({{ label }})</span>
    <button class="btn" :disabled="index >= total - 1" @click="emit('next')">次 <span class="kbd">j</span><ChevronRight :size="14" /></button>
  </div>
</template>
