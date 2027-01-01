/**
 * exiledesk-live: Web 版のサーバー (Cloudflare Worker、無料枠)。
 *
 *   scheduled (1 時間おき) … 相場 (poe.ninja → KV "ranking"、engine.md E-07)。8 時間おきに YouTube / Twitch に問い合わせ → KV "state" に LiveState を書く (配信の見張り)
 *   scheduled (毎朝 9:00 JST) … 要望の画像の掃除 (90 日)・D1 が 400 MB を超えたら古い日の記録から消す (logs-prune.ts。無料は 1 つの D1 が 500 MB、12-05 に 3 GB から直した)
 *   scheduled (毎朝 9:03 JST) … Discord を読むだけの Bot (discord.ts。管理画面を開いた時・取り直しは POST /discord/pull)。数字の日報・記録の件数を Discord に流すのは 10-26 にやめた (#日報 は AI の評価と見解の全文だけ = ai-review.ts)
 *   GET  /live.json        … 配信の状態 (CORS 許可、60 秒キャッシュ)。サイトはこれを読むだけ
 *   GET  /ranking.json     … 相場のランキングの表 (KV "ranking"、次の取り直しの 7 分後まで覚える。Y-51)
 *   GET  /ranking-history.json?id=… … 1 品の値段の推移 (KV "ranking-hourly"・"ranking-daily"、端のキャッシュ。engine.md E-07)
 *   GET  /uniques.json     … ユニークの相場の表 (KV "uniques:0"・"uniques:1" を読み直さずに並べる。専用の cron が毎時 30 分・45 分に半分ずつ作る。アプリのタブ「ユニーク」= app.md A-19b)
 *   POST /feedback         … 要望・バグ (KV に 90 日 + Discord、画像は D1)。返事への返事は replyTo に元の要望の id (U-36)。GET /feedback.json(ヘッダー x-exiledesk-key) で一覧
 *   POST /feedback/<id>/images … 後から画像を足す (送った端末だけ)。GET /feedback/image/<画像 id>(ヘッダー x-exiledesk-key) で見る
 *   POST /event            … 操作の印 (Analytics Engine)。日報の「段階と離脱」「どこから」「端末」の元
 *   POST /log              … 分析用の記録 (D1、logs.ts)。GET /logs/day?day= (ヘッダー x-exiledesk-key) で取り出す
 *   POST /discord/pull     … Discord を今読む (管理画面を開いた時・取り直し、discord.ts の pullDiscordNow。全体で 2 分に 1 回)
 *   POST /ai-review/flush  … D1 の ai_review に置かれた AI の評価と見解を #日報 へ流す (ai-review.ts)
 *   GET  /refresh(ヘッダー x-exiledesk-key)    … 配信の見張りを今すぐ
 *   GET  /daily.json・POST /daily/nick・/daily/start・/daily/submit・/daily/title・/daily/giveup・/daily/box・GET /daily/box.json?ids= … GET /daily/recipe.json?id=&name= (締めた日の順位の行のレシピ)・デイリー (daily/、設計図 D-56)
 *   GET  /daily/roll.json・POST /daily/topic (ヘッダー x-exiledesk-key) … 16:00 の切り替えの台本 (scripts/daily-roll.mjs) が読む・書く (D-59)
 *   GET  /daily/fetch.json?week=(ヘッダー x-exiledesk-key) … デイリーの週の取得の結果と型の材料 (ninja/job.ts、Y-53)。16:00 の生成の側が読む
 *   POST /post/mine・get・save・submit・image・image-delete・delete・GET /post/list.json … 人の記事 (post/、設計図 post.md ⑥-1)。BLOG_POST=1 の時だけ (スイッチ blogPost)
 *   POST /post/like・comment・comment-delete・GET /post/comments … 人の記事のいいね・コメント (post/react.ts、P-70〜P-76)。POST_REACT=1 の時だけ (スイッチ postReact)
 *   POST /post/notice・notice-seen … 自分の記事に付いたコメントの知らせと既読 (post/notice.ts、P-79b)。POST_REACT=1 の時だけ (画面はスイッチ postNotify)
 *   GET  /health
 *
 * 見る人が何人いても YouTube / Twitch への問い合わせは 8 時間に 1 回なので、無料枠 (Workers 10 万/日、KV 読み 10 万/日・書き 1,000/日、
 * YouTube 1 万点/日) に収まる。アイコン (アバター) は 1 日 1 回だけ取り直す。1 回ごとの記録はダッシュボードの「ログ」(reqLog)
 */
