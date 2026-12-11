<!--
  TreeHandFind.vue — 木の上の帯の「手の札で探す」(ツリー内の検索、sim-rules-view B11、スイッチ handFind)。
  押すとその木の手の札で使っているカレンシーの一覧 (絵・名前・札の数)。カレンシーを押すとその手の札と上下 1 箱を光らせる (tree-hand-find)。
  もう一度押すと消す・別のカレンシーで切り替え。一覧は枠の外・Esc で閉じる (光らせはそのまま、ボタンの × で消す)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { tr } from "../../../i18n/lang";
import { useTree } from "./use-tree";
import { handIcon, handName } from "./tree-names";
import { handFind, handFindList } from "./tree-hand-find";
import { useDismiss } from "../../../utils/use-dismiss";

const t = useTree();
const BTN = "flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[12px] text-sim-body hover:bg-white/10 hover:text-white aria-pressed:bg-amber-400/20 aria-pressed:text-amber-100";
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const list = computed(() => handFindList(t.doc.value));
/** 光らせているカレンシーが木から無くなったら消す */
const cur = computed(() => (handFind.value && list.value.some((x) => x.key === handFind.value) ? handFind.value : null));
useDismiss(() => open.value, [() => root.value], () => { open.value = false; }, { always: true });
const pick = (k: string): void => { handFind.value = handFind.value === k ? null : k; };
onBeforeUnmount(() => { handFind.value = null; });
</script>

<template>
  <div ref="root" class="relative" data-tree-hand-find>
    <span class="flex items-center">
      <button type="button" data-tree-hand-find-btn :class="BTN" :aria-pressed="open || !!cur" :aria-expanded="open" :title="(cur ? `${handName(cur)}: ` : '') + tr('手の札で探す: ツリーで使っているカレンシーを押すと、その手の札と打つ前・打った後の箱を光らせる', 'Find by craft: pick a currency used in this tree to light up its crafts and the boxes before and after them')" @click="open = !open">
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <img v-if="cur && handIcon(cur)" :src="handIcon(cur)" alt="" class="size-5 object-contain" />
        <span v-if="!cur">{{ tr("探す", "Find") }}</span><span v-else class="sr-only">{{ handName(cur) }}</span><!-- 選んだ時は絵だけ (名前を出すと帯が伸び、1280 の英語で右の札が切れた) -->
      </button>
      <button v-if="cur" type="button" data-tree-hand-find-off :class="BTN" :title="tr('光らせを消す', 'Clear the highlight')" :aria-label="tr('光らせを消す', 'Clear the highlight')" @click="handFind = null">×</button>
    </span>
    <div v-if="open" data-tree-hand-find-list class="absolute right-0 top-full z-[60] mt-1 max-h-[60vh] w-max min-w-[220px] max-w-[320px] overflow-y-auto rounded-lg border border-white/10 bg-[#15110c] p-1 shadow-[0_6px_20px_rgba(0,0,0,0.6)]">
      <p class="px-2 py-1 text-[12px] text-[var(--c-muted,#a99)]">{{ tr("このツリーの手の札のカレンシー", "Currencies used in this tree's crafts") }}</p>
      <p v-if="!list.length" class="px-2 py-1 text-[13px] text-sim-body">{{ tr("まだ手の札がありません", "No crafts yet") }}</p>
      <button v-for="x in list" :key="x.key" type="button" data-tree-hand-find-item :data-key="x.key" :aria-pressed="cur === x.key"
        class="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[13px] text-sim-body hover:bg-white/10 aria-pressed:bg-amber-400/20 aria-pressed:text-amber-100" @click="pick(x.key)">
        <img v-if="handIcon(x.key)" :src="handIcon(x.key)" alt="" class="size-6 shrink-0 object-contain" /><span v-else class="size-6 shrink-0" />
        <span class="flex-1">{{ handName(x.key) }}</span>
        <span class="tabular-nums text-[12px] text-[var(--c-muted,#a99)]">{{ tr(`${x.n} 個`, `${x.n}`) }}</span>
      </button>
    </div>
  </div>
</template>
