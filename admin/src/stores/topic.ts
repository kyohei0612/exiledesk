/**
 * 次のお題の差し替え (Y-113 ④・D-59 の直す口)。POST /api/topic は台本 daily-roll を回すので本番では数十秒〜数分かかる:
 * 押した後は進みを出し、ボタンを止める。409 は文をそのまま出す。15:50〜16:10 と canChange = false の時は押せない。
 */
import { computed, reactive } from "vue";
import { useNow } from "@vueuse/core";
import { api } from "../api/client";
import type { Topic, TopicChangeRes, TopicMode } from "../api/types";
import { app, canWrite, jstMin, loadState, lotteryHold, res } from "./app";
import { say } from "./notice";

export const topicRun = reactive({
  busy: false,
  mode: null as TopicMode | null,
  startedAt: 0,
  /** 最後の失敗の文 (サーバーの文そのまま) */
  error: "",
  last: null as TopicChangeRes | null,
});

const now = useNow({ interval: 1000 });
/** 押してからの秒 (進みの表示) */
export const topicSecs = computed(() => (topicRun.busy ? Math.max(0, Math.round((now.value.getTime() - topicRun.startedAt) / 1000)) : 0));

export const topics = computed(() => res.topics.data.value);
export const nextTopic = computed(() => topics.value?.next ?? null);
export const todayTopic = computed(() => topics.value?.today ?? null);

/** 押せない訳 (押せる時は "") */
export const topicLock = computed(() => {
  if (topicRun.busy) return "組み直しの最中です";
  if (!canWrite.value) return "出しの最中です — 書く手は出しの後に";
  if (lotteryHold.value) return "15:50〜16:10 は切り替えの前後なので止めています";
  if (!topics.value) return "お題を読んでいます";
  if (!nextTopic.value) return "次のお題はまだありません (毎朝 9:00 に置かれます)";
  if (!topics.value.canChange) return "次のお題はもう変えられません (16:00 を過ぎたか、挑戦があります)";
  return "";
});

/** 「12-07 16:00 に出る」 */
export function topicWhen(t: Topic): string {
  const d = new Date(t.startsAt);
  const md = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `${md} ${d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`;
}
export const topicName = (t: Topic) => t.baseJa || t.base;
/** 次のお題が無い時の言葉 (16:00〜翌 9:00) */
export const nextEmpty = computed(() => (jstMin.value < 9 * 60 ? "今日 9:00 に決まります" : "明日 9:00 に決まります"));
export const topicFrom = (t: Topic) => (t.boxId ? `${t.nick || "名前なし"} さんの投稿` : "予定のベース");

export async function changeTopic(body: { mode: TopicMode; boxId?: string; why?: string }) {
  if (topicRun.busy) return false;
  Object.assign(topicRun, { busy: true, mode: body.mode, startedAt: Date.now(), error: "" });
  try {
    const r = await api.post<TopicChangeRes>("/api/topic", body);
    topicRun.last = r;
    say(r.next ? `次のお題を変えました → ${topicName(r.next)}` : "次のお題を変えました", "ok", r.logId);
    return true;
  } catch (e) {
    topicRun.error = (e as Error).message;
    say(topicRun.error, "err");
    return false;
  } finally {
    topicRun.busy = false;
    await Promise.all([res.topics.load(), res.box.load(), res.log.load(), loadState()]);
  }
}

/** 次のお題の細かい設定 (狙いの段・聖別・品質) を直して組み直す (POST /api/topic/tune)。品と MOD は替えない */
export async function topicTune(body: { topicId: string; aims: { modId: string; tier?: number; noFrac?: 1 }[]; quality: { tag: string; value: number } | null }) {
  if (topicRun.busy) return false;
  Object.assign(topicRun, { busy: true, mode: "tune", startedAt: Date.now(), error: "" });
  try {
    const r = await api.post<TopicChangeRes>("/api/topic/tune", body);
    topicRun.last = r;
    say("次のお題の設定を直しました", "ok", r.logId);
    return true;
  } catch (e) {
    topicRun.error = (e as Error).message;
    say(topicRun.error, "err");
    return false;
  } finally {
    topicRun.busy = false;
    await Promise.all([res.topics.load(), res.box.load(), res.log.load(), loadState()]);
  }
}

/** 次のお題の細かい設定を直せるのは、出る何分前まで (D-59 の直す口の門、16:00 の 10 分前 = 15:50) */
export const TUNE_LEAD_MIN = 10;
/** 細かい設定を押せない訳 (押せる時は "") */
export const tuneLock = computed(() => {
  const t = nextTopic.value;
  if (!t) return "次のお題はまだありません";
  if (topicRun.busy) return "組み直しの最中です";
  if (!canWrite.value) return "出しの最中です — 書く手は出しの後に";
  if (now.value.getTime() + app.skew >= Date.parse(t.startsAt) - TUNE_LEAD_MIN * 60e3) return `出る ${TUNE_LEAD_MIN} 分前 (15:50) を過ぎたので直せません`;
  if (topics.value && !topics.value.canChange) return "挑戦があるか出た後なので直せません";
  return "";
});
