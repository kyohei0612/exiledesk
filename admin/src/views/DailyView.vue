<script setup lang="ts">
/** デイリーの比べ (4 の「後で」の読むだけの画面): docs/org/daily/notes の控えの JSON の一覧と、1 つの前後の要約 */
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import ListPane from "../components/ListPane.vue";
import FilterRow from "../components/FilterRow.vue";
import Tag from "../components/Tag.vue";
import { api } from "../api/client";
import type { DailyCompare, DailyFile } from "../api/types";
import { fmtTime } from "../stores/app";
import { useSelection } from "../stores/selection";
import { useViewKeys } from "../stores/keys";

const files = shallowRef<DailyFile[] | null>(null);
const loading = ref(false);
const error = ref("");
const kind = ref("all");
const search = ref("");
async function load() {
  loading.value = true;
  try { files.value = await api.get<DailyFile[]>("/api/daily-compare"); error.value = ""; }
  catch (e) { error.value = (e as Error).message; }
  finally { loading.value = false; }
}
onMounted(load);

const KIND_JA: Record<string, string> = { redo: "やり直し", swap: "行の差し替え", recount: "検算", fixele: "直し" };
const items = computed(() => (files.value ?? []).filter((f) => (kind.value === "all" || f.kind === kind.value) && (!search.value || f.name.includes(search.value))));
const kindOpts = computed(() => [{ value: "all", label: "すべて" }, ...[...new Set((files.value ?? []).map((f) => f.kind))].map((k) => ({ value: k, label: KIND_JA[k] ?? k }))]);
const sel = useSelection("daily", items, (f) => f.name, () => { kind.value = "all"; search.value = ""; });

const cmp = shallowRef<DailyCompare | null>(null);
const cmpErr = ref("");
watch(sel.selectedId, async (name) => {
  cmp.value = null; cmpErr.value = "";
  if (!name) return;
  try { cmp.value = await api.get<DailyCompare>(`/api/daily-compare?name=${encodeURIComponent(name)}`); }
  catch (e) { cmpErr.value = (e as Error).message; }
}, { immediate: true });
const pretty = (v: unknown) => JSON.stringify(v, null, 2);
useViewKeys({ j: () => sel.next(), k: () => sel.prev() }, [["j", "/ k 次 / 前"]]);
</script>

<template>
  <div class="flex min-h-0 flex-1">
    <ListPane v-model:search="search" :loading="loading" :error="error" :count="files ? items.length : null" empty-text="控えの JSON はありません" placeholder="探す (ファイルの名前)" :can-clear="kind !== 'all' || !!search" @retry="load" @clear="kind = 'all'; search = ''">
      <template #filters><FilterRow v-model="kind" label="種類" :options="kindOpts" /></template>
      <div
        v-for="f in items"
        :key="f.name"
        class="grid cursor-pointer grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 border-b border-line px-3 py-2 transition-colors"
        :class="f.name === sel.selectedId.value ? 'bg-raised shadow-[inset_2px_0_0_var(--ui-accent)]' : 'hover:bg-panel'"
        role="button"
        @click="sel.select(f.name)"
      >
        <span class="truncate">{{ f.what || f.name }}</span>
        <Tag tone="info" :text="KIND_JA[f.kind] ?? f.kind" />
        <span class="truncate font-mono text-xs text-ink-2">{{ f.name }}</span>
        <span class="whitespace-nowrap text-right text-xs text-ink-2">{{ fmtTime(f.at) }}</span>
      </div>
    </ListPane>
    <div class="min-w-0 flex-1 overflow-auto px-6 py-[18px]">
      <div class="max-w-[720px]">
        <p class="mb-3 text-xs text-ink-2">読むだけ。台本を呼ぶボタンはデイリー部長と決めてから。</p>
        <div v-if="cmpErr" class="rounded-ui border border-err/50 bg-err/10 px-3 py-2 text-[13px] text-err">{{ cmpErr }}</div>
        <div v-else-if="!cmp && sel.selectedId.value" class="flex flex-col gap-2"><div class="skel h-5 w-1/2" /><div class="skel h-24 w-full" /></div>
        <template v-else-if="cmp">
          <h2 class="mb-1 text-base font-semibold">{{ cmp.what }}</h2>
          <div class="mb-3 font-mono text-xs text-ink-2">{{ cmp.name }}</div>
          <table class="mb-4 w-full border-collapse text-[13px]">
            <thead><tr class="text-left text-xs text-ink-2"><th class="border-b border-line py-1 font-normal">欄</th><th class="border-b border-line py-1 font-normal">前</th><th class="border-b border-line py-1 font-normal">後</th></tr></thead>
            <tbody>
              <tr v-for="s in cmp.summary" :key="s.key">
                <td class="border-b border-line py-1.5 text-ink-2">{{ s.key }}</td>
                <td class="border-b border-line py-1.5 font-mono" :class="s.before !== s.after ? 'text-err' : ''">{{ s.before }}</td>
                <td class="border-b border-line py-1.5 font-mono" :class="s.before !== s.after ? 'text-ok' : ''">{{ s.after }}</td>
              </tr>
            </tbody>
          </table>
          <details class="panel-box px-3 py-2 text-[13px]">
            <summary class="cursor-pointer text-ink-2">前と後の中身 (JSON)</summary>
            <pre class="mt-2 max-h-[50vh] overflow-auto whitespace-pre-wrap break-words font-mono text-xs"><span class="text-err">{{ pretty(cmp.before) }}</span>

<span class="text-ok">{{ pretty(cmp.after) }}</span></pre>
          </details>
        </template>
      </div>
    </div>
  </div>
</template>
