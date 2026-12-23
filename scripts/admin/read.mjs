/**
 * admin/read.mjs — 管理画面の読みの口 (Y-111: 読むは並べて、控えて ?refresh=1 で取り直し)。
 *   要望 = KV fb:<時刻>:<id> (pull-server-notes.mjs と同じ読み方) + 返事 fbr:、画像 = D1 fb_images。Discord に直に書かれた物 = D1 discord_daily (discord-req.mjs、Y-46b)。箱 = D1 daily_box (D-20d)。記事 = D1 exiledesk-posts (P-34・P-35b)。
 *   利用者の連絡先・IP・端末の印は画面へ出さない (Y-62)。利用者の文は文字のまま返す (画面が文字だけで出す Y-112 ⑥)。
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ROOT } from "./log.mjs";
import { cached, cachedAt } from "./wr.mjs";
import { discordRows, discordThreads, guildId, staffNames } from "./discord-req.mjs";

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const parse = (s, d = null) => { try { return typeof s === "string" ? JSON.parse(s) : s ?? d; } catch { return d; } };
export const ID_RE = /^[A-Za-z0-9-]{4,16}$/;
export const POST_ID_RE = /^[A-Za-z0-9]{10}$/;
const HOLD_MS = 3 * 86400e3;

/* ---- 保留 (手元のファイルだけ。追記が来た時か 3 日で外れる) ---- */
export const holdFile = () => join(ADMIN_DIR, "hold.json");
export const readHolds = () => (existsSync(holdFile()) ? parse(readFileSync(holdFile(), "utf8"), {}) ?? {} : {});
/** 返事なしで済み (手元のファイルだけ) = { id: 時刻 } */
export { doneFile, readDone } from "./req-state.mjs"; // 済み・返事済み・まだ の印は req-state.mjs 1 か所 (Y-120)
import { readDone, readOpen } from "./req-state.mjs";
function holdOn(f, all, holds, now = Date.now()) {
  const h = holds[f.id];
  if (!h || now - h.at > HOLD_MS) return false;
  if ((f.images?.length ?? 0) > (h.imgs ?? 0)) return false;
  return !all.some((x) => x.replyTo === f.id && Date.parse(x.at) > h.at);
}

/** 返事 (fbr:) を全部 = { id: { text, en, version, at } } */
export async function replies(src, refresh) {
  return cached("replies", refresh, async () => {
    const keys = await src.kvList("fbr:");
    const vals = keys.length ? await src.kvBulk(keys) : {};
    return Object.fromEntries(Object.entries(vals).map(([k, v]) => [k.slice(4), parse(v)]).filter(([, v]) => v));
  }, { disk: !src.fake });
}

const summaryOf = (c) => {
  if (!c || typeof c !== "object") return "";
  if (Array.isArray(c.summaryJa) && c.summaryJa.length) return c.summaryJa.map(String).join("\n");
  return [c.mode === "sim" ? "シミュレーター" : c.mode === "hand" ? "エミュレーター" : "", c.base, c.itemLevel ? `ilvl ${c.itemLevel}` : "", c.viewport?.w ? (c.viewport.w < 768 ? "スマホ" : "PC") : ""].filter(Boolean).join(" · ");
};

/**
 * その時の画面を開く道 (Y-120c)。要望に前から添えてある物だけから作る (サイトに足す物・KV の書きは無い)。
 * 返すのは本番・開発の頭に付ける後ろ (?… か #…)。先頭が送った画面の物。
 *   エミュ・スパムシミュ = 打った手の手順 (context.hand.plan、seed 付きなので同じ品と工程になる) を #stage-plan= で。手が無ければ ?base= の白
 *   シミュ・デイリー = 作りかけの木 (context.treeDraft.code) を #recipe= で (写しなので触っても元は変わらない)。デイリーはお題 (?page=daily&q=) も
 */
