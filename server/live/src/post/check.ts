/**
 * 投稿の時の機械の確かめ (設計図 post.md P-37)。保存済みの題と本文を見て、外れた訳のコードを並べる (空 = 通った)。
 * 数は受け口の表 gates.ts の LIMITS (P-37・P-41、仮の数は ⑦ P-94)。悪口の表と幅の数え方はデイリーの名前と同じ (nick.ts、D-20・D-51a)
 */
import { LIMITS } from "../gates";
import { hasBadWord, nickWidth } from "../daily/nick";
import { imageNumsOf, isTag, plainChars } from "./model";

export type WhyCode = "tag" | "title" | "too-short" | "too-long" | "bad-word" | "links" | "images" | "markup";

/** 外へのリンク (`[字](先)`、画像の `![..](..)` は除く) の先 */
export const linkTargetsOf = (md: string): string[] => [...md.matchAll(/(?<!!)\[[^\]]*\]\(([^)]*)\)/g)].map((m) => m[1]!.trim());

/** タグ・title・md・この記事にある画像の番号 → 外れた訳 (P-37 の表の順。タグ無し・3 つの外は "tag" で一番上) */
export function checkPost(title: string, md: string, have: ReadonlySet<number>, tag: unknown = null): WhyCode[] {
  const why: WhyCode[] = [];
  if (!isTag(tag)) why.push("tag");
  const t = title.trim();
  if (!t || nickWidth(t) > LIMITS.postTitleWidth.v || /[\r\n]/.test(t)) why.push("title");
  if (plainChars(md) < LIMITS.postMinChars.v) why.push("too-short");
  if ([...md].length > LIMITS.postMaxChars.v) why.push("too-long");
  if (hasBadWord(t) || hasBadWord(md)) why.push("bad-word");
  const links = linkTargetsOf(md);
  if (links.length > LIMITS.postMaxLinks.v || links.some((h) => !/^https?:\/\/[^\s"'<>]+$/i.test(h))) why.push("links");
  const imgs = [...md.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)].map((m) => m[1]!.trim());
  const nums = imageNumsOf(md);
  if (imgs.length > LIMITS.postImagesPerPost.v || nums.length !== imgs.length || nums.some((n) => !have.has(n))) why.push("images");
  if (/^\s*:::/m.test(md) || /<svg/i.test(md) || /^\s*>\s*\[![a-z]+\]/im.test(md)) why.push("markup");
  return why;
}
