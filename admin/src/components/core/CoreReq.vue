<script setup lang="ts">
/** 真ん中の要望 1 件: 全文 (文字だけで出す Y-112 ⑥)・画面の状態・画像・返事 (日英・型文・版・強制ポップ)・済み (e)・保留 (h) */
import { computed, ref } from "vue";
import { CheckCheck, Clock, ExternalLink } from "lucide-vue-next";
import Tag from "../Tag.vue";
import ReplyBox from "../ReplyBox.vue";
import { assetUrl } from "../../api/client";
import type { Feedback } from "../../api/types";
import { canLocal, fmtTime, loadState, res } from "../../stores/app";
import { act8, reqDone } from "../../stores/console";
import { pendingLabel } from "../../stores/queue";
import { useViewKeys } from "../../stores/keys";

const props = defineProps<{ item: Feedback }>();
const box = ref<InstanceType<typeof ReplyBox> | null>(null);
const f = computed(() => props.item);
const KIND_JA: Record<string, string> = { bug: "バグ", request: "要望", discord: "Discord" };
/** Discord に直に書かれた物 (Y-46b): 返事は Discord で直に置く (Bot は書かない Y-46)。済み・保留はサイトの要望と同じ */
const dc = computed(() => f.value.source === "discord");
const reload = () => Promise.all([res.feedback.load(), loadState(), res.log.load()]);
const busy = computed(() => !!pendingLabel(`fb:${f.value.id}`));
/** 会話の形で出すか (返信が 1 つ以上ある時、Y-120b) */
const talk = computed(() => (f.value.thread?.length ?? 0) > 1);
// その時の画面を開く (Y-120c): 本番はトップ、開発版は 1440 の web.html。後ろ (?… か #…) は read.mjs の openOf
const PROD = "https://exiledesk.com/";
const DEV = "http://localhost:1440/web.html";
const short = computed(() => (f.value.title.length > 18 ? `${f.value.title.slice(0, 18)}…` : f.value.title));

