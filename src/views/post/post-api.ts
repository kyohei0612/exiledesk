/**
 * post-api.ts — 人が書く記事の口 (post.md ⑥-1、live の Worker の /post/*)。形は ⑥-1 が正 (サーバー管理人と同時に作るための取り決め)。
 * 本人の確かめはデイリーの名前 (D-51・D-52) の id と 12 字のコード (nick・code)。
 * 開発 (vite) で VITE_WEB_API が無い間は偽の口 (post-fake.ts、この端末の中の固定の応答) に当てる。サーバー管理人の手元の口 (wrangler dev) ができたら
 * .env.local に VITE_WEB_API=http://localhost:<口> を置けば本物に当たる。本番の作り (開発版も) はいつも WEB_API_BASE
 */
import { WEB_API_BASE } from "../../web/config";
import { myNick } from "../daily/daily-api";
import { fakeCall, fakeImageUrl } from "./post-fake";

export type PostStatus = "draft" | "pending" | "no" | "published" | "hidden" | "deleted";
export type PostLang = "ja" | "en";
/** タグ (P-24): 初心者向け・上級者向け・稼ぎ紹介。12-06 より前の記事は null */
export type PostTag = "beginner" | "advanced" | "farming";
export const POST_TAGS: readonly PostTag[] = ["beginner", "advanced", "farming"];
export const isPostTag = (v: unknown): v is PostTag => typeof v === "string" && (POST_TAGS as readonly string[]).includes(v);
export interface PostImage { n: number; w: number; h: number; bytes: number }
export interface Post {
  id: string;
  lang: PostLang;
  tag: PostTag | null;
  /** サムネの型と色 (P-27、"<型>-<色>")。null・無し = おまかせ (id から決まる)。サーバーの列ができるまで無いことがある */
  thumb?: string | null;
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
/** 断られた訳 (⑥-1 の error。net = つながらない・auth の外の分からない応答) */
export type PostErrCode = "auth" | "not-found" | "bad" | "limit" | "too-big" | "full" | "state" | "net";
export type PostErr = { error: PostErrCode; retryAfter?: number };
export type SubmitResult = { status: "pending" | "no" | "published"; rePending: boolean; why: string[] };

/** 偽の口か (開発の dev サーバーで、本物の口の行き先を置いていない時) */
export const POST_FAKE: boolean = import.meta.env.DEV && !import.meta.env.VITE_WEB_API;
/** 読むページ・画像の置き場 (web の Worker、exiledesk.com)。開発で別の口に当てる時は VITE_BLOG_BASE */
const BLOG_BASE: string = ((import.meta.env.VITE_BLOG_BASE as string | undefined) ?? (import.meta.env.DEV ? "https://exiledesk.com" : "")).replace(/\/$/, "");

export const isErr = (r: unknown): r is PostErr => !!r && typeof r === "object" && "error" in r;

/** 名前とコード (無ければ null = 名前の窓を出す) */
function who(): { nick: string; code: string } | null {
  const n = myNick();
  return n ? { nick: n.id, code: n.code } : null;
}

/** 口へ 1 回 (POST、JSON の体)。text/plain で送る (CORS の下見を出さない、デイリーの口 daily-api の call と同じ) */
async function call<T>(path: string, body: Record<string, unknown>): Promise<T | PostErr> {
  const me = who();
  if (!me) return { error: "auth" };
  if (POST_FAKE) return fakeCall<T>(path, { ...body, ...me });
  try {
    const r = await fetch(`${WEB_API_BASE}${path}`, { method: "POST", credentials: "omit", headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ ...body, ...me }) });
    return await answer<T>(r);
  } catch { return { error: "net" }; }
}
/** 応答 → 中身か断りの訳。429 はヘッダー retry-after も見る (P-42) */
async function answer<T>(r: Response): Promise<T | PostErr> {
  let j: unknown = null;
  try { j = await r.json(); } catch { /* 体が無い */ }
  if (r.ok && j && !isErr(j)) return j as T;
  if (isErr(j)) {
    const ra = j.retryAfter ?? Number(r.headers.get("retry-after") ?? NaN);
    return Number.isFinite(ra) ? { error: j.error, retryAfter: ra } : { error: j.error };
  }
  const code: PostErrCode = r.status === 401 ? "auth" : r.status === 404 ? "not-found" : r.status === 413 ? "too-big" : r.status === 429 ? "limit" : r.status === 507 ? "full" : r.status === 409 ? "state" : r.status === 400 ? "bad" : "net";
  return { error: code };
}

