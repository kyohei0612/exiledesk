/**
 * 作り物のサーバー (画面だけで動かす用)。約束の口を全部メモリの中で答える。書くとメモリの中だけ変わる。
 * URL の切り替え: ?fake&releasing = 出しの最中 / ?fake&lottery = 切り替えの前後 (サーバーの今を JST 15:55 に) / ?fake&fail = 返事の 2 段目で止まる /
 * ?fake&slow = 読みを 1.2 秒遅らせる / ?fake&error = 要望の読みが 1 回失敗 / ?fake&broken = 状態に「読めなかった物」(state.errors) / ?fake&usage = Workers の回数 /
 * ?fake&arrive=<ms> = 開いてから届く箱の投稿と要望 (見張りの見本。既定 40 秒、0 で届かない) / ?fake&nonext = 次のお題がまだ無い (16:00〜翌 9:00) /
 * ?fake&nocols = 予定の表に品質の列がまだ無い / ?fake&livebad = スイッチのサイトが読めない / ?fake&watchms=<ms> = 見張りの間隔 (live.ts) /
 * ?fake&bgfail = 返事の裏の確かめが 1 回止まる / ?fake&bgerr = 返事済みの 1 件 (fake00a1) が裏の確かめで止まった形で始まる (R-20)
 */
import { fakeRelease } from "./release";
import type { Ann, Feedback, LogEntry, PlanRow, PostFull, QueueOp, ReplyBg, ReplyStep, SwState, Topic } from "../api/types";
import { fakeBox, fakeDailyCompare, fakeDailyFiles, fakeFeedback, fakeLog, fakePlan, fakePosts, fakeTopics } from "./data";
import { FAKE_CURRENCIES } from "./currencies";
import WEB_TABS from "../../../src/web/web-tabs.json";
/** スイッチの並び = Web のタブ (本物は scripts/admin/switch.mjs が同じ表から返す、Y-116) */
const FAKE_TABS = WEB_TABS.tabs.map(({ stop, ja, sub }) => ({ id: stop, ja, sub }));

const q = new URLSearchParams(location.search);
const topics0 = fakeTopics();
const db = {
  feedback: fakeFeedback(), box: fakeBox(), posts: fakePosts(), log: fakeLog(),
  topics: { today: topics0.today as Topic | null, next: (q.has("nonext") ? null : topics0.next) as Topic | null },
  plan: fakePlan() as PlanRow[],
  sw: { daily: false, pages: [], cards: [], until: null } as SwState, // 初めは何も止めていない (止めの見本は押して作る)
  // 全体アナウンス (Y-118)。?fake&ann = 出している見本から始める
  ann: (q.has("ann") ? { id: "k3m9x2ab", ja: "18:00 から 30 分ほどメンテナンスをします。\nデイリーはその間止まります。", en: "We will have about 30 minutes of maintenance from 18:00 JST.\nThe Daily challenge will be paused during that time.", at: new Date(Date.now() - 3600e3).toISOString() } : null) as Ann | null,
};
let fetchedAt = new Date().toISOString();
let failOnce = q.has("fail");
let errorOnce = q.has("error");
let arrived = false;
/** 返事の裏の合図・確かめ (R-20)。4 秒で読めた、?fake&bgfail なら 1 回止まる */
const bg: Record<string, ReplyBg> = q.has("bgerr") ? { fake00a1: { kind: "feedback", state: "err", at: Date.now(), rest: ["verify"], stoppedAt: "verify", error: "確かめで止まった: 2 分待っても本番の返事の口から今の文が読めない (作り物)" } } : {};
let bgFail = q.has("bgfail");
function bgRun(id: string, kind: ReplyBg["kind"], rest: ReplyStep[]) {
  bg[id] = { kind, state: "run", at: Date.now(), rest };
  setTimeout(() => {
    if (bgFail) { bgFail = false; bg[id] = { kind, state: "err", at: Date.now(), rest: ["verify"], stoppedAt: "verify", error: "確かめで止まった: 2 分待っても本番の返事の口から今の文が読めない (作り物)" }; }
    else bg[id] = { kind, state: "ok", at: Date.now(), rest: [] };
  }, 4000);
  return bg[id];
}

