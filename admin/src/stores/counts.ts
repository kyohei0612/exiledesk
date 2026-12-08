/** 入口のカードと上のタブで同じ数 (待ちの数・新着の数・止めている数)。見張り (live.ts) で読み直すたびに動く */
import { computed } from "vue";
import { res } from "./app";
import { fixedMap, isOpenStop } from "../components/console/logfmt";
import { qBox, qPost, qReq, type Page } from "./console";
import { fresh, freshIn } from "./live";
import { nextTopic, tuneLock } from "./topic";

export interface Count { n: number | null; fresh: number; warn?: boolean; label: string }

const stopped = computed(() => { const all = res.log.data.value ?? []; const fx = fixedMap(all); return all.filter((l) => isOpenStop(l, fx)).length; }); // 直して通過・解決済みは数えない (Y-119)
export const swStop = computed(() => {
  const s = res.sw.data.value?.local;
  return s ? { pages: (s.daily ? 1 : 0) + s.pages.length, cards: s.cards.length } : null;
});

export const counts = computed<Record<Exclude<Page, "home">, Count>>(() => ({
  req: { n: res.feedback.data.value ? qReq.value.length : null, fresh: freshIn("fb", qReq.value.map((f) => f.id)), label: "返事なし" },
  box: { n: res.box.data.value ? qBox.value.length : null, fresh: freshIn("box", qBox.value.map((b) => b.id)) + (fresh.has("topic") ? 1 : 0), label: "見る待ち" },
  plan: { n: nextTopic.value && !tuneLock.value ? 1 : 0, fresh: 0, label: "直せるお題" },
  post: { n: res.posts.data.value ? qPost.value.length : null, fresh: freshIn("post", qPost.value.map((p) => p.id)), label: "見る待ち" },
  log: { n: res.log.data.value ? stopped.value : null, fresh: 0, warn: stopped.value > 0, label: "止まった" },
  switch: { n: swStop.value ? swStop.value.pages + swStop.value.cards + (res.ann.data.value?.local ? 1 : 0) : null, fresh: 0, warn: !!swStop.value && swStop.value.pages + swStop.value.cards > 0, label: res.ann.data.value?.local ? "止め・お知らせ" : "止めている" },
}));
