/**
 * admin/read.mjs — 管理画面の読みの口 (Y-111: 読むは並べて、控えて ?refresh=1 で取り直し)。
 *   要望 = KV fb:<時刻>:<id> (pull-server-notes.mjs と同じ読み方) + 返事 fbr:、画像 = D1 fb_images。箱 = D1 daily_box (D-20d)。記事 = D1 exiledesk-posts (P-34・P-35b)。
 *   利用者の連絡先・IP・端末の印は画面へ出さない (Y-62)。利用者の文は文字のまま返す (画面が文字だけで出す Y-112 ⑥)。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ROOT } from "./log.mjs";
import { cached, cachedAt } from "./wr.mjs";

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const parse = (s, d = null) => { try { return typeof s === "string" ? JSON.parse(s) : s ?? d; } catch { return d; } };
export const ID_RE = /^[A-Za-z0-9-]{4,16}$/;
export const POST_ID_RE = /^[A-Za-z0-9]{10}$/;
const HOLD_MS = 3 * 86400e3;

/* ---- 保留 (手元のファイルだけ。追記が来た時か 3 日で外れる) ---- */
export const holdFile = () => join(ADMIN_DIR, "hold.json");
export const readHolds = () => (existsSync(holdFile()) ? parse(readFileSync(holdFile(), "utf8"), {}) ?? {} : {});
/** 返事なしで済み (手元のファイルだけ) = { id: 時刻 } */
export const doneFile = () => join(ADMIN_DIR, "done.json");
export const readDone = () => (existsSync(doneFile()) ? parse(readFileSync(doneFile(), "utf8"), {}) ?? {} : {});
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

export async function feedbackList(src, refresh) {
  const [raw, rep] = await Promise.all([
    cached("feedback", refresh, async () => {
      const keys = (await src.kvList("fb:")).filter((k) => /^fb:\d{13}:/.test(k));
      const vals = keys.length ? await src.kvBulk(keys) : {};
      // 連絡先・ua・ip・uid は控えにも入れない (Y-62)
      return keys.map((k) => parse(vals[k])).filter(Boolean).map((f) => ({ id: f.id, at: f.at, kind: f.kind, text: String(f.text ?? ""), context: { version: f.context?.version, lang: f.context?.lang, base: f.context?.base, mode: f.context?.mode, itemLevel: f.context?.itemLevel, summaryJa: f.context?.summaryJa, viewport: f.context?.viewport }, images: Array.isArray(f.images) ? f.images : [], replyTo: f.replyTo ?? null }));
    }, { disk: !src.fake }),
    replies(src, refresh),
  ]);
  const holds = readHolds(), dones = readDone();
  return raw.data.map((f) => ({
    id: f.id, at: f.at, kind: f.kind, title: [...f.text.replace(/\s+/g, " ")].slice(0, 40).join(""), text: f.text,
    version: f.context?.version ?? null, lang: f.context?.lang ?? null, base: f.context?.base ?? null, summary: summaryOf(f.context),
    images: f.images, replyTo: f.replyTo, reply: rep.data[f.id] ?? null, hold: holdOn(f, raw.data, holds), done: !!dones[f.id],
  })).sort((a, b) => (a.at < b.at ? 1 : -1));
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

/** 箱 (D-20d)。名前は表示だけ (記録には入れない Y-62) */
export async function boxList(src, refresh) {
  const [rows, rep] = await Promise.all([
    cached("box", refresh, () => src.d1Read("exiledesk-logs", "SELECT b.id, b.created, b.status, b.why, b.note, b.item, n.name AS nick, t.day AS topicDay FROM daily_box b LEFT JOIN daily_nicks n ON n.id = b.nick_id LEFT JOIN daily_topics t ON t.box_id = b.id ORDER BY b.created DESC LIMIT 300"), { disk: !src.fake }),
    replies(src, refresh),
  ]);
  return rows.data.map((r) => {
    const it = parse(r.item, {}) ?? {};
    return { id: r.id, created: r.created, status: r.status, why: r.why ?? null, note: r.note ?? "", item: { base: it.base ?? "", baseJa: it.baseJa ?? "", ilvl: it.ilvl ?? null, aims: Array.isArray(it.aims) ? it.aims : [] }, nick: r.nick ?? null, ...(r.topicDay ? { topicDay: r.topicDay } : {}), reply: rep.data[r.id] ?? null };
  });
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

export const fetchedAt = () => ["feedback", "box", "posts"].map(cachedAt).filter(Boolean).sort()[0] ?? null;
