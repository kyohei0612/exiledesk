/**
 * 作り物のサーバー (画面だけで動かす用)。約束の口を全部メモリの中で答える。書くとメモリの中だけ変わる。
 * URL の切り替え: ?fake&releasing = 出しの最中 / ?fake&lottery = 抽選の前後 (サーバーの今を JST 15:45 に) / ?fake&fail = 返事の 2 段目で止まる /
 * ?fake&slow = 読みを 1.2 秒遅らせる / ?fake&error = 要望の読みが 1 回失敗 / ?fake&broken = 状態に「読めなかった物」(state.errors) / ?fake&usage = Workers の回数
 */
import type { Feedback, LogEntry, PostFull, QueueOp, ReplyStep } from "../api/types";
import { fakeBox, fakeDailyCompare, fakeDailyFiles, fakeFeedback, fakeLog, fakePosts } from "./data";

const q = new URLSearchParams(location.search);
const db = { feedback: fakeFeedback(), box: fakeBox(), posts: fakePosts(), log: fakeLog() };
let fetchedAt = new Date().toISOString();
let failOnce = q.has("fail");
let errorOnce = q.has("error");
let arrived = false;

interface Res { status: number; json: unknown }
// 写しを返す (同じ配列を返すと画面の shallowRef が変わったと気づかない)
const ok = (json: unknown): Res => ({ status: 200, json: json === undefined ? json : JSON.parse(JSON.stringify(json)) });
const err = (status: number, error: string): Res => ({ status, json: { error } });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function addLog(kind: string, what: string, target: string, before: unknown, after: unknown, state: LogEntry["state"] = "ok") {
  db.log.unshift({ id: `fk${Date.now().toString(36)}`, at: new Date().toISOString(), state, by: "admin", kind, what, target, before, after, note: "fake" });
}

/** 今日の JST 15:45 (抽選の前後の止めの中) */
function lotteryNow(): string {
  const d = new Date(Date.now() + 9 * 3600e3);
  d.setUTCHours(15, 45, 0, 0);
  return new Date(d.getTime() - 9 * 3600e3).toISOString();
}

const queue = new Map<string, { timer: ReturnType<typeof setTimeout>; op: QueueOp; left: number; startedAt: number }>();

export async function fakeFetch(method: string, path: string, body: unknown): Promise<Res> {
  await wait(method === "GET" ? (q.has("slow") ? 1200 : 120) : 220);
  const b = (body ?? {}) as Record<string, unknown>;
  const url = new URL(path, location.origin);
  const p = url.pathname;
  if (method === "POST" && q.has("releasing")) return err(423, "releasing");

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
      });
    }
    if (p === "/api/feedback") {
      if (errorOnce) { errorOnce = false; return err(502, "wrangler が答えません (作り物の失敗)"); }
      // 2 回目の取り直しで新着が 2 件届く (新着の帯を見る用)
      if (url.searchParams.has("refresh") && !arrived) {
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
    if (p === "/api/posts") return ok(db.posts.map(({ md: _m, html: _h, pub_html: _p, ...rest }) => rest));
    const pm = p.match(/^\/api\/posts\/([^/]+)$/);
    if (pm) { const x = db.posts.find((y) => y.id === pm[1]); return x ? ok(x) : err(404, "その記事はありません"); }
    if (p === "/api/log") return ok(db.log);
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
    if (failOnce && p === "/api/reply") { failOnce = false; return ok({ ok: false, steps: steps.slice(0, 2), stoppedAt: "signal", error: "合図のサイトの出しで止まりました (作り物)" }); }
    const target: { reply: Feedback["reply"] } | undefined = db.feedback.find((f) => f.id === id) ?? db.box.find((x) => x.id === id);
    if (!target) return err(404, "その id はありません");
    const before = target.reply;
    if (p === "/api/reply") target.reply = { text: String(b.ja), en: b.en ? String(b.en) : undefined, version: b.version ? String(b.version) : undefined, at: new Date().toISOString(), ...(pop ? {} : { pop: false }) };
    addLog("reply", `${b.kind === "box" ? "箱" : "要望"} ${id} に返事を置いた`, `KV fbr:${id}`, before, target.reply);
    return ok({ ok: true, steps, pop });
  }
  if (p === "/api/hold") {
    const f = db.feedback.find((x) => x.id === b.id); if (!f) return err(404, "その id はありません");
    f.hold = !!b.on; return ok({ ok: true });
  }
  const dm = p.match(/^\/api\/feedback\/([^/]+)\/done$/);
  if (dm) { const f = db.feedback.find((x) => x.id === dm[1]); if (!f) return err(404, "その id はありません"); f.done = !!b.on; return ok({ ok: true }); }
  const bm = p.match(/^\/api\/box\/([^/]+)$/);
  if (bm) {
    if (q.has("lottery")) return err(409, "抽選の前後なので止めています");
    const x = db.box.find((y) => y.id === bm[1]); if (!x) return err(404, "その投稿はありません");
    const before = { status: x.status, why: x.why, note: x.note, aims: x.item.aims };
    const act = String(b.act);
    if (x.status === "used") return err(409, "お題に出した投稿は直せません");
    if (act === "note") x.note = String(b.note ?? "");
    else if (act === "aims") { if (!Array.isArray(b.aims) || !b.aims.length) return err(400, "狙いの配列が要る"); x.item.aims = b.aims as typeof x.item.aims; x.status = "wait"; }
    else if (act === "drop") { x.status = "no"; x.why = String(b.why || "運営が落とした"); }
    else if (act === "restore") { x.status = "wait"; x.why = ""; }
    else if (act === "delete") { x.status = "no"; x.why = `消した: ${String(b.why ?? "")}`; }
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
  const um = p.match(/^\/api\/log\/([^/]+)\/undo$/);
  if (um) {
    const x = db.log.find((y) => y.id === um[1]); if (!x) return err(404, "その記録はありません");
    addLog(x.kind, `戻した: ${x.what}`, x.target, x.after, x.before);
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

