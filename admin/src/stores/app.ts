/** 画面全体の状態: 上の帯の中身・各一覧の読み・書けるか (出しの最中・抽選の前後)・時刻の書き方 */
import { computed, reactive, ref, shallowRef, type Ref } from "vue";
import { useNow } from "@vueuse/core";
import { api } from "../api/client";
import type { AppState, BoxEntry, DailyFile, Feedback, LogEntry, PlanRes, Post, ReleaseRes, SwitchRes, TopicsRes } from "../api/types";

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
  plan: resource<PlanRes>("/api/plan"),
  release: resource<ReleaseRes>("/api/release"),
};
export const RES_JA: Record<keyof typeof res, string> = { feedback: "要望", box: "クラフト箱", posts: "人の記事", log: "記録", daily: "デイリーの控え", topics: "お題", sw: "スイッチ", plan: "お題の予定", release: "出しの進み" };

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

/** 書く手を止めるか (出しの最中 Y-112 ④) */
export const canWrite = computed(() => !!app.state && !app.state.releasing);

/** サーバーの時計の JST の 0 時からの分 */
const now = useNow({ interval: 1000 });
export const jstMin = computed(() => {
  const j = new Date(now.value.getTime() + app.skew + 9 * 3600e3);
  return j.getUTCHours() * 60 + j.getUTCMinutes() + j.getUTCSeconds() / 60;
});
export const LOT_FROM = 15 * 60 + 30;
export const LOT_TO = 16 * 60 + 10;
/** 抽選の前後 (JST 15:30〜16:10) は箱の手を止める (D-20d) */
export const lotteryHold = computed(() => jstMin.value >= LOT_FROM && jstMin.value < LOT_TO);

/** 直している欄がある間の守り (離れる時に確かめる)。値 = 何を直しているか */
export const editing = ref<string | null>(null);

/**
 * サーバーの見張り (Y-110): 開いている間 30 秒ごとの /api/ping (--idle の生きている合図) の答えで、
 *   ① サーバーが古い (台本が変わった、stale) → 上の帯で「窓を閉じてアイコンから開き直す」
 *   ② サーバーが立て直された (pid が替わった) → 合言葉も替わるので読み直す。直している欄がある間は帯で知らせるだけ
 */
export const server = reactive({ stale: false, moved: false, pid: 0, gone: false });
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
  } catch { server.gone = true; }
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
