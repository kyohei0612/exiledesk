<script setup lang="ts">
/** 上の帯 (44px): 名前・この PC だけ・最後に取った時刻・取り直し・今日の Workers の回数 (Y-115 が出たら)・出しの最中の黄色の帯 */
import { computed } from "vue";
import { Command, RefreshCw, TriangleAlert } from "lucide-vue-next";
import { app, fmtTime, refreshAll } from "../stores/app";
import { ui } from "../stores/keys";
import { isFake } from "../api/client";

const busy = computed(() => app.stateLoading);
const usage = computed(() => app.state?.usage ?? null);
const pct = (n: number, l: number) => Math.round((n / l) * 100);
</script>

<template>
  <header class="flex h-[var(--ui-top-h)] items-center gap-3 border-b border-line bg-panel px-4">
    <span class="font-semibold">ExileDesk 管理</span>
    <span class="rounded border border-edge px-1.5 text-xs text-ink-2">この PC だけ · 127.0.0.1</span>
    <span v-if="isFake || app.state?.fake" class="rounded border border-warn/60 px-1.5 text-xs text-warn">作り物の中身</span>
    <span v-else-if="app.state?.local" class="rounded border border-info/60 px-1.5 text-xs text-info">手元の D1</span>
    <span v-if="usage" class="text-xs text-ink-2" :class="{ 'text-warn': pct(usage.live + usage.web, usage.limit) >= 50 }">
      今日の Workers: live {{ usage.live.toLocaleString() }} · web {{ usage.web.toLocaleString() }} / {{ usage.limit.toLocaleString() }}
      ({{ pct(usage.live + usage.web, usage.limit) }}%)
    </span>
    <span class="flex-1" />
    <button class="btn text-xs" title="命令窓" @click="ui.palette = true"><Command :size="13" />K</button>
    <span class="text-xs text-ink-2">最後に取った {{ fmtTime(app.state?.fetchedAt) }}</span>
    <button class="btn" :disabled="busy" @click="refreshAll">
      <RefreshCw :size="14" :class="{ 'animate-spin': busy }" />取り直し
    </button>
  </header>
  <Transition name="fade">
    <div v-if="app.state?.releasing" class="flex items-center gap-2 border-b border-warn/40 bg-warn/10 px-4 py-1.5 text-[13px] text-warn" role="status">
      <TriangleAlert :size="14" />出しの最中です — 書くボタンは止めています (出しの後に)
    </div>
  </Transition>
  <Transition name="fade">
    <div v-if="app.stateError" class="flex items-center gap-3 border-b border-err/50 bg-err/10 px-4 py-1.5 text-[13px] text-err" role="alert">
      {{ app.stateError }}<button class="btn btn-danger" @click="refreshAll">取り直し</button>
    </div>
  </Transition>
</template>
