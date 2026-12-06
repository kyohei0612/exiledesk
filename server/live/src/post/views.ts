/**
 * 人の記事の閲覧数 (設計図 post.md P-79、12-06)。live の 1 時間おきの cron が呼ぶ (index.ts の scheduled)。Worker の回数も読むたびの書きも増やさない (Y-100・Y-73):
 *   人の記事の読むページの /blog/blog.js が送る記録 (screen の to = "blog:u:<id>:<言語>"、端末が 1 時間に 1 回まとめて /log へ) を、
 *   記録の D1 (LOGS の logs) から受けた日 (logs.day = 日本時間) ごとに読み、記事ごとに端末の印 (uid) の数 = 1 端末 1 日 1 回 で数える。
 *   記事の D1 (POSTS) には、数が変わった記事だけ blog_post_views (記事・日) と blog_posts.views (合計) を書く。
 *   数えるのは今日と、日本時間 3 時までは昨日も (日の終わりに届いた分)。記録しない端末・開発版・ロボットは記録が無いので数えない。
 *   出す記事 (published) だけ数える。スイッチ POST_REACT=1 の時だけ (P-78 と同じ)
 */
import type { Env } from "../types";

const RE_TO = /^blog:u:([A-Za-z0-9]{10}):/;
const jstDay = (ms: number): string => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

/** 記録の 1 行 (送る形は scripts/_blog-client.js の body) → この行で読まれた記事 id */
export function postsInLog(body: string): { uid: string; ids: string[] } | null {
  let j: { uid?: unknown; recs?: unknown };
  try { j = JSON.parse(body); } catch { return null; }
  if (typeof j.uid !== "string" || !j.uid || !Array.isArray(j.recs)) return null;
  const ids = new Set<string>();
  for (const r of j.recs as { k?: unknown; d?: { to?: unknown } }[]) {
    if (r?.k !== "screen" || typeof r.d?.to !== "string") continue;
    const m = RE_TO.exec(r.d.to);
    if (m) ids.add(m[1]!);
  }
  return { uid: j.uid, ids: [...ids] };
}

/** 1 日分: 記事 id → 端末の数 */
export async function countDay(logs: D1Database, day: string): Promise<Map<string, number>> {
  const rows = (await logs.prepare(`SELECT body FROM logs WHERE day = ? AND app = 'web' AND body LIKE '%"to":"blog:u:%'`).bind(day).all<{ body: string }>()).results;
  const seen = new Map<string, Set<string>>();
  for (const r of rows) {
    const x = postsInLog(r.body);
    if (!x) continue;
    for (const id of x.ids) (seen.get(id) ?? seen.set(id, new Set()).get(id)!).add(x.uid);
  }
  return new Map([...seen].map(([id, s]) => [id, s.size]));
}

/** cron から。返り = 書いた記事の数 */
export async function countViews(env: Env, now: Date): Promise<number> {
  if (env.POST_REACT !== "1" || !env.LOGS || !env.POSTS) return 0;
  const db = env.POSTS, t = now.getTime();
  const days = [jstDay(t), ...(new Date(t + 9 * 3600e3).getUTCHours() < 3 ? [jstDay(t - 86400e3)] : [])];
  let wrote = 0;
  for (const day of days) {
    const counts = await countDay(env.LOGS, day);
    if (!counts.size) continue;
    const ids = [...counts.keys()];
    const [pub, had] = await Promise.all([
      db.prepare(`SELECT id FROM blog_posts WHERE status = 'published' AND id IN (${ids.map(() => "?").join(", ")})`).bind(...ids).all<{ id: string }>(),
      db.prepare(`SELECT post_id, n FROM blog_post_views WHERE day = ? AND post_id IN (${ids.map(() => "?").join(", ")})`).bind(day, ...ids).all<{ post_id: string; n: number }>(),
    ]);
    const before = new Map(had.results.map((r) => [r.post_id, r.n]));
    const change = pub.results.map((r) => r.id).filter((id) => before.get(id) !== counts.get(id));
    for (let i = 0; i < change.length; i += 40) {
      await db.batch(change.slice(i, i + 40).flatMap((id) => [
        db.prepare("INSERT INTO blog_post_views (post_id, day, n) VALUES (?, ?, ?) ON CONFLICT (post_id, day) DO UPDATE SET n = excluded.n").bind(id, day, counts.get(id)!),
        db.prepare("UPDATE blog_posts SET views = (SELECT coalesce(sum(n), 0) FROM blog_post_views WHERE post_id = ?1) WHERE id = ?1").bind(id),
      ]));
    }
    wrote += change.length;
  }
  return wrote;
}
