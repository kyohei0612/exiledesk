/**
 * 人の記事の投稿を Discord に 1 通 (設計図 post.md P-36、クラフト箱の box-notify.ts と同じ形 = payload_json、失敗しても投稿は済んでいるので投げない)。
 * 行き先は秘密 POST_WEBHOOK、無ければ DISCORD_WEBHOOK。IP は送らない。訳の言葉は P-37 のコードから作る (④)
 */
import type { Fetch } from "../types";
import { splitLinks } from "./check";
import { plainChars } from "./model";
import type { PostRow } from "./model";

/** 読むページの置き場 (配信のサーバー。手元の試しだけ呼ぶ側が替える) */
export const POST_ORIGIN = "https://exiledesk.com";

/** P-37 の訳のコード → Discord の文 (画面の文は i18n、デザイン部長) */
const WHY_JA: Record<string, string> = {
  tag: "タグ (初心者向け・上級者向け・稼ぎ紹介のどれか)", title: "題 (1〜全角 40 字)", "too-short": "本文が短い (200 字未満)", "too-long": "本文が長い (40,000 字超)", "bad-word": "悪口の表の言葉",
  links: "リンク (外へは 5 本・記事へは 20 本まで・http / https だけ)", images: "画像 (20 枚まで・この記事の画像だけ)", markup: "使えない書き方 (:::・<svg)",
};

export type PostNote = { row: PostRow; author: string; status: "pending" | "no" | "published"; rePending: boolean; why: string[]; first: boolean; wasPub?: boolean; imageCount: number };

/** Discord に出す文 (2000 字まで) */
export function postContent(p: PostNote, origin = POST_ORIGIN): string {
  const r = p.row;
  const jst = new Date((r.submitted_at ?? Date.now()) + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  const kind = p.wasPub ? "出した記事の直し" : p.first ? "初めての投稿" : "投稿し直し";
  const state = p.why.length
    ? `✕ 落ちた: ${p.why.map((w) => WHY_JA[w] ?? w).join("・")}${p.wasPub ? " (出した版のまま)" : ""}`
    : `✓ 機械の確かめを通った → ${p.wasPub ? "出し直した" : "出した"} (P-34。止める時は管理画面の記事か \`node scripts/blog-post-review.mjs <id> hide "訳"\`)`;
  return [
    `**📝 人の記事** 👤 **${p.author.slice(0, 40)}** · ${jst} JST · ${kind}`,
    `**${r.title.slice(0, 120) || "(題なし)"}**`,
    `言語 ${r.lang} · 本文 ${plainChars(r.md)} 字 · 画像 ${p.imageCount} 枚 · 外へのリンク ${splitLinks(r.md).outside.length} 本 · 記事へのリンク ${splitLinks(r.md).posts.length} 本`,
    state,
    `${origin}/blog/u/${r.id}/`,
  ].join("\n").slice(0, 1900) + `\n-# 記事の id ${r.id}`;
}

/** 1 通流す。流せたら true (webhook が無い・失敗は false、投げない) */
export async function notifyPost(webhook: string | undefined, p: PostNote, fetchFn: Fetch = fetch, origin = POST_ORIGIN): Promise<boolean> {
  const hook = (webhook ?? "").trim();
  if (!hook) return false;
  try {
    const form = new FormData();
    form.append("payload_json", JSON.stringify({ content: postContent(p, origin), allowed_mentions: { parse: [] } }));
    const r = await fetchFn(hook, { method: "POST", body: form });
    return r.ok;
  } catch { return false; }
}
