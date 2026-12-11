/**
 * 人の記事の形 (設計図 post.md ⑥-1 の Post・PostSummary) と D1 の行 (⑥-3 blog_posts) の読み替え。
 * 口 (api.ts・images.ts) と Discord の流し (notify.ts) と描く所 (render.ts) が使う
 */
import { blogHtml } from "../../../../src/services/blog/blog-md";
import { plainChars } from "../../../../src/views/post/post-md";
import { isThumbChoice } from "../../../../src/views/post/post-thumb";

export type PostStatus = "draft" | "pending" | "no" | "published" | "hidden" | "deleted";
export type Lang = "ja" | "en";
/** 記事のタグ (P-24): 初心者向け・上級者向け・稼ぎ紹介。古い記事は null */
export type PostTag = "beginner" | "advanced" | "farming";
export const POST_TAGS: readonly PostTag[] = ["beginner", "advanced", "farming"];
export const isTag = (v: unknown): v is PostTag => typeof v === "string" && (POST_TAGS as readonly string[]).includes(v);
export interface PostImage { n: number; w: number; h: number; bytes: number }
export interface Post {
  id: string;
  lang: Lang;
  tag: PostTag | null;
  /** サムネの型と色 (P-27)。null = おまかせ */
  thumb: string | null;
  title: string;
  md: string;
  status: PostStatus;
  rePending: boolean;
  why: string[];
  images: PostImage[];
  created: number; updated: number;
  submittedAt: number | null; publishedAt: number | null; pubUpdated: number | null;
  url: string;
}
export type PostSummary = Omit<Post, "md" | "images"> & { chars: number; imageCount: number };

/** blog_posts の 1 行 (読む列だけ) */
export interface PostRow {
  id: string; nick_id: string; lang: string; tag: string | null; thumb: string | null; title: string; md: string; html: string;
  pub_title: string | null; pub_md: string | null; pub_html: string | null;
  status: string; re_pending: number; why: string | null;
  created: number; updated: number; submitted_at: number | null; published_at: number | null; pub_updated: number | null;
}

/** 失敗の形 (⑥-1 共通)。status は応答の番号 */
export type Fail = { error: "auth" | "not-found" | "bad" | "limit" | "too-big" | "full" | "state"; retryAfter?: number };
export const FAIL_STATUS: Record<Fail["error"], number> = { auth: 401, "not-found": 404, bad: 400, limit: 429, "too-big": 413, full: 507, state: 409 };

export const POST_ID_RE = /^[A-Za-z0-9]{10}$/;
const ID_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** 10 字の乱数 (URL に出る、②) */
export function newPostId(): string {
  const a = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(a, (x) => ID_ABC[x % ID_ABC.length]).join("");
}

/** サムネの型と色の名前か (P-27、66 通り = 暗い 20・明るい 20・白 15・無地 11。画面と同じ表 src/views/post/post-thumb.ts) */
export { isThumbChoice };
export const isLang = (v: unknown): v is Lang => v === "ja" || v === "en";
export const urlOf = (id: string): string => `/blog/u/${id}/`;

const whyOf = (s: string | null): string[] => {
  if (!s) return [];
  try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
};

/** 本文の字数 (P-37 の too-short) は画面の書く画面と同じ 1 か所 (src/views/post/post-md.ts の plainChars、デザイン部長 12-05「同じ数え方にそろえたい」)。数え方を変える時はそちらを直す */
export { plainChars };

/** md の中の画像の番号 (`![..](i/<n>)`) */
export const imageNumsOf = (md: string): number[] => [...md.matchAll(/!\[[^\]]*\]\(i\/(\d+)\)/g)].map((m) => Number(m[1]));

export function summaryOf(r: PostRow, imageCount: number): PostSummary {
  return {
    id: r.id, lang: isLang(r.lang) ? r.lang : "ja", tag: isTag(r.tag) ? r.tag : null, thumb: isThumbChoice(r.thumb) ? r.thumb : null, title: r.title, status: r.status as PostStatus, rePending: !!r.re_pending, why: whyOf(r.why),
    created: r.created, updated: r.updated, submittedAt: r.submitted_at, publishedAt: r.published_at, pubUpdated: r.pub_updated, url: urlOf(r.id),
    chars: plainChars(r.md), imageCount,
  };
}

export function postOf(r: PostRow, images: PostImage[]): Post {
  const { chars: _c, imageCount: _n, ...s } = summaryOf(r, images.length);
  return { ...s, md: r.md, images };
}

/** 人の md → HTML (P-22: 保存の時に 1 回、ジン部長の blogHtml の ugc)。画像は `i/<n>` → `/blog/u/<id>/i/<n>` */
export function renderUgc(id: string, md: string, lang: Lang): string {
  return blogHtml(md, (src) => (/^i\/\d+$/.test(src) ? `/blog/u/${id}/${src}` : ""), lang, { ugc: true });
}

/** P-102: 置く HTML に入ってはいけない物 (ugc で描いた物なら出ない。出たら置かない) */
export const unsafeHtml = (html: string): boolean => /<script|<svg|<iframe|<object|<embed|\son[a-z]+\s*=|javascript:/i.test(html);
