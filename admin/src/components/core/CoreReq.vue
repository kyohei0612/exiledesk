<script setup lang="ts">
/** 真ん中の要望 1 件: 全文 (文字だけで出す Y-112 ⑥)・画面の状態・画像・返事 (日英・型文・版・強制ポップ)・済み (e)・保留 (h) */
import { computed, ref } from "vue";
import { CheckCheck, Clock } from "lucide-vue-next";
import Tag from "../Tag.vue";
import ReplyBox from "../ReplyBox.vue";
import { assetUrl } from "../../api/client";
import type { Feedback } from "../../api/types";
import { canWrite, fmtTime, loadState, res } from "../../stores/app";
import { act8, reqDone } from "../../stores/console";
import { pendingLabel } from "../../stores/queue";
import { useViewKeys } from "../../stores/keys";

const props = defineProps<{ item: Feedback }>();
const box = ref<InstanceType<typeof ReplyBox> | null>(null);
const f = computed(() => props.item);
const KIND_JA: Record<string, string> = { bug: "バグ", request: "要望" };
const reload = () => Promise.all([res.feedback.load(), loadState(), res.log.load()]);
const busy = computed(() => !!pendingLabel(`fb:${f.value.id}`));
const short = computed(() => (f.value.title.length > 18 ? `${f.value.title.slice(0, 18)}…` : f.value.title));

function hold() {
  if (!canWrite.value || busy.value) return;
  const on = !f.value.hold;
  void act8(`${on ? "保留にした" : "保留を外した"}: ${short.value}`, { k: "req", id: f.value.id }, { path: "/api/hold", body: { id: f.value.id, on } }, reload);
}
const isDone = computed(() => reqDone(f.value));
/** 済みにする・外す (返事済みの物も。外すと「返事済み・まだ」へ、Y-120) */
function done() {
  if (!canWrite.value || busy.value) return;
  const on = !isDone.value;
  void act8(`${on ? (f.value.reply ? "済みにした" : "済みにした (返事なし)") : "済みを外した"}: ${short.value}`, { k: "req", id: f.value.id }, { path: `/api/feedback/${f.value.id}/done`, body: { on } }, reload);
}

useViewKeys(
  { e: done, h: hold, r: () => box.value?.focus(), submit: () => box.value?.submit() },
  [["r", "返事"], ["Ctrl+Enter", "置く"], ["e", "済み"], ["h", "保留"]],
);
</script>

<template>
  <h2 style="--i: 1">{{ f.title }}</h2>
  <div class="sub" style="--i: 2">
    <Tag :tone="f.kind === 'bug' ? 'bug' : 'info'" :text="KIND_JA[f.kind] ?? f.kind" />
    <Tag v-if="f.hold" tone="hold" text="保留" />
    <Tag v-if="isDone" tone="drop" text="済み" />
    <Tag v-else-if="f.reply" tone="hold" text="返事済み・まだ" />
    <Tag v-if="busy" tone="pend" text="置く待ち" />
    <span class="id">{{ f.id }}</span><span>· {{ fmtTime(f.at) }}</span><span>· {{ f.version }}</span><span>· {{ f.lang }}</span>
    <span v-if="f.base">· {{ f.base }}</span>
  </div>
  <div class="txt" style="--i: 3">{{ f.text }}</div>
  <div class="flex flex-wrap items-start gap-x-6 gap-y-2" style="--i: 4">
    <dl class="kv min-w-[260px] flex-1">
      <b>画面の状態</b><dd>{{ f.summary || "—" }}</dd>
      <b>画像</b><dd>{{ f.images.length ? `${f.images.length} 枚 (押すと別の窓で大きく)` : "なし" }}</dd>
    </dl>
    <div v-if="f.images.length" class="mb-3 flex gap-2">
      <a v-for="(img, i) in f.images" :key="img" :href="assetUrl(`/api/feedback/image/${img}`)" target="_blank" rel="noopener noreferrer"
        class="group relative block h-[60px] w-[100px] overflow-hidden border border-edge" :title="`画像 ${i + 1}`">
        <img :src="assetUrl(`/api/feedback/image/${img}`)" :alt="`画像 ${i + 1}`" class="size-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
      </a>
    </div>
  </div>
  <ReplyBox ref="box" kind="feedback" :id="f.id" :reply="f.reply" :version="f.version" :disabled="busy" style="--i: 5" @placed="reload">
    <template #acts>
      <button class="btn" :disabled="!canWrite || busy" @click="done"><CheckCheck :size="14" />{{ isDone ? "済みを外す" : f.reply ? "済みにする" : "済みにする (返事なし)" }}</button>
      <button class="btn" :disabled="!canWrite || busy" :title="'保留は手元だけ。追記が来た時か 3 日で外れます'" @click="hold"><Clock :size="14" />{{ f.hold ? "保留を外す" : "保留" }}</button>
    </template>
  </ReplyBox>
</template>
