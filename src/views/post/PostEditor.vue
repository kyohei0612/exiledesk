<!--
  PostEditor.vue — 記事を書く画面 (post.md P-04、note と同じ感じ)。上に題の欄 (大きな字・1 行)、下に本文の見たままの欄 (Tiptap)。
  字を選ぶとその上に小さな帯 (太字・リンク・見出し 2/3・引用)、空の行の頭に「＋」(画像・区切り線・箇条書き・番号・記事へのリンク P-28)。書ける物は P-20 の 9 つだけ (post-editor.ts)。
  上の帯に「下書き保存」「プレビュー」「投稿」。開いた時にタグが無ければ、最初にタグを選ぶ窓 (P-24、選ぶまで題と本文の欄を出さない)。紙面は運営の記事と同じ白い紙面 (post-paper.css)。保存の決まりは post-draft.ts (P-05)
-->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { EditorContent, useEditor, type Editor } from "@tiptap/vue-3";
import { BubbleMenu, FloatingMenu } from "@tiptap/vue-3/menus";
import { NodeSelection } from "@tiptap/pm/state";
import { tr } from "../../i18n/lang";
import { nickWidth } from "../daily/daily-api";
import { addImage, imageUrl, isErr, POST_TAGS, type PostTag } from "./post-api";
import { usePostDraft } from "./post-draft";
import { isHttp, postExtensions } from "./post-editor";
import { editorHtml, imageCount, linkCount, plainChars, postHtml, postLinkCount, postLinkHref, toPostMd } from "./post-md";
import { shrinkImage } from "./post-image";
import { errText, statusLabel, statusTone, tagLabel, whyText } from "./post-words";
import PostSubmitDialog from "./PostSubmitDialog.vue";
import PostThumbPick from "./PostThumbPick.vue";
import PostLinkPick from "./PostLinkPick.vue";
import ModalShell from "../../components/ui/ModalShell.vue";
import { flag } from "../../web/release-flags";
import { PAPER_NARROW } from "../../utils/use-phone";
import { POST_LIMITS } from "./post-limits";
import "./post-paper.css";

const props = defineProps<{ id: string | null }>();
const emit = defineEmits<{ list: []; adopt: [id: string] }>();
const d = usePostDraft((id) => emit("adopt", id));

const { minChars: MIN_CHARS, maxChars: MAX_MD, maxLinks: MAX_LINKS, postLinks: MAX_POST_LINKS, images: MAX_IMAGES, titleWidth: TITLE_W } = POST_LIMITS;

const editor = useEditor({
  extensions: postExtensions(() => tr("本文を書く (字を選ぶと太字・リンク・見出し、空の行の頭の＋で画像・区切り線・箇条書き)", "Write here (select text for bold, links and headings; use + on an empty line for images, dividers and lists)")),
  content: "",
  editorProps: {
    attributes: { "data-post-body": "" },
    handlePaste: (_v, e) => takeFiles(e.clipboardData?.files),
    handleDrop: (_v, e) => takeFiles((e as DragEvent).dataTransfer?.files),
  },
  onUpdate: ({ editor: ed }) => { d.md.value = toPostMd(ed.getJSON()); d.changed(); },
});

/** 本文を md から入れる (開いた時・端末の書きかけを戻した時)。打った事にしない */
function setBody(md: string): void {
  const go = (ed: Editor): void => { ed.commands.setContent(editorHtml(md, (n) => imageUrl(d.id.value ?? "", n), d.postLang.value), { emitUpdate: false }); };
  if (editor.value) { go(editor.value); return; }
  const stop = watch(editor, (ed) => { if (ed) { stop(); go(ed); } });
}
/** 開き終わった (タグの窓を、記事を読む前に一瞬出さない) */
const opened = ref(false);
onMounted(async () => {
  const r = await d.open(props.id);
  if (r && !isErr(r)) setBody(r.md);
  opened.value = true;
  if (!props.id && d.tag.value) void nextTick(() => titleEl.value?.focus());
});
// ── タグ (P-24): 選ぶまで書けない・投稿できない ──
const TAG_HINT: Record<PostTag, () => string> = {
  beginner: () => tr("始めたばかりの人へ: 基本の打ち方・最初の装備・つまずきやすい所", "For new players: basics, first gear, common pitfalls"),
  advanced: () => tr("慣れた人へ: 狙いの MOD・高い装備のクラフト・確率の話", "For experienced players: targeted mods, high-end crafts, odds"),
  farming: () => tr("稼ぎ方: 周回・売れる物・お金になるクラフト", "Making currency: farming routes, what sells, profitable crafts"),
};
/** 説明は区切り (: ・ ,) の所でだけ折り返す = 言葉の途中で切らない。ボタンの幅で 2 行に収まる (オーナー 12-06「２ぎょうだっつーの」) */
const hintParts = (t: PostTag): string[] => TAG_HINT[t]().split(/(?<=: |・|, )/);
const askTag = computed(() => opened.value && !d.tag.value && !d.fail.value);
function pickTag(t: PostTag): void {
  const first = !d.tag.value;
  d.tag.value = t;
  d.changed();
  if (first) void nextTick(() => titleEl.value?.focus());
}
function restore(yes: boolean): void {
  const l = d.useLocal(yes);
  if (!l) return;
  setBody(l.md);
  d.md.value = l.md;
  d.changed();
}

