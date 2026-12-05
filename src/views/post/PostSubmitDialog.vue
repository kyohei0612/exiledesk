<!--
  PostSubmitDialog.vue — 投稿の前の確かめの窓 (post.md P-06)。「投稿すると運営が見てから一覧に載ります。それまでは URL を知っている人だけが読めます」
  + 投稿の決まり (P-60) へのリンク + 「投稿する」。押した後は結果 (見る待ち / 落ちた訳 / 直し待ち) を出し、見る待ちなら読むページの URL を写せる。
  投稿の前に変わっていれば保存する (P-05)
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { isErr, readUrl, submitPost, type PostErr, type SubmitResult } from "./post-api";
import type { PostDraft } from "./post-draft";
import { errText, whyText } from "./post-words";

const props = defineProps<{ draft: PostDraft }>();
const emit = defineEmits<{ close: [] }>();
const d = props.draft;

const busy = ref(false);
const fail = ref<PostErr | null>(null);
const done = ref<SubmitResult | null>(null);
const copied = ref(false);
const RULES = (): string => tr("/blog/post-rules/", "/en/blog/post-rules/");

async function go(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  fail.value = null;
  try {
    if (!(await d.save())) { fail.value = d.fail.value ?? { error: "net" }; return; }
    const r = await submitPost(d.id.value!);
    if (isErr(r)) { fail.value = r; return; }
    done.value = r;
    if (r.status !== "published") d.status.value = r.status;
    d.rePending.value = r.rePending;
    d.why.value = r.why;
  } finally { busy.value = false; }
}
const url = (): string => readUrl({ url: d.url.value || `/blog/u/${d.id.value}/` });
async function copy(): Promise<void> {
  try { await navigator.clipboard.writeText(url()); copied.value = true; } catch { /* 写せない時は欄から手で */ }
}
</script>

<template>
  <ModalShell :open="true" :title="tr('記事を投稿する', 'Submit your post')" width="w-[480px] max-w-[94vw]" @close="emit('close')">
    <div data-post-submit-dialog class="flex flex-col gap-3 p-4 text-[14px] leading-relaxed">
      <template v-if="!done">
        <p>{{ tr("投稿すると運営が見てから一覧に載ります。それまでは URL を知っている人だけが読めます。", "After you submit, the admins review it before it appears in the list. Until then, only people with the URL can read it.") }}</p>
        <p class="text-[13px] opacity-80">
          <a :href="RULES()" target="_blank" rel="noopener" class="underline text-[var(--exile-color-accent-focus)]" data-post-rules>{{ tr("投稿の決まり", "Posting rules") }}</a>
          {{ tr("を読んでから投稿してください。", "— please read them before posting.") }}
        </p>
        <p v-if="d.status.value === 'published'" class="text-[13px] text-amber-200">{{ tr("公開中の記事の直しです。運営が見るまでは、読む人には今の公開版を見せます。", "This edits a published post. Readers keep seeing the published version until the admins review it.") }}</p>
        <p v-if="fail" data-post-submit-fail class="text-[13px] text-[var(--exile-color-signal-down)]">{{ errText(fail) }}</p>
        <div class="flex items-center justify-end gap-2">
          <button type="button" class="g-btn sm" @click="emit('close')">{{ tr("やめる", "Cancel") }}</button>
          <button type="button" class="g-btn-red sm" data-post-submit-ok :disabled="busy" @click="go">{{ busy ? tr("送っています…", "Submitting…") : tr("投稿する", "Submit") }}</button>
        </div>
      </template>

      <template v-else-if="done.status === 'no'">
        <p class="font-bold text-[var(--exile-color-signal-down)]" data-post-result="no">{{ tr("投稿できませんでした。直してもう一度投稿してください。", "Your post wasn't accepted. Fix the following and submit again.") }}</p>
        <ul class="text-[13px]"><li v-for="w in done.why" :key="w">・{{ whyText(w) }}</li></ul>
        <div class="flex justify-end"><button type="button" class="g-btn sm" @click="emit('close')">{{ tr("直す", "Edit") }}</button></div>
      </template>

      <template v-else>
        <p class="font-bold" data-post-result="ok">
          {{ done.status === "published" && done.rePending ? tr("直しを送りました。運営が見るまでは、読む人には今の公開版を見せます。", "Your edit was sent. Readers see the published version until the admins review it.") : done.status === "published" ? tr("送りました。", "Sent.") : tr("運営の確認待ちになりました。一覧に載るまでは URL を知っている人だけが読めます。", "Your post is now in review. Until it's listed, only people with the URL can read it.") }}
        </p>
        <div class="flex items-center gap-2">
          <input :value="url()" readonly data-post-url class="h-9 min-w-0 flex-1 rounded-md border border-white/15 bg-black/40 px-2 text-[13px]" @focus="($event.target as HTMLInputElement).select()" />
          <button type="button" class="g-btn sm" data-post-copy @click="copy">{{ copied ? tr("写した", "Copied") : tr("写す", "Copy") }}</button>
        </div>
        <div class="flex justify-end gap-2">
          <a :href="url()" target="_blank" rel="noopener" class="g-btn sm">{{ tr("読む", "Read") }}</a>
          <button type="button" class="g-btn sm" @click="emit('close')">{{ tr("閉じる", "Close") }}</button>
        </div>
      </template>
    </div>
  </ModalShell>
</template>
