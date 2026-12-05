/**
 * 人の記事の画像 (設計図 post.md P-32・P-41、⑥-1 の /post/image・/post/image-delete)。
 * 縮めるのは端末 (長い辺 1600px・WebP)。サーバーは頭のバイトで種類 (WebP・PNG・JPEG) と大きさだけ見る (CPU 10ms、縮め直さない)。
 * 番号 n は記事ごとに 1 から増やし使い回さない: 足した控え (blog_post_log の act = image) の最大 + 1。1 人 24 時間の枚数も控えで数える (消した物も数える)
 */
import { LIMITS } from "../gates";
import type { Env } from "../types";
import { alert } from "../monitor";
import { authNick } from "../daily/nick";
import type { Fail } from "./model";
import { POST_ID_RE } from "./model";
import { ownPost } from "./api";

/** 頭のバイトで種類を見る。WebP・PNG・JPEG でなければ null */
export function sniffMime(b: Uint8Array): string | null {
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}

const dim = (v: unknown): number => {
  const n = Math.round(Number(typeof v === "string" ? v : NaN));
  return Number.isFinite(n) && n >= 1 && n <= 10000 ? n : 0;
};

/** POST /post/image (multipart: nick・code・id・file・w・h) */
export async function postImage(env: Env, db: D1Database, logs: D1Database, req: Request, now: number): Promise<{ n: number; src: string; w: number; h: number; bytes: number } | Fail> {
  // 1 枚の上限 + multipart の囲いの分まで (ヘッダーが無い・嘘の時は下で中身を数える)
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.postImageMaxBytes.v + 16 * 1024) return { error: "too-big" };
  let form: FormData;
  try { form = await req.formData(); } catch { return { error: "bad" }; }
  // P-105・P-30 本人の確かめ
  const nick = await authNick(logs, form.get("nick"), form.get("code"));
  if (!nick) return { error: "auth" };
  const id = form.get("id");
  if (typeof id !== "string" || !POST_ID_RE.test(id)) return { error: "bad" };
  const post = await ownPost(db, id, nick.id);
  if (!post) return { error: "not-found" };
  if (post.status === "deleted") return { error: "state" };
  const file = form.get("file");
  const w = dim(form.get("w")), h = dim(form.get("h"));
  if (!file || typeof file === "string" || !w || !h) return { error: "bad" };
  const blob = file as unknown as Blob;
  if (blob.size > LIMITS.postImageMaxBytes.v) return { error: "too-big" };
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const mime = sniffMime(bytes);
  if (!mime) return { error: "bad" };

  const [have, day, last, total] = await Promise.all([
    db.prepare("SELECT count(*) AS n FROM blog_post_images WHERE post_id = ?").bind(id).first<{ n: number }>(),
    db.prepare("SELECT count(*) AS n, min(at) AS first FROM blog_post_log WHERE nick_id = ? AND act = 'image' AND at > ?").bind(nick.id, now - 86400e3).first<{ n: number; first: number | null }>(),
    db.prepare("SELECT max(CAST(why AS INTEGER)) AS n FROM blog_post_log WHERE post_id = ? AND act = 'image'").bind(id).first<{ n: number | null }>(),
    db.prepare("SELECT coalesce(sum(bytes), 0) AS b FROM blog_post_images").first<{ b: number }>(),
  ]);
  if ((have?.n ?? 0) >= LIMITS.postImagesPerPost.v) return { error: "limit" };
  if ((day?.n ?? 0) >= LIMITS.postImagesPerDay.v) return { error: "limit", retryAfter: Math.max(1, Math.ceil(((day?.first ?? now) + 86400e3 - now) / 1000)) };
  if ((total?.b ?? 0) + bytes.length > LIMITS.postImagesTotalBytes.v) {
    await alert(env, "post-images-full", `人の記事の画像の合計が ${LIMITS.postImagesTotalBytes.v} バイトに届いた (P-41)。新しい画像を断っている`).catch(() => false);
    return { error: "full" };
  }
  const n = (last?.n ?? 0) + 1;
  await db.batch([
    db.prepare("INSERT INTO blog_post_images (post_id, n, nick_id, mime, w, h, bytes, data, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, n, nick.id, mime, w, h, bytes.length, bytes, now),
    db.prepare("INSERT INTO blog_post_log (post_id, nick_id, act, why, at) VALUES (?, ?, 'image', ?, ?)").bind(id, nick.id, String(n), now),
  ]);
  return { n, src: `i/${n}`, w, h, bytes: bytes.length };
}

/** POST /post/image-delete { id, n }。出した版 (pub_md) が使っている番号は消さない (state) */
export async function deleteImage(db: D1Database, body: Record<string, unknown>, nickId: string): Promise<{ ok: true } | Fail> {
  const id = body.id, n = Number(body.n);
  if (typeof id !== "string" || !POST_ID_RE.test(id) || !Number.isInteger(n) || n < 1) return { error: "bad" };
  const post = await ownPost(db, id, nickId);
  if (!post) return { error: "not-found" };
  if (post.pub_md && new RegExp(`!\\[[^\\]]*\\]\\(i/${n}\\)`).test(post.pub_md)) return { error: "state" };
  const r = await db.prepare("DELETE FROM blog_post_images WHERE post_id = ? AND n = ?").bind(id, n).run();
  return r.meta.changes ? { ok: true } : { error: "not-found" };
}
