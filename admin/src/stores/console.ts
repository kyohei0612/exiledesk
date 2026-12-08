/**
 * 画面の組み (オーナー 12-06「開いたらできる管理をまず選択させてそれ以外を今のアプリみたいに上のタブで」):
 *   home = 入口 (大きなカードで 要望・バグ / クラフト箱 / 記事 / 記録 を選ぶ)
 *   req・box・plan・post・log・switch = その 1 つの管理だけのページ (左に一覧・右に 1 件)。ほかへは上のタブ (0 = 入口、1〜6)。
 * ページごとに「今の 1 件」(con.sel) を持つ。済ませた物 (返事を置いた・8 秒の待ちに入れた) は見る待ちから抜け、同じ位置の次の 1 件へ移る。
 * 見張り (live.ts) の読み直しでは今の 1 件を勝手に替えない。
 */
import { computed, reactive, watch, type ComputedRef } from "vue";
import type { QueueOp } from "../api/types";
import { editing, res } from "./app";
import { askLeave } from "./confirm";
import { enqueue, pending, queueHooks } from "./queue";
import { forget, live } from "./live";

export type Kind = "req" | "box" | "post";
export type Page = "home" | Kind | "plan" | "log" | "switch";
export interface QItem { k: Kind; id: string }

/** 1〜6 のキーとタブの並び */
export const PAGES = ["req", "box", "plan", "post", "log", "switch"] as const;
export const PAGE_JA: Record<Page, string> = { home: "入口", req: "要望・バグ", box: "クラフト箱", plan: "お題の予定", post: "記事", log: "記録", switch: "スイッチ・アナウンス" };
export const PAGE_EN: Record<Page, string> = { home: "HOME", req: "REQ", box: "BOX", plan: "PLAN", post: "POST", log: "LOG", switch: "SWITCH·ANN" };
export const KIND_JA: Record<Kind, string> = { req: "要望", box: "クラフト箱", post: "人の記事" };
const KEY_PRE: Record<Kind, string> = { req: "fb", box: "box", post: "post" };
export const keyOf = (x: QItem) => `${KEY_PRE[x.k]}:${x.id}`;
const kindOfPre: Record<string, Kind> = { fb: "req", box: "box", post: "post" };

export const con = reactive({
  page: "home" as Page,
  /** ページごとの今の 1 件 */
  sel: { req: null, box: null, post: null } as Record<Kind, string | null>,
  /** 箱のページの右 = 1 件 か お題を変える */
  boxView: "item" as "item" | "topic",
  /** 記録のページ = 記録 か デイリーの比べ */
  logView: "log" as "log" | "daily",
  /** 記事の前後を並べる間だけ一覧を細く */
  wide: false,
  logId: null as string | null,
  /** お題の予定のページの今の日 */
  planDay: null as string | null,
  dailyName: null as string | null,
  /** 畳み (済み・落とした など)。最初は閉じる */
  fold: { req: false, box: false, post: false } as Record<Kind, boolean>,
});

/** 8 秒の待ちに入れた・送った直後の物 (読み直すまで見る待ちから外しておく) */
const gone = reactive(new Set<string>());
export const away = (key: string) => gone.has(key) || pending.some((p) => p.keys.includes(key));

/** 要望が済みか (Y-120): 済みの印か、返事があって「残す」の印が無い物 (Y-120 の前に置いた返事) */
export const reqDone = (f: { done?: boolean; open?: boolean; reply: unknown }) => !!f.done || (!!f.reply && !f.open);
export const qReq = computed(() => (res.feedback.data.value ?? []).filter((f) => !f.reply && !f.done && !f.hold && !away(`fb:${f.id}`)));
export const qBox = computed(() => (res.box.data.value ?? []).filter((b) => b.status === "wait" && !away(`box:${b.id}`)));
export const qPost = computed(() => (res.posts.data.value ?? []).filter((p) => p.status !== "deleted" && (p.status === "pending" || !!p.re_pending) && !away(`post:${p.id}`)));
export const loaded = computed(() => !!res.feedback.data.value && !!res.box.data.value && !!res.posts.data.value);

