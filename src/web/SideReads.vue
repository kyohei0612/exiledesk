<!--
  SideReads.vue — クラフト台の右の列の読み物 (2026-10-22 オーナー「エミュの右側の広告は切って、そこを厚くして UI の改善も一緒に」)。
  新しい記事 = ブログの一覧 (P-09) と同じ人の記事を新しい順に 3 本 (絵・題・1 行・タグの札・日付)。中身は GET /post/list.json (P-09b、post-api の publishedPosts)。
  0 本・読めない時は出さない。運営の記事 (/blog/index.json) は出さない (オーナー 12-06「こことここがあわない　合わせてくれブログの方に」)。
  「今のクラフトに関係する記事」と「使い方の要点」は 2026-10-22 オーナー「ここはいらんかな」で外した (文章の少ない画面になるのは承知の上)。
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { lang, tr } from "../i18n/lang";
import { blogUrl, isPostTag, type PostListItem } from "../views/post/post-api";
import { tagLabel } from "../views/post/post-words";
import PostThumb from "../views/post/PostThumb.vue";
import PostNewMark from "../views/post/PostNewMark.vue";
import { latestPosts } from "../views/post/post-new";
import { flag } from "./release-flags";

const latest = ref<PostListItem[]>([]);
/** P-29: この端末で前に見た時より後に出た記事 (開いた時に 1 回だけ光る)。読みはクラフト台の入口の帯 (StageHomeBar の hasNewPosts) と 1 回を分け合う */
const fresh = ref<Set<string>>(new Set());
async function load(): Promise<void> { const r = await latestPosts(lang.value === "en" ? "en" : "ja"); latest.value = r.posts; fresh.value = r.fresh; }
onMounted(load);
watch(lang, load);
const listHref = computed(() => (lang.value === "en" ? "/en/blog/" : "/blog/"));

const cover = (p: PostListItem): string => (typeof p.cover === "string" && /^\/blog\/u\/[A-Za-z0-9]+\/i\/\d+$/.test(p.cover) ? blogUrl(p.cover) : "/web/og.png?v=3");
const day = (ms: number): string => { const d = new Date(ms); return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10); };
const tagOf = (p: PostListItem): string => (isPostTag(p.tag) ? `#${tagLabel(p.tag)}` : "");
</script>

<template>
  <div data-side-reads class="flex flex-col gap-3 text-[12px]">
    <section v-if="latest.length" data-blog-latest class="rounded-xl border border-white/10 bg-panel-side p-2.5">
      <p class="mb-2 flex items-center text-[11px] font-bold text-amber-200">{{ tr("新しい記事", "Latest posts") }}<PostNewMark v-if="fresh.size" class="ml-1.5" /><a :href="listHref" class="ml-auto font-normal text-[var(--exile-color-text-tertiary)] hover:text-amber-200">{{ tr("すべて見る", "All posts") }}</a></p>
      <ul class="flex flex-col gap-2">
        <li v-for="p in latest" :key="p.id">
          <a :href="blogUrl(`/blog/u/${p.id}/`)" class="flex gap-2 rounded-lg p-1 hover:bg-black/40" :class="fresh.has(p.id) ? 'post-new-glow' : ''" :title="p.title">
            <!-- P-27: スイッチ postThumb の時は題から作る自動のサムネ (本文の最初の画像は使わない) -->
            <PostThumb v-if="flag('postThumb')" :id="p.id" :title="p.title" :tag="p.tag" :lang="p.lang" :pick="p.thumb" small class="w-[88px] shrink-0 self-start rounded" />
            <img v-else :src="cover(p)" alt="" loading="lazy" class="aspect-[1200/630] w-[88px] shrink-0 self-start rounded object-cover" />
            <span class="min-w-0">
              <span class="line-clamp-2 max-md:line-clamp-none font-bold leading-snug text-[var(--exile-color-text-primary)]"><PostNewMark v-if="fresh.has(p.id)" small class="mr-1 align-[1px]" />{{ p.title }}</span>
              <span v-if="p.excerpt" class="mt-0.5 line-clamp-2 max-md:line-clamp-none leading-snug opacity-60">{{ p.excerpt }}</span>
              <span class="flex flex-wrap items-center gap-x-1.5 text-[10px]">
                <span v-if="tagOf(p)" class="rounded-full border border-white/15 px-1.5 text-amber-200/80">{{ tagOf(p) }}</span>
                <span v-if="p.author" class="opacity-50">{{ p.author }}</span>
                <span class="opacity-40">{{ day(p.publishedAt) }}</span>
              </span>
            </span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>
