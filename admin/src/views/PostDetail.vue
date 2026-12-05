<script setup lang="ts">
/**
 * 記事の 1 件: 本文は sandbox の iframe (書く口の無い別の窓、Y-112 ⑥) で本番と同じ HTML を見せる。
 * 出す (e、確かめの窓) / 隠す (x、8 秒の待ち) / 戻す (確かめの窓) / 消す (赤の窓 + 訳が要る、P-35b)
 */
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { TabsContent, TabsIndicator, TabsList, TabsRoot, TabsTrigger } from "reka-ui";
import { Eye, EyeOff, Send, Trash2 } from "lucide-vue-next";
import Pager from "../components/Pager.vue";
import Tag from "../components/Tag.vue";
import { api } from "../api/client";
import type { PostFull } from "../api/types";
import { canWrite, fmtTime, loadState, res } from "../stores/app";
import { ask } from "../stores/confirm";
import { enqueue, pendingLabel } from "../stores/queue";
import { useViewKeys } from "../stores/keys";
import { POST_JA } from "./labels";

const props = defineProps<{ id: string; index: number; total: number; filterLabel: string }>();
const emit = defineEmits<{ prev: []; next: [] }>();
const p = ref<PostFull | null>(null);
const err = ref("");
const loading = ref(false);
const tab = ref("html");
const hideWhy = ref("");

async function load() {
  loading.value = true;
  try { p.value = await api.get<PostFull>(`/api/posts/${props.id}`); err.value = ""; }
  catch (e) { err.value = (e as Error).message; }
  finally { loading.value = false; }
}
watch(() => props.id, () => { p.value = null; tab.value = "html"; void load(); }, { immediate: true });

const busy = computed(() => !!pendingLabel(`post:${props.id}`));
const writable = computed(() => canWrite.value && !busy.value && !!p.value);
const where = computed(() => `本番の D1 blog_posts の ${props.id} (台本 blog-post-review の review())`);
const reload = () => { void res.posts.load(); void loadState(); void load(); };

