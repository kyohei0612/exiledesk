<script setup lang="ts">
/** 記録 (4 の 0・Y-112 ②③): 日付で区切り、1 段目 = 何を、2 段目 = 前 → 後。詳細で全部を見て「戻す」(確かめの窓) */
import { computed, onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { Bot, RotateCcw, User } from "lucide-vue-next";
import ListPane from "../components/ListPane.vue";
import FilterRow from "../components/FilterRow.vue";
import Tag from "../components/Tag.vue";
import Pager from "../components/Pager.vue";
import { api } from "../api/client";
import type { LogEntry } from "../api/types";
import { canWrite, fmtDay, fmtTime, loadState, res } from "../stores/app";
import { ask, lines } from "../stores/confirm";
import { useSelection } from "../stores/selection";
import { useViewKeys } from "../stores/keys";

const R = res.log;
const kind = ref("all");
const search = ref("");
onMounted(() => { void R.load(); });

const KIND_JA: Record<string, string> = { reply: "返事", box: "クラフト箱", post: "記事" };
const all = computed(() => R.data.value ?? []);
const q = computed(() => search.value.trim().toLowerCase());
const items = computed(() => all.value.filter((l) => (kind.value === "all" || l.kind === kind.value) && (!q.value || `${l.what} ${l.target}`.toLowerCase().includes(q.value))));
const kindOpts = computed(() => [{ value: "all", label: "すべて" }, ...[...new Set(all.value.map((l) => l.kind))].map((k) => ({ value: k, label: KIND_JA[k] ?? k, n: all.value.filter((l) => l.kind === k).length }))]);
const groups = computed(() => {
  const m = new Map<string, LogEntry[]>();
  for (const l of items.value) { const d = fmtDay(l.at); if (!m.has(d)) m.set(d, []); m.get(d)!.push(l); }
  return [...m.entries()];
});
const short = (v: unknown) => (v === null || v === undefined ? "(無し)" : typeof v === "string" ? v : JSON.stringify(v)).slice(0, 80);
const full = (v: unknown) => (v === null || v === undefined ? "(無し)" : typeof v === "string" ? v : JSON.stringify(v, null, 2));
function clear() { kind.value = "all"; search.value = ""; }
const sel = useSelection("log", items, (l) => l.id, clear);

async function undo() {
  const l = sel.selected.value;
  if (!l || !canWrite.value) return;
  const r = await ask({
    title: "この記録を戻しますか (前の値を書き戻す)",
    where: [l.target, `記録 ${l.id} · ${l.what}`],
    diff: [...lines("-", "今: ", l.after), ...lines("+", "戻す: ", l.before)],
    okLabel: "戻す",
    note: "戻したことも記録に 1 行残ります。記事の「出す」を戻すのは「隠す」になります。",
  });
  if (!r.ok) return;
  try { await api.post(`/api/log/${l.id}/undo`); toast.success("戻しました"); void R.load(); void loadState(); }
  catch (e) { toast.error((e as Error).message); }
}
useViewKeys({ j: () => sel.next(), k: () => sel.prev() }, [["j", "/ k 次 / 前"], ["Esc", "やめる"]]);
</script>

<template>
  <div class="flex min-h-0 flex-1">
    <ListPane
      v-model:search="search"
      :loading="R.loading.value"
      :error="R.error.value"
      :count="R.data.value ? items.length : null"
      empty-text="記録はまだありません (30 日を過ぎた行は消えます)"
      placeholder="探す (何を・どこへ)"
      :can-clear="kind !== 'all' || !!search"
      @retry="R.load(true)"
      @clear="clear"
    >
      <template #filters><FilterRow v-model="kind" label="種類" :options="kindOpts" /></template>
      <template v-for="[day, rows] in groups" :key="day">
        <div class="sticky top-0 z-[1] border-b border-line bg-bg px-3 py-1 text-xs text-ink-2">{{ day }}</div>
        <div
          v-for="l in rows"
          :key="l.id"
          class="grid cursor-pointer grid-cols-[16px_1fr_auto] gap-x-2 gap-y-0.5 border-b border-line px-3 py-2 transition-colors"
          :class="l.id === sel.selectedId.value ? 'bg-raised shadow-[inset_2px_0_0_var(--ui-accent)]' : 'hover:bg-panel'"
          role="button"
          @click="sel.select(l.id)"
        >
          <component :is="l.by === 'script' ? Bot : User" :size="14" class="mt-1 text-ink-2" :aria-label="l.by === 'script' ? 'AI の台本' : '画面のオーナー'" />
          <span class="truncate">{{ l.what }}</span>
          <span class="justify-self-end">
            <Tag v-if="l.state === 'fail'" tone="err" text="失敗" />
            <Tag v-else-if="l.state === 'start'" tone="wait" text="途中" />
            <span v-else class="text-xs text-ink-2">{{ fmtTime(l.at) }}</span>
          </span>
          <span class="col-start-2 col-end-4 truncate font-mono text-xs text-ink-2"><span class="text-err">{{ short(l.before) }}</span> → <span class="text-ok">{{ short(l.after) }}</span></span>
        </div>
      </template>
    </ListPane>
    <div v-if="sel.selected.value" class="min-w-0 flex-1 overflow-auto px-6 py-[18px]">
      <div class="max-w-[720px]">
        <Pager :index="sel.index.value" :total="items.length" label="記録" @prev="sel.prev" @next="sel.next" />
        <h2 class="mb-1 text-base font-semibold">{{ sel.selected.value.what }}</h2>
        <div class="mb-3 flex flex-wrap items-center gap-2 text-xs text-ink-2">
          <Tag :tone="sel.selected.value.state === 'ok' ? 'ok' : sel.selected.value.state === 'fail' ? 'err' : 'wait'" :text="sel.selected.value.state === 'ok' ? '済み' : sel.selected.value.state === 'fail' ? '失敗' : '途中'" />
          {{ sel.selected.value.by === "script" ? "AI の台本" : "画面のオーナー" }} · {{ fmtTime(sel.selected.value.at) }} · <span class="font-mono">{{ sel.selected.value.id }}</span>
        </div>
        <dl class="panel-box mb-3 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 px-3.5 py-3 text-[13px]">
          <dt class="text-ink-2">どこへ</dt><dd class="font-mono">{{ sel.selected.value.target }}</dd>
          <dt class="text-ink-2">種類</dt><dd>{{ KIND_JA[sel.selected.value.kind] ?? sel.selected.value.kind }}</dd>
          <template v-if="sel.selected.value.bookmark"><dt class="text-ink-2">Time Travel</dt><dd class="font-mono">{{ sel.selected.value.bookmark }}</dd></template>
          <template v-if="sel.selected.value.note"><dt class="text-ink-2">結果の訳</dt><dd :class="sel.selected.value.state === 'fail' ? 'text-err' : ''">{{ sel.selected.value.note }}</dd></template>
        </dl>
        <div class="mb-1 text-xs text-ink-2">前 → 後</div>
        <pre class="mb-4 whitespace-pre-wrap break-words rounded-ui border border-edge bg-bg px-3 py-2 font-mono text-[13px]"><span class="text-err">- {{ full(sel.selected.value.before) }}</span>
<span class="text-ok">+ {{ full(sel.selected.value.after) }}</span></pre>
        <button class="btn btn-main" :disabled="!canWrite || sel.selected.value.state !== 'ok'" @click="undo"><RotateCcw :size="14" />戻す…</button>
        <span v-if="sel.selected.value.state !== 'ok'" class="ml-2 text-xs text-ink-2">済んでいない行は戻せません (失敗の続きは元の画面の「続きから」で)</span>
      </div>
    </div>
    <div v-else class="grid flex-1 place-items-center text-[13px] text-ink-2">左の一覧から 1 行を選んでください</div>
  </div>
</template>