// ── 数 (④・P-37。サーバーが正、ここは書く人への目安) ──
const chars = computed(() => plainChars(d.md.value));
const links = computed(() => linkCount(d.md.value));
const postLinks = computed(() => postLinkCount(d.md.value));
const imgs = computed(() => imageCount(d.md.value));
const need = computed(() => Math.max(0, MIN_CHARS - chars.value));
const titleW = computed(() => nickWidth(d.title.value.trim()));
const over = computed(() => titleW.value > TITLE_W || d.md.value.length > MAX_MD || links.value > MAX_LINKS || postLinks.value > MAX_POST_LINKS || imgs.value > MAX_IMAGES);
const canSubmit = computed(() => !!d.tag.value && !!d.title.value.trim() && !need.value && !over.value && !d.saving.value && !d.wait.value);
const minText = computed(() => tr(`本文は ${MIN_CHARS} 字以上で投稿できます`, `Posts need at least ${MIN_CHARS} characters`));
const needText = computed(() => tr(`あと ${need.value} 字で投稿できます`, `${need.value} more characters to post`));
/** 投稿が押せない訳 (ボタンの title) */
const submitWhy = computed(() => {
  if (canSubmit.value || d.saving.value) return "";
  if (d.wait.value) return tr(`${d.wait.value} 秒後に投稿できます`, `You can post in ${d.wait.value}s`);
  if (!d.title.value.trim()) return tr("題を入れると投稿できます", "Add a title to post");
  if (need.value) return `${minText.value} (${needText.value})`;
  if (over.value) return tr("赤い数 (上限を超えた所) を直すと投稿できます", "Fix the counts in red (over the limit) to post");
  return "";
});

