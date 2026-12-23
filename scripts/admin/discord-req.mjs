/**
 * admin/discord-req.mjs — Discord に直に書かれた要望を、管理画面の要望の受け箱に「Discord」の札で並べる (Y-46b、オーナー 12-23「たてて」)。
 *   読むのは D1 `discord_daily` (live の Bot が毎朝 9:03 と、管理画面を開いた時・取り直しの POST /discord/pull で置く、server/live/src/discord.ts) の直近 30 日の行だけ。
 *   管理画面から Discord を直に叩かない (Bot のトークンは live の secret だけ Y-90)。Bot は書かない (Y-46)。
 *   並べる = 人の書き込み。bot・webhook (要望管理君・日報報告君などこちらが流した物) は外す。
 *   1 行 (会話) = 同じチャンネルで同じ人が続けて (前の書き込みから 30 分以内) 書いた物 + Discord の「返信」(ref) でつながる物。
 *   行の id = 会話の最後の (こちらの人でない) 書き込みから作る `dc-<snowflake の 36 進>` (ID_RE の 16 字に入る)。
 *     続きが来ると id が替わり「返事なし」へ戻る (サイトの要望の会話 Y-120b と同じ)。済み・保留は同じ id で done.json・hold.json (req-state.mjs、本番に書かない Y-120)。
 *   返事は Discord で人が直に置く (この画面からは置けない。write.mjs の reply が dc- を断る)。
 *   こちらの人 = data-cache/admin/discord-staff.json に Discord の表示名を ["名前", …] で書いた人。会話の中に「こちら (Discord)」で出し、行の id・題にしない。
 *     こちらの人だけの会話 (お知らせなど) は並べない。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ROOT } from "./log.mjs";
import { cached } from "./wr.mjs";

const DAY = 86400e3;
export const DC_DAYS = 30;
export const DC_GAP_MS = 30 * 60e3;
const HOLD_MS = 3 * DAY;

const parse = (s, d = null) => { try { return typeof s === "string" ? JSON.parse(s) : s ?? d; } catch { return d; } };
const big = (id) => { try { return BigInt(id); } catch { return 0n; } };
export const dcId = (snowflake) => `dc-${big(snowflake).toString(36)}`;

/** 管理画面が使うサーバーの id (Discord で開く道)。server/live/wrangler.jsonc の DISCORD_GUILD_ID */
export function guildId() {
  try { return /"DISCORD_GUILD_ID"\s*:\s*"(\d{5,25})"/.exec(readFileSync(join(ROOT, "server", "live", "wrangler.jsonc"), "utf8"))?.[1] ?? null; } catch { return null; }
}
export function staffNames() {
  const f = join(ADMIN_DIR, "discord-staff.json");
  const v = existsSync(f) ? parse(readFileSync(f, "utf8"), []) : [];
  return Array.isArray(v) ? v.map(String).filter(Boolean) : [];
}

/**
 * discord_daily の行 (body の JSON) から要望の会話を作る (中身だけ、ファイル・D1 に触れない = テストで回す)。
 * 返り = 管理画面の Feedback と同じ形 (+ source "discord"・channel・link)
 * @param {Array<{ day?: string; body: string }>} rows
 * @param {{ staff?: string[]; guild?: string | null; dones?: Record<string, unknown>; holds?: Record<string, { at: number }>; now?: number }} [o]
 * @returns {any[]}
 */
