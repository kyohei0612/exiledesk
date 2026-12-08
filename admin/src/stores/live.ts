/**
 * 見張り (Y-111): 画面が開いて前にある間 (visibilityState = visible)、GET /api/watch を叩き、sig が変わった部だけ今までの GET で読み直す。
 *   10 秒おきに 1 回叩き、その中で 箱・記事・お題 (D1) は 30 秒おき、要望 (KV の印 fbhead の get だけ、Y-43c) は 15 秒おきに parts に入れる。記録 (手元) は毎回 (log.last が変わったら読み直す)。
 *   放置: 2 分マウス・キー・スクロール・タッチが無ければ本番の読み (要望の印・箱・記事・お題) を止め、出しの帯 (手元の記録 release・log) だけ見る。
 *   帯に「放置中 — 触ると再開」。触ったらすぐ 1 回読んで再開 (Y-111、オーナー 12-09「2分さわらなかったら読み込み止まるでおけかな」)。
 *   裏にある間は叩かず、前に戻った時に 1 回すぐ叩く。作り物の時だけ ?watchms=<ms> で全部をその間隔にできる (確かめ用)。
 * 新着: 一覧の読み直し (見張り・取り直しのどちらでも) で増えた物に「新」の印を付ける (開くか 15 分で消える)。入る動きは 4 秒だけ。
 */
import { nextTick, reactive, watch, type Ref } from "vue";
import { api, isFake } from "../api/client";
import type { Topic, WatchPart, WatchRes } from "../api/types";
import { app, loadState, res } from "./app";
import { say } from "./notice";

const q = new URLSearchParams(location.search);
const TICK = 10_000;
// release = 出しの進み (手元のファイルだけ、Y-117)。本番の取り物にならないので毎回 (10 秒おき) 見る
// 要望 (KV) はサーバーが印 fbhead だけを get し、変わった時だけ list する (Y-43c、read.mjs の feedbackWatch) ので 15 秒おき。届いたらすぐ出す (オーナー 12-09「要望きたら即管理画面に反映が目的」)
const EVERY: Record<WatchPart, number> = { box: 30_000, posts: 30_000, topics: 30_000, feedback: 15_000, release: 10_000 };
/** 放置とみなす間 (触らなかった時間)。作り物の時だけ ?idlems=<ms> で短くできる (確かめ用) */
const IDLE_MS = (() => { const n = Number(q.get("idlems")); return isFake && n >= 1000 ? n : 2 * 60_000; })();
/** 本番を読む部 (放置の間は止める)。release は手元の記録だけなので止めない */
const REMOTE: readonly WatchPart[] = ["box", "posts", "topics", "feedback"];
let touchedAt = Date.now();
const fastMs = () => { const n = Number(q.get("watchms")); return (isFake || app.state?.fake) && n >= 1000 ? n : 0; };

export const live = reactive({
  on: false,
  visible: typeof document === "undefined" || document.visibilityState === "visible",
  /** 見張りで分かった、サーバーが本番を最後に読んだ時刻 */
  at: null as string | null,
  /** 最後に見張りが返った時刻 (この PC の時計) */
  checkedAt: 0,
  busy: false,
  error: "",
  /** 見張りの読み直しの最中 (この間に真ん中の 1 件を勝手に替えない) */
  reloading: 0,
  /** 叩いた回数 (確かめ用) */
  n: 0,
  /** 放置中 (2 分触っていない) = 本番の読みを止めている */
  idle: false,
});

const sigs: Partial<Record<WatchPart, string>> = {};
const asked: Partial<Record<WatchPart, number>> = {};
let logLast: string | null | undefined;