export function openOf(c) {
  if (!c || typeof c !== "object") return [];
  const page = c.scene?.page ?? (c.mode === "sim" ? "sim" : "emu");
  const out = [];
  const plan = c.hand?.plan;
  const emu = plan && typeof plan === "object" && plan.base
    ? { what: "emu", label: `エミュ (${c.hand.steps ?? plan.steps?.length ?? 0} 手)`, tail: `#stage-plan=${encodeURIComponent(JSON.stringify(plan))}` }
    : c.base ? { what: "emu", label: "エミュ (ベースだけ)", tail: `?base=${encodeURIComponent(c.base)}` } : null;
  const code = typeof c.treeDraft?.code === "string" ? c.treeDraft.code : null;
  const tree = code ? { what: "tree", label: page === "daily" ? "デイリーの木" : "シミュの木", tail: `#recipe=${code}` } : null;
  const topic = typeof c.scene?.daily?.topicId === "string" ? { what: "daily", label: `お題 ${c.scene.daily.topicId.slice(6)}`, tail: `?page=daily&q=${encodeURIComponent(c.scene.daily.topicId)}` } : null;
  if (page === "sim") out.push(tree, emu && { ...emu, label: `${emu.label} (前に触った)` });
  else if (page === "daily") out.push(tree, topic);
  else if (page === "emu" || page === "routes") out.push(emu, tree && { ...tree, label: "作りかけの木" });
  else out.push(emu, tree);
  return out.filter(Boolean);
}

/** 要望の読み。watch = 見張りの読み直し (新しく増えた鍵だけ bulk get、返事 fbr: は読み直さない = 返事は画面から置いた時に控えを捨てる)。KV の枠 (Y-76) を食わないため */
export async function feedbackList(src, refresh, { watch = false, pull = false } = {}) {
  const prev = watch && cachedAt("feedback") ? await cached("feedback", false, async () => []) : null;
  const [raw, rep, dc] = await Promise.all([
    cached("feedback", refresh, async () => {
      const keys = (await src.kvList("fb:")).filter((k) => /^fb:\d{13}:/.test(k));
      const have = new Map((prev?.data ?? []).filter((f) => f._k).map((f) => [f._k, f]));
      const need = keys.filter((k) => !have.has(k));
      const vals = need.length ? await src.kvBulk(need) : {};
      // 連絡先・ua・ip・uid は控えにも入れない (Y-62)
      return keys.map((k) => have.get(k) ?? ((f) => f && { _k: k, id: f.id, at: f.at, kind: f.kind, text: String(f.text ?? ""), context: { version: f.context?.version, lang: f.context?.lang, base: f.context?.base, mode: f.context?.mode, itemLevel: f.context?.itemLevel, summaryJa: f.context?.summaryJa, viewport: f.context?.viewport }, screens: openOf(f.context), images: Array.isArray(f.images) ? f.images : [], replyTo: f.replyTo ?? null })(parse(vals[k]))).filter(Boolean);
    }, { disk: !src.fake }),
    replies(src, refresh && !watch),
    discordRows(src, { pull: (refresh || pull) && !watch }), // Discord は開いた時 (?pull=1) と取り直しの時だけ live に今読ませて D1 を読む (Y-46b)
  ]);
  const holds = readHolds(), dones = readDone(), opens = readOpen();
  const flat = raw.data.map((f) => ({
    id: f.id, at: f.at, kind: f.kind, title: [...f.text.replace(/\s+/g, " ")].slice(0, 40).join(""), text: f.text,
    version: f.context?.version ?? null, lang: f.context?.lang ?? null, base: f.context?.base ?? null, summary: summaryOf(f.context), screens: f.screens ?? [],
    images: f.images, replyTo: f.replyTo, reply: rep.data[f.id] ?? null, hold: holdOn(f, raw.data, holds), done: !!dones[f.id], open: !!opens[f.id],
  }));
  // Discord に直に書かれた物は「Discord」の札で同じ受け箱へ (Y-46b)。済み・保留は同じ印のファイル
  const fromDc = discordThreads(dc, { staff: staffNames(), guild: guildId(), dones, holds });
  return [...threads(flat), ...fromDc].sort((a, b) => (a.at < b.at ? 1 : -1));
}

/**
 * 要望を 1 本の会話にまとめる (Y-120b、オーナー 12-09「その要望に対しての返信がレスみたいに返信に返信できるように」)。
 * 返事への返事 (replyTo) をたどって一番上の要望 (根) ごとに 1 行。並び = 根 → こちらの返事 → その人の返信 → … (古い順 thread)。
 * 行の id・返事・済み・保留は「最後の発言」の物 = 返事を置くと最後の発言の人に届き (U-36)、返信が来たら新しい発言には返事も済みも無いので「返事なし」へ戻る。
 * 題・本文・種類は根の物、時刻 (並び) は最後の発言。根が期限で消えた返信は、その返信が根になる
 */
