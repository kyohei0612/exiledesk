<script setup lang="ts">
/** クラフト箱 (4 の 2・D-20d): 状態の札 4 つで絞り、行の題 = ベース + 狙いの頭。詳細は BoxDetail */
import { computed, onMounted, ref } from "vue";
import ListPane from "../components/ListPane.vue";
import FilterRow from "../components/FilterRow.vue";
import Tag from "../components/Tag.vue";
import type { Tone } from "../components/tone";
import BoxDetail from "./BoxDetail.vue";
import { fmtTime, lotteryHold, res } from "../stores/app";
import { pendingLabel } from "../stores/queue";
import { useSelection } from "../stores/selection";
import type { BoxStatus } from "../api/types";

type St = BoxStatus | "all";
const R = res.box;
const status = ref<St>("wait");
const search = ref("");
onMounted(() => { if (!R.data.value) void R.load(); });

const q = computed(() => search.value.trim().toLowerCase());
const all = computed(() => R.data.value ?? []);
const items = computed(() => all.value.filter((b) =>
  (status.value === "all" || b.status === status.value) &&
  (!q.value || `${b.id} ${b.item.base} ${b.item.baseJa} ${b.item.aims} ${b.note} ${b.nick}`.toLowerCase().includes(q.value))));
const n = (s: St) => all.value.filter((b) => s === "all" || b.status === s).length;
const statusOpts = computed(() => [
  { value: "wait" as St, label: "! wait", n: n("wait") },
  { value: "ok" as St, label: "✓ ok", n: n("ok") },
  { value: "no" as St, label: "− no", n: n("no") },
  { value: "used" as St, label: "✓ used", n: n("used") },
  { value: "all" as St, label: "すべて" },
]);
const TONE: Record<BoxStatus, Tone> = { wait: "wait", ok: "ok", no: "drop", used: "used" };
function clear() { status.value = "all"; search.value = ""; }
const sel = useSelection("box", items, (b) => b.id, clear);
</script>

<template>
  <div class="flex min-h-0 flex-1">
    <ListPane
      v-model:search="search"
      :loading="R.loading.value"
      :error="R.error.value"
      :count="R.data.value ? items.length : null"
      :empty-text="`いまの絞り込み (${status}${q ? `・「${search}」` : ''}) に合う投稿はありません。並びは新しい順です`"
      placeholder="探す (ベース・狙い・メモ・名前・id)"
      :can-clear="status !== 'all' || !!search"
      @retry="R.load(true)"
      @clear="clear"
    >
      <template #filters>
        <FilterRow v-model="status" label="状態" :options="statusOpts" />
      </template>
      <template #newbar>
        <div v-if="lotteryHold" class="border-b border-warn/40 bg-warn/10 px-3 py-[5px] text-xs text-warn">
          抽選の前後 (15:30〜16:10) なので書く手を止めています
        </div>
      </template>
      <div
        v-for="b in items"
        :key="b.id"
        class="grid cursor-pointer grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 border-b border-line px-3 py-2 transition-colors"
        :class="b.id === sel.selectedId.value ? 'bg-raised shadow-[inset_2px_0_0_var(--ui-accent)]' : 'hover:bg-panel'"
        role="button"
        :aria-current="b.id === sel.selectedId.value"
        @click="sel.select(b.id)"
      >
        <span class="truncate" :class="b.status === 'wait' ? 'font-semibold' : b.status === 'no' ? 'text-ink-2' : ''">{{ b.item.baseJa }} · {{ b.item.aims }}</span>
        <span class="justify-self-end">
          <Tag v-if="pendingLabel(`box:${b.id}`)" tone="pend" text="置く待ち" />
          <Tag v-else :tone="TONE[b.status]" :text="b.status" />
        </span>
        <span class="truncate text-xs text-ink-2">{{ b.status === "no" ? `訳: ${b.why}` : b.note || "(メモなし)" }}</span>
        <span class="whitespace-nowrap text-right text-xs text-ink-2">{{ b.nick }} · {{ fmtTime(b.created) }}</span>
      </div>
    </ListPane>
    <BoxDetail v-if="sel.selected.value" :item="sel.selected.value" :index="sel.index.value" :total="items.length" :filter-label="status" @prev="sel.prev" @next="sel.next" />
    <div v-else class="grid flex-1 place-items-center text-[13px] text-ink-2">左の一覧から 1 件を選んでください</div>
  </div>
</template>