import { forgetUid, forgottenUids, UID_RE } from "./forget";
import channelsJson from "../channels.json";
import { buildState } from "./state";
import { fetchTwitch, fetchTwitchAvatars, getAppToken, twitchChannels } from "./twitch";
import { fetchYoutube, fetchYoutubeAvatars, type Latest, youtubeChannels } from "./youtube";
import { getImage, MAX_IMAGES, notifyImagesDiscord, parseImages, pruneImages, saveImages } from "./feedback-images";
import { allowIp, allowTreeStop, FEEDBACK_ID_RE, isTreeStopBug, getFeedback, getReplies, listFeedback, notifyDiscord, parseFeedback, versionTag, saveFeedback, saveReply, type Feedback } from "./feedback";
import { DATASET, parseBatch, sql, writeEvents } from "./events";
import { dayLogs, saveLog, visitsBetween, visitsByHour } from "./logs";
import { visitDrop } from "./visit-watch";
import { pruneLogsDaily } from "./logs-prune";
import { alert, reqLog, yesterdayJst } from "./monitor";
import { DISCORD_CRON, pullDiscord, pullDiscordNow } from "./discord";
import { flushAiReview } from "./ai-review";
import { historyResponse } from "./market/history";
import { MARKET_CRON, RANKING_KEY, refreshMarket, secondsUntilNextMarket } from "./market";
import { refreshUniques, secondsUntilNextUniques, uniquesBody, UNIQUES_CRON } from "./market/uniques";
import { compare, exportSessions } from "./sim";
import { fetchItemsJson } from "./ninja/job";
import { dailyRoute } from "./daily/routes";
import { postRoute } from "./post/routes";
import { countViews } from "./post/views";
import type { ChannelDef, Env, Fetch, LiveState } from "./types";

const STATE_KEY = "state";
const AVATARS_KEY = "avatars";
const AVATAR_TTL = 24 * 3600 * 1000;

export const CHANNELS: ChannelDef[] = (channelsJson as { channels: ChannelDef[] }).channels;

interface AvatarRow { at: number; byId: Record<string, string> }

/** アイコンは 1 日 1 回。取れなければ前の物のまま */
async function avatarsOf(env: Env, channels: readonly ChannelDef[], fetchFn: Fetch, errors: string[], now: number): Promise<Map<string, string>> {
  const cached = (await env.LIVE.get(AVATARS_KEY, "json")) as AvatarRow | null;
  if (cached && now - cached.at < AVATAR_TTL) return new Map(Object.entries(cached.byId));
  const byId: Record<string, string> = { ...(cached?.byId ?? {}) };
  try {
    const yt = youtubeChannels(channels);
    if (yt.length && env.YOUTUBE_API_KEY) {
      const m = await fetchYoutubeAvatars(yt.map((c) => c.youtubeChannelId!), env.YOUTUBE_API_KEY, fetchFn);
      for (const c of yt) { const u = m.get(c.youtubeChannelId!); if (u) byId[c.id] = u; }
    }
    const tw = twitchChannels(channels);
    if (tw.length && env.TWITCH_CLIENT_ID && env.TWITCH_CLIENT_SECRET) {
      const token = await getAppToken(env.LIVE, env.TWITCH_CLIENT_ID, env.TWITCH_CLIENT_SECRET, fetchFn, now);
      const m = await fetchTwitchAvatars(tw.map((c) => c.twitchLogin!), env.TWITCH_CLIENT_ID, token, fetchFn);
      for (const c of tw) { const u = m.get(c.twitchLogin!.toLowerCase()); if (u) byId[c.id] = u; }
    }
    await env.LIVE.put(AVATARS_KEY, JSON.stringify({ at: now, byId } satisfies AvatarRow));
  } catch (e) {
    errors.push(`avatars: ${String(e)}`);
  }
  return new Map(Object.entries(byId));
}

