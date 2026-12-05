<script setup lang="ts">
/** 左の細い目次 (200px)。数は「手が要る数」(要望 = 返事なし・箱 = wait・記事 = 見る待ち)。選んだ物だけ丸を塗る */
import { computed, type Component } from "vue";
import { ExternalLink, FileText, GitCompare, History, Inbox, Package } from "lucide-vue-next";
import AnimatedNumber from "./AnimatedNumber.vue";
import { app, type Section } from "../stores/app";
import { go } from "../stores/nav";
import { ui } from "../stores/keys";

const items = computed<{ id: Section; label: string; icon: Component; n: number | null }[]>(() => [
  { id: "feedback", label: "要望", icon: Inbox, n: app.state?.counts.feedback ?? null },
  { id: "box", label: "クラフト箱", icon: Package, n: app.state?.counts.box ?? null },
  { id: "posts", label: "人の記事", icon: FileText, n: app.state?.counts.post ?? null },
]);
const tail: { id: Section; label: string; icon: Component }[] = [
  { id: "log", label: "記録", icon: History },
  { id: "daily", label: "デイリーの比べ", icon: GitCompare },
];
</script>

<template>
  <nav class="flex w-[var(--ui-nav-w)] flex-col gap-0.5 border-r border-line bg-panel px-2 py-3" aria-label="目次">
    <button
      v-for="it in items"
      :key="it.id"
      class="flex items-center gap-2 rounded-ui px-2.5 py-[7px] text-left transition-colors"
      :class="app.section === it.id ? 'bg-raised text-ink shadow-[inset_2px_0_0_var(--ui-accent)]' : 'text-ink-2 hover:bg-raised/60 hover:text-ink'"
      @click="go(it.id)"
    >
      <component :is="it.icon" :size="15" />{{ it.label }}
      <span
        v-if="it.n !== null"
        class="ml-auto rounded-full border px-[7px] text-xs"
        :class="app.section === it.id ? 'border-accent bg-accent text-on-accent' : 'border-edge text-ink-2'"
      ><AnimatedNumber :value="it.n" /></span>
    </button>
    <div class="mx-1 my-2.5 border-t border-line" />
    <button
      v-for="it in tail"
      :key="it.id"
      class="flex items-center gap-2 rounded-ui px-2.5 py-[7px] text-left transition-colors"
      :class="app.section === it.id ? 'bg-raised text-ink shadow-[inset_2px_0_0_var(--ui-accent)]' : 'text-ink-2 hover:bg-raised/60 hover:text-ink'"
      @click="go(it.id)"
    >
      <component :is="it.icon" :size="15" />{{ it.label }}
    </button>
    <a
      v-if="app.state?.links.d1Dashboard"
      :href="app.state.links.d1Dashboard"
      target="_blank"
      rel="noopener noreferrer"
      class="flex items-center gap-2 rounded-ui px-2.5 py-[7px] text-ink-2 hover:bg-raised/60 hover:text-ink"
    ><ExternalLink :size="15" />D1 のダッシュボード</a>
    <div class="mt-auto px-1.5 py-2 text-xs leading-[1.9] text-ink-2">
      <div v-for="[k, t] in ui.help" :key="k"><span class="kbd">{{ k }}</span> {{ t }}</div>
      <div><span class="kbd">z</span> 元に戻す</div>
      <div><span class="kbd">/</span> 探す · <span class="kbd">Ctrl</span>+<span class="kbd">K</span> 命令</div>
    </div>
  </nav>
</template>
