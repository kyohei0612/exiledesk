/**
 * 人の記事の OGP の絵 (設計図 post.md P-98、⑥-1 の /post/og)。X・Discord は SVG を読まないので、書く画面が P-27 の自動のサムネ (thumbSvg) を
 * 端末で 1200×630 の PNG にして投稿の後に送る。サーバーは頭のバイトで PNG と大きさ (IHDR の幅・高さ) だけ見て記事の行 (og_png・og_at) に置く (CPU 10ms、描き直さない)。
 * 画像の枠 (P-41 の blog_post_images・1 記事 20 枚・合計 300 MB) には数えない別の 1 枚。上限の大きさは LIMITS.postOgMaxBytes (ブラウザの canvas の PNG は圧しが弱く、大きい型で 100 万バイト前後になるので画像の 1 枚より大きく、D1 の 1 行 2 MB の内)。
 * 出した記事 (published) だけ受ける (読むページの og:image は出した記事だけ使う)。置き直すと前の物と替わる (1 記事 1 枚)
 */
import { LIMITS } from "../gates";
import { authNick } from "../daily/nick";
import type { Fail } from "./model";
import { POST_ID_RE } from "./model";
import { ownPost } from "./api";

export const OG_W = 1200;
export const OG_H = 630;

/** PNG の頭 (8 バイトの印と IHDR) から幅・高さ。PNG でなければ null */
export function pngSize(b: Uint8Array): { w: number; h: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || sig.some((v, i) => b[i] !== v)) return null;
  if (String.fromCharCode(b[12], b[13], b[14], b[15]) !== "IHDR") return null;
  // 終わりの IEND (途中で切れた物を置かない。中身を解くのは重いので頭と終わりだけ)
  const e = b.length - 8;
  if (String.fromCharCode(b[e], b[e + 1], b[e + 2], b[e + 3]) !== "IEND") return null;
  const u32 = (o: number): number => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
  return { w: u32(16), h: u32(20) };
}

/** POST /post/og (multipart: nick・code・id・file = 1200×630 の PNG) */
export async function postOg(db: D1Database, logs: D1Database, req: Request, now: number): Promise<{ ok: true; at: number; bytes: number } | Fail> {
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.postOgMaxBytes.v + 16 * 1024) return { error: "too-big" };
  let form: FormData;
  try { form = await req.formData(); } catch { return { error: "bad" }; }
  const nick = await authNick(logs, form.get("nick"), form.get("code"));
  if (!nick) return { error: "auth" };
  const id = form.get("id");
  if (typeof id !== "string" || !POST_ID_RE.test(id)) return { error: "bad" };
  const post = await ownPost(db, id, nick.id);
  if (!post) return { error: "not-found" };
  if (post.status !== "published") return { error: "state" };
  const file = form.get("file");
  if (!file || typeof file === "string") return { error: "bad" };
  const blob = file as unknown as Blob;
  if (blob.size > LIMITS.postOgMaxBytes.v) return { error: "too-big" };
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const size = pngSize(bytes);
  if (!size || size.w !== OG_W || size.h !== OG_H) return { error: "bad" };
  await db.prepare("UPDATE blog_posts SET og_png = ?, og_at = ? WHERE id = ? AND nick_id = ?").bind(bytes, now, id, nick.id).run();
  return { ok: true, at: now, bytes: bytes.length };
}
