/**
 * post-words.ts — 記事の状態の札・落ちた訳・断られた訳の字 (post.md ④・P-37・⑥-1)。日英。
 * 状態の札の言葉は ④ が正。札の色はデザイン部長 (U-40 台の色の中、サイトの光の色・注意の色・薄い字)
 */
import { tr } from "../../i18n/lang";
import type { PostErr, PostStatus, PostTag } from "./post-api";

/** タグの言葉 (P-24)。一覧の札 (scripts/_blog-ugc-list.js) と読むページ (server/web/blog-u.js) も同じ言葉 */
export function tagLabel(t: PostTag): string {
  return ({ beginner: () => tr("初心者向け", "Beginner"), advanced: () => tr("上級者向け", "Advanced"), farming: () => tr("稼ぎ紹介", "Farming") })[t]();
}

/** 状態の札 (④)。直し待ち = 出した記事 + rePending */
export function statusLabel(s: PostStatus, rePending: boolean): string {
  if (s === "published" && rePending) return tr("直しの確認待ち", "Edit in review");
  return ({
    draft: () => tr("書きかけ", "Draft"),
    pending: () => tr("運営の確認待ち", "In review"),
    no: () => tr("落ちた", "Not accepted"),
    published: () => tr("公開中", "Published"),
    hidden: () => tr("非公開", "Hidden"),
    deleted: () => tr("消した", "Deleted"),
  })[s]();
}
/** 札の色 (字と地。ゲームの卓の色の中で: 公開中 = 光の色・確認待ち = 金・落ちた / 非公開 = 注意・書きかけ = 薄い字) */
export function statusTone(s: PostStatus, rePending: boolean): string {
  if (s === "published") return rePending ? "post-tag-wait" : "post-tag-ok";
  return s === "pending" ? "post-tag-wait" : s === "no" || s === "hidden" || s === "deleted" ? "post-tag-ng" : "post-tag-draft";
}

/** 落ちた訳 (P-37 のコード) と、隠した訳 ("hidden:<文>")・運営が消した訳 ("deleted:<文>"、P-35b) の 1 行 */
export function whyText(code: string): string {
  if (code.startsWith("hidden:")) return tr(`運営が非公開にした: ${code.slice(7)}`, `Hidden by the admins: ${code.slice(7)}`);
  if (code.startsWith("deleted:")) return tr("運営が消しました", "Removed by the admins");
  const t: Record<string, () => string> = {
    tag: () => tr("タグ (初心者向け・上級者向け・稼ぎ紹介) を 1 つ選ぶ", "Pick a tag (Beginner, Advanced or Farming)"),
    title: () => tr("題は 1 字以上、全角 40 字 (半角 80 字) まで", "The title must be 1–80 characters (40 for Japanese/CJK)"),
    "too-short": () => tr("本文が短い。200 字以上にする", "The text is too short. Write at least 200 characters"),
    "too-long": () => tr("本文が長い。20,000 字までにする", "The text is too long. Keep it within 20,000 characters"),
    "bad-word": () => tr("使えない言葉が入っている", "The post contains a banned word"),
    links: () => tr("外へのリンクは 5 本まで (http・https だけ)", "Up to 5 links (http/https only)"),
    images: () => tr("画像は 10 枚まで (この記事に足した画像だけ)", "Up to 10 images (only images added to this post)"),
    markup: () => tr("使えない書き方が入っている", "The post contains unsupported markup"),
  };
  return t[code]?.() ?? code;
}

/** 断られた訳 (⑥-1 の error) */
export function errText(e: PostErr): string {
  const t: Record<PostErr["error"], () => string> = {
    auth: () => tr("名前の確かめに失敗した。デイリーで決めた名前のブラウザで開く", "Couldn't confirm your name. Open this in the browser where you chose your name"),
    "not-found": () => tr("記事が見つからない (消したか、別の名前の記事)", "Post not found (deleted, or written under another name)"),
    bad: () => tr("送った形が違う。読み直してもう一度", "The request was malformed. Reload and try again"),
    limit: () => (e.retryAfter ? tr(`続けて送りすぎた。${e.retryAfter} 秒待ってもう一度`, `Too many requests. Try again in ${e.retryAfter}s`) : tr("今日はもう送れない (数の上限)", "You've hit today's limit")),
    "too-big": () => tr("大きすぎる (本文 64KB・画像 1.2MB まで)", "Too large (text up to 64KB, images up to 1.2MB)"),
    full: () => tr("画像の置き場がいっぱい。今は画像を足せない", "Image storage is full. Images can't be added right now"),
    state: () => tr("今の状態ではできない", "Not possible in the current state"),
    net: () => tr("サーバーにつながらない。少し待ってもう一度", "Couldn't reach the server. Try again in a moment"),
  };
  return t[e.error]();
}

/** 日付 (一覧の「最後に直した日」) */
export const dayText = (ms: number): string => new Date(ms).toLocaleString(tr("ja-JP", "en-US"), { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
