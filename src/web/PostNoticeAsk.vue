<!--
  PostNoticeAsk.vue — 人の記事にコメントが付いた知らせ (post.md P-79b、スイッチ postNotify)。知らせは web/post-notice.ts の noticePending。
  要望の返事 (U-36)・全体アナウンス (U-37c) と同じ飛び出す窓で題は「お知らせ」(オーナー 12-09)。開いた時と合図の読みの拍 (force-update.ts の onSignalRead) で聞き、
  あれば人が押した時に出す (addPressAsker、強制更新が先・同時に 2 つは出さない)。記事を押すとその記事のコメントへ。閉じる・×・Esc・後ろを押すでも見た事にする。
-->
<script setup lang="ts">
import { ref, watch } from "vue";
import ModalShell from "../components/ui/ModalShell.vue";
import { tr } from "../i18n/lang";
import { markNoticeSeen, noticePending, noticeUrl, pollNotice } from "./post-notice";
import { addPressAsker, onSignalRead } from "./force-update";

const open = ref(false);
addPressAsker(() => { if (!noticePending.value) return false; open.value = true; return true; }, () => open.value);
watch(noticePending, (a) => { if (!a) open.value = false; });
onSignalRead(() => pollNotice());
// 開いた時に 1 回。開発版の確かめ: ?postNotice で間を見ずに聞く
void pollNotice(import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).has("postNotice"));

const many = (n: number): string => tr(`${n} 件`, n === 1 ? "1 new" : `${n} new`);
function close(): void { open.value = false; void markNoticeSeen(); }
async function go(id: string): Promise<void> {
  const url = await noticeUrl(id);
  open.value = false;
  await markNoticeSeen();
  location.href = url;
}
</script>

<template>
  <ModalShell :open="open && !!noticePending" :title="tr('お知らせ', 'Announcement')" layer="confirm" width="w-full max-w-md" body-class="px-4 py-3" rec="post-notice-popup" @close="close">
    <div v-if="noticePending" data-post-notice class="text-[13px] leading-relaxed text-[var(--exile-color-text-primary)]">
      <p class="mb-2">{{ tr(`あなたの記事にコメントが ${noticePending.n} 件付きました。`, noticePending.n === 1 ? "Your post got a new comment." : `Your posts got ${noticePending.n} new comments.`) }}</p>
      <ul class="flex flex-col gap-1">
        <li v-for="p in noticePending.posts" :key="p.id">
          <a :href="`/blog/u/${p.id}/#comments`" data-post-notice-go class="flex items-baseline gap-2 rounded border border-[var(--exile-color-border-subtle)] px-2 py-1.5 hover:border-[var(--exile-color-border-brass)]" @click.prevent="go(p.id)">
            <span class="min-w-0 flex-1 truncate underline">{{ p.title || tr("(題なし)", "(untitled)") }}</span>
            <span class="shrink-0 text-[12px] text-[var(--exile-color-text-secondary)]">{{ many(p.n) }}</span>
          </a>
        </li>
      </ul>
    </div>
    <template #footer>
      <button type="button" data-post-notice-close class="g-btn sm ml-auto" @click="close">{{ tr("閉じる", "Close") }}</button>
    </template>
  </ModalShell>
</template>
