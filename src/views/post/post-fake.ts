/**
 * post-fake.ts — 偽の口 (post.md ⑥-1 の形、開発の dev サーバーだけ。post-api.ts の POST_FAKE)。
 * 本物の口 (サーバー管理人) ができるまで、書く画面・一覧・確かめの窓をこの端末の中で動かすための固定の応答。
 * 記事は localStorage、画像はこの読み込みの間だけ (blob の URL)。機械の確かめ (P-37) は数の所だけ真似る (悪口の表はサーバーだけ)。
 * 本物と違う所: 数の制限 (P-40・P-41) は保存の 10 秒と投稿の前の投稿から 60 秒だけ真似る。本番の作りには入らない (import.meta.env.DEV の外で呼ばれない)
 */
import { UGC_MARKUP_LEFT } from "../../services/blog/blog-md";
import { nickWidth } from "../daily/daily-api";
import { linkCount, plainChars } from "./post-md";
import { isThumbChoice } from "./post-thumb";
import { POST_LIMITS as L } from "./post-limits";
import { isPostTag, type Post, type PostErr, type PostSummary, type SubmitResult } from "./post-api";

const KEY = "exiledesk.post.fake.v1";
type Store = { posts: (Post & { nick: string })[]; submits: number[] };
function load(): Store {
  try { return { posts: [], submits: [], ...(JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Store> | null) }; } catch { return { posts: [], submits: [] }; }
}
function keep(s: Store): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 入らなくても画面は動く */ } }

/** 画像 (この読み込みの間だけ)。id:n → blob の URL */
const blobs = new Map<string, string>();
/** 偽の口の画像の場所 (読み直した後は無いので灰色の絵) */
export function fakeImageUrl(id: string, n: number): string {
  return blobs.get(`${id}:${n}`) ?? "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#ddd"/><text x="50%" y="50%" text-anchor="middle" fill="#888" font-size="20">i/${n}</text></svg>`);
}

const rid = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const summary = (p: Post): PostSummary => {
  const { md, images, ...rest } = p;
  return { ...rest, chars: plainChars(md), imageCount: images.length };
};
const strip = (p: Post & { nick: string }): Post => { const { nick: _n, ...rest } = p; void _n; return rest; };
const wait = (): Promise<void> => new Promise((r) => setTimeout(r, 250));

/** P-37 の真似 (悪口の表の外) */
function check(p: Post): string[] {
  const why: string[] = [];
  if (!isPostTag(p.tag)) why.push("tag");
  const w = nickWidth(p.title.trim());
  if (!w || w > L.titleWidth) why.push("title");
  if (plainChars(p.md) < L.minChars) why.push("too-short");
  if (p.md.length > L.maxChars) why.push("too-long");
  if (linkCount(p.md) > L.maxLinks || /\]\((?!https?:\/\/|i\/\d)/.test(p.md)) why.push("links");
  const imgs = [...p.md.matchAll(/!\[[^\]]*\]\(i\/(\d+)\)/g)].map((m) => Number(m[1]));
  if (imgs.length > L.images || imgs.some((n) => !p.images.some((i) => i.n === n))) why.push("images");
  if (UGC_MARKUP_LEFT.test(p.md)) why.push("markup");
  return why;
}

export async function fakeCall<T>(path: string, b: Record<string, unknown>): Promise<T | PostErr> {
  await wait();
  const s = load();
  const nick = String(b.nick);
  const mine = (id: unknown): (Post & { nick: string }) | undefined => s.posts.find((p) => p.id === id && p.nick === nick && p.status !== "deleted");
  const out = (v: unknown): T => { keep(s); return v as T; };
  switch (path) {
    case "/post/mine":
      return out({ posts: s.posts.filter((p) => p.nick === nick && p.status !== "deleted").sort((a, c) => c.updated - a.updated).map(summary) });
    case "/post/get": {
      const p = mine(b.id);
      return p ? out({ post: strip(p) }) : { error: "not-found" };
    }
    case "/post/save": {
      const now = Date.now();
      if (String(b.md).length > 64000) return { error: "too-big" };
      let p = b.id ? mine(b.id) : undefined;
      if (b.id && !p) return { error: "not-found" };
      if (p && now - p.updated < 10_000) return { error: "limit", retryAfter: Math.ceil((10_000 - (now - p.updated)) / 1000) };
      if (!p) {
        p = { id: rid(), nick, lang: "ja", tag: null, title: "", md: "", status: "draft", rePending: false, why: [], images: [], created: now, updated: now, submittedAt: null, publishedAt: null, pubUpdated: null, url: "" };
        p.url = `/blog/u/${p.id}/`;
        s.posts.push(p);
      }
      Object.assign(p, { lang: b.lang === "en" ? "en" : "ja", tag: isPostTag(b.tag) ? b.tag : (p.tag ?? null), thumb: b.thumb === "" ? null : isThumbChoice(b.thumb) ? b.thumb : (p.thumb ?? null), title: String(b.title), md: String(b.md), updated: now });
      return out({ post: summary(p) });
    }
    case "/post/submit": {
      const p = mine(b.id);
      if (!p) return { error: "not-found" };
      // P-40: 1 人 前の投稿から 60 秒 (submits は最後の 1 つだけ持つ)
      const last = s.submits[s.submits.length - 1] ?? 0, gap = Date.now() - last;
      if (gap < 60_000) return { error: "limit", retryAfter: Math.ceil((60_000 - gap) / 1000) };
      s.submits = [Date.now()];
      const why = check(p);
      p.submittedAt = Date.now();
      // P-34: 通ったらその場で出す (出した記事の直しが落ちた時は出した版のまま)
      const r: SubmitResult = p.status === "published" || !why.length
        ? { status: "published", rePending: false, why }
        : { status: "no", rePending: false, why };
      if (p.status !== "published") p.status = r.status;
      p.rePending = r.rePending;
      p.why = why;
      return out(r);
    }
    case "/post/image": {
      const p = mine(b.id);
      if (!p) return { error: "not-found" };
      const file = b.file as Blob;
      if (file.size > 1_200_000) return { error: "too-big" };
      if (p.images.length >= 20) return { error: "limit" };
      const n = Math.max(0, ...p.images.map((i) => i.n)) + 1;
      blobs.set(`${p.id}:${n}`, URL.createObjectURL(file));
      const img = { n, w: Number(b.w), h: Number(b.h), bytes: file.size };
      p.images.push(img);
      return out({ ...img, src: `i/${n}` });
    }
    case "/post/image-delete": {
      const p = mine(b.id);
      if (!p) return { error: "not-found" };
      p.images = p.images.filter((i) => i.n !== Number(b.n));
      return out({ ok: true });
    }
    case "/post/delete": {
      const p = mine(b.id);
      if (!p) return { error: "not-found" };
      Object.assign(p, { status: "deleted", md: "", images: [] });
      return out({ ok: true });
    }
  }
  return { error: "bad" };
}
