<script setup lang="ts">
/**
 * 記事のページ: 左に見る待ち (新しい記事・出した後の直し)・出した・隠した / 消した (畳み)、右に 1 件 (CorePost。直しは前後を並べ、その間は一覧を細く)。
 * 左の上の「コメント」で右がコメントの一覧 (PostComments、P-75) になる。記事の行を押すと記事に戻る
 */
import { computed, ref } from "vue";
import CorePost from "../core/CorePost.vue";
import PostComments from "./PostComments.vue";
import RowList, { type Group, type Row } from "../shell/RowList.vue";
import type { Post } from "../../api/types";
import { fmtShort, res } from "../../stores/app";
import { away, con, followTodo, open, qPost, stepIn } from "../../stores/console";
import { arriving, isFresh } from "../../stores/live";
import { useViewKeys } from "../../stores/keys";
import { POST_JA } from "../../views/labels";

const all = computed(() => res.posts.data.value ?? []);
const tab = ref<"posts" | "comments">("posts");
const T = { pending: "wait", published: "ok", hidden: "hold", deleted: "drop" } as const;
const row = (p: Post): Row => ({
  id: p.id, title: p.title, m: `${p.nick || "—"}${p.published_at ? ` · ${fmtShort(p.published_at)}` : ""}`, tone: p.re_pending && p.status !== "deleted" ? "bug" : T[p.status],
  tag: p.re_pending && p.status !== "deleted" ? "直し" : POST_JA[p.status], pend: away(`post:${p.id}`), fresh: isFresh(`post:${p.id}`), arrive: arriving(`post:${p.id}`),
});
const todo = (p: Post) => p.status !== "deleted" && (p.status === "pending" || !!p.re_pending);
const groups = computed<Group[]>(() => [
  { key: "todo", name: "見る待ち", rows: all.value.filter(todo).map(row) },
  { key: "pub", name: POST_JA.published, rows: all.value.filter((p) => p.status === "published" && !p.re_pending).map(row) },
  { key: "off", name: "隠した・消した", rows: all.value.filter((p) => (p.status === "hidden" && !p.re_pending) || p.status === "deleted").map(row), fold: true, open: con.fold.post },
]);
const ids = computed(() => groups.value.flatMap((g) => (g.fold && !g.open ? [] : g.rows)).map((r) => r.id));
followTodo("post", computed(() => qPost.value.map((p) => p.id)), computed(() => all.value.map((p) => p.id)));
const has = computed(() => !!con.sel.post && all.value.some((p) => p.id === con.sel.post));

useViewKeys({ j: () => void stepIn("post", ids.value, 1), k: () => void stepIn("post", ids.value, -1) }, [["j", "/ k 行"]], 1);
</script>

<template>
  <div class="pg" :class="{ wide: con.wide }">
    <aside class="pane">
      <div class="flex gap-1 p-2">
        <button class="chip" :class="{ on: tab === 'posts' }" @click="tab = 'posts'">記事</button>
        <button class="chip" :class="{ on: tab === 'comments' }" @click="tab = 'comments'">コメント</button>
      </div>
      <div class="lscroll">
        <div v-if="!res.posts.data.value" class="flex flex-col gap-2 p-2"><div class="skel h-5 w-full" /><div class="skel h-5 w-full" /></div>
        <RowList v-else :groups="groups" :cur="con.sel.post" @pick="(id) => { tab = 'posts'; open({ k: 'post', id }); }" @fold="con.fold.post = !con.fold.post" />
      </div>
    </aside>
    <section class="detail">
      <Transition name="swap">
        <div :key="tab === 'comments' ? 'comments' : con.sel.post ?? 'none'" class="cin">
          <PostComments v-if="tab === 'comments'" />
          <CorePost v-else-if="has && con.sel.post" :id="con.sel.post" />
          <div v-else class="empty"><span class="big">✓</span>見る待ちの記事はありません。新しく届いた物は自動で入ります</div>
        </div>
      </Transition>
    </section>
  </div>
</template>
