/**
 * post-seen.ts — 新しい記事の印 (post.md P-29) の判定だけ (import 無し、見張り scripts/check-post-plus.mjs が直に読む)。この端末で前に見た時より後に出た記事を、開いた時に 1 回だけ光らせる。
 * 端末に「見た一番新しい記事の出した時刻」(localStorage exiledesk.blog.seen) を置くだけ (名前・ログインは要らない)。
 * 欄が list.json を読んだ所で markNew を呼ぶ → 新しい記事の id を返し、時刻を一番新しい記事へ進める (次に開いた時はもう光らない)。
 * 同じページの間に 2 回呼ばれても (言語の切り替え・欄の作り直し) 最初に読んだ時刻で比べる (光りが途中で消えない)。
 * 光らせた id は sessionStorage exiledesk.blog.newIds にも残し、同じ回のブログの一覧 (/blog/) のカードも同じ印を出せるようにする。
 * 初めての端末 (時刻が無い) は光らせず時刻だけ置く (全部が新しいと言わない)
 */
const SEEN = "exiledesk.blog.seen";
const IDS = "exiledesk.blog.newIds";

/** このページを開いた時に読んだ時刻 (null = まだ読んでいない、-1 = 初めての端末) */
let base: number | null = null;

function readBase(): number {
  if (base !== null) return base;
  try {
    const v = Number(localStorage.getItem(SEEN));
    base = localStorage.getItem(SEEN) !== null && Number.isFinite(v) ? v : -1;
  } catch { base = -1; }
  return base;
}

/** 出した記事の並び → 前に見た時より後の記事の id (初めての端末は空)。時刻を進め、光らせた id を回の控えに足す */
export function markNew(posts: readonly { id: string; publishedAt: number }[]): Set<string> {
  const b = readBase();
  const top = Math.max(0, ...posts.map((p) => (Number.isFinite(p.publishedAt) ? p.publishedAt : 0)));
  const fresh = b < 0 ? [] : posts.filter((p) => p.publishedAt > b).map((p) => p.id);
  try {
    const was = Number(localStorage.getItem(SEEN));
    if (top > 0 && !(was >= top)) localStorage.setItem(SEEN, String(top));
    if (fresh.length) {
      const old = JSON.parse(sessionStorage.getItem(IDS) ?? "[]") as unknown;
      const keep = new Set([...(Array.isArray(old) ? old.filter((x): x is string => typeof x === "string") : []), ...fresh]);
      sessionStorage.setItem(IDS, JSON.stringify([...keep].slice(-50)));
    }
  } catch { /* 控えを置けない端末は光らせるだけ */ }
  return new Set(fresh);
}