// ── 題 ──
const titleEl = ref<HTMLTextAreaElement | null>(null);
/** 題は 1 行の決まり (改行は入れない) だが、長い題は紙面の幅で折り返して全部見せる */
function fitTitle(): void { const el = titleEl.value; if (!el) return; el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
watch(() => d.title.value, () => void nextTick(fitTitle));
function titleEnter(): void { editor.value?.commands.focus("start"); }

// ── 選んだ字の上の帯: リンク ──
const linkMode = ref(false), linkUrl = ref(""), linkBad = ref(false);
const linkEl = ref<HTMLInputElement | null>(null);
function openLink(): void {
  linkUrl.value = (editor.value?.getAttributes("link").href as string | undefined) ?? "";
  linkBad.value = false;
  linkMode.value = true;
  void nextTick(() => linkEl.value?.focus());
}
function applyLink(): void {
  const u = linkUrl.value.trim(), ch = editor.value?.chain().focus().extendMarkRange("link");
  if (!u) ch?.unsetLink().run();
  else if (!isHttp(u)) { linkBad.value = true; return; }
  else ch?.setLink({ href: u }).run();
  linkMode.value = false;
}
/**
 * 帯の位置の直し: Web は <html> に zoom を掛けて 1660 幅の絵を縮めている (WebApp)。floating-ui の位置は見た目の px で出るので、
 * そのまま left / top に置くと zoom 倍ずれる (1440 幅で帯が左上へ 13% 寄った)。置かれた後に zoom で割り戻す
 */
function unzoomed(mark: string): { placement: "top" | "left-start" | "top-start"; onUpdate: () => void } {
  return {
    placement: mark !== "data-post-plus" ? "top" : window.innerWidth < PAPER_NARROW ? "top-start" : "left-start", // スマホは紙面の左に余白が無いので＋は行の上の頭 (P-04)
    onUpdate: () => {
      const el = document.querySelector(`[${mark}]`)?.parentElement;
      const z = parseFloat(getComputedStyle(document.documentElement).zoom || "1") || 1;
      if (!el || Math.abs(z - 1) < 0.001) return;
      // floating-ui は帯の大きさを zoom 前 (offsetWidth) で数えて寄せているので、見た目の大きさとの差も足す
      const r = el.getBoundingClientRect(), dw = el.offsetWidth - r.width, dh = el.offsetHeight - r.height;
      const x = parseFloat(el.style.left) + (mark === "data-post-plus" ? dw : dw / 2), y = parseFloat(el.style.top) + (mark === "data-post-plus" ? 0 : dh - 6);
      el.style.left = `${x / z}px`;
      el.style.top = `${y / z}px`;
    },
  };
}
const textBubble = ({ from, to, state }: { from: number; to: number; state: { selection: unknown } }): boolean => from !== to && !(state.selection instanceof NodeSelection);
const imageBubble = ({ editor: ed }: { editor: { isActive: (name: string) => boolean } }): boolean => ed.isActive("image");
watch(() => editor.value?.state.selection.from, () => { if (linkMode.value) linkMode.value = false; });

// ── 画像 (P-32: 端末で縮めて送る) ──
const altText = computed({
  get: () => (editor.value?.getAttributes("image").alt as string | undefined) ?? "",
  set: (v: string) => { editor.value?.commands.updateAttributes("image", { alt: v.slice(0, 120) }); },
});
const fileEl = ref<HTMLInputElement | null>(null);
const busyImg = ref(0), imgFail = ref("");
function takeFiles(list: FileList | null | undefined): boolean {
  const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/"));
  if (!files.length) return false;
  void upload(files);
  return true;
}
async function upload(files: File[]): Promise<void> {
  imgFail.value = "";
  for (const f of files) {
    if (imgs.value + busyImg.value >= MAX_IMAGES) { imgFail.value = tr("画像は 1 記事 20 枚まで", "Up to 20 images per post"); return; }
    busyImg.value++;
    try {
      // 画像は記事に付くので、新規ならまず保存して id を作る
      if (!d.id.value && !(await d.save(true))) { imgFail.value = d.fail.value ? errText(d.fail.value) : ""; return; }
      const s = await shrinkImage(f);
      if (typeof s === "string") { imgFail.value = s === "type" ? tr("WebP・PNG・JPEG・GIF だけ", "WebP, PNG, JPEG or GIF only") : s === "big" ? tr("縮めても 1.2MB を超える画像", "The image is still over 1.2MB after shrinking") : tr("画像を読めない", "Couldn't read the image"); continue; }
      const r = await addImage(d.id.value!, s.blob, s.w, s.h);
      if (isErr(r)) { imgFail.value = errText(r); continue; }
      editor.value?.chain().focus().insertContent({ type: "image", attrs: { src: imageUrl(d.id.value!, r.n), alt: "", n: r.n } }).run();
    } finally { busyImg.value--; }
  }
}
function pickImage(): void { plusOpen.value = false; fileEl.value?.click(); }
function onFile(e: Event): void { const el = e.target as HTMLInputElement; takeFiles(el.files); el.value = ""; }

// ── 行の頭の＋ ──
const plusOpen = ref(false);
function plus(what: "hr" | "ul" | "ol"): void {
  plusOpen.value = false;
  const c = editor.value?.chain().focus();
  if (what === "hr") c?.setHorizontalRule().run();
  else if (what === "ul") c?.toggleBulletList().run();
  else c?.toggleOrderedList().run();
}
/** ＋の「記事へのリンク」(P-28): 選んだ記事の題でその記事へのリンクの段落を入れ、次の行へ */
const linkPickOpen = ref(false);
function openLinkPick(): void { plusOpen.value = false; linkPickOpen.value = true; }
function insertPostLink(p: { id: string; title: string }): void {
  linkPickOpen.value = false;
  const text = p.title.trim() || tr("(題なし)", "(No title)");
  editor.value?.chain().focus().insertContent([
    { type: "paragraph", content: [{ type: "text", text, marks: [{ type: "link", attrs: { href: postLinkHref(p.id) } }] }] },
    { type: "paragraph" },
  ]).run();
}

// ── 上の帯 ──
const preview = ref(false);
const previewHtml = computed(() => (preview.value ? postHtml(d.md.value, (n) => imageUrl(d.id.value ?? "", n), d.postLang.value) : ""));
const saveText = computed(() => {
  if (d.saving.value) return tr("保存中…", "Saving…");
  if (d.dirty.value) return tr("未保存 (この端末に控えあり)", "Unsaved (kept on this device)");
  if (d.savedAt.value) return tr(`保存済み ${new Date(d.savedAt.value).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`, `Saved ${new Date(d.savedAt.value).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`);
  return "";
});
function back(): void { if (d.dirty.value) void d.save(); emit("list"); }
const submitOpen = ref(false);
/** サムネの背景を選ぶ窓 (P-27、スイッチ postThumb) */
const thumbOpen = ref(false);
function pickThumb(v: string | null): void { d.thumb.value = v; d.changed(); thumbOpen.value = false; }
function onLang(): void { d.changed(); }
</script>

<template>
  <section data-post-editor class="min-w-0 flex-1 p-4 max-md:px-2">
    <div class="mx-auto flex max-w-[900px] flex-col gap-3">
      <!-- 上の帯 (動かずに付いてくる) -->
      <div data-post-bar class="g-panel sticky top-0 z-20 flex flex-wrap items-center gap-2 !px-4 !py-2 text-[13px]">
        <button type="button" data-post-back class="g-btn sm max-md:min-h-10" @click="back">{{ tr("← 自分の記事", "← My posts") }}</button>
        <span v-if="d.id.value" class="post-tag" :class="statusTone(d.status.value, d.rePending.value)" data-post-status>{{ statusLabel(d.status.value, d.rePending.value) }}</span>
        <select v-model="d.postLang.value" data-post-lang class="h-8 rounded-md border border-white/15 bg-black/40 px-1 max-md:h-10" :aria-label="tr('記事の言語', 'Post language')" @change="onLang">
          <option value="ja">日本語</option>
          <option value="en">English</option>
        </select>
        <select v-if="d.tag.value" :value="d.tag.value" data-post-tag-pick class="h-8 rounded-md border border-white/15 bg-black/40 px-1 max-md:h-10" :aria-label="tr('タグ', 'Tag')" @change="pickTag(($event.target as HTMLSelectElement).value as PostTag)">
          <option v-for="t in POST_TAGS" :key="t" :value="t">{{ tagLabel(t) }}</option>
        </select>
        <button v-if="flag('postThumb') && d.tag.value" type="button" data-post-thumb-open class="g-btn sm max-md:min-h-10" :title="tr('一覧の札に出る絵の背景を選ぶ', 'Pick the card image background')" @click="thumbOpen = true">{{ tr("サムネ背景設定", "Thumbnail background") }}</button>
        <span class="min-w-0 truncate opacity-60" data-post-saved>{{ saveText }}</span>
        <span class="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" data-post-save class="g-btn sm max-md:min-h-10" :disabled="d.saving.value || d.wait.value > 0" @click="d.save()">{{ d.wait.value > 0 ? tr(`下書き保存 (${d.wait.value} 秒)`, `Save draft (${d.wait.value}s)`) : tr("下書き保存", "Save draft") }}</button>
          <button type="button" data-post-preview class="g-btn sm max-md:min-h-10" :class="preview ? 'on' : ''" @click="preview = !preview">{{ preview ? tr("編集に戻る", "Edit") : tr("プレビュー", "Preview") }}</button>
          <span v-if="need" class="text-[12px] opacity-70" data-post-need :title="minText">{{ needText }}</span>
          <button type="button" data-post-submit class="g-btn-red sm max-md:min-h-10" :disabled="!canSubmit" :title="submitWhy || undefined" @click="submitOpen = true">{{ d.wait.value > 0 ? tr(`投稿 (${d.wait.value} 秒)`, `Post (${d.wait.value}s)`) : tr("投稿", "Post") }}</button>
        </span>
      </div>

      <p v-if="d.restorable.value" data-post-restore class="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300/50 bg-amber-400/10 px-3 py-2 text-[13px] text-amber-100">
        <span class="min-w-0 flex-1">{{ tr("この端末に、サーバーに無い書きかけがあります。", "This device has unsaved changes that aren't on the server.") }}</span>
        <button type="button" class="g-btn sm" data-post-restore-yes @click="restore(true)">{{ tr("端末の書きかけを戻す", "Restore them") }}</button>
        <button type="button" class="g-btn sm" @click="restore(false)">{{ tr("捨てる", "Discard") }}</button>
      </p>
      <p v-if="d.fail.value" data-post-fail class="rounded-lg bg-red-900/40 px-3 py-2 text-[13px] text-red-100">{{ errText(d.fail.value) }}</p>
      <ul v-if="(d.status.value === 'no' || d.status.value === 'hidden') && d.why.value.length" data-post-why class="rounded-lg bg-red-900/30 px-3 py-2 text-[13px] text-red-100">
        <li v-for="w in d.why.value" :key="w">・{{ whyText(w) }}</li>
      </ul>

      <!-- 最初にタグを選ぶ (P-24)。選ぶまで紙面を出さない -->
      <div v-if="askTag" data-post-tag-ask class="g-panel flex flex-col gap-3 !p-5">
        <p class="text-[17px] font-bold">{{ tr("まず、記事のタグを選んでください", "First, pick a tag for your post") }}</p>
        <p class="text-[13px] opacity-75">{{ tr("ブログの一覧はこのタグで絞り込まれます。後から上の帯で変えられます。", "The blog list is filtered by this tag. You can change it later from the bar above.") }}</p>
        <div class="grid grid-cols-3 gap-3 max-md:grid-cols-1">
          <button v-for="t in POST_TAGS" :key="t" type="button" class="g-btn flex !h-auto min-w-0 flex-col !items-center !justify-start gap-1 !whitespace-normal !px-4 !py-3 text-center" :data-post-tag="t" @click="pickTag(t)">
            <b class="text-[16px]">{{ tagLabel(t) }}</b>
            <span class="text-[12px] font-normal opacity-75"><span v-for="(p, i) in hintParts(t)" :key="i" class="inline-block whitespace-pre">{{ p }}</span></span>
          </button>
        </div>
      </div>

      <!-- 白い紙面 (運営の記事と同じ幅と字) -->
      <article v-show="!askTag" class="post-paper" :lang="d.postLang.value">
        <div class="post-paper-in">
          <template v-if="!preview">
            <textarea ref="titleEl" v-model="d.title.value" data-post-title rows="1" class="post-title g-plain" maxlength="120" :placeholder="tr('記事の題', 'Title')" :aria-label="tr('記事の題', 'Title')" @input="fitTitle(); d.changed()" @keydown.enter.prevent="titleEnter" />
            <p v-if="titleW > TITLE_W" class="-mt-2 mb-4 text-[13px] text-[#c0392b]">{{ tr(`題が長い (全角 40 字・半角 80 字まで)`, "Title too long (up to 80 characters, 40 for Japanese/CJK)") }}</p>
            <EditorContent :editor="editor" class="post-body" />
          </template>
          <template v-else>
            <h1 class="post-title" data-post-preview-title>{{ d.title.value || tr("(題なし)", "(No title)") }}</h1>
            <div class="post-body post-html" data-post-preview-body v-html="previewHtml" />
          </template>
        </div>
      </article>

      <!-- 下: 数 (④) -->
      <p data-post-count class="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[12px] opacity-80">
        <span :class="d.md.value.length > MAX_MD ? 'text-red-300' : ''">{{ tr(`本文 ${chars.toLocaleString()} 字 / 40,000`, `${chars.toLocaleString()} / 40,000 characters`) }}</span>
        <span v-if="need" class="text-amber-200" data-post-min>{{ minText }}</span>
        <span :class="links > MAX_LINKS ? 'text-red-300' : ''">{{ tr(`リンク ${links} / ${MAX_LINKS}`, `Links ${links} / ${MAX_LINKS}`) }}</span>
        <span v-if="postLinks" :class="postLinks > MAX_POST_LINKS ? 'text-red-300' : ''">{{ tr(`記事へのリンク ${postLinks} / ${MAX_POST_LINKS}`, `Post links ${postLinks} / ${MAX_POST_LINKS}`) }}</span>
        <span :class="imgs > MAX_IMAGES ? 'text-red-300' : ''">{{ tr(`画像 ${imgs} / ${MAX_IMAGES}`, `Images ${imgs} / ${MAX_IMAGES}`) }}</span>
        <span v-if="busyImg" class="text-amber-200">{{ tr("画像を縮めて送っています…", "Shrinking and uploading…") }}</span>
        <span v-if="imgFail" class="text-red-300" data-post-img-fail>{{ imgFail }}</span>
      </p>
    </div>

    <input ref="fileEl" type="file" accept="image/webp,image/png,image/jpeg,image/gif" multiple class="hidden" data-post-file @change="onFile" />

    <!-- 選んだ字の上の小さな帯 (太字・リンク・見出し 2/3・引用) -->
    <BubbleMenu v-if="editor" :editor="editor" plugin-key="postText" :should-show="textBubble" :options="unzoomed('data-post-bubble')">
      <div class="post-bubble" data-post-bubble>
        <template v-if="!linkMode">
          <button type="button" :class="editor.isActive('bold') ? 'on' : ''" :title="tr('太字', 'Bold')" @click="editor.chain().focus().toggleBold().run()"><b>B</b></button>
          <button type="button" :class="editor.isActive('link') ? 'on' : ''" :title="tr('リンク', 'Link')" @click="openLink">{{ tr("リンク", "Link") }}</button>
          <button type="button" :class="editor.isActive('heading', { level: 2 }) ? 'on' : ''" :title="tr('大見出し', 'Heading')" @click="editor.chain().focus().toggleHeading({ level: 2 }).run()">H2</button>
          <button type="button" :class="editor.isActive('heading', { level: 3 }) ? 'on' : ''" :title="tr('小見出し', 'Subheading')" @click="editor.chain().focus().toggleHeading({ level: 3 }).run()">H3</button>
          <button type="button" :class="editor.isActive('blockquote') ? 'on' : ''" :title="tr('引用', 'Quote')" @click="editor.chain().focus().toggleBlockquote().run()">❝</button>
        </template>
        <template v-else>
          <input ref="linkEl" v-model="linkUrl" data-post-link-url type="url" class="g-plain" placeholder="https://…" @keydown.enter.prevent="applyLink" @keydown.esc.prevent="linkMode = false" @input="linkBad = false" />
          <button type="button" @click="applyLink">{{ tr("決める", "Apply") }}</button>
          <span v-if="linkBad" class="px-1 text-[12px] text-red-300">{{ tr("http・https だけ", "http/https only") }}</span>
        </template>
      </div>
    </BubbleMenu>
    <!-- 画像を選んだ時: 説明 (alt、任意) と消す -->
    <BubbleMenu v-if="editor" :editor="editor" plugin-key="postImage" :should-show="imageBubble" :options="unzoomed('data-post-image-bubble')">
      <div class="post-bubble" data-post-image-bubble>
        <input v-model.lazy="altText" type="text" class="g-plain" maxlength="120" :placeholder="tr('画像の説明 (なくてよい)', 'Caption (optional)')" />
        <button type="button" @click="editor.chain().focus().deleteSelection().run()">{{ tr("消す", "Remove") }}</button>
      </div>
    </BubbleMenu>
    <!-- 空の行の頭の＋ (画像・区切り線・箇条書き・番号) -->
    <FloatingMenu v-if="editor" :editor="editor" plugin-key="postPlus" :options="unzoomed('data-post-plus')">
      <div class="post-plus" data-post-plus>
        <button type="button" class="post-plus-open" :class="plusOpen ? 'on' : ''" :aria-label="tr('入れる', 'Insert')" @click="plusOpen = !plusOpen">＋</button>
        <div v-if="plusOpen" class="post-bubble">
          <button type="button" data-post-plus-image @click="pickImage">{{ tr("画像", "Image") }}</button>
          <button type="button" @click="plus('hr')">{{ tr("区切り線", "Divider") }}</button>
          <button type="button" @click="plus('ul')">{{ tr("箇条書き", "List") }}</button>
          <button type="button" @click="plus('ol')">{{ tr("番号", "Numbered") }}</button>
          <button type="button" data-post-plus-postlink @click="openLinkPick">{{ tr("記事へのリンク", "Link a post") }}</button>
        </div>
      </div>
    </FloatingMenu>

    <PostLinkPick v-if="linkPickOpen" :self="d.id.value" :lang="d.postLang.value" @close="linkPickOpen = false" @pick="insertPostLink" />
    <PostSubmitDialog v-if="submitOpen" :draft="d" @close="submitOpen = false" />
    <ModalShell v-if="thumbOpen" :open="true" :title="tr('サムネ背景設定', 'Thumbnail background')" width="w-[760px] max-w-[96vw]" body-class="p-4" @close="thumbOpen = false">
      <PostThumbPick :id="d.id.value ?? 'new'" :title="d.title.value" :tag="d.tag.value" :lang="d.postLang.value" :value="d.thumb.value" @pick="pickThumb" />
    </ModalShell>
  </section>
</template>
