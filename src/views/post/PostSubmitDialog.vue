<!--
  PostSubmitDialog.vue — 投稿の前の確かめの窓 (post.md P-06)。「投稿すると、機械の確かめを通ればすぐ公開され一覧に載ります」
  + 投稿の決まり (P-60) へのリンク + 「投稿する」。押した後は結果 (公開した / 落ちた訳) を出し、公開したら読むページの URL を写せる (P-34 = 出すは自動)。
  投稿の前に変わっていれば保存する (P-05)
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { isErr, readUrl, submitPost, type PostErr, type SubmitResult } from "./post-api";
import type { PostDraft } from "./post-draft";
import { errText, whyText } from "./post-words";
import PostThumb from "./PostThumb.vue";
import PostThumbPick from "./PostThumbPick.vue";
import { sendOg } from "./post-og";
import { flag } from "../../web/release-flags";

const props = defineProps<{ draft: PostDraft }>();
const emit = defineEmits<{ close: [] }>();
const d = props.draft;

const busy = ref(false);
const fail = ref<PostErr | null>(null);
const done = ref<SubmitResult | null>(null);
const copied = ref(false);
/** サムネの背景を選ぶ格子をこの窓の中に開く (P-27) */
const picking = ref(false);
function pickThumb(v: string | null): void { d.thumb.value = v; d.changed(); picking.value = false; }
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
    // P-98: 公開した (直しが通った時も) ら、一覧の札と同じ自動のサムネを PNG にして OGP の絵として送る (待たない。送れなくても投稿は済み)
    if (r.status === "published" && !r.why.length) void sendOg({ id: d.id.value!, title: d.title.value, tag: d.tag.value, lang: d.postLang.value, pick: d.thumb.value });
    if (r.status !== "published") d.status.value = r.status;
    d.rePending.value = r.rePending;
    d.why.value = r.why;
  } finally { busy.value = false; }
}
const url = (): string => readUrl({ url: d.url.value || `/blog/u/${d.id.value}/` });
/** P-77b: X の投稿の窓。形は P-77 のシェアの帯の X と同じ (text = 題、url = 読むページ) */
const xUrl = (): string => `https://x.com/intent/post?text=${encodeURIComponent(d.title.value.trim())}&url=${encodeURIComponent(url())}`;
async function copy(): Promise<void> {
  try { await navigator.clipboard.writeText(url()); copied.value = true; } catch { /* 写せない時は欄から手で */ }
}
</script>

