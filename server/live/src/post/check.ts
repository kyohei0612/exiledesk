/**
 * 投稿の時の機械の確かめ (設計図 post.md P-37)。保存済みの題と本文を見て、外れた訳のコードを並べる (空 = 通った)。
 * 数は受け口の表 gates.ts の LIMITS (P-37・P-41、仮の数は ⑦ P-94)。悪口の表と幅の数え方はデイリーの名前と同じ (nick.ts、D-20・D-51a)
 */
import { LIMITS } from "../gates";
import { hasBadWord, nickWidth } from "../daily/nick";
import { imageNumsOf, isTag, plainChars } from "./model";
import { UGC_POST_LINK } from "../../../../src/services/blog/blog-md";

export type WhyCode = "tag" | "title" | "too-short" | "too-long" | "bad-word" | "links" | "images" | "markup";

/**
 * 人の md に残ってはいけない運営の部品の書き方 (P-37 の markup)。運営の描き方 (blog-md.ts の blogHtml の ugc でない形) が部品として読む所だけ:
 * 行の頭の `:::`・行の頭の `<svg`・引用の頭の `[!…]` (日英どちらの名前も)。文の途中の「<svg」は字のまま通す (人の記事の描き方 ugc は字を全部逃がす)
 */
export const UGC_MARKUP_LEFT = /^\s*(?::::|<svg[\s>]|>\s*\[![^\]\n]+\])/im;

/** リンク (`[字](先)`、画像の `![..](..)` は除く) の先。人の記事へのリンク (P-28) も入る */
export const linkTargetsOf = (md: string): string[] => [...md.matchAll(/(?<!!)\[[^\]]*\]\(([^)]*)\)/g)].map((m) => m[1]!.trim());

/** リンクを外へのリンク (P-37 `links` の 5 本) と人の記事へのリンク (P-28、別に 20 本) に分ける。見分けは読むページの描き方と同じ UGC_POST_LINK */
export function splitLinks(md: string): { outside: string[]; posts: string[] } {
  const all = linkTargetsOf(md);
  return { outside: all.filter((h) => !UGC_POST_LINK.test(h)), posts: all.filter((h) => UGC_POST_LINK.test(h)) };
}

/** タグ・title・md・この記事にある画像の番号 → 外れた訳 (P-37 の表の順。タグ無し・3 つの外は "tag" で一番上) */
export function checkPost(title: string, md: string, have: ReadonlySet<number>, tag: unknown = null): WhyCode[] {
  const why: WhyCode[] = [];
  if (!isTag(tag)) why.push("tag");
  const t = title.trim();
  if (!t || nickWidth(t) > LIMITS.postTitleWidth.v || /[\r\n]/.test(t)) why.push("title");
  if (plainChars(md) < LIMITS.postMinChars.v) why.push("too-short");
  if ([...md].length > LIMITS.postMaxChars.v) why.push("too-long");
  if (hasBadWord(t) || hasBadWord(md)) why.push("bad-word");
  const { outside, posts } = splitLinks(md);
  if (outside.length > LIMITS.postMaxLinks.v || posts.length > LIMITS.postLinks.v || outside.some((h) => !/^https?:\/\/[^\s"'<>]+$/i.test(h))) why.push("links");
  const imgs = [...md.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)].map((m) => m[1]!.trim());
  const nums = imageNumsOf(md);
  if (imgs.length > LIMITS.postImagesPerPost.v || nums.length !== imgs.length || nums.some((n) => !have.has(n))) why.push("images");
  if (UGC_MARKUP_LEFT.test(md)) why.push("markup");
  return why;
}
