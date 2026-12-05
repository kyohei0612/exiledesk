<script setup lang="ts">
/** 8 秒の「元に戻す」の積み (右下)。残りの秒を細い帯で減らして見せ、マウスが乗ると止める */
import { vAutoAnimate } from "@formkit/auto-animate/vue";
import { Undo2 } from "lucide-vue-next";
import { DELAY, cancel, pause, pending } from "../stores/queue";
</script>

<template>
  <div v-auto-animate class="pointer-events-none fixed bottom-4 left-1/2 z-30 flex w-[420px] -translate-x-1/2 flex-col gap-2">
    <div
      v-for="p in pending"
      :key="p.qid"
      class="pointer-events-auto overflow-hidden rounded-ui border border-frame bg-raised text-[13px]"
      style="box-shadow: var(--ui-shadow)"
      @mouseenter="pause(p.qid, true)"
      @mouseleave="pause(p.qid, false)"
    >
      <div class="flex items-center gap-3 px-3 py-2">
        <span class="flex-1 truncate">{{ p.label }}</span>
        <span class="tabular-nums text-xs text-ink-2">{{ p.paused ? "止めています" : `${Math.ceil(p.left / 1000)} 秒で送る` }}</span>
        <button class="btn" @click="cancel(p.qid)"><Undo2 :size="14" />元に戻す <span class="kbd">z</span></button>
      </div>
      <div class="h-[3px] bg-line">
        <div class="h-full bg-accent" :style="{ width: `${Math.max(0, (p.left / DELAY) * 100)}%` }" />
      </div>
    </div>
  </div>
</template>
