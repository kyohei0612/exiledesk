<script setup lang="ts">
/**
 * 記事のコメントの一覧 (設計図 post.md P-75・Y-113 ③): 新しい順 300 件。隠す・戻す・消すはどれも確かめの窓 (Y-112 ①)。
 * 本文は文字のまま出す (Y-112 ⑥)。消す前に本文を手元 (data-cache/admin/comments-backup) に控える。記事を開くと読むページ /blog/u/<id>/#c-<cid>
 */
import { computed, onMounted, ref } from "vue";
import { Eye, EyeOff, RefreshCw, Trash2 } from "lucide-vue-next";
import Tag from "../Tag.vue";
import { api } from "../../api/client";
import type { PostComment } from "../../api/types";
import { canWrite, fmtTime, loadState, res } from "../../stores/app";
import { ask } from "../../stores/confirm";
import { say } from "../../stores/notice";

const list = ref<PostComment[] | null>(null);
const err = ref("");
const busy = ref("");
const show = ref<"all" | "ok" | "off">("all");

async function load(refresh = false) {
  try { list.value = await api.get<PostComment[]>(`/api/comments${refresh ? "?refresh=1" : ""}`); err.value = ""; }
  catch (e) { err.value = (e as Error).message; }
}
onMounted(() => void load());

const rows = computed(() => (list.value ?? []).filter((c) => (show.value === "all" ? true : show.value === "ok" ? c.state === "ok" : c.state !== "ok")));
const STATE_JA = { ok: "出ている", hidden: "隠した", deleted: "消した" } as const;
const TONE = { ok: "ok", hidden: "hold", deleted: "drop" } as const;
const where = (c: PostComment) => `本番の D1 blog_post_comments の ${c.id} (記事 ${c.postId}「${c.postTitle ?? "?"}」)`;
const short = (s: string) => ([...s].length > 80 ? [...s].slice(0, 80).join("") + "…" : s);

async function act(c: PostComment, a: "hide" | "unhide" | "delete") {
  if (!canWrite.value || busy.value) return;
  const r = await ask({
    title: a === "hide" ? "このコメントを隠しますか" : a === "unhide" ? "隠したコメントを戻しますか" : "このコメントを消しますか",
    where: [where(c), ...(a === "delete" ? ["消す前に本文を手元 (data-cache/admin/comments-backup) に控えます", "返信のある親は「消されたコメント」の札だけ残ります"] : a === "hide" ? ["読むページから消えます (返信も一緒に隠れます)。記録から戻せます"] : [])],
    diff: [{ sign: "-", text: `状態: ${STATE_JA[c.state]} · ${c.nick ?? "?"}: ${short(c.body)}` }, { sign: "+", text: `状態: ${a === "hide" ? "隠した" : a === "unhide" ? "出ている" : "消した (本文は消える)"}` }],
    okLabel: a === "hide" ? "隠す" : a === "unhide" ? "戻す" : "消す",
    ...(a === "delete" ? { danger: true } : {}),
  });
  if (!r.ok) return;
  busy.value = c.id;
  try {
    await api.post(`/api/comments/${c.id}`, { act: a });
    say(a === "hide" ? "コメントを隠しました" : a === "unhide" ? "コメントを戻しました" : "コメントを消しました (本文は手元に控えました)", "ok", c.id);
    await Promise.all([load(), loadState(), res.log.load()]);
  } catch (e) { say((e as Error).message, "err", c.id); }
  finally { busy.value = ""; }
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <h2 style="--i: 1">記事のコメント</h2>
    <div class="sub" style="--i: 2">
      <span>新しい順 300 件まで</span>
      <span class="ml-auto flex gap-1">
        <button class="chip" :class="{ on: show === 'all' }" @click="show = 'all'">全部</button>
        <button class="chip" :class="{ on: show === 'ok' }" @click="show = 'ok'">出ている</button>
        <button class="chip" :class="{ on: show === 'off' }" @click="show = 'off'">隠した・消した</button>
        <button class="chip" title="取り直し" @click="load(true)"><RefreshCw :size="12" /></button>
      </span>
    </div>
    <div v-if="err" class="band err mb-3">{{ err }}<button class="btn sm btn-danger ml-auto" @click="load(true)">取り直し</button></div>
    <div v-if="!list" class="flex flex-col gap-2"><div class="skel h-5 w-full" /><div class="skel h-5 w-full" /></div>
    <div v-else-if="!rows.length" class="empty"><span class="big">✓</span>コメントはありません</div>
    <ul v-else class="flex min-h-0 flex-1 flex-col gap-2 overflow-auto" style="--i: 3">
      <li v-for="c in rows" :key="c.id" class="panel-box px-3 py-2" :data-cid="c.id">
        <div class="flex flex-wrap items-center gap-2 text-[12px]">
          <Tag :tone="TONE[c.state]" :text="STATE_JA[c.state]" />
          <Tag v-if="c.parent" tone="pend" text="返信" />
          <span>{{ c.nick ?? "?" }}</span><span class="id">{{ c.id }}</span><span>· {{ fmtTime(c.at) }}</span>
          <a class="underline" :href="`https://exiledesk.com/blog/u/${c.postId}/#c-${c.id}`" target="_blank" rel="noopener">{{ c.postTitle ?? c.postId }}</a>
        </div>
        <p class="my-1 whitespace-pre-wrap break-words text-[13px]">{{ c.state === "deleted" ? "(消した。本文なし)" : c.body }}</p>
        <div class="flex gap-1">
          <button v-if="c.state === 'ok'" class="btn sm" :disabled="!canWrite || !!busy" @click="act(c, 'hide')"><EyeOff :size="12" />隠す…</button>
          <button v-if="c.state === 'hidden'" class="btn sm" :disabled="!canWrite || !!busy" @click="act(c, 'unhide')"><Eye :size="12" />戻す…</button>
          <button v-if="c.state !== 'deleted'" class="btn sm btn-danger ml-auto" :disabled="!canWrite || !!busy" @click="act(c, 'delete')"><Trash2 :size="12" />消す…</button>
        </div>
      </li>
    </ul>
  </div>
</template>
