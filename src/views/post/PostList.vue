<!--
  PostList.vue — 自分の記事の一覧 (post.md P-07、?page=post)。この名前の記事を新しい順に: 題・状態の札・最後に直した日・字数・画像の数。
  落ちた・隠した・運営が消した (P-35b) は訳を 1 行。押すと書く画面、出した・見る待ちは「読む」も。消すはここから (2 回押し、use-armed = U-23 の形)。
  運営が消した記事は札と訳だけ (中身が無いので書く・消すは出さない)
-->
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import { ARMED_CLASS, useArmed } from "../../utils/use-armed";
import { myNick } from "../daily/daily-api";
import { deletePost, isErr, myPosts, readUrl, type PostErr, type PostSummary } from "./post-api";
import { dayText, errText, statusLabel, statusTone, whyText } from "./post-words";
import "./post-paper.css";

const emit = defineEmits<{ open: [id: string]; write: [] }>();
const posts = ref<PostSummary[] | null>(null);
const fail = ref<PostErr | null>(null);
const del = useArmed();
const nick = myNick()?.name ?? "";

async function load(): Promise<void> {
  const r = await myPosts();
  if (isErr(r)) { fail.value = r; posts.value = posts.value ?? []; return; }
  fail.value = null;
  posts.value = r.posts;
}
onMounted(load);
async function remove(p: PostSummary): Promise<void> {
  if (!del.arm(p.id)) return;
  const r = await deletePost(p.id);
  if (isErr(r)) { fail.value = r; return; }
  posts.value = (posts.value ?? []).filter((x) => x.id !== p.id);
}
const readable = (p: PostSummary): boolean => p.status === "published" || p.status === "pending";
</script>

<template>
  <section data-post-list class="min-w-0 flex-1 p-4 max-md:px-2">
    <div class="mx-auto flex max-w-[900px] flex-col gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="g-tabbar g-brush flex min-w-0 flex-1 items-center px-8 text-[22px] max-md:!min-h-[40px] max-md:px-6 max-md:text-[15px] tracking-[0.18em] max-md:tracking-[0.04em] text-[var(--exile-color-text-title)] [text-shadow:0_2px_2px_#000,0_0_16px_rgba(255,200,110,0.3)]"><span class="g-plate g-plate-long">{{ tr("自分の記事", "My posts") }}</span></h1>
        <a :href="tr('/blog/', '/en/blog/')" class="g-btn sm order-first max-md:min-h-10" data-post-blog>{{ tr("← ブログへ", "← Blog") }}</a>
      </div>

      <div class="g-panel flex flex-col gap-3 px-4 py-3 text-[13px] max-md:px-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="min-w-0 flex-1 opacity-75">{{ tr(`${nick} さんの記事 (デイリーの名前で書きます)`, `Posts by ${nick} (your Daily name)`) }}</span>
          <button type="button" class="g-btn-red sm max-md:min-h-10" data-post-new @click="emit('write')">{{ tr("＋ 新しく書く", "+ Write a post") }}</button>
        </div>
        <p v-if="fail" class="rounded-lg bg-red-900/40 px-3 py-2 text-red-100" data-post-list-fail>{{ errText(fail) }}</p>
        <p v-if="!posts" class="py-6 text-center opacity-60">{{ tr("読み込み中…", "Loading…") }}</p>
        <p v-else-if="!posts.length" class="py-6 text-center opacity-70" data-post-empty>{{ tr("まだ記事がありません。「＋ 新しく書く」から書けます。", "No posts yet. Start with “+ Write a post”.") }}</p>
        <ul v-else class="flex flex-col">
          <li v-for="p in posts" :key="p.id" data-post-row class="g-section flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 py-2.5 first:border-t-0">
            <button type="button" class="g-plain min-w-0 flex-1 basis-60 text-left" :disabled="p.status === 'deleted'" @click="emit('open', p.id)">
              <span class="flex flex-wrap items-center gap-2">
                <span class="post-tag" :class="statusTone(p.status, p.rePending)">{{ statusLabel(p.status, p.rePending) }}</span>
                <span class="min-w-0 truncate text-[15px] font-bold text-[var(--exile-color-text-title)]">{{ p.title || tr("(題なし)", "(No title)") }}</span>
                <span class="text-[11px] opacity-50">{{ p.lang === "en" ? "EN" : "JA" }}</span>
              </span>
              <span class="mt-0.5 block text-[12px] opacity-60">{{ tr(`${dayText(p.updated)} に直した · ${p.chars.toLocaleString()} 字 · 画像 ${p.imageCount} 枚`, `Edited ${dayText(p.updated)} · ${p.chars.toLocaleString()} chars · ${p.imageCount} images`) }}</span>
              <span v-if="(p.status === 'no' || p.status === 'hidden' || p.status === 'deleted') && p.why.length" class="mt-0.5 block text-[12px] text-red-300" data-post-row-why>{{ p.why.map(whyText).join(" / ") }}</span>
            </button>
            <span v-if="p.status !== 'deleted'" class="flex shrink-0 items-center gap-2">
              <button type="button" class="g-btn sm max-md:min-h-10" @click="emit('open', p.id)">{{ tr("書く", "Edit") }}</button>
              <a v-if="readable(p)" :href="readUrl(p)" target="_blank" rel="noopener" class="g-btn sm max-md:min-h-10">{{ tr("読む", "Read") }}</a>
              <button type="button" data-post-delete class="max-md:min-h-10" :class="del.is(p.id) ? ARMED_CLASS : 'g-btn sm'" @click="remove(p)">{{ del.is(p.id) ? tr("もう一度押すと消す", "Press again to delete") : tr("消す", "Delete") }}</button>
            </span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