export function discordThreads(rows, { staff = [], guild = null, dones = {}, holds = {}, now = Date.now() } = {}) {
  const isStaff = new Set(staff);
  const seen = new Set();
  const msgs = [];
  for (const r of rows) {
    const body = parse(r.body, null);
    for (const c of body?.channels ?? []) {
      for (const m of c.messages ?? []) {
        if (!m?.id || seen.has(m.id) || m.bot || m.webhook) continue;
        seen.add(m.id);
        msgs.push({ ...m, ch: c.id, chName: c.name ?? "", staff: isStaff.has(m.author) });
      }
    }
  }
  msgs.sort((a, b) => (big(a.id) < big(b.id) ? -1 : 1));
  // 会話に分ける: 返信 (ref) は指した書き込みの会話へ。そうでなければ同じチャンネルの 30 分以内の前の書き込み
  // (その人の物。こちらの人はだれの物でも = その場で答えた)、無ければ新しい会話
  const groupOf = new Map();
  const groups = [];
  const lastIn = new Map(); // channel → [書き込み] (新しい順に探す)
  for (const m of msgs) {
    let g = m.ref && groupOf.has(m.ref) ? groupOf.get(m.ref) : null;
    if (!g) {
      const t = Date.parse(m.at);
      const prev = (lastIn.get(m.ch) ?? []).findLast((p) => t - Date.parse(p.at) <= DC_GAP_MS && (m.staff || p.author === m.author));
      g = prev ? groupOf.get(prev.id) : null;
    }
    if (!g) { g = []; groups.push(g); }
    g.push(m);
    groupOf.set(m.id, g);
    if (!lastIn.has(m.ch)) lastIn.set(m.ch, []);
    lastIn.get(m.ch).push(m);
  }
  const textOf = (m) => [m.text ?? "", ...(m.files ?? []).map((f) => `📎 ${f}`)].filter(Boolean).join("\n");
  const linkOf = (m) => (guild ? `https://discord.com/channels/${guild}/${m.ch}/${m.id}` : null);
  const out = [];
  for (const g of groups) {
    const them = g.filter((m) => !m.staff);
    if (!them.length) continue;
    const root = them[0], last = them[them.length - 1], end = g[g.length - 1];
    const id = dcId(last.id);
    const h = holds[id];
    const text = textOf(root);
    out.push({
      id, at: end.at, kind: "discord", source: "discord", title: [...text.replace(/\s+/g, " ")].slice(0, 40).join("") || "(文字なし)", text,
      version: "", lang: "", base: "", summary: `Discord #${root.chName || root.ch} · ${root.author}`, screens: [], images: [], replyTo: null,
      reply: null, hold: !!h && now - h.at <= HOLD_MS, done: !!dones[id], open: false, root: dcId(root.id),
      channel: root.chName || root.ch, author: root.author, link: linkOf(last),
      thread: g.map((m) => ({ id: dcId(m.id), at: m.at, text: textOf(m), images: [], version: null, summary: "", screens: [], reply: null, who: m.author, staff: m.staff, link: linkOf(m) })),
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

const sinceDay = (now) => new Date(now + 9 * 3600e3 - DC_DAYS * DAY).toISOString().slice(0, 10);

const LIVE_URL = "https://exiledesk-live.exiledesk.workers.dev";
/** 同じ管理画面のサーバーから続けて叩かない間 (live の側も全体で 2 分あける = gates.ts の discordPullGapMs) */
export const DC_PULL_GAP_MS = 60e3;
let pulling = null;
let pulledAt = 0;
/**
 * live に「今 Discord を読んで」を頼む (POST /discord/pull、鍵なし・体なし)。Bot のトークンは live の secret だけ (Y-90)。
 * 管理画面を開いた時と取り直しの時だけ (Y-46b)。落ちても前の控えで続ける。作り物は本番に行かない
 */
export async function discordPull(src, fetchFn = fetch, now = Date.now()) {
  if (src.fake) return { ok: true, fake: true };
  if (pulling) return pulling;
  if (now - pulledAt < DC_PULL_GAP_MS) return { ok: true, pulled: false, local: "間が短い" };
  pulledAt = now;
  pulling = (async () => {
    try {
      const r = await fetchFn(`${LIVE_URL}/discord/pull`, { method: "POST", signal: AbortSignal.timeout(15e3) });
      return await r.json().catch(() => ({ ok: r.ok }));
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 160) }; }
    finally { pulling = null; }
  })();
  return pulling;
}

/**
 * 管理画面の読み: pull (開いた時・取り直し) の時だけ live に今読ませてから D1 を読む。ほかは控え "discord" (data-cache/admin/cache/discord.json) のまま
 * (見張りでは読み直さない)。読めなかった時は前の控え (無ければ空) で続ける (サイトの要望の一覧まで止めない)
 */
export async function discordRows(src, { pull = false } = {}, now = Date.now()) {
  const read = () => src.d1Read("exiledesk-logs", `SELECT day, body FROM discord_daily WHERE day >= '${sinceDay(now)}' ORDER BY day`);
  try {
    if (pull) await discordPull(src);
    const c = await cached("discord", pull, read, { disk: !src.fake });
    return Array.isArray(c.data) ? c.data : [];
  } catch (e) {
    console.warn("discord_daily:", String(e?.message ?? e).slice(0, 160));
    try { const c = await cached("discord", false, async () => []); return Array.isArray(c.data) ? c.data : []; } catch { return []; }
  }
}
