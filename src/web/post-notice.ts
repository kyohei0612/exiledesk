/**
 * post-notice.ts — 人の記事にコメントが付いたら書いた人に知らせる (設計図 post.md P-79b、スイッチ postNotify、要望 d4676ce8 猫ごたつさん 12-09)。
 * 形 (オーナー 12-09「通知はポップアップでお知らせのタイトルで表示させようか強制で届いた瞬間にお知らせできるように」):
 *   要望の返事・全体アナウンスと同じ飛び出す窓 (題「お知らせ」)。開いている間に付いたら、その場 (次に押した時) で出す。開いていない時は次に開いた時。
 * 聞く時: 開いた時に 1 回 + 今の合図の読み (force-update.ts の readSignal = 押した時、前から 1 分以上) と同じ拍。押していない間・裏のタブは聞かない (Y-100)。
 *   聞くのはこの端末にデイリーの名前 (D-52) があり、出した記事がある名前だけ (書き手は少ない)。出した記事の無い名前・名前が通らない・口が閉じている時は 24 時間に 1 回。
 *   記事の口 (post-api.ts、daily-api を連れてくる) は聞く時だけ読み込む (最初の束を重くしない)。
 * 押すとその記事のコメント (#comments) へ。閉じる・記事を押すで見た事にする (サーバーの最後に見た時刻 = 見せた一番新しいコメントの時刻。後から付いた物は次に出る)。
 * 書いた人: サーバー管理人 (12-09、差分をデザインの持ち場へ)
 */
import { shallowRef } from "vue";
import { flag } from "./release-flags";

export interface NoticePost { id: string; title: string; n: number; last: number }
export interface NoticeView { n: number; posts: NoticePost[]; last: number }

const KEY = "exiledesk.post.notice";
const NICK_KEY = "exiledesk.daily.v4"; // デイリーの控え (daily-api.ts の KEY)。名前があるかだけ見る
/** 出した記事がある名前: 合図の読みの拍 (1 分) より短くは聞かない */
const GAP_MS = 55e3;
const NONE_GAP_MS = 24 * 3600e3;

/** まだ見ていない知らせ (出す物)。null = 無い */
export const noticePending = shallowRef<NoticeView | null>(null);

function hasNick(): boolean {
  try {
    const j = JSON.parse(localStorage.getItem(NICK_KEY) ?? "null") as { nick?: { id?: unknown; code?: unknown } } | null;
    return typeof j?.nick?.id === "string" && typeof j?.nick?.code === "string";
  } catch { return false; }
}
function lastAsk(): { at: number; none: boolean } {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at?: unknown; none?: unknown } | null;
    return { at: typeof j?.at === "number" ? j.at : 0, none: j?.none === true };
  } catch { return { at: 0, none: false }; }
}
function keepAsk(at: number, none: boolean): void {
  try { localStorage.setItem(KEY, JSON.stringify({ at, none })); } catch { /* 覚えられなくても次に聞くだけ */ }
}

let asking = false;
/** 聞く (開いた時・合図の読みの拍)。force = 間を見ない (開発の確かめ用 ?postNotice) */
export async function pollNotice(force = false): Promise<void> {
  if (asking || !flag("postNotify") || !hasNick()) return;
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
  const now = Date.now(), k = lastAsk();
  if (!force && now - k.at < (k.none ? NONE_GAP_MS : GAP_MS)) return;
  asking = true;
  try {
    const api = await import("../views/post/post-api");
    if (api.POST_FAKE) return; // 偽の口の開発では聞かない
    keepAsk(now, k.none);
    const r = await api.postNotice();
    if (api.isErr(r)) { if (r.error !== "net") keepAsk(now, true); return; } // 名前が通らない・口が閉じている (404) は 24 時間あける
    keepAsk(now, !r.has);
    noticePending.value = r.n > 0 && r.posts.length ? { n: r.n, posts: r.posts, last: Math.max(...r.posts.map((p) => p.last)) } : null;
  } finally { asking = false; }
}

/** 見た (閉じる・記事を押す)。サーバーの最後に見た時刻を進める */
export async function markNoticeSeen(): Promise<void> {
  const v = noticePending.value;
  noticePending.value = null;
  if (!v) return;
  const api = await import("../views/post/post-api");
  await api.postNoticeSeen(v.last);
}

/** その記事のコメントの所 (本番は同じ所、開発は VITE_BLOG_BASE か exiledesk.com) */
export async function noticeUrl(id: string): Promise<string> {
  const api = await import("../views/post/post-api");
  return api.blogUrl(`/blog/u/${encodeURIComponent(id)}/#comments`);
}
