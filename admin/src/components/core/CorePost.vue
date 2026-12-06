<script setup lang="ts">
/**
 * 真ん中の人の記事 1 件: 本文は sandbox の iframe (書く口の無い別の窓、Y-112 ⑥)。出した後の直しは、出ている版と直しの版を並べ、
 * その間だけ真ん中を広げる (計器は細い柱に)。出す (e、確かめの窓) / 隠す (x、訳 + 8 秒の待ち) / 戻す (確かめの窓) / 消す (赤の窓 + 訳、P-35b)
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { Eye, EyeOff, Send, Trash2 } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { PostFull } from "../../api/types";
import { canWrite, fmtTime, loadState, res } from "../../stores/app";
import { ask } from "../../stores/confirm";
import { act8, con } from "../../stores/console";
import { pendingLabel } from "../../stores/queue";
import { useViewKeys } from "../../stores/keys";
import { say } from "../../stores/notice";
import { POST_JA } from "../../views/labels";

const props = defineProps<{ id: string }>();
const p = ref<PostFull | null>(null);
const err = ref("");
const view = ref<"html" | "md">("html");
const hideWhy = ref("");

async function load() {
  try { p.value = await api.get<PostFull>(`/api/posts/${props.id}`); err.value = ""; }
  catch (e) { err.value = (e as Error).message; }
}
watch(() => props.id, () => { p.value = null; view.value = "html"; hideWhy.value = ""; void load(); }, { immediate: true });

const two = computed(() => !!p.value?.pub_html && !!p.value.re_pending && p.value.status !== "deleted");
watch(two, (v) => { con.wide = v; }, { immediate: true });
onBeforeUnmount(() => { con.wide = false; });

const busy = computed(() => !!pendingLabel(`post:${props.id}`));
const writable = computed(() => canWrite.value && !busy.value && !!p.value);
const where = computed(() => `本番の D1 blog_posts の ${props.id} (台本 blog-post-review の review())`);
const reload = () => Promise.all([res.posts.load(), loadState(), res.log.load(), load()]);
const canPublish = computed(() => !!p.value && (p.value.status === "pending" || !!p.value.re_pending) && p.value.status !== "deleted");
const TONE = { pending: "wait", published: "ok", hidden: "hold", deleted: "drop" } as const;

async function act(a: "publish" | "unhide" | "delete", why?: string) {
  try {
    await api.post(`/api/posts/${props.id}`, { act: a, why });
    say(a === "delete" ? "記事を消しました (本文は手元に控えました)" : a === "publish" ? "記事を出しました" : "記事を戻しました (出した)", "ok", props.id);
    await reload();
  } catch (e) { say((e as Error).message, "err", props.id); }
}
async function publish() {
  if (!writable.value || !p.value || !canPublish.value) return;
  const r = await ask({
    title: p.value.re_pending ? "直しの版を出しますか" : "この記事を出しますか",
    where: [where.value, "本文・題を出した版に写し、誰でも読めるようにします"],
    diff: [{ sign: "-", text: `状態: ${POST_JA[p.value.status]}${p.value.re_pending ? " (出た版と違う直しあり)" : ""}` }, { sign: "+", text: "状態: 出した" }, { sign: "+", text: `題: ${p.value.title}` }],
    okLabel: "出す",
  });
  if (r.ok) await act("publish");
}
function hide() {
  if (!writable.value || !p.value || p.value.status === "hidden" || p.value.status === "deleted") return;
  const why = hideWhy.value.trim() || "決まりに合わないため";
  void act8(`記事を隠した (${why}): ${p.value.title}`, { k: "post", id: props.id }, { path: `/api/posts/${props.id}`, body: { act: "hide", why } }, reload);
}
async function unhide() {
  if (!writable.value || p.value?.status !== "hidden") return;
  const r = await ask({ title: "隠したのを戻しますか (出した に戻る)", where: [where.value], diff: [{ sign: "-", text: "状態: 隠した" }, { sign: "+", text: "状態: 出した" }], okLabel: "戻す" });
  if (r.ok) await act("unhide");
}
async function del() {
  if (!writable.value || !p.value || p.value.status === "deleted") return;
  const r = await ask({
    title: "この記事を消しますか",
    where: [where.value, "消す前に本文・出した版・画像を手元 (data-cache/admin/posts-backup) に控えます", "本人の画面には「運営が消しました」と出ます"],
    diff: [{ sign: "-", text: `状態: ${POST_JA[p.value.status]} · 題: ${p.value.title}` }, { sign: "+", text: "状態: 消した (本文・画像は消える)" }],
    okLabel: "消す",
    danger: true,
    reason: { label: "消す訳", placeholder: "例: 他人の文の写し" },
  });
  if (r.ok) await act("delete", r.reason);
}

useViewKeys({ e: () => void publish(), x: hide, submit: () => void publish() }, [["e", "出す"], ["x", "隠す"]]);
</script>

<template>
  <div v-if="err" class="band err mb-3">{{ err }}<button class="btn sm btn-danger ml-auto" @click="load">取り直し</button></div>
  <div v-if="!p" class="flex flex-col gap-3"><div class="skel h-6 w-2/3" /><div class="skel h-3 w-1/3" /><div class="skel h-[300px] w-full" /></div>
  <template v-else>
    <h2 style="--i: 1">{{ p.title }}</h2>
    <div class="sub" style="--i: 2">
      <Tag :tone="TONE[p.status]" :text="POST_JA[p.status]" />
      <Tag v-if="p.re_pending" tone="bug" text="出した後の直し" />
      <Tag v-if="busy" tone="pend" text="置く待ち" />
      <span class="id">{{ p.id }}</span><span>· {{ p.nick }}</span><span>· {{ p.lang }}</span><span>· 画像 {{ p.images }} 枚</span>
      <span v-if="p.published_at">· 出した {{ fmtTime(p.published_at) }}</span>
      <span v-if="p.why && p.why.length">· 訳: {{ Array.isArray(p.why) ? p.why.join(" / ") : p.why }}</span>
      <span class="ml-auto flex gap-1">
        <button class="chip" :class="{ on: view === 'html' }" @click="view = 'html'">見た目</button>
        <button class="chip" :class="{ on: view === 'md' }" @click="view = 'md'">書いた字 (md)</button>
      </span>
    </div>
    <div v-if="view === 'html'" class="mb-3 grid min-h-[260px] flex-1 gap-3" :class="two ? 'grid-cols-2' : 'grid-cols-1'" style="--i: 3">
      <div v-if="two" class="flex min-h-0 flex-col"><span class="lab mb-1">BEFORE 出ている版</span>
        <iframe sandbox="" :srcdoc="p.pub_html ?? ''" title="出ている版 (sandbox)" class="min-h-0 w-full flex-1 border border-edge bg-[#13100C]" /></div>
      <div class="flex min-h-0 flex-col"><span class="lab mb-1">{{ two ? "AFTER 直しの版" : "PREVIEW 出る形" }}</span>
        <iframe sandbox="" :srcdoc="p.html" title="記事の本文 (sandbox)" class="min-h-0 w-full flex-1 border border-edge bg-[#13100C]" /></div>
    </div>
    <pre v-else class="panel-box mb-3 min-h-[260px] flex-1 overflow-auto whitespace-pre-wrap break-words px-4 py-3 font-mono text-[13px]" style="--i: 3">{{ p.md }}</pre>
    <div class="acts" style="--i: 4">
      <button v-if="canPublish" class="btn btn-main" :disabled="!writable" @click="publish"><Send :size="14" />出す… <span class="kbd">e</span></button>
      <template v-if="p.status === 'pending' || p.status === 'published'">
        <input v-model="hideWhy" class="field sm !w-60" placeholder="隠す訳 (空なら「決まりに合わないため」)" :disabled="!writable" />
        <button class="btn" :disabled="!writable" @click="hide"><EyeOff :size="14" />隠す <span class="kbd">x</span></button>
      </template>
      <button v-if="p.status === 'hidden'" class="btn" :disabled="!writable" @click="unhide"><Eye :size="14" />戻す…</button>
      <button v-if="p.status !== 'deleted'" class="btn btn-danger ml-auto" :disabled="!writable" @click="del"><Trash2 :size="14" />消す… (運営が消す)</button>
    </div>
  </template>
</template>
