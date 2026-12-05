<script setup lang="ts">
/** 要望の受け箱 (4 の 1・6e): 状態 / 種類の 2 行・新着の帯・行の 2 段目は本文の頭・詳細は FeedbackDetail */
import { computed, onMounted, ref, watch } from "vue";
import ListPane from "../components/ListPane.vue";
import FilterRow from "../components/FilterRow.vue";
import Tag from "../components/Tag.vue";
import FeedbackDetail from "./FeedbackDetail.vue";
import { fmtTime, res } from "../stores/app";
import { pendingLabel } from "../stores/queue";
import { useSelection } from "../stores/selection";
import type { Feedback } from "../api/types";

type St = "open" | "hold" | "done" | "all";
const R = res.feedback;
const status = ref<St>("open");
const kind = ref<string>("all");
const search = ref("");

onMounted(() => { if (!R.data.value) void R.load(); });

// 新着の帯: 一度見せた id だけを並べ、取り直しで来た新しい物は帯で知らせる (並びを勝手に変えない)
const shown = ref<Set<string> | null>(null);
watch(R.data, (d) => { if (d && !shown.value) shown.value = new Set(d.map((f) => f.id)); }, { immediate: true });
const fresh = computed(() => (R.data.value ?? []).filter((f) => shown.value && !shown.value.has(f.id)));
function showFresh() { const s = new Set(shown.value); for (const f of fresh.value) s.add(f.id); shown.value = s; }

const stOf = (f: Feedback): Exclude<St, "all"> => (f.reply || f.done ? "done" : f.hold ? "hold" : "open");
const base = computed(() => (R.data.value ?? []).filter((f) => !shown.value || shown.value.has(f.id)));
const kinds = computed(() => [...new Set(base.value.map((f) => f.kind))]);
const q = computed(() => search.value.trim().toLowerCase());
const items = computed(() => base.value.filter((f) =>
  (status.value === "all" || stOf(f) === status.value) &&
  (kind.value === "all" || f.kind === kind.value) &&
  (!q.value || `${f.id} ${f.title} ${f.text} ${f.base}`.toLowerCase().includes(q.value))));

const count = (s: St) => base.value.filter((f) => s === "all" || stOf(f) === s).length;
const statusOpts = computed(() => [
  { value: "open" as St, label: "! 返事なし", n: count("open") },
  { value: "hold" as St, label: "… 保留", n: count("hold") },
  { value: "done" as St, label: "✓ 返事済み", n: count("done") },
  { value: "all" as St, label: "すべて" },
]);
const KIND_JA: Record<string, string> = { bug: "バグ", request: "要望" };
const kindLabel = (k: string) => KIND_JA[k] ?? k;
const kindOpts = computed(() => [{ value: "all", label: "すべて" }, ...kinds.value.map((k) => ({ value: k, label: kindLabel(k) }))]);
const ST_JA: Record<St, string> = { open: "返事なし", hold: "保留", done: "返事済み", all: "すべて" };
const emptyText = computed(() => `いまの絞り込み (${ST_JA[status.value]}・${kind.value === "all" ? "種類すべて" : kindLabel(kind.value)}${q.value ? `・「${search.value}」` : ""}) に合う要望はありません。並びは新しい順です`);
function clear() { status.value = "all"; kind.value = "all"; search.value = ""; }

const sel = useSelection("feedback", items, (f) => f.id, clear);
</script>

<template>
  <div class="flex min-h-0 flex-1">
    <ListPane
      v-model:search="search"
      :loading="R.loading.value"
      :error="R.error.value"
      :count="R.data.value ? items.length : null"
      :empty-text="emptyText"
      placeholder="探す (本文・id・ベース)"
      :can-clear="status !== 'all' || kind !== 'all' || !!search"
      @retry="R.load(true)"
      @clear="clear"
    >
      <template #filters>
        <FilterRow v-model="status" label="状態" :options="statusOpts" />
        <FilterRow v-model="kind" label="種類" :options="kindOpts" />
      </template>
      <template #newbar>
        <Transition name="fade">
          <button v-if="fresh.length" class="w-full border-b border-line bg-info/10 px-3 py-[5px] text-left text-xs text-info" @click="showFresh">
            新着 {{ fresh.length }} 件 — [出す] (今の並びは変えていません)
          </button>
        </Transition>
      </template>
      <div
        v-for="f in items"
        :key="f.id"
        class="grid cursor-pointer grid-cols-[10px_1fr_auto] gap-x-2 gap-y-0.5 border-b border-line px-3 py-2 transition-colors"
        :class="f.id === sel.selectedId.value ? 'bg-raised shadow-[inset_2px_0_0_var(--ui-accent)]' : 'hover:bg-panel'"
        role="button"
        :aria-current="f.id === sel.selectedId.value"
        @click="sel.select(f.id)"
      >
        <span class="mt-2 size-1.5 rounded-full" :class="stOf(f) === 'open' ? 'bg-accent' : 'bg-transparent'" />
        <span class="truncate" :class="stOf(f) === 'open' ? 'font-semibold' : 'text-ink-2'">{{ f.title }}</span>
        <span class="justify-self-end">
          <Tag v-if="pendingLabel(`fb:${f.id}`)" tone="pend" text="置く待ち" />
          <Tag v-else-if="f.reply" tone="ok" text="返事済み" />
          <Tag v-else-if="f.done" tone="drop" text="済み" />
          <Tag v-else-if="f.hold" tone="hold" text="保留" />
          <Tag v-else :tone="f.kind === 'bug' ? 'bug' : 'info'" :text="kindLabel(f.kind)" />
        </span>
        <span class="col-start-2 truncate text-xs text-ink-2">{{ f.reply ? `返事: ${f.reply.text}` : f.text }}</span>
        <span class="whitespace-nowrap text-right text-xs text-ink-2">{{ fmtTime(f.at) }} · {{ f.version }}</span>
      </div>
    </ListPane>
    <FeedbackDetail
      v-if="sel.selected.value"
      :key="'fd'"
      :item="sel.selected.value"
      :index="sel.index.value"
      :total="items.length"
      :filter-label="ST_JA[status]"
      @prev="sel.prev"
      @next="sel.next"
    />
    <div v-else class="grid flex-1 place-items-center text-[13px] text-ink-2">左の一覧から 1 件を選んでください</div>
  </div>
</template>
