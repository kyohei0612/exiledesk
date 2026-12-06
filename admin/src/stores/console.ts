/**
 * 操作盤の真ん中 (案 ③): 手の要る物を 1 列 (要望 → 箱 → 記事) に並べ、今の 1 件を真ん中に出す。
 *   item  = 要望・箱・記事の 1 件 (列の中の物か、計器や探すから開いた列の外の物)
 *   list  = 1 つの種類の全部 (保留・済み・お題に出た物なども、ここから開く)
 *   log   = 記録 (戻す・続きから)   daily = デイリーの比べ (読むだけ)
 * 済ませた物 (返事を置いた・8 秒の待ちに入れた) は列から抜け、同じ位置の次の 1 件へ移る。
 */
import { computed, reactive, watch } from "vue";
import type { QueueOp } from "../api/types";
import { editing, res } from "./app";
import { askLeave } from "./confirm";
import { enqueue, pending, queueHooks } from "./queue";

export type Kind = "req" | "box" | "post";
export type Mode = "item" | "list" | "log" | "daily";
export interface QItem { k: Kind; id: string }

export const KIND_EN: Record<Kind, string> = { req: "REQ", box: "BOX", post: "POST" };
export const KIND_JA: Record<Kind, string> = { req: "要望", box: "クラフト箱", post: "人の記事" };
const KEY_PRE: Record<Kind, string> = { req: "fb", box: "box", post: "post" };
export const keyOf = (x: QItem) => `${KEY_PRE[x.k]}:${x.id}`;
const kindOfPre: Record<string, Kind> = { fb: "req", box: "box", post: "post" };

export const con = reactive({
  mode: "item" as Mode,
  cur: null as QItem | null,
  /** 計器・探すから開いた列の外の 1 件 (列が変わっても動かさない) */
  pinned: false,
  listKind: "req" as Kind,
  /** 記事の前後を並べる間だけ真ん中を広げる */
  wide: false,
  logId: null as string | null,
  dailyName: null as string | null,
  /** 計器から真ん中へ走る線の光 (数が変わるたびに 1 回) */
  pulse: 0,
});

/** 8 秒の待ちに入れた・送った直後の物 (読み直すまで列から外しておく) */
const gone = reactive(new Set<string>());
const away = (key: string) => gone.has(key) || pending.some((p) => p.key === key);

export const qReq = computed(() => (res.feedback.data.value ?? []).filter((f) => !f.reply && !f.done && !f.hold && !away(`fb:${f.id}`)));
export const qBox = computed(() => (res.box.data.value ?? []).filter((b) => b.status === "wait" && !away(`box:${b.id}`)));
export const qPost = computed(() => (res.posts.data.value ?? []).filter((p) => p.status !== "deleted" && (p.status === "pending" || !!p.re_pending) && !away(`post:${p.id}`)));
export const Q = computed<QItem[]>(() => [
  ...qReq.value.map((f) => ({ k: "req" as const, id: f.id })),
  ...qBox.value.map((b) => ({ k: "box" as const, id: b.id })),
  ...qPost.value.map((p) => ({ k: "post" as const, id: p.id })),
]);
export const loaded = computed(() => !!res.feedback.data.value && !!res.box.data.value && !!res.posts.data.value);

const same = (a: QItem | null, b: QItem | null) => !!a && !!b && a.k === b.k && a.id === b.id;
export const qIndex = computed(() => Q.value.findIndex((x) => same(x, con.cur)));
/** 今の種類の中の位置 (1 から) と数 */
export const kindPos = computed(() => {
  const c = con.cur;
  if (!c) return { pos: 0, n: 0 };
  const same = Q.value.filter((x) => x.k === c.k);
  return { pos: same.findIndex((x) => x.id === c.id) + 1, n: same.length };
});

let lastIdx = 0;
watch(qIndex, (i) => { if (i >= 0) lastIdx = i; });
watch(Q, (list) => {
  if (con.cur && list.some((x) => same(x, con.cur))) return;
  if (con.cur && con.pinned) return;
  const x = list[Math.min(lastIdx, list.length - 1)] ?? null;
  con.cur = x;
  con.pinned = false;
}, { immediate: true });

/** 直している欄を捨ててよいか (無ければそのまま true) */
export async function leaveOk(): Promise<boolean> {
  if (!editing.value) return true;
  if (!(await askLeave(editing.value))) return false;
  editing.value = null;
  return true;
}

export async function open(x: QItem, pinned = !Q.value.some((y) => same(y, x))) {
  if (con.mode === "item" && same(con.cur, x)) return;
  if (!(await leaveOk())) return;
  con.mode = "item";
  con.cur = x;
  con.pinned = pinned;
  con.pulse++;
}

/** j / k: 列の中を次・前へ (端は回る)。列の外の物を見ている時は、離れた位置から */
export async function step(d: 1 | -1) {
  const list = Q.value;
  if (!list.length) return;
  let i = qIndex.value;
  if (i < 0) i = d > 0 ? lastIdx - 1 : lastIdx;
  const x = list[(i + d + list.length) % list.length];
  await open(x, false);
}

/** 1〜3 = その種類の列の頭 (無ければその種類の全部) / 4 = 記録 */
export async function goKind(k: Kind | "log") {
  if (!(await leaveOk())) return;
  con.pulse++;
  if (k === "log") { con.mode = "log"; return; }
  const x = Q.value.find((y) => y.k === k);
  if (x) { if (con.mode === "item" && con.cur?.k === k) { con.mode = "item"; return; } con.mode = "item"; con.cur = x; con.pinned = false; return; }
  con.mode = "list";
  con.listKind = k;
}
export async function goList(k: Kind) {
  if (!(await leaveOk())) return;
  con.mode = "list"; con.listKind = k; con.pulse++;
}
export async function goDaily(name?: string) {
  if (!(await leaveOk())) return;
  con.mode = "daily"; if (name) con.dailyName = name; con.pulse++;
}
export async function goLog(id?: string) {
  if (!(await leaveOk())) return;
  con.mode = "log"; if (id) con.logId = id; con.pulse++;
}
/** Esc (欄の外): 記録・比べ・一覧から今の 1 件へ戻る */
export async function back() {
  if (con.mode === "item") return;
  if (!(await leaveOk())) return;
  con.mode = "item";
  if (!con.cur) con.cur = Q.value[0] ?? null;
}

/** 今の計器 (線を光らせる・LIVE の印) */
export const liveGauge = computed<Kind | "log">(() => (con.mode === "log" || con.mode === "daily" ? "log" : con.mode === "list" ? con.listKind : con.cur?.k ?? "req"));

/** 8 秒の待ちに入れる (済み・保留・落とす・隠す)。入れたらその 1 件は列から抜け、次の 1 件へ */
export async function act8(label: string, x: QItem, op: QueueOp, reload: () => Promise<unknown>) {
  const key = keyOf(x);
  const ok = await enqueue(label, key, op, () => { void reload().finally(() => gone.delete(key)); });
  if (ok) gone.add(key);
  return ok;
}
queueHooks.undone = (key) => {
  gone.delete(key);
  const [pre, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  const k = kindOfPre[pre];
  if (k) void open({ k, id }, false);
};
