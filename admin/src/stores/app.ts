/** 画面全体の状態: 上の帯の中身・各一覧の読み・書けるか (出しの最中・切り替えの前後)・時刻の書き方 */
import { computed, reactive, ref, shallowRef, type Ref } from "vue";
import { useNow } from "@vueuse/core";
import { api } from "../api/client";
import type { AnnRes, AppState, BoxEntry, DailyFile, Feedback, LogEntry, PlanRes, Post, ReleaseRes, ReplyBg, SwitchRes, TopicsRes } from "../api/types";

export const app = reactive({
  state: null as AppState | null,
  stateError: "" as string,
  stateLoading: false,
  /** サーバーの時計 − この PC の時計 (ms)。抽選の止めをサーバーに合わせる */
  skew: 0,
});

/** 1 つの一覧の読み。失敗しても前の中身は消さない (6b「一覧は消さない」) */
export interface Resource<D> {
  data: Ref<D | null>;
  loading: Ref<boolean>;
  error: Ref<string>;
  load: (refresh?: boolean) => Promise<void>;
}
function resource<D>(path: string): Resource<D> {
  const data = shallowRef<D | null>(null);
  const loading = ref(false);
  const error = ref("");
  async function load(refresh = false) {
    loading.value = true;
    try {
      data.value = await api.get<D>(refresh ? `${path}?refresh=1` : path);
      error.value = "";
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  }
  return { data, loading, error, load };
}

export const res = {
  feedback: resource<Feedback[]>("/api/feedback"),
  box: resource<BoxEntry[]>("/api/box"),
  posts: resource<Post[]>("/api/posts"),
  log: resource<LogEntry[]>("/api/log"),
  daily: resource<DailyFile[]>("/api/daily-compare"),
  topics: resource<TopicsRes>("/api/topics"),
  sw: resource<SwitchRes>("/api/switch"),
  ann: resource<AnnRes>("/api/announce"),
  plan: resource<PlanRes>("/api/plan"),
  release: resource<ReleaseRes>("/api/release"),
  rbg: resource<Record<string, ReplyBg>>("/api/reply/bg"),
};
export const RES_JA: Record<keyof typeof res, string> = { feedback: "要望", box: "クラフト箱", posts: "人の記事", log: "記録", daily: "デイリーの控え", topics: "お題", sw: "スイッチ", ann: "全体アナウンス", plan: "お題の予定", release: "出しの進み", rbg: "返事の裏の確かめ" };

export async function loadState(refresh = false) {
  app.stateLoading = true;
  try {
    app.state = await api.get<AppState>(refresh ? "/api/state?refresh=1" : "/api/state");
    app.stateError = "";
    if (app.state.now) app.skew = Date.parse(app.state.now) - Date.now();
  } catch (e) {
    app.stateError = (e as Error).message;
  } finally {
    app.stateLoading = false;
  }
}

/** 取り直し: 上の帯と、全部の一覧 (操作盤は全部を一度に見せる) */
export async function refreshAll(refresh = true) {
  await Promise.all([loadState(refresh), ...Object.values(res).map((r) => r.load(refresh))]);
}

/**
 * 開いた時に Discord を今読む (Y-46b): サーバーが live の POST /discord/pull を叩いてから D1 を読み直す (数秒)。
 * 先に控えで画面を出し、届いたら要望の一覧と上の帯の数を差し替える。取り直しは refresh=1 の中で同じく読む
 */
export async function pullDiscordOnOpen() {
  try {
    res.feedback.data.value = await api.get<Feedback[]>("/api/feedback?pull=1");
    await loadState();
  } catch { /* 読めなければ控えのまま (一覧は消さない) */ }
}

/** 書く手を止めるか (出しの最中 Y-112 ④) */
export const canWrite = computed(() => !!app.state && !app.state.releasing);
/** 手元だけの書き (要望の済み・保留) は出しの最中も押せる (本番に触れない、Y-120) */
export const canLocal = computed(() => !!app.state);

/** サーバーの時計の JST の 0 時からの分 */
const now = useNow({ interval: 1000 });
export const jstMin = computed(() => {
  const j = new Date(now.value.getTime() + app.skew + 9 * 3600e3);
  return j.getUTCHours() * 60 + j.getUTCMinutes() + j.getUTCSeconds() / 60;
});
export const LOT_FROM = 15 * 60 + 50;
export const LOT_TO = 16 * 60 + 10;
/** 切り替えの前後 (JST 15:50〜16:10) は箱の手を止める (D-20d) */
export const lotteryHold = computed(() => jstMin.value >= LOT_FROM && jstMin.value < LOT_TO);

/** 直している欄がある間の守り (離れる時に確かめる)。値 = 何を直しているか */
export const editing = ref<string | null>(null);

/**
 * サーバーの見張り (Y-110): 開いている間 30 秒ごとの /api/ping (--idle の生きている合図) の答えで、
 *   ① サーバーが古い (台本が変わった、stale) → 直している欄が無ければ自分で立て直す。ある間は上の帯の「再起動」ボタン
 *   ② サーバーが立て直された (pid が替わった) → 合言葉も替わるので読み直す。直している欄がある間は帯で知らせるだけ
 */
export const server = reactive({ stale: false, moved: false, pid: 0, gone: false, restarting: false, restartErr: "", autoTried: false });
export async function pingServer() {
  try {
    const r = await fetch("/api/ping", { cache: "no-store" });
    const j = (await r.json()) as { pid?: number; stale?: boolean };
    server.gone = false;
    server.stale = !!j.stale;
    if (!j.pid) { server.stale = true; return; } // 前の版のサーバー (pid を返さない) = 古い
    if (server.pid && j.pid !== server.pid) {
      if (!editing.value) { location.reload(); return; }
      server.moved = true;
    }
    if (!server.pid) server.pid = j.pid;
    if (server.stale && !editing.value && !server.autoTried && !server.restarting) { server.autoTried = true; void restartServer(); }
  } catch { server.gone = true; }
}

/**
 * 画面の「再起動」(Y-110、オーナー 12-06「ここ出るくらいなら再起動ボタンあって再起動したいわ管理画面」): POST /api/restart → サーバーが書きの待ち・書きかけを済ませて
 * 後継ぎを立てて止まる → pid が替わるのを 1 秒ごとに見て (60 秒まで) 読み直す。前の版のサーバー (道が無い) は窓を閉じて開き直すしかない
 */
export async function restartServer() {
  if (server.restarting) return;
  Object.assign(server, { restarting: true, restartErr: "" });
  const before = server.pid;
  try {
    await api.post("/api/restart");
  } catch (e) {
    const msg = (e as Error).message;
    server.restartErr = /その道は無い|404/.test(msg) ? "このサーバーは再起動の口より前の物です — 窓を閉じて、アイコンから開き直してください" : msg;
    server.restarting = false;
    return;
  }
  for (let i = 0; i < 60; i++) {
    await new Promise((ok) => setTimeout(ok, 1000));
    try {
      const j = (await (await fetch("/api/ping", { cache: "no-store" })).json()) as { pid?: number };
      if (j.pid && j.pid !== before) { location.reload(); return; }
    } catch { /* 立て直しの間は読めない */ }
  }
  Object.assign(server, { restarting: false, restartErr: "60 秒で立ち直りませんでした — アイコンから開き直してください (data-cache/admin/server-out.log)" });
}

export function fmtTime(iso: string | number | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const t = new Date();
  const hm = d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === t.toDateString()) return hm;
  const y = new Date(t.getTime() - 86400e3);
  if (d.toDateString() === y.toDateString()) return `昨日 ${hm}`;
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${hm}`;
}
/** 計器の行の短い時刻 (今日は 12:40、ほかは 12-04) */
export function fmtShort(iso: string | number | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
