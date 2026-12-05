<script setup lang="ts">
/** 人の記事 (4 の 3・P-34・P-35b): 見る待ち / 出した / 隠した / 消した。詳細は PostDetail */
import { computed, onMounted, ref } from "vue";
import ListPane from "../components/ListPane.vue";
import FilterRow from "../components/FilterRow.vue";
import Tag from "../components/Tag.vue";
import type { Tone } from "../components/tone";
import PostDetail from "./PostDetail.vue";
import { POST_JA } from "./labels";
import { fmtTime, res } from "../stores/app";
import { pendingLabel } from "../stores/queue";
import { useSelection } from "../stores/selection";
import type { PostStatus } from "../api/types";

type St = PostStatus | "all";
const R = res.posts;
const status = ref<St>("pending");
const search = ref("");
onMounted(() => { if (!R.data.value) void R.load(); });


const TONE: Record<PostStatus, Tone> = { pending: "wait", published: "ok", hidden: "hold", deleted: "drop" };
const q = computed(() => search.value.trim().toLowerCase());
const all = computed(() => R.data.value ?? []);
const items = computed(() => all.value.filter((p) =>
  (status.value === "all" || p.status === status.value) && (!q.value || `${p.id} ${p.title} ${p.nick}`.toLowerCase().includes(q.value))));
const n = (s: St) => all.value.filter((p) => s === "all" || p.status === s).length;
const opts = computed(() => [
  ...(["pending", "published", "hidden", "deleted"] as PostStatus[]).map((s) => ({ value: s as St, label: `${s === "pending" ? "! " : ""}${POST_JA[s]}`, n: n(s) })),
  { value: "all" as St, label: "すべて" },
]);
function clear() { status.value = "all"; search.value = ""; }
const sel = useSelection("posts", items, (p) => p.id, clear);
</script>

<template>
  <div class="flex min-h-0 flex-1">
    <ListPane
      v-model:search="search"
      :loading="R.loading.value"
      :error="R.error.value"
      :count="R.data.value ? items.length : null"
      :empty-text="`いまの絞り込み (${status === 'all' ? 'すべて' : POST_JA[status]}) に合う記事はありません`"
      placeholder="探す (題・名前・id)"
      :can-clear="status !== 'all' || !!search"
      @retry="R.load(true)"
      @clear="clear"
    >
      <template #filters><FilterRow v-model="status" label="状態" :options="opts" /></template>
      <div
        v-for="p in items"
        :key="p.id"
        class="grid cursor-pointer grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 border-b border-line px-3 py-2 transition-colors"
        :class="p.id === sel.selectedId.value ? 'bg-raised shadow-[inset_2px_0_0_var(--ui-accent)]' : 'hover:bg-panel'"
        role="button"
        @click="sel.select(p.id)"
      >
        <span class="truncate" :class="p.status === 'pending' ? 'font-semibold' : 'text-ink-2'">{{ p.title }}</span>
        <span class="flex gap-1 justify-self-end">
          <Tag v-if="pendingLabel(`post:${p.id}`)" tone="pend" text="置く待ち" />
          <template v-else>
            <Tag v-if="p.re_pending" tone="info" text="直しあり" />
            <Tag :tone="TONE[p.status]" :text="POST_JA[p.status]" />
          </template>
        </span>
        <span class="truncate text-xs text-ink-2">{{ p.nick }} · {{ p.lang }} · 画像 {{ p.images }}</span>
        <span class="whitespace-nowrap text-right text-xs text-ink-2">{{ p.published_at ? `出した ${fmtTime(p.published_at)}` : p.id }}</span>
      </div>
    </ListPane>
    <PostDetail v-if="sel.selected.value" :id="sel.selected.value.id" :index="sel.index.value" :total="items.length" :filter-label="status === 'all' ? 'すべて' : POST_JA[status]" @prev="sel.prev" @next="sel.next" />
    <div v-else class="grid flex-1 place-items-center text-[13px] text-ink-2">左の一覧から 1 件を選んでください</div>
  </div>
</template>