/** 直している欄を捨ててよいか (無ければそのまま true) */
export async function leaveOk(): Promise<boolean> {
  if (!editing.value) return true;
  if (!(await askLeave(editing.value))) return false;
  editing.value = null;
  return true;
}

/** その 1 件をそのページの右に出す (探す・記録・一覧の行から) */
export async function open(x: QItem) {
  if (con.page === x.k && con.sel[x.k] === x.id && (x.k !== "box" || con.boxView === "item")) return;
  if (!(await leaveOk())) return;
  con.page = x.k;
  con.sel[x.k] = x.id;
  if (x.k === "box") con.boxView = "item";
  forget(keyOf(x));
}

export async function goPage(p: Page) {
  if (con.page === p) return;
  if (!(await leaveOk())) return;
  con.page = p;
}
export async function goTopic() {
  if (!(await leaveOk())) return;
  con.page = "box";
  con.boxView = "topic";
  forget("topic");
}
export async function goDaily(name?: string) {
  if (!(await leaveOk())) return;
  con.page = "log"; con.logView = "daily"; if (name) con.dailyName = name;
}
export async function goLog(id?: string) {
  if (!(await leaveOk())) return;
  con.page = "log"; con.logView = "log"; if (id) con.logId = id;
}
/** Esc (欄の外・選びが無い時): お題を変える → 箱の 1 件 / デイリーの比べ → 記録 */
export async function back() {
  if (con.page === "box" && con.boxView === "topic") { if (await leaveOk()) con.boxView = "item"; return; }
  if (con.page === "log" && con.logView === "daily") con.logView = "log";
}

/**
 * 一覧の今の 1 件を見る待ちに合わせる: 今の 1 件が自分の手で見る待ちから抜けたら、同じ位置の次へ。
 * 見張りの読み直しで抜けた時は動かさない (勝手に替えない)。今の 1 件が無い・消えた時は見る待ちの頭 (無ければ一覧の頭)。
 */
export function followTodo(k: Kind, todo: ComputedRef<string[]>, all: ComputedRef<string[]>) {
  watch(todo, (now, before) => {
    const cur = con.sel[k];
    if (!cur || (all.value.length && !all.value.includes(cur))) { con.sel[k] = now[0] ?? all.value[0] ?? null; return; }
    if (before?.includes(cur) && !now.includes(cur) && !live.reloading) {
      const i = before.indexOf(cur);
      if (now.length) con.sel[k] = now[Math.min(i, now.length - 1)];
    }
  }, { immediate: true });
}

/** j / k: 並んだ行の次・前へ (端は止まる) */
export async function stepIn(k: Kind, ids: string[], d: 1 | -1) {
  if (!ids.length) return;
  const i = ids.indexOf(con.sel[k] ?? "");
  const id = ids[i < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, i + d))];
  await open({ k, id });
}

/** 8 秒の待ちに入れる (済み・保留・落とす・隠す)。入れたらその 1 件は見る待ちから抜ける */
export async function act8(label: string, x: QItem, op: QueueOp, reload: () => Promise<unknown>, local = false) {
  return act8Many(label, [x], op, reload, local);
}
/** まとめて 8 秒の待ちに入れる (要望のまとめて済み) */
export async function act8Many(label: string, xs: QItem[], op: QueueOp, reload: () => Promise<unknown>, local = false) {
  const keys = xs.map(keyOf);
  const ok = await enqueue(label, keys, op, () => { void reload().finally(() => keys.forEach((k) => gone.delete(k))); }, local);
  if (ok) keys.forEach((k) => gone.add(k));
  return ok;
}
queueHooks.undone = (keys) => {
  keys.forEach((k) => gone.delete(k));
  if (keys.length !== 1) return;
  const key = keys[0];
  const k = kindOfPre[key.slice(0, key.indexOf(":"))];
  if (k) void open({ k, id: key.slice(key.indexOf(":") + 1) });
};
