<script setup lang="ts">
/** 要望の 1 件: 全文 (文字だけで出す Y-112 ⑥)・画面の状態・画像・返事の窓・済みにする (e)・保留 (h) */
import { computed, ref } from "vue";
import { Clock, CheckCheck, ImageIcon } from "lucide-vue-next";
import Pager from "../components/Pager.vue";
import Tag from "../components/Tag.vue";
import ReplyBox from "../components/ReplyBox.vue";
import { assetUrl } from "../api/client";
import type { Feedback } from "../api/types";
import { canWrite, fmtTime, loadState, res } from "../stores/app";
import { enqueue, pendingLabel } from "../stores/queue";
import { useViewKeys } from "../stores/keys";

const props = defineProps<{ item: Feedback; index: number; total: number; filterLabel: string }>();
const emit = defineEmits<{ prev: []; next: [] }>();
const box = ref<InstanceType<typeof ReplyBox> | null>(null);

const f = computed(() => props.item);
const KIND_JA: Record<string, string> = { bug: "バグ", request: "要望" };
const reload = () => { void res.feedback.load(); void loadState(); };
const busy = computed(() => !!pendingLabel(`fb:${f.value.id}`));

function hold() {
  if (!canWrite.value || busy.value) return;
  const on = !f.value.hold;
  void enqueue(`${on ? "保留にする" : "保留を外す"}: ${f.value.title}`, `fb:${f.value.id}`, { path: "/api/hold", body: { id: f.value.id, on } }, reload);
}
function done() {
  if (!canWrite.value || busy.value || f.value.reply) return;
  const on = !f.value.done;
  void enqueue(`${on ? "済みにする (返事なし)" : "済みを外す"}: ${f.value.title}`, `fb:${f.value.id}`, { path: `/api/feedback/${f.value.id}/done`, body: { on } }, reload);
}

useViewKeys(
  { j: () => emit("next"), k: () => emit("prev"), e: done, h: hold, r: () => box.value?.focus(), submit: () => box.value?.submit() },
  [["j", "/ k 次 / 前"], ["e", "済み (返事なし)"], ["h", "保留"], ["r", "返事の欄へ"], ["Ctrl+Enter", "置く"], ["Esc", "やめる"]],
);
</script>

<template>
  <div class="min-w-0 flex-1 overflow-auto px-6 py-[18px]">
    <Transition name="slide" mode="out-in">
      <div :key="f.id" class="max-w-[720px]">
        <Pager :index="index" :total="total" :label="filterLabel" @prev="emit('prev')" @next="emit('next')" />
        <h2 class="mb-1 text-base font-semibold">{{ f.title }}</h2>
        <div class="flex flex-wrap items-center gap-2 text-xs text-ink-2">
          <Tag :tone="f.kind === 'bug' ? 'bug' : 'info'" :text="KIND_JA[f.kind] ?? f.kind" />
          <Tag v-if="f.hold" tone="hold" text="保留" />
          <span class="font-mono">{{ f.id }}</span> · {{ fmtTime(f.at) }} · {{ f.version }} · {{ f.lang }}<template v-if="f.base"> · {{ f.base }}</template>
        </div>
        <div class="panel-box my-3.5 whitespace-pre-wrap break-words px-3.5 py-3 text-[15px] leading-[1.6]">{{ f.text }}</div>
        <dl class="mb-3.5 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-xs">
          <dt class="text-ink-2">画面の状態</dt><dd>{{ f.summary || "—" }}</dd>
          <dt class="text-ink-2">画像</dt><dd>{{ f.images.length ? `${f.images.length} 枚` : "無し" }}</dd>
        </dl>
        <div v-if="f.images.length" class="mb-4 flex flex-wrap gap-2">
          <a
            v-for="(img, i) in f.images"
            :key="img"
            :href="assetUrl(`/api/feedback/image/${img}`)"
            target="_blank"
            rel="noopener"
            class="group relative block h-16 w-24 overflow-hidden rounded-ui border border-edge"
            :title="`画像 ${i + 1}`"
          >
            <img :src="assetUrl(`/api/feedback/image/${img}`)" :alt="`画像 ${i + 1}`" class="size-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
            <ImageIcon :size="12" class="absolute bottom-1 right-1 text-ink-2" />
          </a>
        </div>

        <ReplyBox ref="box" kind="feedback" :id="f.id" :reply="f.reply" :version="f.version" :disabled="busy" @placed="reload" />

        <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <button v-if="!f.reply" class="btn" :disabled="!canWrite || busy" @click="done"><CheckCheck :size="14" />{{ f.done ? "済みを外す" : "済みにする (返事なし)" }} <span class="kbd">e</span></button>
          <button class="btn" :disabled="!canWrite || busy" @click="hold"><Clock :size="14" />{{ f.hold ? "保留を外す" : "保留" }} <span class="kbd">h</span></button>
          <span class="text-xs text-ink-2">保留は手元だけ。追記が来た時か 3 日で外れます</span>
        </div>
      </div>
    </Transition>
  </div>
</template>