/** 1 回分: 調べて KV に書く。テストから fetch と時刻を差し替えられる。気になる所があれば Discord に (6 時間に 1 回) */
export async function refresh(env: Env, channels: readonly ChannelDef[] = CHANNELS, fetchFn: Fetch = fetch, now = new Date()): Promise<LiveState> {
  const t0 = Date.now();
  const errors: string[] = [];
  const latest = new Map<string, Latest>();
  const [yt, tw, avatars] = await Promise.all([
    fetchYoutube(channels, env.YOUTUBE_API_KEY, fetchFn, errors, latest),
    fetchTwitch(channels, env, env.LIVE, fetchFn, errors),
    avatarsOf(env, channels, fetchFn, errors, now.getTime()),
  ]);
  const state = buildState(channels, new Map([...yt, ...tw]), avatars, errors, now, latest);
  await env.LIVE.put(STATE_KEY, JSON.stringify(state));
  console.log(JSON.stringify({ job: "refresh", live: state.live.length, upcoming: state.upcoming.length, errors: errors.length, ms: Date.now() - t0 }));
  // 配信 (ライブ) はもう見ていない (最新動画だけ)。取れなかった時はログだけで、異常の通知・日報には出さない (2026-10-11 オーナー)
  if (errors.length) console.warn("exiledesk-live:", errors.join(" | "));
  return state;
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type" };

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...CORS, ...extra } });

/**
 * オーナー用の合言葉は ヘッダー x-exiledesk-key で受ける (2026-10-15 セキュリティの点検: 前の ?key= は URL ごと Cloudflare のログに残るおそれがあった)。
 * 長さの違いや途中の一致で時間が変わらないよう、全部の文字を比べる
 */
