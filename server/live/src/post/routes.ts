/**
 * 人の記事の口の振り分け (設計図 post.md ⑥-1・P-30・P-40・P-42)。index.ts が /post/* の道の名前を並べて呼ぶ (受け口の表 G2 は index.ts を読む)。
 * スイッチ blogPost の server 側 = env.BLOG_POST が "1" の時だけ開く (本番は wrangler.jsonc の vars に "1"、12-05 開けた。手元は --var BLOG_POST:1)。閉じている時は無い道と同じ 404
 */
import { LIMITS } from "../gates";
import type { Env } from "../types";
import { authNick } from "../daily/nick";
import { FAIL_STATUS, isLang } from "./model";
import type { Fail } from "./model";
import { postDelete, postGet, postList, postMine, postSave, postSubmit } from "./api";
import { deleteImage, postImage } from "./images";
import { notifyPost } from "./notify";
import { postOg } from "./og";
import { deleteComment, getComments, postComment, postLike } from "./react";
import type { WhyFail } from "./react";
import { postNotice, postNoticeSeen } from "./notice";

type Json = (body: unknown, status?: number, extra?: Record<string, string>) => Response;
/** GET /post/list.json の端のキャッシュ (⑥-1、5 分) */
const LIST_TTL = 300;

/** GET /post/comments の端のキャッシュ (⑥-1、1 分) */
const COMMENTS_TTL = 60;
/** いいね・コメントの道 (スイッチ POST_REACT、P-78)。コメントの知らせ (P-79b) もコメントの表を読むので同じ値の下 */
const REACT_PATHS = new Set(["/post/like", "/post/comments", "/post/comment", "/post/comment-delete", "/post/notice", "/post/notice-seen"]);

const isFail = (x: unknown): x is Fail | WhyFail => !!x && typeof x === "object" && "error" in x;
/** 失敗は ⑥-1 の番号、数で断る時は Y-43b と同じ retry-after (P-42)。コメントの確かめの断り (why) は 422、rate だけ 429 */
function out(json: Json, x: unknown): Response {
  if (!isFail(x)) return json(x, 200, { "cache-control": "no-store" });
  const extra: Record<string, string> = { "cache-control": "no-store" };
  if (x.retryAfter) extra["retry-after"] = String(x.retryAfter);
  const status = x.error === "why" ? (x.why.includes("rate") ? 429 : 422) : FAIL_STATUS[x.error];
  return json(x, status, extra);
}

export async function postRoute(req: Request, env: Env, url: URL, ctx: ExecutionContext, json: Json): Promise<Response> {
  if (env.BLOG_POST !== "1") return json({ error: "無い道" }, 404);
  // 記事は別の D1 (POSTS、P-95)、名前と本人の確かめは記録の D1 (LOGS の daily_nicks)
  const db = env.POSTS, logs = env.LOGS;
  if (!db || !logs) return json({ error: "置き場が無い" }, 500);
  const p = url.pathname, now = Date.now();
  // いいね・コメント (P-78): POST_REACT=1 の時だけ。閉じている時は無い道と同じ 404
  const react = REACT_PATHS.has(p);
  if (react && env.POST_REACT !== "1") return json({ error: "無い道" }, 404);

  if (p === "/post/comments") {
    if (req.method !== "GET") return json({ error: "無い道" }, 404);
    const id = url.searchParams.get("id");
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const key = new Request(`${url.origin}/post/comments?id=${encodeURIComponent(id ?? "")}`, { method: "GET" });
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return hit;
    const r = await getComments(db, logs, id);
    if (isFail(r)) return out(json, r);
    const res = json(r, 200, { "cache-control": `public, max-age=${COMMENTS_TTL}` });
    if (cache) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }

  if (p === "/post/list.json") {
    if (req.method !== "GET") return json({ error: "無い道" }, 404);
    const lang = url.searchParams.get("lang");
    const n = Math.min(30, Math.max(1, Math.round(Number(url.searchParams.get("n") ?? 10)) || 10));
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const key = new Request(`${url.origin}/post/list.json?lang=${isLang(lang) ? lang : ""}&n=${n}`, { method: "GET" });
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return hit;
    const res = json(await postList(db, logs, isLang(lang) ? lang : null, n), 200, { "cache-control": `public, max-age=${LIST_TTL}` });
    if (cache) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
  if (req.method !== "POST") return json({ error: "無い道" }, 404);
  const ip = req.headers.get("cf-connecting-ip") ?? "?";
  // 書く口は 1 IP 1 分 60 回 (POST_RL、P-40。数は wrangler.jsonc の ratelimits と LIMITS.postPerMinute をそろえる)。binding が無い手元・試しは制限なし
  if (env.POST_RL && !(await env.POST_RL.limit({ key: ip })).success) return out(json, { error: "limit", retryAfter: Math.ceil(60 / LIMITS.postPerMinute.v) } satisfies Fail);

  // 画像は multipart (本人の確かめは images.ts の中)
  if (p === "/post/image") return out(json, await postImage(env, db, logs, req, now));
  // OGP の絵 (P-98) も multipart (本人の確かめは og.ts の中)
  if (p === "/post/og") return out(json, await postOg(db, logs, req, now));

  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.postMaxBody.v) return out(json, { error: "too-big" } satisfies Fail);
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > LIMITS.postMaxBody.v) return out(json, { error: "too-big" } satisfies Fail);
    body = JSON.parse(text) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return out(json, { error: "bad" } satisfies Fail);
  }
  // いいねは名前なし (P-71)。1 IP 1 分 30 回 (REACT_RL、P-76)
  if (p === "/post/like") {
    if (env.REACT_RL && !(await env.REACT_RL.limit({ key: ip })).success) return out(json, { error: "limit", retryAfter: Math.ceil(60 / LIMITS.likePerMinute.v) } satisfies Fail);
    return out(json, await postLike(db, body, ip, now));
  }
  // P-105・P-30 本人の確かめ
  const nick = await authNick(logs, body.nick, body.code);
  if (!nick) return out(json, { error: "auth" } satisfies Fail);

  switch (p) {
    case "/post/mine":
      return out(json, await postMine(db, nick.id));
    case "/post/get":
      return out(json, await postGet(db, body, nick.id));
    case "/post/save":
      return out(json, await postSave(db, body, nick.id, ip, now));
    case "/post/submit": {
      const r = await postSubmit(db, body, nick.id, now);
      if (isFail(r)) return out(json, r);
      const { row, first, wasPub, imageCount, ...res } = r;
      // 通った・落ちたの両方を Discord に 1 通 (P-36)。流せなくても投稿は済んでいる
      ctx.waitUntil(notifyPost(env.POST_WEBHOOK || env.DISCORD_WEBHOOK, { row, author: nick.name, first, wasPub, imageCount, ...res }).then(() => undefined));
      return out(json, res);
    }
    case "/post/image-delete":
      return out(json, await deleteImage(db, body, nick.id));
    case "/post/delete":
      return out(json, await postDelete(db, body, nick.id, now, env.POST_REACT === "1"));
    case "/post/comment":
      return out(json, await postComment(db, logs, body, nick.id, ip, now));
    case "/post/comment-delete":
      return out(json, await deleteComment(db, body, nick.id));
    case "/post/notice":
      return out(json, await postNotice(db, nick.id));
    case "/post/notice-seen":
      return out(json, await postNoticeSeen(db, body, nick.id, now));
  }
  return json({ error: "無い道" }, 404);
}