interface Res { status: number; json: unknown }
// 写しを返す (同じ配列を返すと画面の shallowRef が変わったと気づかない)
const ok = (json: unknown): Res => ({ status: 200, json: json === undefined ? json : JSON.parse(JSON.stringify(json)) });
const err = (status: number, error: string): Res => ({ status, json: { error } });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function addLog(kind: string, what: string, target: string, before: unknown, after: unknown, state: LogEntry["state"] = "ok") {
  const id = `fk${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  db.log.unshift({ id, at: new Date().toISOString(), state, by: "admin", kind, what, target, before, after, note: "fake" });
  return id;
}

/** 今日の JST 15:55 (切り替えの前後の止めの中) */
function lotteryNow(): string {
  const d = new Date(Date.now() + 9 * 3600e3);
  d.setUTCHours(15, 55, 0, 0);
  return new Date(d.getTime() - 9 * 3600e3).toISOString();
}

/* ---- 見張りの見本: 開いて少し後に箱の投稿と要望が 1 つずつ届く ---- */
const arriveMs = q.has("arrive") ? Number(q.get("arrive")) : 40_000;
if (arriveMs > 0) setTimeout(() => {
  const t = new Date().toISOString();
  db.box.unshift({ id: "pboxnew001", created: t, status: "wait", why: null, note: "今送った投稿", item: { base: "Topaz Ring", baseJa: "トパーズリング", ilvl: 82, aims: [{ modId: "fake/new", tier: 1, ja: "+(31-35)% の雷耐性" }] }, nick: "見本D", reply: null });
  db.feedback.unshift({ id: "fakenew1", at: t, kind: "bug", title: "今送った要望: 打ち直しで画面が固まる", text: "今送った要望: 打ち直しで画面が固まる", version: "v0.1.879", lang: "ja", base: "", summary: "エミュ", images: [], reply: null, hold: false });
}, arriveMs);

/** 見張りの印 (中身の短い印。中身が変わると変わる) */
function sig(v: unknown): string {
  const s = JSON.stringify(v);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}
const lists = () => ({ feedback: db.feedback, box: db.box, posts: db.posts.map(({ md: _m, html: _h, pub_html: _p, ...rest }) => rest), topics: db.topics });
const canChange = () => !!db.topics.next && db.topics.next.tries === 0 && !q.has("lottery");
const swLive = () => (q.has("livebad") ? null : db.sw);

/** 次のお題を組み直す (scripts/admin/fake.mjs の redo と同じ形だけ) */
function redo(mode: string, boxId?: string, why?: string): string {
  const n = db.topics.next!;
  const cur = n.boxId ? db.box.find((b) => b.id === n.boxId) : null;
  if (cur) { if (mode === "reject") { cur.status = "no"; cur.why = why || "運営が差し替えました"; } else { cur.status = "ok"; delete cur.topicDay; } }
  const want = mode === "pick" ? boxId! : mode === "reject" ? db.box.find((b) => b.status === "ok" && b.id !== n.boxId)?.id ?? "plan" : "plan";
  if (want === "plan") {
    db.topics.next = { ...n, boxId: null, base: "Lazuli Ring", baseJa: "ラズライトリング", nick: null, note: "", aims: [{ modId: "fake/plan", tier: 1, ja: "最大マナ +(60-69)" }] };
    return "作り物: 予定のベースで組み直した";
  }
  const b = db.box.find((x) => x.id === want)!;
  b.status = "used"; b.topicDay = n.day;
  db.topics.next = { ...n, boxId: b.id, base: b.item.base, baseJa: b.item.baseJa, nick: b.nick, note: b.note, aims: clone(b.item.aims) };
  return `作り物: 投稿 ${b.id} で組み直した`;
}

const queue = new Map<string, { timer: ReturnType<typeof setTimeout>; op: QueueOp; left: number; startedAt: number }>();

export async function fakeFetch(method: string, path: string, body: unknown): Promise<Res> {
  await wait(method === "GET" ? (q.has("slow") ? 1200 : 120) : 220);
  const b = (body ?? {}) as Record<string, unknown>;
  const url = new URL(path, location.origin);
  const p = url.pathname;
  const localOnly = (x: string) => /^\/api\/(hold|feedback\/done|feedback\/[^/]+\/done)$/.test(x); // 手元だけの済み・保留は出しの最中も通す (Y-120)
  const qPath = String((b.op as { path?: string } | undefined)?.path ?? "");
  if (method === "POST" && q.has("releasing") && !p.startsWith("/api/queue/") && !localOnly(p) && !(p === "/api/queue" && localOnly(qPath))) return err(423, "releasing");

  if (method === "GET") {
    if (p === "/api/state") {
      if (url.searchParams.has("refresh")) fetchedAt = new Date().toISOString();
      return ok({
        releasing: q.has("releasing"), fake: true, local: false, fetchedAt,
        counts: { feedback: db.feedback.filter((f) => !f.reply && !f.done).length, box: db.box.filter((x) => x.status === "wait").length, post: db.posts.filter((x) => x.status === "pending").length },
        usage: q.has("usage") ? { live: 41230, web: 18800, limit: 100000 } : null,
        links: { d1Dashboard: "https://dash.cloudflare.com/" },
        errors: q.has("broken") ? ["記事: wrangler が答えません (作り物の失敗)"] : [],
        now: q.has("lottery") ? lotteryNow() : new Date().toISOString(),
        server: { pid: 1, sig: "fake", startedAt: fetchedAt, stale: q.has("stale") },
      });
    }
    if (p === "/api/feedback") {
      if (errorOnce) { errorOnce = false; return err(502, "wrangler が答えません (作り物の失敗)"); }
      // 2 回目の取り直しで新着が 2 件届く (新着の印を見る用)
      if (url.searchParams.has("refresh") && !arrived && fetchedAt !== "") {
        arrived = true;
        const t = new Date().toISOString();
        db.feedback.unshift(
          { id: "n0new001", at: t, kind: "bug", title: "新しい要望: 打ち直しで画面が固まる", text: "連打すると 1 秒ほど固まります。", version: "v0.1.878", lang: "ja", base: "", summary: "エミュ", images: [], reply: null, hold: false },
          { id: "n0new002", at: t, kind: "request", title: "New: dark mode for the tree", text: "Could the tree get a darker theme?", version: "v0.1.878", lang: "en", base: "", summary: "Sim", images: [], reply: null, hold: false },
        );
      }
      return ok(db.feedback);
    }
    if (p === "/api/box") return ok(db.box);
    if (p === "/api/posts") return ok(lists().posts);
    const pm = p.match(/^\/api\/posts\/([^/]+)$/);
    if (pm) { const x = db.posts.find((y) => y.id === pm[1]); return x ? ok(x) : err(404, "その記事はありません"); }
    if (p === "/api/log") return ok(db.log);
    if (p === "/api/reply/bg") return ok(bg);
    if (p === "/api/topics") return ok({ ...db.topics, canChange: canChange(), at: fetchedAt });
    if (p === "/api/watch") {
      const parts = (url.searchParams.get("parts") ?? "").split(",").filter((x) => x in lists()) as (keyof ReturnType<typeof lists>)[];
      const L = lists();
      const at = new Date().toISOString();
      const rel = url.searchParams.get("parts")?.split(",").includes("release") ? { release: { sig: fakeRelease(q).sig, n: null, at: null, read: true } } : {};
      return ok({ ...Object.fromEntries(parts.map((x) => [x, { sig: sig(L[x]), n: Array.isArray(L[x]) ? (L[x] as unknown[]).length : null, at, read: true }])), ...rel, log: { last: db.log[0]?.id ?? null, at: db.log[0]?.at ?? null } });
    }
    if (p === "/api/release") return ok(fakeRelease(q));
    if (p === "/api/announce") return ok({ local: db.ann, live: q.has("livebad") ? null : db.ann, liveError: q.has("livebad") ? "サイトの announce.json が読めない (作り物)" : null, inSync: q.has("livebad") ? null : true, jaMax: 400, enMax: 1000 });
    if (p === "/api/switch") { const live = swLive(); return ok({ local: db.sw, live, liveError: live ? null : "サイトの maint.txt が読めない (作り物)", inSync: live ? true : null, currencies: FAKE_CURRENCIES, tabs: FAKE_TABS }); }
    if (p === "/api/plan") return ok({ cols: !q.has("nocols"), checker: true, rows: db.plan });
    if (p === "/api/daily-compare") {
      const name = url.searchParams.get("name");
      return ok(name ? fakeDailyCompare(name) : fakeDailyFiles());
    }
    if (p === "/api/usage") return ok(null);
    return err(404, `作り物に無い口: ${p}`);
  }

  // ---- 書く口 ----
  if (p === "/api/reply" || p === "/api/reply/resume") {
    const id = String(b.id);
    const pop = b.pop !== false;
    const steps: ReplyStep[] = pop ? ["put", "txt", "signal", "verify"] : ["put", "verify"];
    if (bg[id]?.state === "run") return err(409, "この返事は裏で合図・確かめを回している最中です (済んでから)");
    if (failOnce && p === "/api/reply") { failOnce = false; return ok({ ok: false, steps: steps.slice(0, 1), stoppedAt: "txt", error: "reply.txt の commit で止まった (作り物)" }); }
    const target: { reply: Feedback["reply"] } | undefined = db.feedback.find((f) => f.id === id) ?? db.box.find((x) => x.id === id);
    if (!target) return err(404, "その id はありません");
    const before = target.reply;
    if (p === "/api/reply") target.reply = { text: String(b.ja), en: b.en ? String(b.en) : undefined, version: b.version ? String(b.version) : undefined, at: new Date().toISOString(), ...(pop ? {} : { pop: false }) };
    if (p === "/api/reply" && b.kind !== "box") { const f = db.feedback.find((x) => x.id === id); if (f) { f.done = !!b.done; f.open = !b.done; } } // 返事を置いても勝手に済みにしない (Y-120)
    addLog("reply", `${b.kind === "box" ? "箱" : "要望"} ${id} に返事を置いた${b.done ? "・済みに" : ""}`, `KV fbr:${id}`, before, target.reply);
    const head = steps.slice(0, pop ? 2 : 1); // 印 (静かは置いた所) まで済んで返り、残りは裏で (R-20)
    return ok({ ok: true, steps: head, pop, bg: bgRun(id, b.kind === "box" ? "box" : "feedback", steps.filter((s) => !head.includes(s))) });
  }
  if (p === "/api/hold") {
    const f = db.feedback.find((x) => x.id === b.id); if (!f) return err(404, "その id はありません");
    f.hold = !!b.on; return ok({ ok: true });
  }
  if (p === "/api/feedback/done") {
    const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(String))] : [];
    if (!ids.length || ids.length > 200) return err(400, "ids は要望の id の配列 (200 件まで)");
    const on = b.on !== false;
    const before = Object.fromEntries(ids.map((id) => [id, !!db.feedback.find((f) => f.id === id)?.done]));
    for (const f of db.feedback) if (ids.includes(f.id)) { f.done = on; f.open = !on; }
    const logId = addLog("done", `要望 ${ids.length} 件を${on ? "済みに" : "済みから外す"}`, "done.json", before, Object.fromEntries(ids.map((id) => [id, on])));
    return ok({ ok: true, logId, n: ids.length, done: on });
  }
  const dm = p.match(/^\/api\/feedback\/([^/]+)\/done$/);
  if (dm) { const f = db.feedback.find((x) => x.id === dm[1]); if (!f) return err(404, "その id はありません"); f.done = !!b.on; f.open = !b.on; return ok({ ok: true }); }
  if (p === "/api/topic") {
    if (q.has("lottery")) return err(409, "切り替えの前後なので止めています");
    const n = db.topics.next;
    if (!n) return err(409, "次のお題がまだ無い (毎朝 9:00 に置く)");
    if (!canChange()) return err(409, "次のお題はもう変えられない (16:00 を過ぎたか、挑戦がある)");
    const mode = String(b.mode);
    if (mode === "pick" && !db.box.some((x) => x.id === b.boxId && (x.status === "ok" || x.status === "wait"))) return err(409, `お題を変えられなかった: 直す口: 何も書かずに終わる — 選んだ投稿 ${String(b.boxId)} が箱に無い`);
    if (mode === "reject" && !n.boxId) return err(400, "今のお題は箱の投稿でない (落とす投稿が無い)");
    if (!["pick", "plan", "reject"].includes(mode)) return err(400, "mode は pick / plan / reject");
    await wait(2500); // 台本を回す時間の見本
    const before = { day: n.day, boxId: n.boxId, base: n.base, baseJa: n.baseJa };
    const out = redo(mode, b.boxId ? String(b.boxId) : undefined, b.why ? String(b.why) : undefined);
    const logId = addLog("topic", `次のお題を変える (${mode}${mode === "pick" ? ` ${String(b.boxId)}` : ""})`, `daily_topics:d${n.day}`, before, { mode });
    return ok({ ok: true, logId, next: db.topics.next, out });
  }
  if (p === "/api/topic/tune") {
    const n = db.topics.next;
    if (!n) return err(409, "次のお題がまだ無い (毎朝 9:00 に置く)");
    if (n.id !== b.topicId) return err(409, "次のお題が替わりました — 読み直してから直す");
    if (!canChange()) return err(409, "次のお題はもう変えられない (16:00 を過ぎたか、挑戦がある)");
    const aims = Array.isArray(b.aims) ? (b.aims as { modId: string; tier?: number; noFrac?: number }[]) : [];
    if (aims.length !== n.aims.length || aims.some((a, i) => a.modId !== n.aims[i].modId)) return err(400, "狙いの MOD は替えられない (段・聖別・品質だけ)");
    if (aims.filter((a) => a.noFrac).length > 1) return err(400, "聖別は 1 つまで");
    await wait(2500); // 台本を回す時間の見本
    const before = { aims: clone(n.aims), quality: n.quality ?? null };
    n.aims = n.aims.map((a, i) => ({ ...a, tier: aims[i].tier, noFrac: aims[i].noFrac ? 1 : undefined }));
    n.quality = (b.quality as Topic["quality"]) ?? null;
    const logId = addLog("topic", "次のお題の細かい設定", `daily_topics:${n.id}`, before, { aims, quality: n.quality });
    return ok({ ok: true, logId, next: n, out: "" });
  }
  if (p === "/api/announce/translate") {
    const ja = String(b.ja ?? "").trim();
    if (!ja) return err(400, "日本語の文が空");
    await wait(1500);
    return ok({ en: `[EN sample] ${ja.length} chars of Japanese. Maintenance will finish around 18:00 JST. Thank you for using ExileDesk!` });
  }
  if (p === "/api/announce") {
    const ja = String(b.ja ?? "").trim(), en = String(b.en ?? "").trim();
    if (b.off && !db.ann) return err(400, "今は出していない");
    if (!b.off && (!ja || !en)) return err(400, "日本語か英語の文が空");
    const next: Ann | null = b.off ? null : { id: Math.random().toString(36).slice(2, 10).padEnd(8, "0"), ja, en, at: new Date().toISOString() };
    await wait(1500);
    const logId = addLog("announce", b.off ? "全体アナウンスを下げる" : "全体アナウンスを出す", "signal:announce.json", clone(db.ann), next);
    db.ann = next;
    return ok({ ok: true, logId, state: next, live: !q.has("livebad") });
  }
  if (p === "/api/switch") {
    const next: SwState = { daily: !!b.daily, pages: [...new Set((Array.isArray(b.pages) ? b.pages : []).map(String).filter((x) => x !== "daily" && FAKE_TABS.some((t) => t.id === x)))].sort(), cards: [...new Set((Array.isArray(b.cards) ? b.cards : []).map(String))].sort(), until: null };
    const um = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(b.until ?? "").trim());
    if (String(b.until ?? "").trim() && !um) return err(400, "再開の時刻は 18:00 の形 (空でもよい)");
    next.until = um ? `${um[1].padStart(2, "0")}:${um[2]}` : null;
    if (next.cards.some((c) => !FAKE_CURRENCIES.some((x) => x.id === c))) return err(400, "知らないカレンシーの id がある (currency-hover-ja.json の鍵だけ)");
    if (JSON.stringify(next) === JSON.stringify({ ...db.sw, pages: [...db.sw.pages].sort(), cards: [...db.sw.cards].sort(), until: db.sw.until ?? null })) return err(400, "変わる所が無い");
    await wait(1500);
    const logId = addLog("switch", "止めるスイッチ", "signal:maint.txt", clone(db.sw), next);
    db.sw = next;
    return ok({ ok: true, logId, state: next, live: !q.has("livebad") });
  }
  const plm = p.match(/^\/api\/plan\/(\d{4}-\d{2}-\d{2})$/);
  if (plm) {
    if (q.has("lottery")) return err(409, "切り替えの前後なので止めています");
    if (q.has("nocols")) return err(409, "予定の表に品質・pinned の列がまだ無い (migration 0026 の出しの後に使える)");
    const r = db.plan.find((x) => x.day === plm[1]); if (!r) return err(404, "その日の予定が無い");
    if (!r.editable) return err(409, "その日はもうお題になっている (変えるのは「お題を変える」の側)");
    const aims = Array.isArray(b.aims) ? (b.aims as PlanRow["aims"])! : [];
    if (!String(b.base ?? "").trim() || !aims.length) return err(400, "base・ilvl・aims が要る");
    if (aims.some((a) => (a.tier ?? 1) > 8)) return err(409, "通らない: 段 T9 より下はこの ilvl では出ない (作り物の検査)");
    const before = clone(r);
    Object.assign(r, { base: String(b.base), ilvl: Number(b.ilvl), aims, quality: b.quality ?? null, pinned: true });
    const logId = addLog("plan", `予定 ${r.day} を直す`, `daily_plan:${r.day}`, { base: before.base, ilvl: before.ilvl, aims: before.aims, quality: before.quality, pinned: before.pinned }, { base: r.base, ilvl: r.ilvl, aims: r.aims, quality: r.quality, pinned: true });
    return ok({ ok: true, logId, day: r.day });
  }
  const bm = p.match(/^\/api\/box\/([^/]+)$/);
  if (bm) {
    if (q.has("lottery")) return err(409, "切り替えの前後なので止めています");
    const x = db.box.find((y) => y.id === bm[1]); if (!x) return err(404, "その投稿はありません");
    const before = { status: x.status, why: x.why, note: x.note, aims: x.item.aims };
    const act = String(b.act);
    if (x.status === "used") return err(409, "お題に出した投稿は直せません");
    if (act === "note") x.note = String(b.note ?? "");
    else if (act === "aims") { if (!Array.isArray(b.aims) || !b.aims.length) return err(400, "狙いの配列が要る"); x.item.aims = b.aims as typeof x.item.aims; x.status = "wait"; }
    else if (act === "drop") { x.status = "no"; x.why = String(b.why || "運営が落としました"); }
    else if (act === "restore") { x.status = "wait"; x.why = ""; }
    else if (act === "delete") { x.status = "no"; x.why = b.why ? `消した: ${String(b.why)}` : "消した"; }
    else return err(400, "知らない手です");
    addLog("box", `箱 ${x.id} を ${act}`, `D1 daily_box ${x.id}`, before, { status: x.status, why: x.why, note: x.note, aims: x.item.aims });
    return ok({ ok: true });
  }
  const pm = p.match(/^\/api\/posts\/([^/]+)$/);
  if (pm) {
    const x: PostFull | undefined = db.posts.find((y) => y.id === pm[1]); if (!x) return err(404, "その記事はありません");
    const before = { status: x.status };
    const act = String(b.act);
    x.status = act === "publish" || act === "unhide" ? "published" : act === "hide" ? "hidden" : act === "delete" ? "deleted" : x.status;
    if (act === "publish") { x.re_pending = 0; x.published_at ??= new Date().toISOString(); }
    x.why = b.why ? String(b.why) : x.why;
    addLog("post", `記事 ${x.id} を ${act}`, `D1 blog_posts ${x.id}`, before, { status: x.status, why: x.why });
    return ok({ ok: true });
  }
  const rm = p.match(/^\/api\/log\/([^/]+)\/resolve$/); // 手で解決済み (Y-119)
  if (rm) {
    const x = db.log.find((y) => y.id === rm[1]); if (!x) return err(404, "その記録はありません");
    if (x.state === "ok") return err(409, "済みの行は解決済みにしない");
    x.resolved = b.on === false ? undefined : { by: "fake", at: new Date().toISOString(), why: String(b.why ?? "") };
    return ok({ ok: true, id: x.id, resolved: x.resolved ?? null });
  }
  const um = p.match(/^\/api\/log\/([^/]+)\/undo$/);
  if (um) {
    const x = db.log.find((y) => y.id === um[1]); if (!x) return err(404, "その記録はありません");
    if (x.kind === "done") for (const [id, was] of Object.entries(x.before as Record<string, boolean>)) { const f = db.feedback.find((y) => y.id === id); if (f) f.done = was; }
    if (x.kind === "switch") { await wait(1500); db.sw = clone(x.before as SwState); }
    if (x.kind === "announce") { await wait(1500); db.ann = clone(x.before as Ann | null); }
    if (x.kind === "plan") { const r = db.plan.find((y) => `daily_plan:${y.day}` === x.target); if (r) Object.assign(r, clone(x.before as object)); }
    if (x.kind === "topic") {
      const bf = x.before as { boxId: string | null };
      if (!canChange()) return err(409, "次のお題はもう変えられない");
      await wait(2500);
      if (bf.boxId) { const bb = db.box.find((y) => y.id === bf.boxId); if (bb) bb.status = "ok"; redo("pick", bf.boxId); } else redo("plan");
    }
    addLog(x.kind, `戻した: ${x.what} (戻す ${x.id})`, x.target, x.after, x.before);
    return ok({ ok: true });
  }
  if (p === "/api/queue") {
    const op = b.op as QueueOp; const delay = Number(b.delayMs) || 8000;
    const qid = `q${Math.random().toString(36).slice(2, 8)}`;
    const fire = () => { queue.delete(qid); void fakeFetch("POST", op.path, op.body); };
    queue.set(qid, { timer: setTimeout(fire, delay), op, left: delay, startedAt: Date.now() });
    return ok({ qid, at: new Date().toISOString() });
  }
  const qm = p.match(/^\/api\/queue\/([^/]+)\/(keep|cancel)$/);
  if (qm) {
    const e = queue.get(qm[1]); if (!e) return err(404, "もう送ったか捨てました");
    if (qm[2] === "cancel") { clearTimeout(e.timer); queue.delete(qm[1]); return ok({ ok: true }); }
    // keep に { pause: true|false } (約束に足した所): 止めている間は時計を止める
    if (b.pause === true) { clearTimeout(e.timer); e.left -= Date.now() - e.startedAt; }
    else if (b.pause === false) { e.startedAt = Date.now(); e.timer = setTimeout(() => { queue.delete(qm[1]); void fakeFetch("POST", e.op.path, e.op.body); }, Math.max(0, e.left)); }
    return ok({ ok: true });
  }
  return err(404, `作り物に無い口: ${p}`);
}