/** 自分の記事 (新しい順、消した物は来ない) */
export const myPosts = (): Promise<{ posts: PostSummary[] } | PostErr> => call("/post/mine", {});
export const getPost = (id: string): Promise<{ post: Post } | PostErr> => call("/post/get", { id });
/** 保存 (id が無ければ新規) */
export const savePost = (p: { id?: string; lang: PostLang; tag: PostTag | null; thumb: string; title: string; md: string }): Promise<{ post: PostSummary } | PostErr> => call("/post/save", p);
export const submitPost = (id: string): Promise<SubmitResult | PostErr> => call("/post/submit", { id });
export const deletePost = (id: string): Promise<{ ok: true } | PostErr> => call("/post/delete", { id });
export const deleteImage = (id: string, n: number): Promise<{ ok: true } | PostErr> => call("/post/image-delete", { id, n });

/** 画像を足す (multipart。縮めるのは post-image.ts、P-32) */
export async function addImage(id: string, file: Blob, w: number, h: number): Promise<{ n: number; src: string; w: number; h: number; bytes: number } | PostErr> {
  const me = who();
  if (!me) return { error: "auth" };
  if (POST_FAKE) return fakeCall("/post/image", { ...me, id, file, w, h });
  const fd = new FormData();
  fd.set("nick", me.nick); fd.set("code", me.code); fd.set("id", id);
  fd.set("file", file, file.type === "image/webp" ? "image.webp" : file.type === "image/png" ? "image.png" : "image.jpg");
  fd.set("w", String(w)); fd.set("h", String(h));
  try { return await answer(await fetch(`${WEB_API_BASE}/post/image`, { method: "POST", credentials: "omit", body: fd })); } catch { return { error: "net" }; }
}

/** OGP の絵を置く (P-98、1200×630 の PNG。作るのは post-og.ts)。出した記事だけ受ける */
export async function putOg(id: string, png: Blob): Promise<{ ok: true; at: number; bytes: number } | PostErr> {
  const me = who();
  if (!me) return { error: "auth" };
  const fd = new FormData();
  fd.set("nick", me.nick); fd.set("code", me.code); fd.set("id", id);
  fd.set("file", png, "og.png");
  try { return await answer(await fetch(`${WEB_API_BASE}/post/og`, { method: "POST", credentials: "omit", body: fd })); } catch { return { error: "net" }; }
}

/** 記事の画像の場所 (画面に出す時)。後ろの #n=<n> は書く画面が番号を拾う印 (読むページの HTML には入らない) */
export function imageUrl(id: string, n: number): string {
  return `${POST_FAKE ? fakeImageUrl(id, n) : `${BLOG_BASE}/blog/u/${id}/i/${n}`}#n=${n}`;
}
/** 読むページの URL (写す・開く) */
export const readUrl = (p: { url: string }): string => `${BLOG_BASE || location.origin}${p.url}`;

/** 出した人の記事の一覧の 1 本 (⑥-1 の GET /post/list.json) */
export interface PostListItem { id: string; lang: PostLang; tag: string | null; thumb?: string | null; title: string; author: string | null; publishedAt: number; excerpt: string; cover: string | null }
/**
 * 出した人の記事 (新しい順、P-09b クラフト台の右の列)。誰でも読める口なので開発でも偽の口でなく本物を読む。読めない時は []。
 * 絵とリンクの /blog/u/… は blogUrl で exiledesk.com へ (開発の dev サーバーには /blog/u/ が無い)
 */
export async function publishedPosts(lang: PostLang, n: number): Promise<PostListItem[]> {
  try {
    const r = await fetch(`${WEB_API_BASE}/post/list.json?lang=${lang}&n=${n}`, { credentials: "omit" });
    const j = r.ok ? ((await r.json()) as { posts?: PostListItem[] }) : null;
    return (j?.posts ?? []).filter((p) => p && /^[A-Za-z0-9]{1,32}$/.test(String(p.id)) && p.lang === lang);
  } catch { return []; }
}
/** /blog/u/… の道 → 開く場所 (本番は同じ所、開発は exiledesk.com) */
export const blogUrl = (path: string): string => `${BLOG_BASE}${path}`;

/** コメントの知らせ (P-79b、POST /post/notice)。has = 出した記事が 1 本でもあるか・n = 最後に見た後の自分以外のコメントの数・posts = 記事ごと (新しい順) */
export interface PostNotice { has: boolean; n: number; posts: { id: string; title: string; n: number; last: number }[]; seen: number }
export const postNotice = (): Promise<PostNotice | PostErr> => call("/post/notice", {});
/** 知らせを見た (at = 見せた一番新しいコメントの時刻) */
export const postNoticeSeen = (at: number): Promise<{ ok: true } | PostErr> => call("/post/notice-seen", { at });
