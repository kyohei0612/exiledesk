/**
 * 8 秒の「元に戻す」(落とす・戻す・隠す・保留、6b・Y-112 ①)。待ちはサーバーの待ち列 (POST /api/queue) に持ち、
 * 画面は 4 秒おきに keep を打つ (画面を閉じたらサーバーは送らず捨てる)。マウスが乗ると時計を止める (keep に pause)。
 */
import { reactive } from "vue";
import { toast } from "vue-sonner";
import { api } from "../api/client";
import type { QueueOp, QueueRes } from "../api/types";

export const DELAY = 8000;

export interface Pending {
  qid: string;
  label: string;
  /** 一覧の行に「置く待ち」を出す鍵 (例 box:<id>) */
  key: string;
  left: number;
  paused: boolean;
  after?: () => void;
}

export const pending = reactive<Pending[]>([]);

let last = performance.now();
let ticking = false;
function tick() {
  const t = performance.now();
  const dt = t - last;
  last = t;
  for (const p of [...pending]) {
    if (p.paused) continue;
    p.left -= dt;
    if (p.left <= 0) {
      pending.splice(pending.indexOf(p), 1);
      // サーバーが送るのを少し待ってから読み直す
      setTimeout(() => p.after?.(), 700);
    }
  }
  if (pending.length) requestAnimationFrame(tick);
  else ticking = false;
}

setInterval(() => {
  for (const p of pending) api.post(`/api/queue/${p.qid}/keep`).catch(() => drop(p, "待ちが途切れたので送りませんでした"));
}, 4000);

function drop(p: Pending, msg: string) {
  const i = pending.indexOf(p);
  if (i >= 0) pending.splice(i, 1);
  toast.error(msg);
}

export async function enqueue(label: string, key: string, op: QueueOp, after?: () => void) {
  try {
    const r = await api.post<QueueRes>("/api/queue", { op, delayMs: DELAY });
    pending.push({ qid: r.qid, label, key, left: DELAY, paused: false, after });
    if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); }
  } catch (e) {
    toast.error((e as Error).message);
  }
}

export async function cancel(qid: string) {
  const p = pending.find((x) => x.qid === qid);
  if (!p) return;
  pending.splice(pending.indexOf(p), 1);
  try {
    await api.post(`/api/queue/${qid}/cancel`);
    toast(`元に戻しました: ${p.label}`);
  } catch (e) {
    toast.error(`戻せませんでした (もう送った): ${(e as Error).message}`);
    p.after?.();
  }
}

/** z = 一番新しい待ちを戻す */
export function undoLast(): boolean {
  const p = pending[pending.length - 1];
  if (!p) return false;
  void cancel(p.qid);
  return true;
}

export function pause(qid: string, on: boolean) {
  const p = pending.find((x) => x.qid === qid);
  if (!p || p.paused === on) return;
  p.paused = on;
  api.post(`/api/queue/${qid}/keep`, { pause: on }).catch(() => {});
}

export function pendingLabel(key: string): string | null {
  return pending.find((p) => p.key === key)?.label ?? null;
}
