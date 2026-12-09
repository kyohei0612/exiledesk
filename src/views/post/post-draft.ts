/**
 * post-draft.ts — 書く画面の保存 (post.md P-05)。端末には打つたびに控えを置き (閉じても戻る)、サーバーへは
 * 「下書き保存」を押した時・投稿の前・変わっていれば 60 秒に 1 回だけ (Y-73・P-104 = 打つ間は口を呼ばない)。
 * サーバーに無い控えが端末にある時は開いた時に「端末の書きかけを戻す」を出す (restorable)
 */
import { computed, onBeforeUnmount, ref } from "vue";
import { getPost, isErr, isPostTag, savePost, type Post, type PostErr, type PostImage, type PostLang, type PostStatus, type PostTag } from "./post-api";
import { lang as uiLang } from "../../i18n/lang";
import { isThumbChoice } from "./post-thumb";

const LOCAL = "exiledesk.post.local.v1";
type Local = { title: string; md: string; lang: PostLang; tag?: PostTag | null; thumb?: string | null; at: number };
function readLocal(): Record<string, Local> {
  try { return (JSON.parse(localStorage.getItem(LOCAL) ?? "null") as Record<string, Local> | null) ?? {}; } catch { return {}; }
}
function writeLocal(key: string, v: Local | null): void {
  const all = readLocal();
  if (v) all[key] = v; else delete all[key];
  try { localStorage.setItem(LOCAL, JSON.stringify(all)); } catch { /* 入らなくても書ける */ }
}
const AUTO_MS = 60_000;

export function usePostDraft(onId: (id: string) => void) {
  const id = ref<string | null>(null);
  const postLang = ref<PostLang>(uiLang.value === "en" ? "en" : "ja");
  /** タグ (P-24)。null = まだ選んでいない (書く画面が最初に選ばせる) */
  const tag = ref<PostTag | null>(null);
  /** サムネの型と色 (P-27)。null = おまかせ */
  const thumb = ref<string | null>(null);
  const title = ref("");
  const md = ref("");
  const status = ref<PostStatus>("draft");
  const rePending = ref(false);
  const why = ref<string[]>([]);
  const url = ref("");
  const images = ref<PostImage[]>([]);
  /** サーバーに置いた中身 (変わったかを見る) */
  const saved = ref<{ title: string; md: string; lang: PostLang; tag: PostTag | null; thumb: string | null }>({ title: "", md: "", lang: postLang.value, tag: null, thumb: null });
  const savedAt = ref<number | null>(null);
  const saving = ref(false);
  const fail = ref<PostErr | null>(null);
  /** 429 の残りの秒 (P-42、ボタンに出す) */
  const wait = ref(0);
  /** 端末の書きかけ (サーバーより新しい控え)。戻すかは人が決める */
  const restorable = ref<Local | null>(null);
  const loading = ref(false);

  const dirty = computed(() => title.value !== saved.value.title || md.value !== saved.value.md || postLang.value !== saved.value.lang || tag.value !== saved.value.tag || thumb.value !== saved.value.thumb);
  const key = (): string => id.value ?? "new";

  let tick: ReturnType<typeof setInterval> | undefined;
  function countDown(s: number): void {
    wait.value = Math.ceil(s);
    clearInterval(tick);
    tick = setInterval(() => { if (--wait.value <= 0) { wait.value = 0; clearInterval(tick); } }, 1000);
  }

  /** 開く (id が無ければ新規)。中身は呼ぶ側が Tiptap に入れる */
  async function open(at: string | null): Promise<Post | PostErr | null> {
    id.value = at;
    restorable.value = null;
    fail.value = null;
    const local = readLocal()[at ?? "new"] ?? null;
    if (!at) {
      if (local && (local.title || local.md)) restorable.value = local;
      if (local && isPostTag(local.tag)) tag.value = local.tag;
      if (local && isThumbChoice(local.thumb)) thumb.value = local.thumb;
      return null;
    }
    loading.value = true;
    const r = await getPost(at);
    loading.value = false;
    if (isErr(r)) { fail.value = r; return r; }
    take(r.post);
    if (local && local.at > r.post.updated && (local.title !== r.post.title || local.md !== r.post.md)) restorable.value = local;
    return r.post;
  }
  function take(p: Post): void {
    id.value = p.id;
    postLang.value = p.lang; tag.value = isPostTag(p.tag) ? p.tag : null; thumb.value = isThumbChoice(p.thumb) ? p.thumb : null; title.value = p.title; md.value = p.md;
    status.value = p.status; rePending.value = p.rePending; why.value = p.why; url.value = p.url; images.value = p.images;
    saved.value = { title: p.title, md: p.md, lang: p.lang, tag: tag.value, thumb: thumb.value };
    savedAt.value = p.updated;
  }
  /** 打った (Tiptap の更新・題・言語)。端末にだけ置く */
  function changed(): void {
    writeLocal(key(), dirty.value ? { title: title.value, md: md.value, lang: postLang.value, tag: tag.value, thumb: thumb.value, at: Date.now() } : null);
  }
  /** 戻すと決めた / 捨てると決めた */
  function useLocal(yes: boolean): Local | null {
    const l = restorable.value;
    restorable.value = null;
    if (!yes || !l) { writeLocal(key(), null); return null; }
    title.value = l.title; md.value = l.md; postLang.value = l.lang;
    if (isPostTag(l.tag)) tag.value = l.tag;
    if (l.thumb !== undefined) thumb.value = isThumbChoice(l.thumb) ? l.thumb : null;
    return l;
  }

  /** サーバーへ置く。force = 変わっていなくても (新規で画像を足す前に id を作る)。済んだら true */
  async function save(force = false): Promise<boolean> {
    if (saving.value || wait.value > 0) return false;
    if (!force && id.value && !dirty.value) return true;
    saving.value = true;
    const body = { title: title.value, md: md.value, lang: postLang.value, tag: tag.value, thumb: thumb.value };
    // thumb は "" = おまかせに戻す (⑥-1。無いとサーバーは前のまま)
    const r = await savePost({ ...(id.value ? { id: id.value } : {}), ...body, thumb: thumb.value ?? "" });
    saving.value = false;
    if (isErr(r)) {
      fail.value = r;
      if (r.error === "limit" && r.retryAfter) countDown(r.retryAfter);
      return false;
    }
    fail.value = null;
    const was = key();
    id.value = r.post.id;
    status.value = r.post.status; rePending.value = r.post.rePending; why.value = r.post.why; url.value = r.post.url;
    saved.value = body;
    savedAt.value = r.post.updated;
    writeLocal(was, null);
    changed();
    if (was === "new") onId(r.post.id);
    return true;
  }

  // 60 秒に 1 回、変わっていれば置く (出した記事を直しても、出した版は台本で出すまで変わらない = ⑥-1 の save)
  const auto = setInterval(() => { if (dirty.value && tag.value && (title.value.trim() || md.value.trim())) void save(); }, AUTO_MS);
  onBeforeUnmount(() => { clearInterval(auto); clearInterval(tick); });

  return { id, postLang, tag, thumb, title, md, status, rePending, why, url, images, savedAt, saving, fail, wait, restorable, loading, dirty, open, take, changed, useLocal, save };
}
export type PostDraft = ReturnType<typeof usePostDraft>;