<template>
  <ModalShell :open="true" :title="tr('記事を投稿する', 'Submit your post')" width="w-[480px] max-w-[94vw]" @close="emit('close')">
    <div data-post-submit-dialog class="flex flex-col gap-3 p-4 text-[14px] leading-relaxed">
      <template v-if="!done">
        <p>{{ tr("投稿すると、機械の確かめを通ればすぐ公開され、一覧に載ります。決まりに合わない記事は運営が後から非公開にしたり消したりします。", "When you submit, your post is published right away if it passes the automatic check, and it appears in the list. Posts that break the rules may be hidden or removed by the admins later.") }}</p>
        <p class="text-[13px] opacity-80">
          <a :href="RULES()" target="_blank" rel="noopener" class="underline text-[var(--exile-color-accent-focus)]" data-post-rules>{{ tr("投稿の決まり", "Posting rules") }}</a>
          {{ tr("を読んでから投稿してください。", "— please read them before posting.") }}
        </p>
        <!-- P-27: 一覧の札に出る自動のサムネ (スイッチ postThumb、保存済みの記事 = id がある時) -->
        <div v-if="flag('postThumb') && d.id.value" class="flex items-center gap-3 text-[12px] opacity-90" data-post-submit-thumb>
          <PostThumb :id="d.id.value" :title="d.title.value" :tag="d.tag.value" :lang="d.postLang.value" :pick="d.thumb.value" class="w-[168px] shrink-0 rounded-md border border-white/10 max-md:w-[124px]" />
          <span class="flex min-w-0 flex-col items-start gap-1.5">
            <span class="opacity-75">{{ tr("一覧ではこの絵が出ます (題から自動で作ります)。", "This image is shown in the post list (made from your title).") }}</span>
            <button type="button" class="g-btn sm" data-post-thumb-change @click="picking = !picking">{{ picking ? tr("閉じる", "Close") : tr("背景を変える", "Change background") }}</button>
          </span>
        </div>
        <div v-if="picking && flag('postThumb') && d.id.value" class="max-h-[46vh] overflow-y-auto pr-1 max-md:max-h-none max-md:overflow-visible max-md:pr-0">
          <PostThumbPick :id="d.id.value" :title="d.title.value" :tag="d.tag.value" :lang="d.postLang.value" :value="d.thumb.value" @pick="pickThumb" />
        </div>
        <p v-if="d.status.value === 'published'" class="text-[13px] text-amber-200">{{ tr("公開中の記事の直しです。機械の確かめを通れば、すぐ公開版が入れ替わります。", "This edits a published post. If it passes the automatic check, the published version is replaced right away.") }}</p>
        <p v-if="fail" data-post-submit-fail class="text-[13px] text-[var(--exile-color-signal-down)]">{{ errText(fail) }}</p>
        <div class="flex items-center justify-end gap-2">
          <button type="button" class="g-btn sm" @click="emit('close')">{{ tr("やめる", "Cancel") }}</button>
          <button type="button" class="g-btn-red sm" data-post-submit-ok :disabled="busy" @click="go">{{ busy ? tr("送っています…", "Submitting…") : tr("投稿する", "Submit") }}</button>
        </div>
      </template>

      <template v-else-if="done.status === 'no' || done.why.length">
        <p class="font-bold text-[var(--exile-color-signal-down)]" data-post-result="no">{{ done.status === "published" ? tr("直しは通りませんでした。読む人には今の公開版を見せたままです。直してもう一度投稿してください。", "Your edit wasn't accepted. Readers still see the published version. Fix the following and submit again.") : tr("投稿できませんでした。直してもう一度投稿してください。", "Your post wasn't accepted. Fix the following and submit again.") }}</p>
        <ul class="text-[13px]"><li v-for="w in done.why" :key="w">・{{ whyText(w) }}</li></ul>
        <div class="flex justify-end"><button type="button" class="g-btn sm" @click="emit('close')">{{ tr("直す", "Edit") }}</button></div>
      </template>

      <template v-else>
        <p class="font-bold" data-post-result="ok">
          {{ done.status === "published" ? tr("公開しました。一覧に載るまで数分かかることがあります。", "Published. It may take a few minutes to appear in the list.") : tr("運営の確認待ちになりました。一覧に載るまでは URL を知っている人だけが読めます。", "Your post is now in review. Until it's listed, only people with the URL can read it.") }}
        </p>
        <div class="flex items-center gap-2">
          <input :value="url()" readonly data-post-url class="h-9 min-w-0 flex-1 rounded-md border border-white/15 bg-black/40 px-2 text-[13px]" @focus="($event.target as HTMLInputElement).select()" />
          <button type="button" class="g-btn sm" data-post-copy @click="copy">{{ copied ? tr("写した", "Copied") : tr("写す", "Copy") }}</button>
        </div>
        <div class="flex justify-end gap-2">
          <!-- P-77b: 公開した時だけ (確認待ちは出さない) -->
          <a v-if="flag('postShareX') && done.status === 'published'" :href="xUrl()" target="_blank" rel="noopener" class="g-btn sm" data-post-share-x>{{ tr("X にポスト", "Post on X") }}</a>
          <a :href="url()" target="_blank" rel="noopener" class="g-btn sm">{{ tr("読む", "Read") }}</a>
          <button type="button" class="g-btn sm" @click="emit('close')">{{ tr("閉じる", "Close") }}</button>
        </div>
      </template>
    </div>
  </ModalShell>
</template>
