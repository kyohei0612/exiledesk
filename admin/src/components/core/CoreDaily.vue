<script setup lang="ts">
/** 真ん中のデイリーの比べ (読むだけ): docs/org/daily/notes の控えの JSON の一覧と、1 つの前後の要約。台本を呼ぶボタンはデイリー部長と決めてから */
import { computed, shallowRef, ref, watch } from "vue";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { DailyCompare } from "../../api/types";
import { fmtTime, res } from "../../stores/app";
import { con } from "../../stores/console";
import { useViewKeys } from "../../stores/keys";

const KIND_JA: Record<string, string> = { redo: "やり直し", swap: "行の差し替え", recount: "検算", fixele: "直し" };
const files = computed(() => res.daily.data.value ?? []);
watch(files, (list) => { if (!list.some((f) => f.name === con.dailyName)) con.dailyName = list[0]?.name ?? null; }, { immediate: true });
const idx = computed(() => files.value.findIndex((f) => f.name === con.dailyName));
const move = (d: number) => { const f = files.value[idx.value + d]; if (f) con.dailyName = f.name; };

const cmp = shallowRef<DailyCompare | null>(null);
const err = ref("");
watch(() => con.dailyName, async (name) => {
  cmp.value = null; err.value = "";
  if (!name) return;
  try { cmp.value = await api.get<DailyCompare>(`/api/daily-compare?name=${encodeURIComponent(name)}`); }
  catch (e) { err.value = (e as Error).message; }
}, { immediate: true });
const pretty = (v: unknown) => JSON.stringify(v, null, 2);
useViewKeys({ j: () => move(1), k: () => move(-1) }, [["j", "/ k 控え"]]);
</script>

<template>
  <p class="mb-3 text-xs text-ink-2" style="--i: 1">読むだけ。直す台本を呼ぶボタンはデイリー部長と決めてから。</p>
  <div class="grid min-h-0 flex-1 grid-cols-[minmax(0,4fr)_minmax(0,6fr)] gap-4" style="--i: 2">
    <div class="min-h-0 overflow-auto border-t border-line">
      <div v-for="f in files" :key="f.name" class="gl !grid-cols-[minmax(0,1fr)_auto]" :class="{ cur: f.name === con.dailyName }" @click="con.dailyName = f.name">
        <span class="t" :title="f.name">{{ f.what || f.name }}</span>
        <Tag tone="info" :text="KIND_JA[f.kind] ?? f.kind" />
        <span class="m truncate">{{ f.name }}</span>
        <span class="m text-right">{{ fmtTime(f.at) }}</span>
      </div>
      <p v-if="res.daily.data.value && !files.length" class="p-3 text-[13px] text-ink-2">控えの JSON はありません</p>
    </div>
    <div class="min-h-0 overflow-auto">
      <div v-if="err" class="band err">{{ err }}</div>
      <div v-else-if="!cmp && con.dailyName" class="flex flex-col gap-2"><div class="skel h-6 w-1/2" /><div class="skel h-24 w-full" /></div>
      <template v-else-if="cmp">
        <h2>{{ cmp.what }}</h2>
        <div class="sub"><span class="id">{{ cmp.name }}</span></div>
        <table class="mb-4 w-full border-collapse text-[13px]">
          <thead><tr class="text-left"><th class="lab border-b border-line py-1 font-normal">欄</th><th class="lab border-b border-line py-1 font-normal">BEFORE</th><th class="lab border-b border-line py-1 font-normal">AFTER</th></tr></thead>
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
          <pre class="mt-2 max-h-[46vh] overflow-auto whitespace-pre-wrap break-words font-mono text-xs"><span class="text-err">{{ pretty(cmp.before) }}</span>

<span class="text-ok">{{ pretty(cmp.after) }}</span></pre>
        </details>
      </template>
    </div>
  </div>
</template>