const keyOk = (env: Env, req: Request): boolean => {
  const want = env.REFRESH_KEY ?? "", got = req.headers.get("x-exiledesk-key") ?? "";
  if (!want || got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
};

async function handle(req: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  // デイリー (クラフト挑戦状) の口 (daily/routes.ts、設計図 D-56・D-59)
  const daily = await dailyRoute(req, env, url, ctx, json, () => keyOk(env, req), RANKING_KEY);
  if (daily) return daily;
  // 人の記事の口 (post/routes.ts、設計図 post.md ⑥-1)。道の名前はここに並べる (受け口の表 gates.ts の G2 が index.ts を読む)
  switch (url.pathname) {
    case "/post/mine": case "/post/get": case "/post/save": case "/post/submit":
    case "/post/image": case "/post/image-delete": case "/post/og": case "/post/delete": case "/post/list.json":
    case "/post/like": case "/post/comments": case "/post/comment": case "/post/comment-delete":
    case "/post/notice": case "/post/notice-seen":
      return postRoute(req, env, url, ctx, json);
  }
  // AI の評価と見解の全文を #日報 へ (ai-review.ts)。D1 に置いた物を流すだけで中身は受け取らない
  if (url.pathname === "/ai-review/flush" && req.method === "POST") return json(await flushAiReview(env));
  // 管理画面を開いた時・取り直しに Discord を今読む (Y-46b)。鍵なし・体を読まない・全体で 2 分に 1 回
  if (url.pathname === "/discord/pull" && req.method === "POST") return json(await pullDiscordNow(env));
  // Y-64 Y-102 窓なしの Chrome (部長たちの確かめ) の分析の記録は置かない (10-24 オーナー「2 で」。記録に UA が無く後から見分けられないため、受ける時に外す)
  if ((url.pathname === "/log" || url.pathname === "/event") && req.method === "POST" && /HeadlessChrome/.test(req.headers.get("user-agent") ?? "")) return json({ ok: true, n: 0 });
  // 操作の印 (Web 版の track.ts が sendBeacon でまとめて送る)
  if (url.pathname === "/event" && req.method === "POST") {
    let body: unknown;
    try { body = await req.json(); } catch { return json({ error: "JSON ではない" }, 400); }
    const b = parseBatch(body);
    if (!b) return json({ error: "形が違う" }, 400);
    // 記録しない端末の分は置かない (forget.ts)
    if ((await forgottenUids(env)).includes(b.uid)) return json({ ok: true, n: 0 });
    const country = (req as Request & { cf?: { country?: string } }).cf?.country ?? "";
    return json({ ok: true, n: writeEvents(env, b, country) });
  }
  // 分析用の記録 (log-sender.ts がまとめて送る。中身は解かずに D1 へ)
  if (url.pathname === "/log" && req.method === "POST") {
    const text = await req.text();
    // 記録しない端末の分は置かない (forget.ts)。uid は送る側が先頭近くに置く
    const uid = /"uid":"([A-Za-z0-9_-]{6,40})"/.exec(text.slice(0, 300))?.[1];
    if (uid && (await forgottenUids(env)).includes(uid)) return json({ ok: true });
    const country = (req as Request & { cf?: { country?: string } }).cf?.country ?? "";
    // 操作の印は最後の "__ev" に乗ってくる (2026-10-10 /event と 1 本に)。切り取って Analytics Engine へ、残りを D1 へ
    let body = text;
    const at = text.lastIndexOf(',"__ev":');
    if (at > 0 && text.endsWith("}")) {
      // 1 訪問分 (前の形) か、端末に溜めた訪問ごとの配列 (2026-10-10 1 時間に 1 回まとめて送る形)
      try {
        const raw = JSON.parse(text.slice(at + 8, -1)) as unknown;
        for (const one of (Array.isArray(raw) ? raw : [raw]).slice(0, 50)) { const b = parseBatch(one); if (b) writeEvents(env, b, country); }
      } catch { /* 印は落としてよい */ }
      body = `${text.slice(0, at)}}`;
    }
    // 記録が 0 件 (印だけ) なら D1 には置かない
    if (/"n":0[,}]/.test(body.slice(0, 200))) return json({ ok: true });
    const r = await saveLog(env, body, country);
    return json(r === "ok" ? { ok: true } : { error: r }, r === "ok" ? 200 : 400);
  }
  // この端末を記録しない (「記録しない」をオンにした時に送る側から。今までの記録も消す。forget.ts)
  if (url.pathname === "/forget" && req.method === "POST") {
    let body: unknown;
    try { body = await req.json(); } catch { return json({ error: "JSON ではない" }, 400); }
    const uid = (body as { uid?: unknown })?.uid;
    if (typeof uid !== "string" || !UID_RE.test(uid)) return json({ error: "形が違う" }, 400);
    return json({ ok: true, deleted: await forgetUid(env, uid) });
  }
  // 要望・バグ (Web 版の「要望・バグを送る」)
  if (url.pathname === "/feedback" && req.method === "POST") {
    let body: unknown;
    try { body = await req.json(); } catch { return json({ error: "JSON ではない" }, 400); }
    const p = parseFeedback(body);
    if (!p.ok) return json({ error: p.why }, p.why === "bot" ? 200 : 400);
    const ip = req.headers.get("cf-connecting-ip") ?? "?";
    // シミュの止まりのカードの「不具合を送る」だけ別の数え (3 件続けてまで、4 件目からは 1 分あける。Y-43b)
    const limited = isTreeStopBug(p.kind, p.context) ? await allowTreeStop(env.LIVE, ip) : await allowIp(env.LIVE, ip);
    if (limited) return json(limited, 429, { "retry-after": String(limited.retryAfter) });
    const im = parseImages((body as { images?: unknown }).images);
    if (!im.ok) return json({ error: im.why }, 400);
    const fb: Feedback = { id: crypto.randomUUID().slice(0, 8), at: new Date().toISOString(), kind: p.kind, text: p.text, contact: p.contact, context: p.context, ua: req.headers.get("user-agent") ?? "", ip };
    if (im.images.length && env.LOGS) fb.images = await saveImages(env.LOGS, fb.id, im.images);
    // 返事への返事 (U-36): 元の要望の id を付けて残す。元が残っていなくても受ける (頭が付かないだけ)
    const rt = (body as { replyTo?: unknown }).replyTo;
    if (typeof rt === "string" && FEEDBACK_ID_RE.test(rt)) { fb.replyTo = rt; const parent = await getFeedback(env.LIVE, rt); if (parent) fb.replyHead = parent.text.slice(0, 120); }
    await saveFeedback(env.LIVE, fb);
    if (env.DISCORD_WEBHOOK) ctx.waitUntil(notifyDiscord(env.DISCORD_WEBHOOK, fb, fetch, im.images));
    return json({ ok: true, id: fb.id });
  }
  // 後から画像を足す (返事で「画像を下さい」と頼んだ時)。送った端末 (同じ uid) だけ: { uid, images, text? }
  const addImg = url.pathname.match(/^\/feedback\/([A-Za-z0-9-]{4,16})\/images$/);
  if (addImg && req.method === "POST") {
    let body: unknown;
    try { body = await req.json(); } catch { return json({ error: "JSON ではない" }, 400, CORS); }
    const im = parseImages((body as { images?: unknown }).images);
    if (!im.ok || !im.images.length) return json({ error: im.ok ? "画像が無い" : im.why }, 400, CORS);
    const ip = req.headers.get("cf-connecting-ip") ?? "?";
    const limited = await allowIp(env.LIVE, ip);
    if (limited) return json(limited, 429, { ...CORS, "retry-after": String(limited.retryAfter) });
    const fb = await getFeedback(env.LIVE, addImg[1]!);
    const uid = (body as { uid?: unknown }).uid;
    const owner = (fb?.context as { uid?: unknown } | null)?.uid;
    if (!fb || typeof uid !== "string" || !uid || uid !== owner) return json({ error: "送った端末からだけ足せる" }, 403, CORS);
    if (!env.LOGS) return json({ error: "置き場が無い" }, 500, CORS);
    if ((fb.images?.length ?? 0) + im.images.length > MAX_IMAGES * 3) return json({ error: "画像が多すぎる" }, 400, CORS);
    const text = typeof (body as { text?: unknown }).text === "string" ? ((body as { text: string }).text.trim().slice(0, 1000)) : "";
    fb.images = [...(fb.images ?? []), ...(await saveImages(env.LOGS, fb.id, im.images))];
    if (text) fb.text = `${fb.text}

(画像と一緒に) ${text}`;
    await saveFeedback(env.LIVE, fb);
    if (env.DISCORD_WEBHOOK) ctx.waitUntil(notifyImagesDiscord(env.DISCORD_WEBHOOK, fb.id, text, im.images, fetch, versionTag(fb.context)));
    return json({ ok: true }, 200, CORS);
  }
  // 要望への返事を書く (オーナー側だけ): { id, text, en?, version? }
  if (url.pathname === "/feedback/reply" && req.method === "POST") {
    if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
    let b: { id?: string; text?: string; en?: string; version?: string; askImage?: boolean };
    try { b = await req.json(); } catch { return json({ error: "JSON ではない" }, 400); }
    if (!b.id || !FEEDBACK_ID_RE.test(b.id) || !b.text?.trim()) return json({ error: "id と text が要る" }, 400);
    return json({ ok: true, reply: await saveReply(env.LIVE, b.id, { text: b.text.trim().slice(0, 500), ...(b.en ? { en: b.en.slice(0, 500) } : {}), ...(b.version ? { version: b.version.slice(0, 20) } : {}), ...(b.askImage ? { askImage: true } : {}) }) });
  }
  if (req.method !== "GET") return json({ error: "GET だけ" }, 405);
  // 送った本人が、自分の覚えている要望の id の返事を聞く (送ったことのある人だけが来る)
  if (url.pathname === "/feedback/replies") {
    const ids = (url.searchParams.get("ids") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    return json({ replies: await getReplies(env.LIVE, ids) }, 200, { "cache-control": "no-store", ...CORS });
  }
  // 要望に付いた画像 (オーナー用)
  const img = url.pathname.match(/^\/feedback\/image\/([a-f0-9]{12})$/);
  if (img) {
    if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
    const r = env.LOGS ? await getImage(env.LOGS, img[1]!) : null;
    return r ? new Response(r.data, { headers: { "content-type": r.mime, "cache-control": "no-store" } }) : json({ error: "無い" }, 404);
  }
  // 要望 1 件 (添付ごと)。Discord に付いたファイルと同じ物
  const one = url.pathname.match(/^\/feedback\/([A-Za-z0-9-]{4,16})\.json$/);
  if (one) {
    if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
    const fb = await getFeedback(env.LIVE, one[1]!);
    return fb ? json(fb, 200, { "cache-control": "no-store" }) : json({ error: "無い" }, 404);
  }
  switch (url.pathname) {
    // 開いた時に 1 回だけ読む物をまとめて (配信の情報 + 本日の訪問者)。相場は /ranking.json (12-21 に /boot.json の market の欄を外した、Y-40)
    case "/boot.json": {
      const [live, visitors] = await Promise.all([env.LIVE.get(STATE_KEY, { cacheTtl: 300 }), env.LIVE.get(VISITORS_KEY, { cacheTtl: 300 })]);
      // ブラウザに次の相場の取り直し (毎時 15 分の cron) の少し後まで覚えさせる。同じ人が 1 時間に何回開いてもサーバーに来るのは 1 回 (2026-10-10)
      const untilNext = secondsUntilNextMarket(new Date());
      return new Response(`{"live":${live ?? "null"},"visitors":${visitors ?? "null"}}`, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${untilNext}`, ...CORS } });
    }
    // Y-51 ランキングの表 (KV "ranking"、作るのは market.ts の cron = engine.md E-07)。次の取り直しの 7 分後まで覚えさせる。
    // 表がまだ無ければその場で 1 回取る (前の /boot.json と同じ)。取れなければ 404 (画面は控え /ranking-fallback.json へ)
    case "/ranking.json": {
      let raw = await env.LIVE.get(RANKING_KEY, { cacheTtl: 300 });
      if (!raw) { try { raw = JSON.stringify(await refreshMarket(env)); } catch { raw = null; } }
      if (!raw) return json({ error: "not yet" }, 404, { "cache-control": "no-store" });
      return new Response(raw, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${secondsUntilNextMarket(new Date())}`, ...CORS } });
    }
    // 1 品の値段の推移 (ランキングの行を押すと横の欄に線、engine.md E-07)。1 品ずつ端のキャッシュに次の取り直しの 7 分後まで
    case "/ranking-history.json":
      return historyResponse(url, env, ctx, secondsUntilNextMarket(new Date()), CORS);
    // ユニークの相場 (market/uniques.ts、app.md A-19b)。無い時はその場で取らず 404 (外へ行くのは cron だけ)
    case "/uniques.json": {
      const body = await uniquesBody(env);
      if (!body) return json({ error: "not yet" }, 404, { "cache-control": "no-store" });
      return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${secondsUntilNextUniques(new Date())}`, ...CORS } });
    }
    case "/live.json": {
      const raw = await env.LIVE.get(STATE_KEY);
      if (!raw) return json({ updatedAt: null, live: [], upcoming: [], channels: [], errors: ["まだ 1 回も調べていない (cron か /refresh を待つ)"] }, 200, { "cache-control": "no-store" });
      return new Response(raw, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", ...CORS } });
    }
    case "/logs/day": {
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      const day = url.searchParams.get("day") ?? "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: "day=YYYY-MM-DD" }, 400);
      return new Response(await dayLogs(env, day), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
    }
    case "/daily/fetch.json": {
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      const week = url.searchParams.get("week");
      if (week !== null && !/^\d{4}-\d{2}-\d{2}$/.test(week)) return json({ error: "week=YYYY-MM-DD (月曜)" }, 400);
      return json(await fetchItemsJson(env, week), 200, { "cache-control": "no-store" });
    }
    case "/feedback.json":
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      return json(await listFeedback(env.LIVE), 200, { "cache-control": "no-store" });
    case "/refresh":
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      return json(await refresh(env), 200, { "cache-control": "no-store" });
    // 画面のエラーの全文 (日報は頭の 80 字だけ)。直す時に読む (2026-10-11)。hours = 何時間前から (既定 48)
    case "/errors.json": {
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      const h = Math.min(24 * 14, Math.max(1, Number(url.searchParams.get("hours")) || 48));
      const D = env.EVENTS_DATASET ?? DATASET;
      const rows = await sql(env, `SELECT blob8 AS msg, blob4 AS dev, blob5 AS ref, count(DISTINCT blob2) AS sessions, SUM(_sample_interval) AS n FROM ${D} WHERE timestamp > NOW() - INTERVAL '${h}' HOUR AND blob1 = 'error' GROUP BY msg, dev, ref ORDER BY n DESC LIMIT 50`);
      return json(rows, 200, { "cache-control": "no-store" });
    }
    // KV の使い方 (読み・書き・一覧・消す の回数を日ごと)。無料枠に近づいた時に何が多いか見る (2026-10-11)
    case "/kv-usage.json": {
      if (!keyOk(env, req)) return json({ error: "key が違う" }, 403);
      const days = Math.min(7, Math.max(1, Number(url.searchParams.get("days")) || 2));
      const since = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
      const query = `query($acc: String!, $since: Date!) { viewer { accounts(filter: { accountTag: $acc }) {
        kvOperationsAdaptiveGroups(limit: 200, filter: { date_geq: $since }) { sum { requests } dimensions { date actionType namespaceId } } } } }`;
      const r = await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.CF_ANALYTICS_TOKEN ?? ""}` }, body: JSON.stringify({ query, variables: { acc: env.CF_ACCOUNT_ID, since } }) });
      return json(await r.json(), 200, { "cache-control": "no-store" });
    }
    // 新しい送り方の再現の確かめ (sim.ts)。wrangler.sim.jsonc で動かした時だけ
    case "/__sim/export":
      if (env.SIM !== "1" || !keyOk(env, req)) return json({ error: "not found" }, 404);
      return json(await exportSessions(env, url.searchParams.get("since") ?? "", url.searchParams.get("until") ?? ""));
    case "/__sim/compare":
      if (env.SIM !== "1" || !keyOk(env, req)) return json({ error: "not found" }, 404);
      return json(await compare(env, url));
    case "/health":
      return json({ ok: true, channels: CHANNELS.length, events: !!env.EVENTS, logs: !!env.LOGS, analytics: !!env.CF_ANALYTICS_TOKEN });
    default:
      return json({ error: "not found", paths: ["/live.json", "/ranking.json", "/ranking-history.json?id=", "/uniques.json", "/health", "POST /feedback", "POST /event", "POST /log"] }, 404);
  }
}

