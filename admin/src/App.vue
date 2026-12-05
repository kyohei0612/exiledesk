<script setup lang="ts">
/** 管理画面の枠 (6e): 上の帯 + 左の目次 + 一覧と詳細の 2 枚。飾りは theme/decor.ts の口から差し込む */
import { computed, onMounted, ref, type Component } from "vue";
import { useEventListener, usePreferredReducedMotion } from "@vueuse/core";
import { Toaster } from "vue-sonner";
import TopBar from "./components/TopBar.vue";
import SideNav from "./components/SideNav.vue";
import ConfirmDialog from "./components/ConfirmDialog.vue";
import CommandPalette from "./components/CommandPalette.vue";
import UndoStack from "./components/UndoStack.vue";
import FeedbackView from "./views/FeedbackView.vue";
import BoxView from "./views/BoxView.vue";
import PostsView from "./views/PostsView.vue";
import LogView from "./views/LogView.vue";
import DailyView from "./views/DailyView.vue";
import { app, editing, loadState, type Section } from "./stores/app";
import { onGlobalKey } from "./stores/keys";
import { decor } from "./theme/decor";

const VIEWS: Record<Section, Component> = { feedback: FeedbackView, box: BoxView, posts: PostsView, log: LogView, daily: DailyView };
const view = computed(() => VIEWS[app.section]);

// 入りの演出は毎回同じ物を出す (1 回目と 2 回目を分けない)。動きを控える設定の時は飛ばす
const reduced = usePreferredReducedMotion();
const intro = ref(!!decor.intro && reduced.value !== "reduce");

onMounted(() => { void loadState(); });
useEventListener(window, "keydown", onGlobalKey);
useEventListener(window, "beforeunload", (e: BeforeUnloadEvent) => { if (editing.value) e.preventDefault(); });
</script>

<template>
  <component :is="decor.backdrop" v-if="decor.backdrop" class="pointer-events-none fixed inset-0 -z-0" aria-hidden="true" />
  <div class="relative flex h-full flex-col">
    <TopBar />
    <div class="flex min-h-0 flex-1">
      <SideNav />
      <main class="relative flex min-h-0 min-w-0 flex-1">
        <Transition name="fade" mode="out-in">
          <component :is="view" :key="app.section" />
        </Transition>
      </main>
    </div>
  </div>
  <ConfirmDialog />
  <CommandPalette />
  <UndoStack />
  <Toaster position="bottom-right" :duration="5000" :visible-toasts="4" />
  <component :is="decor.intro" v-if="intro && decor.intro" @done="intro = false" />
</template>
