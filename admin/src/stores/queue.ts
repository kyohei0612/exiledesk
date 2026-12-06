/**
 * 8 秒の「元に戻す」(落とす・戻す・隠す・保留、6b・Y-112 ①)。待ちはサーバーの待ち列 (POST /api/queue) に持ち、
 * 画面は 4 秒おきに keep を打つ (画面を閉じたらサーバーは送らず捨てる)。マウスが乗ると時計を止める (keep に pause)。
 */
import { reactive } from "vue";
import { api } from "../api/client";
import type { QueueOp, QueueRes } from "../api/types";
import { say } from "./notice";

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
/** 戻した時に呼ぶ (操作盤がその 1 件を真ん中へ戻す) */
export const queueHooks: { undone?: (key: string) => void; sent?: (p: Pending) => void } = {};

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
      setTimeout(() => { p.after?.(); queueHooks.sent?.(p); }, 700);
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
  say(msg, "err");
}

export async function enqueue(label: string, key: string, op: QueueOp, after?: () => void): Promise<boolean> {
  try {
    const r = await api.post<QueueRes>("/api/queue", { op, delayMs: DELAY });
    pending.push({ qid: r.qid, label, key, left: DELAY, paused: false, after });
    if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); }
    return true;
  } catch (e) {
    say((e as Error).message, "err");
    return false;
  }
}

export async function cancel(qid: string) {
  const p = pending.find((x) => x.qid === qid);
  if (!p) return;
  pending.splice(pending.indexOf(p), 1);
  try {
    await api.post(`/api/queue/${qid}/cancel`);
    say(`元に戻しました: ${p.label}`, "info");
    queueHooks.undone?.(p.key);
  } catch (e) {
    say(`戻せませんでした (もう送った): ${(e as Error).message}`, "err");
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
