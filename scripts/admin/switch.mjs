/**
 * admin/switch.mjs — 止めるスイッチ (設計図 system.md Y-116・shared-ui.md U-37b・daily.md D-104)。
 *   置き場 = 合図だけの別サイトの maint.txt (server/signal/public/maint.txt)。行の形:
 *     1 行目 「メンテ 1 / メンテ 0」 = デイリー (前の版の画面もこの行だけ読む)
 *     「止める シミュ,エミュ,…」 = ページ (字は src/web/web-tabs.json の word)   「札 <id,…>」 = カレンシー (id は src/i18n/currency-hover-ja.json の鍵)
 *     「再開 18:00」 = 再開の時刻の目安 (日本時間、無くてよい。サイトは有れば「再開は 18:00 頃の予定です」、無ければ「少しお待ちください」)
 *   押すと maint.txt を書いてその 1 ファイルだけ commit (push しない) → 合図のサイトを置き直す (deploy-signal) → サイトから読み直して効いたかを確かめる。
 *   書く前の形を記録 (log.mjs、kind switch) に残し、記録から戻せる (write.mjs の undo)。D1・KV には書かない。
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { ROOT, logBefore, logDone } from "./log.mjs";

export const MAINT_FILE = join(ROOT, "server", "signal", "public", "maint.txt");
export const MAINT_URL = "https://signal.exiledesk.com/maint.txt";
/** Web のタブの一覧の正 (src/web/web-tabs.json、Y-116)。デイリーは 1 行目「メンテ 1/0」なので「止める」の行の字から外す */
export const WEB_TABS = JSON.parse(readFileSync(join(ROOT, "src", "web", "web-tabs.json"), "utf8")).tabs;
const PAGE_JA = Object.fromEntries(WEB_TABS.filter((t) => t.stop !== "daily").map((t) => [t.stop, t.word]));
const PAGE_OF = Object.fromEntries(Object.entries(PAGE_JA).map(([k, v]) => [v, k]));
const ID_RE = /^[a-z0-9]{2,60}$/;

/** カレンシーの一覧 [{ id, ja }] (名前はジンのデータを読むだけ) */
let curCache = null;
export function currencies() {
  if (!curCache) {
    const j = JSON.parse(readFileSync(join(ROOT, "src", "i18n", "currency-hover-ja.json"), "utf8"));
    curCache = Object.entries(j).map(([id, v]) => ({ id, ja: String(v?.n ?? id) })).sort((a, b) => a.ja.localeCompare(b.ja, "ja"));
  }
  return curCache;
}

/** 再開の時刻 "18:00" / "9:30" → "HH:MM"。空は null、形が違えば undefined */
export function normUntil(v) {
  if (v == null || String(v).trim() === "") return null;
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(v).trim());
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : undefined;
}

/** maint.txt の文 → { daily, pages: [web-tabs.json の stop], cards: [id], until: "HH:MM"|null } (読めない行は飛ばす = 開ける側に倒す) */
export function parseMaint(text) {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim());
  const out = { daily: /^メンテ\s*1$/.test(lines[0] ?? ""), pages: [], cards: [], until: null };
  for (const l of lines.slice(1)) {
    let m;
    if ((m = /^止める\s+(.+)$/.exec(l))) out.pages = [...new Set(m[1].split(/[\s,、]+/).map((w) => PAGE_OF[w]).filter(Boolean))];
    else if ((m = /^札\s+(.+)$/.exec(l))) out.cards = [...new Set(m[1].split(/[\s,]+/).filter((x) => ID_RE.test(x)))];
    else if ((m = /^再開\s+(\S+)$/.exec(l))) out.until = normUntil(m[1]) ?? null;
  }
  return out;
}
export function formatMaint(s) {
  return [`メンテ ${s.daily ? 1 : 0}`, ...(s.pages.length ? [`止める ${s.pages.map((p) => PAGE_JA[p]).join(",")}`] : []), ...(s.cards.length ? [`札 ${s.cards.join(",")}`] : []), ...(s.until ? [`再開 ${s.until}`] : [])].join("\n") + "\n";
}
const same = (a, b) => formatMaint(a) === formatMaint(b);

/** 本物の手元の maint.txt (作り物は fake.mjs がメモリに持つ) */
export const realMaintLocal = () => (existsSync(MAINT_FILE) ? readFileSync(MAINT_FILE, "utf8") : "");

/** 今の形 (手元の maint.txt と、サイトから読めた物) */
export async function switchState(src) {
  const local = parseMaint(src.maintLocal());
  let live = null, liveError = null;
  try { live = parseMaint(await src.maintLive()); } catch (e) { liveError = e.message ?? String(e); }
  return { local, live, liveError, inSync: live ? same(local, live) : null, currencies: currencies(), tabs: WEB_TABS.map(({ stop, ja, sub }) => ({ id: stop, ja, sub })) };
}

