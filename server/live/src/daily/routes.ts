/**
 * デイリーの口の振り分け (設計図 D-56・D-59)。index.ts の handle から呼ぶ。デイリーの道でなければ null。
 * 相場の写し (お題の prices) は KV の "ranking" (相場のランキングの表) から今の形を作る (market.ts の marketJsonOf、engine.md E-07)
 */
import type { Env } from "../types";
import { marketJsonOf } from "../market";
import { dailyBox, dailyBoxStatus, dailyGiveup, dailyJson, dailyMine, dailyNote, dailyRecipe, dailyStart, dailySubmit, dailyTitle } from "./api";
import { notifyBox } from "./box-notify";
import { dailyLive, pruneDailyLive } from "./live";
import { nickPost } from "./nick";
import { dailyView } from "./views";
import { dailyPastDay, dailyPastList } from "./past";
import { dayNoOf, noOfId } from "./time";
import { rollJson, rollPost } from "./roll";
import { notifyTopics } from "./topic-notify";

type Json = (body: unknown, status?: number, extra?: Record<string, string>) => Response;
/** GET /daily.json の端のキャッシュ (D-56)。今日の伏せは誰にでも同じなので全員で 1 つ */
const DAILY_TTL = 60;

export async function dailyRoute(req: Request, env: Env, url: URL, ctx: ExecutionContext, json: Json, keyOk: () => boolean, _marketKey: string): Promise<Response | null> {
  const p = url.pathname;
  if (!p.startsWith("/daily")) return null;
  if (p === "/daily/fetch.json") return null; // 週の取得の結果 (index.ts、ninja/job.ts)
  const db = env.LOGS;
  if (!db) return json({ error: "置き場が無い" }, 500);
  const now = Date.now();
  const prices = () => marketJsonOf(env);

  if (req.method === "GET" && p === "/daily.json") {
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const key = new Request(`${url.origin}/daily.json`, { method: "GET" });
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return hit;
    const body = (await dailyJson(db, now, await prices())) as { week: Array<{ today: boolean; t: unknown }> };
    // 流しそびれたお題の知らせを拾う (D-85b: 台本が回らず、いま予定から出した日・台本が口を叩き損ねた日)。覚えが切れた時だけ通るので 1 分に 1 回ほど
    ctx.waitUntil(notifyTopics(env, now).then(() => undefined).catch(() => undefined));
    // 今日のお題がまだ無い時 (16:00 の台本の前) は覚えない。出た後の形だけ 60 秒覚える
    const ready = body.week.some((d) => d.today && d.t);
    const res = json(body, 200, { "cache-control": ready ? `public, max-age=${DAILY_TTL}` : "no-store" });
    if (cache && ready) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
  if (req.method === "GET" && p === "/daily/recipe.json") {
    const c = url.searchParams.get("course");
    const out = await dailyRecipe(db, url.searchParams.get("id") ?? "", url.searchParams.get("name") ?? "", now, c === "easy" || c === "hard" ? c : null); // course = 2 コースの人の行を選ぶ (D-39f)
    // 締めた日の行は変わらない (称号・検算で外れるのは締めの時だけ) ので 1 日覚えさせる。今日の分は安い提出で替わるので 60 秒、誤りは覚えない
    const closed = (noOfId(url.searchParams.get("id") ?? "") ?? Infinity) < dayNoOf(now);
    return json(out, "error" in out ? 400 : 200, { "cache-control": "error" in out ? "no-store" : `public, max-age=${closed ? 86400 : 60}` });
  }
  if (req.method === "GET" && p === "/daily/past.json") {
    // 過去のお題 (D-50m)。締めた日は変わらないので端で長めに覚える (Worker の上限 Y-84 に響かないよう、同じ URL は 1 回だけ D1 を読む)。
    // 一覧は 16:00 に 1 日増えるだけなので 1 時間、1 日分は閲覧の数だけ動くので 1 日。誤りは覚えない
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const key = new Request(url.toString(), { method: "GET" });
    const hit = cache ? await cache.match(key) : undefined;
    if (hit) return hit;
    const id = url.searchParams.get("id");
    const out = id ? await dailyPastDay(db, id, now) : await dailyPastList(db, now, url.searchParams.get("before"));
    const bad = "error" in out;
    const res = json(out, bad ? 400 : 200, { "cache-control": bad ? "no-store" : `public, max-age=${id ? 86400 : 3600}` });
    if (cache && !bad) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
  if (req.method === "GET" && p === "/daily/box.json") return json(await dailyBoxStatus(db, (url.searchParams.get("ids") ?? "").split(",")), 200, { "cache-control": "no-store" });
  if (req.method === "GET" && p === "/daily/roll.json") {
    if (!keyOk()) return json({ error: "key が違う" }, 403);
    const day = url.searchParams.get("day");
    if (day !== null && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: "day=YYYY-MM-DD" }, 400);
    return json(await rollJson(db, now, day), 200, { "cache-control": "no-store" });
  }
  if (req.method !== "POST") return json({ error: "無い道" }, 404);
  // お題が決まったら #日報・報告 に 1 通 (D-85b)。15:00 の台本は --d1 で D1 に直に書くので、書いた後にここを叩く。体は読まず、D1 のお題で流していない物だけ流す (誰が叩いても 1 つのお題で 1 通まで)
  if (p === "/daily/topic-ping") return json({ ok: true, sent: await notifyTopics(env, now).catch(() => []) });
  // 誰でも書ける口は 64KB まで。鍵つきの /daily/topic は週の型 (300 件ほどで 100KB) を一度に書くので 1MB まで (11-06)。/daily/submit は木 1MB (D-56) が JSON の文字列に入って " が \" に膨らむ分も見て 2MB (11-27)
  if (Number(req.headers.get("content-length") ?? 0) > (p === "/daily/topic" ? 1024 : p === "/daily/submit" ? 2048 : 64) * 1024) return json({ error: "large" }, 413);
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
    if (!body || typeof body !== "object") throw new Error();
  } catch {
    return json({ error: "JSON ではない" }, 400);
  }
  const ip = req.headers.get("cf-connecting-ip") ?? "?";
  // 誰でも書ける口は 1 IP 1 分 60 回まで (Cloudflare Rate Limiting、Y-94・オーナー 11-22 ア)。鍵つきの /daily/topic は外す。binding が無い手元・テストは制限なし
  if (p !== "/daily/topic" && env.DAILY_RL && !(await env.DAILY_RL.limit({ key: ip })).success) return json({ error: "busy" }, 429);
  switch (p) {
    case "/daily/nick":
      return json(await nickPost(db, body, ip, now));
    case "/daily/start":
      return json(await dailyStart(db, body, now, await prices()));
    case "/daily/mine":
      return json(await dailyMine(db, body, now));
    case "/daily/submit":
      return json(await dailySubmit(db, body, now));
    case "/daily/note":
      return json(await dailyNote(db, body, now));
    case "/daily/giveup":
      return json(await dailyGiveup(db, body, now));
    case "/daily/title":
      return json(await dailyTitle(db, body));
    case "/daily/box": {
      const out = await dailyBox(db, body, ip, now);
      if ("error" in out) return json(out);
      // 届いた投稿を Discord に 1 件 (D-20b)。行き先はクラフト箱のチャンネル (秘密 BOX_WEBHOOK)、無ければ要望と同じ。投稿した人の名前は画面には返さない
      // 絵の元 (card) があれば品の絵を付ける (D-20c)。絵を作る先は配信のサーバー (手元の試しだけ BOX_CARD_ORIGIN で替える)
      const { by, card, ...pub } = out;
      ctx.waitUntil(notifyBox((env as { BOX_WEBHOOK?: string }).BOX_WEBHOOK || env.DISCORD_WEBHOOK, pub, by, fetch, card, (env as { BOX_CARD_ORIGIN?: string }).BOX_CARD_ORIGIN || undefined).then(() => undefined));
      return json(pub);
    }
    case "/daily/live":
      return json(await dailyLive(db, body, now));
    case "/daily/view":
      // 順位のレシピを開いた記録 (D-50e)。表がまだ無いサーバーでは置かずに返す (画面は返りを見ない)
      return json(await dailyView(db, body, ip, now).catch(() => ({ ok: false })));
    case "/daily/topic":
      if (!keyOk()) return json({ error: "key が違う" }, 403);
      {
        const out = await rollPost(db, body, await prices());
        // お題・締めを書いたら、覚えていた GET /daily.json を捨てる (16:00 直後に前の形が 60 秒残らないように)
        const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
        if (cache) ctx.waitUntil(cache.delete(new Request(`${url.origin}/daily.json`, { method: "GET" })).then(() => undefined));
        // 16:00 の台本のついでに、30 日より前の挑戦中の動作の列を空にする (D-57b。表がまだ無いサーバーでは何もしない)
        ctx.waitUntil(pruneDailyLive(db, now).catch(() => undefined));
        // お題を書いたら #日報・報告 に 1 通 (D-85b)
        if ((out as { done?: string[] }).done?.includes("topic")) ctx.waitUntil(notifyTopics(env, now).then(() => undefined).catch(() => undefined));
        return json(out);
      }
  }
  return json({ error: "無い道" }, 404);
}
