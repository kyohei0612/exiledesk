/**
 * post-new.ts — 新しい記事の印 (post.md P-29) の読み。判定は post-seen.ts の markNew (端末に見た時刻を置くだけ)。
 */
import { publishedPosts, type PostLang, type PostListItem } from "./post-api";
import { markNew } from "./post-seen";
export { markNew };

/** 言語ごとに 1 回だけ読む (右の列 SideReads とクラフト台の入口の帯 StageHomeBar が同じ読みを分け合う = 読む口を増やさない) */
const once = new Map<PostLang, Promise<{ posts: PostListItem[]; fresh: Set<string> }>>();
/** 新しい記事の並び (新しい順に 3 本) と、そのうち前に見た時より後の記事の id。読めない時は空 */
export function latestPosts(lang: PostLang): Promise<{ posts: PostListItem[]; fresh: Set<string> }> {
  let p = once.get(lang);
  if (!p) { p = publishedPosts(lang, 3).then((posts) => ({ posts, fresh: markNew(posts) })); once.set(lang, p); }
  return p;
}
/** この端末で前に見た時より後に出た記事があるか (クラフト台の入口の帯の「新しい記事があります」)。初めての端末は false */
export const hasNewPosts = async (lang: PostLang): Promise<boolean> => (await latestPosts(lang)).fresh.size > 0;
