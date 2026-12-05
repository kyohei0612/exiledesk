/** 画面全体の状態: 今の目次・上の帯の中身・各一覧の読み (取り直しで id を保つのは各画面) */
import { computed, reactive, ref, shallowRef, type Ref } from "vue";
import { useNow } from "@vueuse/core";
import { api } from "../api/client";
import type { AppState, BoxEntry, Feedback, LogEntry, Post } from "../api/types";

export type Section = "feedback" | "box" | "posts" | "log" | "daily";

export const app = reactive({
  section: "feedback" as Section,
  state: null as AppState | null,
  stateError: "" as string,
  stateLoading: false,
  /** 命令窓から「この 1 件を開く」(画面が見て選ぶ) */
  jump: null as { section: Section; id: string } | null,
});

/** 1 つの一覧の読み。失敗しても前の中身は消さない (6b「一覧は消さない」) */
export interface Resource<T> {
  data: Ref<T[] | null>;
  loading: Ref<boolean>;
  error: Ref<string>;
  load: (refresh?: boolean) => Promise<void>;
}
function resource<T>(path: string): Resource<T> {
  const data = shallowRef<T[] | null>(null);
  const loading = ref(false);
  const error = ref("");
  async function load(refresh = false) {
    loading.value = true;
    try {
      data.value = await api.get<T[]>(refresh ? `${path}?refresh=1` : path);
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
  feedback: resource<Feedback>("/api/feedback"),
  box: resource<BoxEntry>("/api/box"),
  posts: resource<Post>("/api/posts"),
  log: resource<LogEntry>("/api/log"),
};

export async function loadState(refresh = false) {
  app.stateLoading = true;
  try {
    app.state = await api.get<AppState>(refresh ? "/api/state?refresh=1" : "/api/state");
    app.stateError = "";
  } catch (e) {
    app.stateError = (e as Error).message;
  } finally {
    app.stateLoading = false;
  }
}

/** 取り直し: 上の帯と、今の画面の一覧 */
export async function refreshAll() {
  const s = app.section;
  const r = s === "daily" ? null : res[s];
  await Promise.all([loadState(true), r?.load(true)]);
}

/** 書く手を止めるか (出しの最中 Y-112 ④) */
export const canWrite = computed(() => !!app.state && !app.state.releasing);

/** 抽選の前後 (JST 15:30〜16:10) は箱の手を止める (D-20d) */
const now = useNow({ interval: 30_000 });
export const lotteryHold = computed(() => {
  const j = new Date(now.value.getTime() + 9 * 3600e3);
  const m = j.getUTCHours() * 60 + j.getUTCMinutes();
  return m >= 15 * 60 + 30 && m < 16 * 60 + 10;
});

/** 直している欄がある間の守り (離れる時に確かめる)。値 = 何を直しているか */
export const editing = ref<string | null>(null);

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const t = new Date();
  const hm = d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === t.toDateString()) return hm;
  const y = new Date(t.getTime() - 86400e3);
  if (d.toDateString() === y.toDateString()) return `昨日 ${hm}`;
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${hm}`;
}

export function fmtDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
