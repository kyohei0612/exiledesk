<script setup lang="ts">
/** Ctrl+K の命令窓 (cmdk 風): 画面へ移る・取り直し・元に戻す・id や題で 1 件を開く。↑↓ で選び Enter */
import { computed, nextTick, ref, watch } from "vue";
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";
import { CornerDownLeft, Search } from "lucide-vue-next";
import { ui } from "../stores/keys";
import { app, refreshAll, res, type Section } from "../stores/app";
import { go } from "../stores/nav";
import { undoLast } from "../stores/queue";

interface Cmd { id: string; label: string; hint: string; run: () => void }
const query = ref("");
const at = ref(0);
const input = ref<HTMLInputElement | null>(null);

const base: Cmd[] = [
  { id: "go-feedback", label: "要望へ", hint: "画面", run: () => go("feedback") },
  { id: "go-box", label: "クラフト箱へ", hint: "画面", run: () => go("box") },
  { id: "go-posts", label: "人の記事へ", hint: "画面", run: () => go("posts") },
  { id: "go-log", label: "記録へ", hint: "画面", run: () => go("log") },
  { id: "go-daily", label: "デイリーの比べへ", hint: "画面", run: () => go("daily") },
  { id: "refresh", label: "取り直し", hint: "読む", run: () => void refreshAll() },
  { id: "undo", label: "8 秒の待ちを 1 つ元に戻す", hint: "z", run: () => void undoLast() },
];

function open(section: Section, id: string) {
  void go(section).then(() => { app.jump = { section, id }; });
}

const items = computed<Cmd[]>(() => {
  const q = query.value.trim().toLowerCase();
  const hit = (s: string) => !q || s.toLowerCase().includes(q);
  const out = base.filter((c) => hit(c.label));
  if (q.length >= 2) {
    for (const f of res.feedback.data.value ?? []) if (hit(f.id) || hit(f.title)) out.push({ id: `f-${f.id}`, label: f.title, hint: `要望 ${f.id}`, run: () => open("feedback", f.id) });
    for (const b of res.box.data.value ?? []) if (hit(b.id) || hit(b.item.baseJa) || hit(b.nick)) out.push({ id: `b-${b.id}`, label: `${b.item.baseJa} · ${b.item.aims}`, hint: `箱 ${b.id}`, run: () => open("box", b.id) });
    for (const p of res.posts.data.value ?? []) if (hit(p.id) || hit(p.title)) out.push({ id: `p-${p.id}`, label: p.title, hint: `記事 ${p.id}`, run: () => open("posts", p.id) });
  }
  return out.slice(0, 40);
});

watch(() => ui.palette, (o) => { if (o) { query.value = ""; at.value = 0; void nextTick(() => input.value?.focus()); } });
watch(query, () => { at.value = 0; });

function run(c: Cmd | undefined) {
  if (!c) return;
  ui.palette = false;
  c.run();
}
function onKey(e: KeyboardEvent) {
  if (e.key === "ArrowDown") { e.preventDefault(); at.value = Math.min(items.value.length - 1, at.value + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); at.value = Math.max(0, at.value - 1); }
  else if (e.key === "Enter") { e.preventDefault(); run(items.value[at.value]); }
}
</script>

<template>
  <DialogRoot :open="ui.palette" @update:open="(o) => (ui.palette = o)">
    <DialogPortal>
      <Transition name="fade">
        <DialogOverlay v-if="ui.palette" class="fixed inset-0 z-40" style="background: var(--ui-scrim)" />
      </Transition>
      <Transition name="pop">
        <DialogContent
          v-if="ui.palette"
          class="fixed left-1/2 top-[14vh] z-50 w-[560px] max-w-[calc(100vw-32px)] -translate-x-1/2 overflow-hidden rounded-ui-lg border border-frame bg-raised"
          style="box-shadow: var(--ui-shadow)"
          @keydown="onKey"
        >
          <DialogTitle class="sr-only">命令窓</DialogTitle>
          <div class="flex items-center gap-2 border-b border-line px-3">
            <Search :size="15" class="text-ink-2" />
            <input ref="input" v-model="query" class="w-full bg-transparent py-3 text-[14px] text-ink outline-none placeholder:text-ink-2" placeholder="画面・手・id や題で探す" />
          </div>
          <ul class="max-h-[50vh] overflow-auto py-1" role="listbox">
            <li
              v-for="(c, i) in items"
              :key="c.id"
              role="option"
              :aria-selected="i === at"
              class="flex cursor-pointer items-center gap-3 px-3 py-2 text-[13px]"
              :class="i === at ? 'bg-panel text-ink shadow-[inset_2px_0_0_var(--ui-accent)]' : 'text-ink'"
              @mouseenter="at = i"
              @click="run(c)"
            >
              <span class="flex-1 truncate">{{ c.label }}</span>
              <span class="text-xs text-ink-2">{{ c.hint }}</span>
              <CornerDownLeft v-if="i === at" :size="13" class="text-ink-2" />
            </li>
            <li v-if="!items.length" class="px-3 py-4 text-center text-[13px] text-ink-2">合う物がありません</li>
          </ul>
        </DialogContent>
      </Transition>
    </DialogPortal>
  </DialogRoot>
</template>
