<script setup lang="ts">
/**
 * 一覧の区画 (左 400px): 探す欄 (/)・絞り込みの 2 行 (状態 / 種類)・新着の帯・失敗の赤の帯 (一覧は消さない)・
 * 読み込み中の骨組み・空の時 (どの絞り込みかを言い、外すボタン)・行の出入りの動き。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { vAutoAnimate } from "@formkit/auto-animate/vue";
import { Search } from "lucide-vue-next";
import { ui } from "../stores/keys";

defineProps<{
  loading: boolean;
  error: string;
  /** null = まだ一度も読めていない (骨組みを出す) */
  count: number | null;
  emptyText: string;
  placeholder?: string;
  canClear?: boolean;
}>();
const emit = defineEmits<{ retry: []; clear: [] }>();
const search = defineModel<string>("search", { default: "" });
const el = ref<HTMLInputElement | null>(null);
onMounted(() => { ui.searchEl = el.value; });
onBeforeUnmount(() => { if (ui.searchEl === el.value) ui.searchEl = null; });
</script>

<template>
  <section class="flex min-h-0 w-[var(--ui-list-w)] shrink-0 flex-col border-r border-line" aria-label="一覧">
    <div class="flex flex-col gap-2 border-b border-line px-3 py-2.5">
      <label class="flex items-center gap-2 rounded-ui border border-edge bg-bg px-2.5">
        <Search :size="14" class="text-ink-2" />
        <input ref="el" v-model="search" class="w-full bg-transparent py-[5px] text-[13px] outline-none placeholder:text-ink-2" :placeholder="placeholder ?? '探す (本文・id)'" @keydown.esc="search = ''" />
        <span class="kbd">/</span>
      </label>
      <slot name="filters" />
    </div>
    <slot name="newbar" />
    <Transition name="fade">
      <div v-if="error" class="flex items-center gap-2 border-b border-err/50 bg-err/10 px-3 py-1.5 text-[13px] text-err" role="alert">
        <span class="flex-1">{{ error }}</span><button class="btn btn-danger" @click="emit('retry')">取り直し</button>
      </div>
    </Transition>
    <div class="relative min-h-0 flex-1 overflow-auto">
      <div v-if="count === null && loading" class="flex flex-col" aria-busy="true">
        <div v-for="i in 6" :key="i" class="flex flex-col gap-2 border-b border-line px-3 py-3">
          <div class="skel h-3.5 w-3/4" /><div class="skel h-3 w-1/2" />
        </div>
      </div>
      <div v-else-if="count === 0" class="flex flex-col items-center gap-3 px-6 py-10 text-center text-[13px] text-ink-2">
        <p>{{ emptyText }}</p>
        <button v-if="canClear" class="btn" @click="emit('clear')">絞り込みを外す</button>
      </div>
      <div v-else v-auto-animate>
        <slot />
      </div>
    </div>
  </section>
</template>
