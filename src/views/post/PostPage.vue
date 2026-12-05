<!--
  PostPage.vue — 人が書く記事のページ ?page=post (post.md P-02、スイッチ blogPost)。一覧 (P-07) か書く画面 (P-04) を出す。
  この端末にデイリーの名前が無ければ先に名前の窓 (P-03、DailyNick を借りる。控えはデイリーの物をそのまま)。窓を閉じたらブログの一覧へ戻す。
  Tiptap はこのページの塊にだけ入る (WebApp が開いた時に読む)
-->
<script setup lang="ts">
import { ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import { myNick } from "../daily/daily-api";
import DailyNick from "../daily/DailyNick.vue";
import { postPage, type PostView } from "../../web/post-page";
import PostList from "./PostList.vue";
import PostEditor from "./PostEditor.vue";

const named = ref(!!myNick());
/** 一覧と書く画面の行き来 (page.ts が履歴に積む) */
function go(v: PostView): void { postPage.value = v; }
function leave(): void { location.href = tr("/blog/", "/en/blog/"); }

/** 書く画面を作り直す印。新規を保存して id が付いた時 (adopt) は作り直さない (打っている途中の Tiptap を残す) */
const edKey = ref(0);
let adopting = false;
watch(postPage, () => { if (adopting) { adopting = false; return; } edKey.value++; });
/** 新規に id が付いた: URL を ?page=post&id=<id> に置き換える (履歴は積まない。戻るで新規の空の画面に戻らない) */
function adopt(id: string): void {
  try {
    const u = new URL(location.href);
    u.searchParams.delete("new");
    u.searchParams.set("id", id);
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  } catch { /* 替えられなくても書ける */ }
  adopting = true;
  postPage.value = { id };
}
</script>

<template>
  <DailyNick v-if="!named" @done="named = true" @close="leave" />
  <PostList v-else-if="postPage && !postPage.id && !postPage.isNew" @open="go({ id: $event })" @write="go({ isNew: true })" />
  <PostEditor v-else-if="postPage" :id="postPage.id ?? null" :key="edKey" @list="go({})" @adopt="adopt" />
</template>
