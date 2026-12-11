/**
 * post-limits.ts — 書く画面と偽の口 (post-fake.ts) が使う機械の確かめの数 (P-37・P-28・P-41)。
 * 正はサーバーの server/live/src/gates.ts の LIMITS (紙の数の表 post.md ⑧ もそこから作る)。ここはそれを読むだけで、数を書かない。
 */
import { LIMITS } from "../../../server/live/src/gates";

export const POST_LIMITS = {
  /** 題の幅 (全角 40 字 = 半角 80) */
  titleWidth: LIMITS.postTitleWidth.v,
  /** 本文 (記号を除いた字) の下限 */
  minChars: LIMITS.postMinChars.v,
  /** 本文の md の字 */
  maxChars: LIMITS.postMaxChars.v,
  /** 外へのリンク (人の記事へのリンクは数えない) */
  maxLinks: LIMITS.postMaxLinks.v,
  /** 人の記事へのリンク */
  postLinks: LIMITS.postLinks.v,
  /** 1 記事の画像 */
  images: LIMITS.postImagesPerPost.v,
} as const;