async function act(a: "publish" | "unhide" | "delete", why?: string) {
  try {
    await api.post(`/api/posts/${props.id}`, { act: a, why });
    toast.success(a === "delete" ? "消しました (本文は手元に控えました)" : a === "publish" ? "出しました" : "戻しました (出した)");
    reload();
  } catch (e) { toast.error((e as Error).message); }
}
async function publish() {
  if (!writable.value || !p.value || (p.value.status !== "pending" && !p.value.re_pending)) return;
  const r = await ask({
    title: "この記事を出しますか",
    where: [where.value, "本文・題を出した版に写し、誰でも読めるようにします"],
    diff: [{ sign: "-", text: `状態: ${POST_JA[p.value.status]}` }, { sign: "+", text: "状態: 出した" }, { sign: "+", text: `題: ${p.value.title}` }],
    okLabel: "出す",
  });
  if (r.ok) await act("publish");
}
function hide() {
  if (!writable.value || !p.value || p.value.status === "hidden" || p.value.status === "deleted") return;
  const why = hideWhy.value.trim() || "決まりに合わないため";
  void enqueue(`隠す (${why.trim()}): ${p.value.title}`, `post:${props.id}`, { path: `/api/posts/${props.id}`, body: { act: "hide", why: why.trim() } }, reload);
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

useViewKeys(
  { j: () => emit("next"), k: () => emit("prev"), e: () => void publish(), x: hide },
  [["j", "/ k 次 / 前"], ["e", "出す"], ["x", "隠す"], ["Esc", "やめる"]],
);
</script>

<template>
  <div class="flex min-w-0 flex-1 flex-col overflow-hidden px-6 py-[18px]">
    <Pager :index="index" :total="total" :label="filterLabel" @prev="emit('prev')" @next="emit('next')" />
    <div v-if="err" class="mb-3 flex items-center gap-2 rounded-ui border border-err/50 bg-err/10 px-3 py-2 text-[13px] text-err">
      {{ err }}<button class="btn btn-danger" @click="load">取り直し</button>
    </div>
    <div v-if="!p" class="flex flex-col gap-3"><div class="skel h-5 w-2/3" /><div class="skel h-3 w-1/3" /><div class="skel h-[360px] w-full" /></div>
    <template v-else>
      <h2 class="mb-1 text-base font-semibold">{{ p.title }}</h2>
      <div class="mb-3 flex flex-wrap items-center gap-2 text-xs text-ink-2">
        <Tag :tone="p.status === 'pending' ? 'wait' : p.status === 'published' ? 'ok' : p.status === 'hidden' ? 'hold' : 'drop'" :text="POST_JA[p.status]" />
        <Tag v-if="p.re_pending" tone="info" text="直しあり (出した版と違う)" />
        <Tag v-if="busy" tone="pend" text="置く待ち" />
        <span class="font-mono">{{ p.id }}</span> · {{ p.nick }} · {{ p.lang }} · 画像 {{ p.images }}
        <template v-if="p.published_at"> · 出した {{ fmtTime(p.published_at) }}</template>
        <template v-if="p.why"> · 訳: {{ p.why }}</template>
      </div>
      <div class="mb-3 flex flex-wrap gap-2">
        <button v-if="p.status === 'pending' || p.re_pending" class="btn btn-main" :disabled="!writable" @click="publish"><Send :size="14" />出す… <span class="kbd">e</span></button>
        <input v-if="p.status === 'pending' || p.status === 'published'" v-model="hideWhy" class="field !w-56 !py-1 text-[13px]" placeholder="隠す訳 (空なら「決まりに合わないため」)" :disabled="!writable" />
        <button v-if="p.status === 'pending' || p.status === 'published'" class="btn" :disabled="!writable" @click="hide"><EyeOff :size="14" />隠す <span class="kbd">x</span></button>
        <button v-if="p.status === 'hidden'" class="btn" :disabled="!writable" @click="unhide"><Eye :size="14" />戻す…</button>
        <button v-if="p.status !== 'deleted'" class="btn btn-danger ml-auto" :disabled="!writable" @click="del"><Trash2 :size="14" />消す…</button>
      </div>
      <TabsRoot v-model="tab" class="flex min-h-0 flex-1 flex-col">
        <TabsList class="relative mb-2 flex gap-4 border-b border-line text-[13px]" aria-label="見る版">
          <TabsTrigger value="html" class="pb-1.5 text-ink-2 data-[state=active]:text-ink">本文 (今の版)</TabsTrigger>
          <TabsTrigger v-if="p.pub_html" value="pub" class="pb-1.5 text-ink-2 data-[state=active]:text-ink">出した版</TabsTrigger>
          <TabsTrigger value="md" class="pb-1.5 text-ink-2 data-[state=active]:text-ink">書いた字 (md)</TabsTrigger>
          <TabsIndicator class="absolute bottom-[-1px] left-0 h-0.5 w-[--reka-tabs-indicator-size] translate-x-[--reka-tabs-indicator-position] bg-accent transition-[width,translate]" style="transition-duration: var(--ui-dur)" />
        </TabsList>
        <TabsContent value="html" class="min-h-0 flex-1">
          <iframe sandbox="" :srcdoc="p.html" title="記事の本文 (sandbox)" class="size-full min-h-[360px] rounded-ui border border-line bg-panel" />
        </TabsContent>
        <TabsContent v-if="p.pub_html" value="pub" class="min-h-0 flex-1">
          <iframe sandbox="" :srcdoc="p.pub_html" title="出した版 (sandbox)" class="size-full min-h-[360px] rounded-ui border border-line bg-panel" />
        </TabsContent>
        <TabsContent value="md" class="min-h-0 flex-1 overflow-auto">
          <pre class="panel-box whitespace-pre-wrap break-words px-3.5 py-3 font-mono text-[13px]">{{ p.md }}</pre>
        </TabsContent>
      </TabsRoot>
    </template>
  </div>
</template>