/**
 * 訪問者の数 (画面の「本日の訪問者」。2026-10-11 オーナー「1 時間ごとに 9 時からの累積」、10-15 から訪問の回数 = 同じ人の 2 回目も数える。12-29 から数える元は D1 の記録、Y-61)。1 時間おきの cron で 1 回だけ数えて KV に置き、
 * 画面は /boot.json に乗せて受け取る (来た人ごとにサーバーへ聞かない)。昨日の分は日が変わった時に 1 回だけ数える。書くのは 1 時間に 1 回 (見張りの材料の鍵 visitors-watch と合わせて 2 回、Y-44b)
 */
const VISITORS_KEY = "visitors";
interface Visitors { today: number; since: string; at: string; yesterday: number | null; yesterdayFor: string | null }
/**
 * 訪問の急な減りの見張り (Y-44b、visit-watch.ts) の材料は別の鍵に置く (visitors の行は /boot.json が誰にでもそのまま配るので、5 つの欄のまま)。
 * ph = 昨日・一昨日・7 日前の 1 時間ごと (日が変わった時に 1 回だけ数える)、cum = 今日の毎時に配った帯の数、warned = 控えた日 (同じ日は 1 回だけ)。書きは 1 時間に 1 回
 */
const VISITORS_WATCH_KEY = "visitors-watch";
const PAST_DAYS = [1, 2, 7];
interface VisitorsWatch { for: string; ph: Array<number[] | null>; cum: Array<number | null>; warned: string | null }
export async function updateVisitors(env: Env, now = new Date(), count: (since: string, until: string) => Promise<number | null> = (s, u) => visitsBetween(env, s, u)): Promise<void> {
  const y = yesterdayJst(now, true);
  const floor = env.STATS_SINCE ?? "";
  const since = y.since < floor ? floor : y.since;
  const prev = (await env.LIVE.get(VISITORS_KEY, "json")) as Visitors | null;
  const today = await count(since, now.toISOString());
  // 帯の数を先に置く (見張りが落ちても帯は止めない)
  if (today != null) {
    let yesterday = prev?.yesterdayFor === y.since ? prev.yesterday : null;
    if (yesterday == null) {
      const ys = new Date(new Date(y.since).getTime() - 86400e3).toISOString();
      yesterday = await count(ys < floor ? floor : ys, y.since);
    }
    await env.LIVE.put(VISITORS_KEY, JSON.stringify({ today, since: y.since, at: now.toISOString(), yesterday, yesterdayFor: y.since } satisfies Visitors));
  }
  // 比べる「今日」は帯に配る数 (today が読めない時は帯が止まるので、それも控える)
  await watchVisitors(env, now, y.since, today).catch((e) => console.warn("visitors-watch:", String(e).slice(0, 160)));
}
async function watchVisitors(env: Env, now: Date, day: string, today: number | null): Promise<void> {
  const prev = (await env.LIVE.get(VISITORS_WATCH_KEY, "json")) as VisitorsWatch | null;
  const same = prev?.for === day;
  let ph = same ? prev.ph : undefined;
  if (!ph || !ph[0]) {
    const d = Date.parse(day);
    ph = await Promise.all(PAST_DAYS.map((n) => visitsByHour(env, new Date(d - n * 86400e3).toISOString())));
  }
  const hours = (now.getTime() - Date.parse(day)) / 3600e3;
  const cum = same ? [...prev.cum] : [];
  if (today != null) cum[Math.floor(hours)] = today;
  const cumOut = Array.from({ length: cum.length }, (_, i) => cum[i] ?? null);
  const warn = prev?.warned === day ? null : visitDrop({ today, hours, cum: cumOut, past: ph });
  if (warn) await alert(env, `visits:${day.slice(0, 10)}`, warn, fetch, now);
  await env.LIVE.put(VISITORS_WATCH_KEY, JSON.stringify({ for: day, ph, cum: cumOut, warned: warn ? day : (prev?.warned ?? null) } satisfies VisitorsWatch));
}