/** 書いて置き直す。b = { daily, pages, cards, until } */
export async function switchSet(ctx, b, tag = "", by = "admin") {
  const known = new Set(currencies().map((c) => c.id));
  const next = {
    daily: !!b.daily,
    pages: [...new Set((Array.isArray(b.pages) ? b.pages : []).filter((p) => PAGE_JA[p]))].sort(),
    cards: [...new Set((Array.isArray(b.cards) ? b.cards : []).map(String))].filter((id) => known.has(id)).sort(),
    until: normUntil(b.until),
  };
  if (next.until === undefined) throw Object.assign(new Error("再開の時刻は 18:00 の形 (空でもよい)"), { status: 400 });
  if (Array.isArray(b.cards) && next.cards.length !== new Set(b.cards).size) throw Object.assign(new Error("知らないカレンシーの id がある (currency-hover-ja.json の鍵だけ)"), { status: 400 });
  const before = parseMaint(ctx.src.maintLocal());
  if (same(before, next)) throw Object.assign(new Error("変わる所が無い"), { status: 400 });
  const logId = logBefore({ by, kind: "switch", what: `止めるスイッチ${tag ? ` ${tag}` : ""}`, target: "signal:maint.txt", before, after: next });
  try {
    await signalAs(ctx, "switch", () => ctx.src.maintWrite(formatMaint(next)));
    const live = await waitLive(ctx.src, next);
    logDone(logId, live, live ? "" : "置いたがサイトからまだ読めない (少し待って取り直す)");
    return { ok: true, logId, state: next, live };
  } catch (e) {
    logDone(logId, false, e.message);
    throw Object.assign(new Error(e.message), { status: 409 });
  }
}

/** 置いた後、サイトから同じ形が読めるまで待つ (30 秒まで) */
async function waitLive(src, want) {
  for (let i = 0; i < 10; i++) {
    try { if (same(parseMaint(await src.maintLive()), want)) return true; } catch { /* 次へ */ }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
  return false;
}

/** 子のプロセスを待つ (サーバーを止めない・黒い窓を出さない)。返り = { status, out } */
function run(cmd, args, opts = {}) {
  return new Promise((ok) => {
    const p = spawn(cmd, args, { cwd: ROOT, windowsHide: true, ...opts });
    let out = "";
    p.stdout?.on("data", (c) => { out += c; });
    p.stderr?.on("data", (c) => { out += c; });
    p.on("error", (e) => ok({ status: -1, out: String(e.message) }));
    p.on("close", (status) => ok({ status, out }));
  });
}

/** 合図のサイトを置き直す間だけ名乗り (kind = switch / announce) と合言葉を置く (12-15 総点検 1215-E-6・1215-F-2: scripts/deploy-signal.mjs は、止めるスイッチ・全体アナウンスを
 *  変える置き直しをこの名乗りか印が無ければ止める = _marks.mjs の adminSignal。D1・KV の書きの名乗りとは別の種類)。作り物は本番に行かないので置かない */
export async function signalAs(ctx, kind, fn) {
  if (ctx.src.fake) return fn();
  process.env.EXILEDESK_ADMIN_WRITE = kind;
  process.env.EXILEDESK_ADMIN_NONCE = ctx.nonce;
  try { return await fn(); }
  finally { delete process.env.EXILEDESK_ADMIN_WRITE; delete process.env.EXILEDESK_ADMIN_NONCE; }
}

/** 合図のサイトの 1 ファイル (server/signal/public/<name>) を書き、その 1 ファイルだけ commit (push しない)、合図のサイトを置き直す (スイッチ・全体アナウンス) */
export async function signalWrite(name, text, msg) {
  const rel = `server/signal/public/${name}`;
  writeFileSync(join(ROOT, ...rel.split("/")), text);
  const add = await run("git", ["-C", ROOT, "add", "--", rel]);
  if (add.status !== 0) throw new Error(`${name} の git add で止まった: ${add.out.trim().slice(0, 200)}`);
  const g = await run("git", ["-C", ROOT, "commit", "-q", "-m", msg, "--", rel]);
  if (g.status !== 0 && !/nothing to commit|no changes/i.test(g.out)) throw new Error(`${name} の commit で止まった: ${g.out.trim().slice(0, 200)}`);
  const r = await run(process.execPath, [join(ROOT, "scripts", "deploy-signal.mjs")]);
  if (r.status !== 0) throw new Error(`合図のサイトを置き直す所で止まった: ${r.out.trim().split("\n").slice(-3).join(" / ").slice(0, 300)}`);
}
/** 本物の書き: maint.txt を書き、その 1 ファイルだけ commit (push しない)、合図のサイトを置き直す */
export const realMaintWrite = (text) => signalWrite("maint.txt", text, "chore(switch): 止めるスイッチ (Y-116、管理画面)");

export async function realMaintLive() {
  const r = await fetch(`${MAINT_URL}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return "";
  if (!r.ok) throw new Error(`サイトの maint.txt が読めない (${r.status})`);
  return r.text();
}
