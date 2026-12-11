<!--
  PostLinkPick.vue — ＋の「記事へのリンク」で開く窓 (post.md P-28、他の記事への誘導)。
  上に「自分の記事」「みんなの記事」の札と題で絞る欄、下に記事の並び (小さなサムネ・題・書いた人・出した日)。
  自分の記事 = /post/mine の出した物だけ (書きかけ・落ちた・隠した物は読むページが 404)。みんなの記事 = /post/list.json (記事の言語、新しい 30 本)。
  今書いている記事は出さない。押すと { id, title } を返す (入れるのは PostEditor)
-->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import { myNick } from "../daily/daily-api";
import { isErr, myPosts, publishedPosts, type PostLang } from "./post-api";
import { dayText } from "./post-words";
import PostThumb from "./PostThumb.vue";
import ModalShell from "../../components/ui/ModalShell.vue";
import { flag } from "../../web/release-flags";

const props = defineProps<{ self: string | null; lang: PostLang }>();
const emit = defineEmits<{ close: []; pick: [p: { id: string; title: string }] }>();

interface Row { id: string; title: string; tag: string | null; thumb?: string | null; lang: PostLang; author: string; at: number }
const tab = ref<"mine" | "all">("mine");
const mine = ref<Row[] | null>(null), all = ref<Row[] | null>(null);
const q = ref("");
const me = myNick()?.name ?? "";

onMounted(async () => {
  const [m, a] = await Promise.all([myPosts(), publishedPosts(props.lang, 30)]);
  mine.value = isErr(m) ? [] : m.posts.filter((p) => p.status === "published" && p.id !== props.self)
    .map((p) => ({ id: p.id, title: p.title, tag: p.tag, thumb: p.thumb, lang: p.lang, author: me, at: p.publishedAt ?? p.updated }));
  all.value = a.filter((p) => p.id !== props.self).map((p) => ({ id: p.id, title: p.title, tag: p.tag, thumb: p.thumb, lang: p.lang, author: p.author ?? "", at: p.publishedAt }));
  if (!mine.value.length && all.value.length) tab.value = "all";
});
const rows = computed(() => {
  const list = (tab.value === "mine" ? mine.value : all.value) ?? [];
  const k = q.value.trim().toLowerCase();
  return k ? list.filter((r) => r.title.toLowerCase().includes(k)) : list;
});
const loading = computed(() => (tab.value === "mine" ? mine.value : all.value) === null);
</script>

<template>
  <ModalShell :open="true" :title="tr('記事へのリンク', 'Link a post')" width="w-[560px] max-w-[96vw]" body-class="p-4" @close="emit('close')">
    <div data-post-link-pick class="flex flex-col gap-3 text-[13px]">
      <p class="opacity-75">{{ tr("選んだ記事の題が本文に入り、押すとその記事へ行けます。", "The post's title goes into your text as a link to that post.") }}</p>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="g-btn sm" :class="tab === 'mine' ? 'on' : ''" data-post-link-tab="mine" @click="tab = 'mine'">{{ tr("自分の記事", "My posts") }}</button>
        <button type="button" class="g-btn sm" :class="tab === 'all' ? 'on' : ''" data-post-link-tab="all" @click="tab = 'all'">{{ tr("みんなの記事", "All posts") }}</button>
        <input v-model="q" type="search" data-post-link-q class="ml-auto h-8 min-w-0 flex-1 rounded-md border border-white/15 bg-black/40 px-2" :placeholder="tr('題で絞る', 'Filter by title')" :aria-label="tr('題で絞る', 'Filter by title')" />
      </div>
      <p v-if="loading" class="py-6 text-center opacity-60">{{ tr("読み込み中…", "Loading…") }}</p>
      <p v-else-if="!rows.length" class="py-6 text-center opacity-60">
        {{ q.trim() ? tr("この題の記事はありません", "No posts match") : tab === "mine" ? tr("公開中の自分の記事はまだありません", "You have no published posts yet") : tr("記事がありません", "No posts yet") }}
      </p>
      <ul v-else class="flex max-h-[55vh] flex-col gap-1 overflow-y-auto">
        <li v-for="r in rows" :key="r.id">
          <button type="button" class="flex w-full gap-2 rounded-lg p-1.5 text-left hover:bg-white/10" :data-post-link-row="r.id" @click="emit('pick', { id: r.id, title: r.title })">
            <PostThumb v-if="flag('postThumb')" :id="r.id" :title="r.title" :tag="r.tag" :lang="r.lang" :pick="r.thumb" small class="w-[88px] shrink-0 self-start rounded" />
            <span class="min-w-0">
              <span class="line-clamp-2 font-bold leading-snug">{{ r.title || tr("(題なし)", "(No title)") }}</span>
              <span class="flex flex-wrap gap-x-1.5 text-[11px] opacity-60"><span v-if="r.author">{{ r.author }}</span><span>{{ dayText(r.at) }}</span></span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </ModalShell>
</template>