export default {
  // Y-42 外への問い合わせ (相場・配信・アイコン・Discord) はこの cron だけ
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    // 1 時間おきに相場、8 時間おきに配信の見張り (最新動画。2026-10-10 オーナー「5 分監視、8 時間に 1 回でええな」「相場も 1 時間に 1 回」)、毎朝 9 時 (JST = 0:00 UTC) は画像の掃除
    // 毎朝 9:03 (JST = 0:03 UTC): Discord を読むだけの Bot が前回より後の書き込みを D1 に置く (discord.ts。毎朝 9 時の AI の評価と見解と、管理画面の要望の受け箱が読む。
    // 管理画面を開いた時・取り直しは POST /discord/pull で今読む、Y-46・Y-46b)
    // デイリーの週の取得の cron は 12-10 に外した (家の PC の scripts/daily-fetch-home.mjs だけが取る、設計図 Y-53)
    if (controller.cron === DISCORD_CRON) {
      ctx.waitUntil(pullDiscord(env).then(() => undefined).catch((e) => console.warn("discord:", String(e).slice(0, 200))));
      return;
    }
    // 毎時 15 分: 相場だけ (12-15 オーナー「A」。元は GGG の取引所の 1 時間の写しなので、0 分に取ると毎回ほぼ 1 時間取り逃す。12-21 に出どころを poe.ninja に = Y-42・Y-51)
    // 毎時 30 分・45 分: ユニークの相場だけ、半分ずつ (market/uniques.ts、app.md A-19b)。8 本を 1 回で読むと CPU の枠 (無料 10ms) を超えるので専用の回で分ける
    if (controller.cron === UNIQUES_CRON) {
      const at = new Date(controller.scheduledTime);
      ctx.waitUntil(refreshUniques(env, fetch, at, (w, m) => alert(env, w, m, fetch, at)).catch((e) => alert(env, "ユニークの相場", `poe.ninja から取れない: ${String(e).slice(0, 200)}`)));
      return;
    }
    if (controller.cron === MARKET_CRON) {
      ctx.waitUntil(refreshMarket(env).catch((e) => alert(env, "相場の取得", `poe.ninja から取れない: ${String(e).slice(0, 200)}`)));
      return;
    }
    if (controller.cron === "0 0 * * *") {
      // 数字の日報を #日報 に流すのは 10-26 にやめた (オーナー「既定の報告はいらなくなった」)。サーバーの異常は KV の alertlog に残り、scripts/pull-server-notes.mjs が毎朝読む
      // 前の日の記録の件数を #分析ログファイル管理 に流すのは 10-26 にやめた (オーナー「分析ログファイル管理はいらんね」)。記録は D1 に残り、分析の部が pull-logs.mjs で読む
      if (env.LOGS) ctx.waitUntil(pruneImages(env.LOGS).catch((e) => console.warn("fb images:", String(e).slice(0, 160))));
      // D1 が 400 MB (無料の 1 つの D1 は 500 MB、12-05 に 3 GB から直した) を超えたら古い日の記録から消す (logs-prune.ts、10-28 オーナー「３ＧＢ上限で設定あふっれたら古い奴から整理」)
      ctx.waitUntil(pruneLogsDaily(env, new Date(controller.scheduledTime)).catch((e) => alert(env, "記録の整理", `消せなかった: ${String(e).slice(0, 200)}`)));
    } else {
      // 1 時間おき: 配信の見張りは 8 時間おき (UTC 0・8・16 時)。相場は 12-15 から上の毎時 15 分 (MARKET_CRON)
      if (new Date(controller.scheduledTime).getUTCHours() % 8 === 0) ctx.waitUntil(refresh(env));
      ctx.waitUntil(updateVisitors(env, new Date(controller.scheduledTime)).catch((e) => console.warn("visitors:", String(e).slice(0, 160))));
      // 流しそびれた AI の評価と見解があれば流す (台本の flush が落ちた時の拾い)
      ctx.waitUntil(flushAiReview(env).then(() => undefined).catch((e) => console.warn("ai-review:", String(e).slice(0, 160))));
      // 人の記事の閲覧数 (post/views.ts、P-79): 記録の D1 から 1 端末 1 日 1 回で数え、変わった記事だけ書く。POST_REACT=1 の時だけ
      ctx.waitUntil(countViews(env, new Date(controller.scheduledTime)).then(() => undefined).catch((e) => alert(env, "記事の閲覧数", `数えられなかった: ${String(e).slice(0, 200)}`)));
    }
  },

  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const t0 = Date.now();
    try {
      const res = await handle(req, env, ctx, url);
      reqLog(req, url, res.status, Date.now() - t0);
      return res;
    } catch (e) {
      reqLog(req, url, 500, Date.now() - t0, { error: String(e).slice(0, 200) });
      ctx.waitUntil(alert(env, "サーバーのエラー", `${url.pathname}: ${String(e).slice(0, 300)}`));
      return json({ error: "server error" }, 500);
    }
  },
};