function hold() {
  if (!canLocal.value || busy.value) return; // 手元だけなので出しの最中も押せる (Y-120)
  const on = !f.value.hold;
  void act8(`${on ? "保留にした" : "保留を外した"}: ${short.value}`, { k: "req", id: f.value.id }, { path: "/api/hold", body: { id: f.value.id, on } }, reload);
}
const isDone = computed(() => reqDone(f.value));
/** 済みにする・外す (返事済みの物も。外すと「返事済み・まだ」へ、Y-120) */
function done() {
  if (!canLocal.value || busy.value) return; // 手元だけなので出しの最中も押せる (Y-120)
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
    <Tag :tone="f.kind === 'bug' ? 'bug' : dc ? 'wait' : 'info'" :text="KIND_JA[f.kind] ?? f.kind" />
    <Tag v-if="f.hold" tone="hold" text="保留" />
    <Tag v-if="isDone" tone="drop" text="済み" />
    <Tag v-else-if="f.reply" tone="hold" text="返事済み・まだ" />
    <Tag v-if="busy" tone="pend" text="置く待ち" />
    <span class="id">{{ f.id }}</span><span>· {{ fmtTime(f.at) }}</span>
    <template v-if="dc"><span>· #{{ f.channel }}</span><span>· {{ f.author }}</span></template>
    <template v-else><span>· {{ f.version }}</span><span>· {{ f.lang }}</span></template>
    <span v-if="f.base">· {{ f.base }}</span>
  </div>
  <div v-if="!talk" class="txt" style="--i: 3">{{ f.text }}</div>
  <!-- 会話 (Y-120b): 最初の要望 → こちらの返事 → その人の返信 → … の順。最後の発言への返事は下の返事の欄 -->
  <ol v-else class="talk" style="--i: 3" data-req-thread>
    <template v-for="(m, i) in f.thread" :key="m.id">
      <li class="msg" :class="m.staff ? 'us' : 'them'" :data-req-msg="m.id">
        <div class="who"><b>{{ dc ? (m.staff ? `こちら (Discord) ${m.who}` : m.who) : i === 0 ? "要望" : "その人の返信" }}</b><span class="id">{{ m.id }}</span><span>· {{ fmtTime(m.at) }}</span><span v-if="m.version">· {{ m.version }}</span>
          <a v-if="m.screens?.length && i < f.thread!.length - 1" class="dev" :href="PROD + m.screens[0].tail" target="_blank" rel="noopener noreferrer" :title="`この時の画面を本番で開く: ${m.screens[0].label}`">· この時の画面</a></div>
        <div class="body">{{ m.text }}</div>
        <div v-if="m.images.length" class="mt-2 flex gap-2">
          <a v-for="(img, k) in m.images" :key="img" :href="assetUrl(`/api/feedback/image/${img}`)" target="_blank" rel="noopener noreferrer" class="block h-[48px] w-[80px] overflow-hidden border border-edge" :title="`画像 ${k + 1}`">
            <img :src="assetUrl(`/api/feedback/image/${img}`)" :alt="`画像 ${k + 1}`" class="size-full object-cover" loading="lazy" />
          </a>
        </div>
      </li>
      <li v-if="m.reply && i < f.thread!.length - 1" class="msg us">
        <div class="who"><b>こちらの返事</b><span>· {{ fmtTime(m.reply.at) }}</span><span v-if="m.reply.version">· {{ m.reply.version }}</span></div>
        <div class="body">{{ m.reply.text }}</div>
        <div v-if="m.reply.en" class="body en">{{ m.reply.en }}</div>
      </li>
    </template>
  </ol>
  <div class="flex flex-wrap items-start gap-x-6 gap-y-2" style="--i: 4">
    <dl class="kv min-w-[260px] flex-1">
      <b>{{ dc ? "どこ" : talk ? "最後の画面" : "画面の状態" }}</b><dd>{{ f.summary || "—" }}</dd>
      <template v-if="f.screens?.length">
        <b>その時の画面</b>
        <dd class="screens" data-req-screens>
          <span v-for="sc in f.screens" :key="sc.what" class="scr">
            <a class="btn sm btn-main" :href="PROD + sc.tail" target="_blank" rel="noopener noreferrer" :title="`本番で開く: ${sc.label}`"><ExternalLink :size="12" />{{ sc.label }} を開く</a>
            <a class="dev" :href="DEV + sc.tail" target="_blank" rel="noopener noreferrer" title="開発版 (1440) で開く">開発版</a>
          </span>
        </dd>
      </template>
      <template v-if="!talk"><b>画像</b><dd>{{ f.images.length ? `${f.images.length} 枚 (押すと別の窓で大きく)` : "なし" }}</dd></template>
    </dl>
    <div v-if="f.images.length && !talk" class="mb-3 flex gap-2">
      <a v-for="(img, i) in f.images" :key="img" :href="assetUrl(`/api/feedback/image/${img}`)" target="_blank" rel="noopener noreferrer"
        class="group relative block h-[60px] w-[100px] overflow-hidden border border-edge" :title="`画像 ${i + 1}`">
        <img :src="assetUrl(`/api/feedback/image/${img}`)" :alt="`画像 ${i + 1}`" class="size-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
      </a>
    </div>
  </div>
  <div v-if="dc" class="dcacts" style="--i: 5" data-req-discord>
    <span class="hint">返事は Discord で直に置きます (Bot は書かない)。置いたら「済みにする」</span>
    <a v-if="f.link" class="btn btn-main" :href="f.link" target="_blank" rel="noopener noreferrer"><ExternalLink :size="14" />Discord で開く</a>
    <button class="btn" :disabled="!canLocal || busy" @click="done"><CheckCheck :size="14" />{{ isDone ? "済みを外す" : "済みにする" }}</button>
    <button class="btn" :disabled="!canLocal || busy" :title="'保留は手元だけ。続きが来た時か 3 日で外れます'" @click="hold"><Clock :size="14" />{{ f.hold ? "保留を外す" : "保留" }}</button>
  </div>
  <ReplyBox v-else ref="box" kind="feedback" :id="f.id" :reply="f.reply" :version="f.version" :disabled="busy" style="--i: 5" @placed="reload">
    <template #acts>
      <button class="btn" :disabled="!canLocal || busy" @click="done"><CheckCheck :size="14" />{{ isDone ? "済みを外す" : f.reply ? "済みにする" : "済みにする (返事なし)" }}</button>
      <button class="btn" :disabled="!canLocal || busy" :title="'保留は手元だけ。追記が来た時か 3 日で外れます'" @click="hold"><Clock :size="14" />{{ f.hold ? "保留を外す" : "保留" }}</button>
    </template>
  </ReplyBox>
</template>

<style scoped>
/* 会話 (Y-120b): その人の発言は左の線、こちらの返事は右寄せで色を替える */
.screens { display: flex; flex-wrap: wrap; gap: 6px 12px; }
.scr { display: inline-flex; align-items: center; gap: 6px; }
.dcacts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
.dcacts .hint { flex-basis: 100%; font-size: 12px; color: var(--ui-ink-2); }
.dev { font-size: 11px; color: var(--ui-ink-2); text-decoration: underline; text-underline-offset: 2px; }
.dev:hover { color: var(--ui-accent); }
.talk { list-style: none; margin: 0 0 12px; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.msg { padding: 8px 14px; border: 1px solid var(--ui-line); background: rgba(4, 9, 12, .82); max-width: 92%; }
.msg.them { border-left: 2px solid var(--ui-accent-dim); align-self: flex-start; }
.msg.us { border-right: 2px solid var(--ui-info); align-self: flex-end; background: rgba(10, 30, 40, .7); }
.who { display: flex; gap: 6px; align-items: baseline; flex-wrap: wrap; font-size: 12px; color: var(--ui-ink-2); margin-bottom: 4px; }
.who b { color: var(--ui-ink); font-weight: 600; }
.who .id { font-family: var(--ui-mono); color: var(--ui-accent); }
.body { font-size: 15px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--ui-ink-hi); }
.body.en { margin-top: 4px; font-size: 13px; color: var(--ui-ink-2); }
</style>