export async function watchTick() {
  if (live.busy || document.visibilityState !== "visible") return;
  const now = Date.now();
  const fast = fastMs();
  live.idle = now - touchedAt >= IDLE_MS;
  const parts = (Object.keys(EVERY) as WatchPart[]).filter((p) => !(live.idle && REMOTE.includes(p)) && (!asked[p] || now - asked[p]! >= (fast || EVERY[p]) - 1000));
  live.busy = true;
  try {
    const r = await api.get<WatchRes>(`/api/watch?parts=${parts.join(",")}`);
    live.n++;
    const changed: WatchPart[] = [];
    const errs: string[] = [];
    for (const p of parts) {
      const x = r[p];
      if (!x) continue;
      if ("error" in x) { errs.push(`${p}: ${x.error}`); continue; }
      asked[p] = now;
      if (sigs[p] !== undefined && sigs[p] !== x.sig) changed.push(p);
      sigs[p] = x.sig;
      if (x.at && (!live.at || Date.parse(x.at) > Date.parse(live.at))) live.at = x.at;
    }
    const logChanged = logLast !== undefined && r.log.last !== logLast;
    logLast = r.log.last;
    if (changed.length || logChanged) {
      live.reloading++;
      try {
        // 出しの進みが変わったら上の帯 (出しの印 = 書けるか) も読み直す
        await Promise.all([...changed.map((p) => res[p].load()), ...(logChanged ? [res.log.load(), res.feedback.load()] : []), ...(changed.includes("release") ? [loadState()] : [])]);
        await nextTick();
      } finally { live.reloading--; }
    }
    live.error = errs.join(" / ");
    live.checkedAt = Date.now();
  } catch (e) {
    live.error = (e as Error).message;
  } finally {
    live.busy = false;
  }
}

export function startWatch() {
  if (live.on) return;
  live.on = true;
  const fast = fastMs();
  setInterval(() => void watchTick(), fast ? Math.min(TICK, fast) : TICK);
  // 触った印。放置中に触ったら本番の部をすぐ 1 回読み直す
  const touch = () => {
    touchedAt = Date.now();
    if (!live.idle) return;
    live.idle = false;
    for (const p of REMOTE) delete asked[p];
    void watchTick();
  };
  for (const ev of ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"]) window.addEventListener(ev, touch, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    live.visible = document.visibilityState === "visible";
    if (live.visible) void watchTick();
  });
  void watchTick();
}

/* ---- 新着 ---- */
const FRESH_MS = 15 * 60e3;
const ARRIVE_MS = 4000;
/** 鍵 (fb:<id>・box:<id>・post:<id>・topic) → 届いた時刻 */
export const fresh = reactive(new Map<string, number>());
export const isFresh = (key: string) => fresh.has(key);
/** 届いて 4 秒の間だけ入る動きを付ける */
export const arriving = (key: string) => { const t = fresh.get(key); return !!t && Date.now() - t < ARRIVE_MS; };
export const forget = (key: string) => { fresh.delete(key); };
export const freshIn = (pre: string, ids: string[]) => ids.filter((id) => fresh.has(`${pre}:${id}`)).length;

let news: string[] = [];
let newsT: ReturnType<typeof setTimeout> | null = null;
function announce(what: string) {
  news.push(what);
  if (newsT) clearTimeout(newsT);
  newsT = setTimeout(() => { say(`新着: ${news.join("・")}`, "info"); news = []; }, 120);
}

function track<T extends { id: string }>(data: Ref<T[] | null>, pre: string, label: string, again?: (now: T, old: T) => boolean) {
  watch(data, (n, o) => {
    if (!n || !o) return;
    const before = new Map(o.map((x) => [x.id, x]));
    const added = n.filter((x) => { const b = before.get(x.id); return !b || !!again?.(x, b); });
    if (!added.length) return;
    const t = Date.now();
    for (const x of added) fresh.set(`${pre}:${x.id}`, t);
    announce(`${label} ${added.length} 件`);
  });
}
track(res.feedback.data, "fb", "要望・バグ");
track(res.box.data, "box", "クラフト箱");
track(res.posts.data, "post", "記事", (p, old) => !old.re_pending && !!p.re_pending);
const topicSig = (t: Topic | null | undefined) => (t ? `${t.day}|${t.boxId}|${t.base}` : "");
watch(() => res.topics.data.value, (n, o) => {
  if (!n || !o || topicSig(n.next) === topicSig(o.next)) return;
  fresh.set("topic", Date.now());
});

setInterval(() => { const t = Date.now(); for (const [k, v] of fresh) if (t - v > FRESH_MS) fresh.delete(k); }, 60_000);
