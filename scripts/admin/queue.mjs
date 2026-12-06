/**
 * admin/queue.mjs — 8 秒の「元に戻す」の待ち列 (設計図 Y-112 ①)。待ちはサーバーのメモリにだけ持つ (画面の時計に持たせない)。
 *   画面は 4 秒おきに keep を打つ。途切れた (画面を閉じた) 待ちは送らず捨てる。サーバーが止まれば待ちはメモリと一緒に消える (= 送らない)。
 *   keep の { pause: true } の間は時計を止め (残りを持つ)、{ pause: false } で残りから再開する。
 *   送る時は書く口と同じ道 (run) を通る = 書くは 1 つずつ・記録・出しの印の止め (Y-111・Y-112)。
 */
import { randomBytes } from "node:crypto";

const KEEP_GAP_MS = 9000; // keep が 4 秒おき、2 回抜けたら捨てる
/** 待ちに置ける道と手 (戻しの効く物だけ。画面の係との約束 12-06)。ほかは 400 */
const ALLOW = [
  [/^\/api\/box\/[A-Za-z0-9]{4,20}$/, (b) => b.act === "drop" || b.act === "restore"],
  [/^\/api\/posts\/[A-Za-z0-9]{10}$/, (b) => b.act === "hide"],
  [/^\/api\/hold$/, () => true],
  [/^\/api\/feedback\/[A-Za-z0-9-]{4,16}\/done$/, () => true],
  [/^\/api\/feedback\/done$/, (b) => Array.isArray(b.ids) && b.ids.length > 0], // まとめて済み (12-06)
];

export function makeQueue(run) {
  const items = new Map();
  const tick = setInterval(() => {
    const now = Date.now();
    for (const it of items.values()) {
      if (it.state !== "wait") { if (now - it.doneAt > 10 * 60e3) items.delete(it.qid); continue; }
      if (now - it.keptAt > KEEP_GAP_MS) { it.state = "dropped"; it.doneAt = now; it.result = { error: "画面が閉じたので送らなかった" }; continue; }
      if (it.paused) continue;
      if (now >= it.sendAt) {
        it.state = "sending";
        run(it.op).then((r) => { it.state = "sent"; it.result = r; }, (e) => { it.state = "failed"; it.result = { error: e.message, status: e.status ?? 500 }; })
          .finally(() => { it.doneAt = Date.now(); });
      }
    }
  }, 250);
  tick.unref();
  const view = ({ qid, at, state, op, result, paused }) => ({ qid, at, state, path: op.path, ...(paused ? { paused: true } : {}), ...(result ? { result } : {}) });
  return {
    add(op, delayMs) {
      const body = op?.body && typeof op.body === "object" && !Array.isArray(op.body) ? op.body : {};
      if (!op || typeof op.path !== "string" || !ALLOW.some(([re, ok]) => re.test(op.path) && ok(body))) throw Object.assign(new Error("待ちに置けない道か手"), { status: 400 });
      const d = Math.min(15000, Math.max(1000, Number(delayMs) || 8000));
      const qid = randomBytes(6).toString("hex"), now = Date.now();
      items.set(qid, { qid, op: { path: op.path, body }, at: new Date(now + d).toISOString(), sendAt: now + d, keptAt: now, state: "wait" });
      return { qid, at: new Date(now + d).toISOString() };
    },
    keep(qid, pause) {
      const it = items.get(qid);
      if (!it) return null;
      if (it.state === "wait") {
        const now = Date.now();
        it.keptAt = now;
        if (pause === true && !it.paused) { it.paused = true; it.left = Math.max(0, it.sendAt - now); }
        else if (pause === false && it.paused) { it.paused = false; it.sendAt = now + it.left; it.at = new Date(it.sendAt).toISOString(); }
      }
      return view(it);
    },
    cancel(qid) {
      const it = items.get(qid);
      if (!it) return null;
      if (it.state !== "wait") return { ...view(it), cancelled: false };
      items.delete(qid);
      return { qid, cancelled: true };
    },
    list: () => [...items.values()].map(view),
    /** まだ送っていない・送っている最中の数 (送り済みは 10 分残るので list の長さで見ない) */
    pending: () => [...items.values()].filter((it) => it.state === "wait" || it.state === "sending").length,
    stop: () => clearInterval(tick),
  };
}