export function threads(flat) {
  const by = new Map(flat.map((f) => [f.id, f]));
  const rootOf = (f) => { const seen = new Set(); let x = f; while (x.replyTo && by.has(x.replyTo) && !seen.has(x.id)) { seen.add(x.id); x = by.get(x.replyTo); } return x; };
  const groups = new Map();
  for (const f of flat) { const r = rootOf(f); if (!groups.has(r.id)) groups.set(r.id, []); groups.get(r.id).push(f); }
  const out = [];
  for (const [rid, list] of groups) {
    list.sort((a, b) => (a.at < b.at ? -1 : 1));
    const root = by.get(rid), last = list[list.length - 1];
    out.push({
      ...last, kind: root.kind, title: root.title, text: root.text, root: rid,
      thread: list.map((m) => ({ id: m.id, at: m.at, text: m.text, images: m.images ?? [], version: m.version, summary: m.summary, screens: m.screens, reply: m.reply })),
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** 画像 1 枚 (D1 の hex で読み、控える)。返り = { mime, bytes } | null */
export async function imageOf(src, db, sql, name) {
  const c = await cached(`img-${name}`, false, async () => {
    const r = (await src.d1Read(db, sql))[0];
    return r ? { mime: r.mime, hex: r.hex } : null;
  }, { disk: !src.fake });
  return c.data ? { mime: c.data.mime, bytes: Buffer.from(c.data.hex, "hex") } : null;
}
export const feedbackImage = (src, id) => imageOf(src, "exiledesk-logs", `SELECT mime, hex(data) AS hex FROM fb_images WHERE id = ${q(id)}`, `fb-${id}`);

/** 箱 (D-20d)。名前は表示だけ (記録には入れない Y-62)。
 *  watch = 見張りの読み直し: 返事 fbr: は読み直さない (KV の list と bulk get を食うため。返事は画面から置いた時に控えを捨てる = write.mjs の dropCache) */
export async function boxList(src, refresh, { watch = false } = {}) {
  const [rows, rep] = await Promise.all([
    cached("box", refresh, () => src.d1Read("exiledesk-logs", "SELECT b.id, b.created, b.status, b.why, b.note, b.item, n.name AS nick, t.day AS topicDay FROM daily_box b LEFT JOIN daily_nicks n ON n.id = b.nick_id LEFT JOIN daily_topics t ON t.box_id = b.id ORDER BY b.created DESC LIMIT 300"), { disk: !src.fake }),
    replies(src, refresh && !watch),
  ]);
  return rows.data.map((r) => {
    const it = parse(r.item, {}) ?? {};
    return { id: r.id, created: r.created, status: r.status, why: r.why ?? null, note: r.note ?? "", item: { base: it.base ?? "", baseJa: it.baseJa ?? "", ilvl: it.ilvl ?? null, aims: Array.isArray(it.aims) ? it.aims : [] }, nick: r.nick ?? null, ...(r.topicDay ? { topicDay: r.topicDay } : {}), reply: rep.data[r.id] ?? null };
  });
}

/** お題 (D-59・Y-113 ④): 今日のお題 (出ている物) と次のお題 (9:00 に置いて 16:00 に出る物)。日 D のお題は D の 16:00 JST から D+1 の 16:00 まで */
export const topicStart = (day) => Date.parse(`${day}T16:00:00+09:00`);
export async function topicList(src, refresh, now = Date.now()) {
  const c = await cached("topics", refresh, () => src.d1Read("exiledesk-logs", "SELECT t.id, t.day, t.box_id, t.base, t.base_ja, t.ilvl, t.aims, t.item_class, json_extract(t.type_snap, '$.quality') AS quality, (SELECT count(*) FROM daily_tries r WHERE r.topic_id = t.id) AS tries, n.name AS nick, b.note AS note FROM daily_topics t LEFT JOIN daily_box b ON b.id = t.box_id LEFT JOIN daily_nicks n ON n.id = b.nick_id ORDER BY t.day DESC LIMIT 3"), { disk: !src.fake });
  const rows = c.data.map((r) => ({ id: r.id, day: r.day, boxId: r.box_id ?? null, base: r.base, baseJa: r.base_ja ?? null, ilvl: r.ilvl, itemClass: r.item_class ?? null, aims: (parse(r.aims, []) ?? []).map((a) => ({ modId: a.modId, tier: a.tier, ja: a.ja, en: a.en, ...(a.noFrac ? { noFrac: 1 } : {}), ...(a.anyEle ? { anyEle: 1 } : {}) })), quality: parse(r.quality, null), tries: Number(r.tries ?? 0), nick: r.nick ?? null, note: r.note ?? "", startsAt: new Date(topicStart(r.day)).toISOString() }));
  const next = rows.find((r) => topicStart(r.day) > now) ?? null;
  const today = rows.find((r) => topicStart(r.day) <= now) ?? null;
  if (next) { // 細かい設定の段の ▲▼ は、この品・アイテムレベルで選べる段の中だけ (Y-113 ⑥。12-08 14:23 の T3 の無い MOD の止まり)
    const tv = await (await import("./tiers.mjs")).aimTiers(next.base, next.ilvl, next.aims);
    next.aims.forEach((a, i) => { if (tv[i]) a.tiers = tv[i]; });
  }
  // 変えられる = 出る前 (16:00 より前)・挑戦 0 (守りの本体は台本 _daily-redo.mjs の中)
  return { today, next, canChange: !!next && next.tries === 0 && now < topicStart(next.day), at: c.at };
}

const POST_COLS = "p.id, p.title, p.lang, p.status, p.re_pending, p.why, p.published_at, p.updated, p.nick_id, (SELECT count(*) FROM blog_post_images i WHERE i.post_id = p.id) AS images";
async function withNicks(src, rows) {
  const ids = [...new Set(rows.map((r) => r.nick_id).filter(Boolean))];
  const names = ids.length ? await src.d1Read("exiledesk-logs", `SELECT id, name FROM daily_nicks WHERE id IN (${ids.map(q).join(", ")})`) : [];
  const by = Object.fromEntries(names.map((n) => [n.id, n.name]));
  return rows.map(({ nick_id, ...r }) => ({ ...r, why: parse(r.why, r.why), nick: by[nick_id] ?? null }));
}

export async function postList(src, refresh) {
  const c = await cached("posts", refresh, async () => withNicks(src, await src.d1Read("exiledesk-posts", `SELECT ${POST_COLS} FROM blog_posts p WHERE p.status IN ('pending', 'published', 'hidden', 'deleted') ORDER BY p.updated DESC LIMIT 300`)), { disk: !src.fake });
  return c.data;
}

/** 1 本 (本文・html はそのまま。画面は sandbox の枠で見せる Y-112 ⑥)。毎回取る (見る待ちの最新を見るため) */
export async function postOne(src, id) {
  const [r] = await src.d1Read("exiledesk-posts", `SELECT ${POST_COLS}, p.md, p.html, p.pub_html FROM blog_posts p WHERE p.id = ${q(id)}`);
  if (!r) return null;
  const [x] = await withNicks(src, [r]);
  const imgs = await src.d1Read("exiledesk-posts", `SELECT n, mime, w, h, bytes FROM blog_post_images WHERE post_id = ${q(id)} ORDER BY n`);
  return { ...x, imageList: imgs };
}
export const postImage = (src, id, n) => imageOf(src, "exiledesk-posts", `SELECT mime, hex(data) AS hex FROM blog_post_images WHERE post_id = ${q(id)} AND n = ${Number(n)}`, `post-${id}-${Number(n)}`);

/* ---- デイリーの前後の比べ (読むだけ。docs/org/daily/notes の控え) ---- */
const NOTES = join(ROOT, "docs", "org", "daily", "notes");
const NOTE_RE = /^(redo|swap|recount|fixele)-[\w.-]+\.json$/;
const short = (v) => { const s = typeof v === "string" ? v : JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + "…" : s ?? null; };

const readNote = (name) => parse(readFileSync(join(NOTES, name), "utf8"));
const whatOf = (j) => (typeof j?.what === "string" ? j.what : typeof j?.note === "string" ? j.note : undefined);

/** 一覧 = [{ name, kind, at, what? }]、1 本 = { name, what, summary: [{ key, before, after }], before, after } */
export function dailyCompare(name) {
  if (!name) {
    if (!existsSync(NOTES)) return [];
    return readdirSync(NOTES).filter((f) => NOTE_RE.test(f)).map((f) => {
      const s = statSync(join(NOTES, f));
      const what = s.size < 2_000_000 ? whatOf(readNote(f)) : undefined;
      return { name: f, kind: f.split("-")[0], at: s.mtime.toISOString(), ...(what ? { what } : {}) };
    }).sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  if (!NOTE_RE.test(name) || !existsSync(join(NOTES, name))) return null;
  const j = readNote(name);
  const before = j?.before ?? j?.row ?? null, after = j?.after ?? null;
  const summary = [];
  if (before && after && typeof after === "object") {
    for (const k of Object.keys(after)) if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) summary.push({ key: k, before: short(before[k]), after: short(after[k]) });
  } else if (Array.isArray(j?.rows)) {
    // 検算の控え (recount-*): 行ごとに前と後
    j.rows.slice(0, 50).forEach((r, i) => summary.push({ key: String(r?.nick ?? r?.name ?? r?.nick_id ?? i), before: short(r?.before ?? r?.old ?? null), after: short(r?.after ?? r?.new ?? r) }));
  } else if (j && typeof j === "object") {
    for (const [k, v] of Object.entries(j)) summary.push({ key: k, before: null, after: short(v) });
  }
  return { name, what: whatOf(j) ?? name.split("-")[0], summary, before, after };
}

/* ---- 見張り (Y-111): 画面が前にある間の読み直し。同じ物を D1 は 20 秒より短く読み直さない ----
 * 要望 (KV) は印 fbhead (サイトが要望・返信・画像を置くたびに書く、live の feedback.ts) だけを 12 秒おきに get し、変わった時だけ fb: を list する (Y-43c)。
 * list は無料で 1 日 1,000 回 (前は 110 秒おきに list = 開きっぱなしで 1 日 約 785 回)。fbhead が無い (前のサーバー) 時は前のまま 110 秒おきに list */
const WATCH_MIN = { feedback: 12e3, box: 20e3, posts: 20e3, topics: 20e3 };
const FB_LIST_MIN = 110e3;
let fbHead = null;
let fbHeadAt = 0;
let fbMiss = 0;
/** 要望の見張りの読み: 印が変わった (か印の無いサーバーで 110 秒たった) 時だけ list。印も 12 秒より短く読み直さない */
async function feedbackWatch(src, now) {
  if (fbHead && now - fbHeadAt < (src.fake ? 1000 : WATCH_MIN.feedback)) return { data: await feedbackList(src, false, { watch: true }), read: false };
  fbHeadAt = now;
  const head = src.kvGet ? await src.kvGet("fbhead") : null;
  const at = cachedAt("feedback");
  const list = head ? head !== fbHead || !at : !at || now - Date.parse(at) >= (src.fake ? 3000 : FB_LIST_MIN);
  const data = await feedbackList(src, list, { watch: true });
  // KV の list は置いてから少し遅れて出る (最大 1 分ほど) ことがある。印が指す要望が一覧に無い間は印を覚えず、次の読み (12 秒後) でまた list する
  // (覚えると次に誰かが置くまで取り直さず、新しい要望が管理画面に出ないままになる = 12-17「管理画面に要望がでない」)。落ちた時の無限の list を避け 5 回で諦める
  if (head) {
    const id = parse(head, {})?.id;
    const seen = !list || !id || data.some((t) => t.thread.some((m) => m.id === id));
    if (seen) { fbHead = head; fbMiss = 0; } else if (++fbMiss >= 5) { fbHead = head; fbMiss = 0; }
  }
  return { data, read: list };
}
export const WATCH_PARTS = Object.keys(WATCH_MIN);
const sigOf = (v) => createHash("sha1").update(JSON.stringify(v)).digest("hex").slice(0, 12);
/** 返り = { <部>: { sig, n, at, read } }。sig が変わった部だけ画面が読み直す (読み直しは控えから = 本番へ行かない) */
export async function watch(src, parts, now = Date.now()) {
  const out = {};
  await Promise.all(parts.filter((p) => WATCH_MIN[p]).map(async (p) => {
    const at = cachedAt(p);
    const stale = !at || now - Date.parse(at) >= (src.fake ? 3000 : WATCH_MIN[p]); // 作り物は本番に行かないので短く
    try {
      if (p === "feedback") {
        const { data, read } = await feedbackWatch(src, now);
        out[p] = { sig: sigOf(data), n: data.length, at: cachedAt(p), read };
        return;
      }
      const data = p === "box" ? await boxList(src, stale, { watch: true }) : p === "posts" ? await postList(src, stale) : (({ at: _a, ...t }) => t)(await topicList(src, stale, now));
      out[p] = { sig: sigOf(data), n: Array.isArray(data) ? data.length : null, at: cachedAt(p), read: stale };
    } catch (e) { out[p] = { error: e.message ?? String(e) }; }
  }));
  return out;
}

export const fetchedAt = () => ["feedback", "box", "posts"].map(cachedAt).filter(Boolean).sort()[0] ?? null;
