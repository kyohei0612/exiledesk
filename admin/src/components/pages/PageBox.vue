<script setup lang="ts">
/**
 * クラフト箱のページ: 上に次のお題・今日のお題・「お題を変える」(TopicBar)、左に見る待ち (wait)・ok と、
 * 済み・落とした (no・used、畳み・最初は閉じる。オーナー 12-06「USEDとNOに関してはまとめて1つで管理し、デフォで閉じて」)、
 * 右に 1 件 (CoreBox) か お題を変える (CoreTopic)。
 */
import { computed } from "vue";
import TopicBar from "./TopicBar.vue";
import CoreTopic from "./CoreTopic.vue";
import CoreBox from "../core/CoreBox.vue";
import RowList, { type Group, type Row } from "../shell/RowList.vue";
import type { BoxEntry } from "../../api/types";
import { canWrite, fmtShort, res } from "../../stores/app";
import { away, con, followTodo, open, qBox, stepIn } from "../../stores/console";
import { arriving, isFresh } from "../../stores/live";
import { useViewKeys } from "../../stores/keys";
import { aimText } from "../../views/labels";
import { bgMark, bgOf, resumeBg } from "../../stores/replyBg";

const all = computed(() => res.box.data.value ?? []);
const TONE = { wait: "wait", ok: "ok", no: "drop", used: "used" } as const;
const row = (b: BoxEntry): Row => ({
  id: b.id, title: `${b.item.baseJa || b.item.base} · ${aimText(b.item.aims)}`, m: `${b.nick || "—"} · ${b.topicDay ? `お題 ${b.topicDay.slice(5)}` : fmtShort(b.created)}`,
  tone: TONE[b.status], tag: b.status, quiet: b.reply?.pop === false, pend: away(`box:${b.id}`), fresh: isFresh(`box:${b.id}`), arrive: arriving(`box:${b.id}`),
  run: bgMark(b.id) === "run", ...(bgMark(b.id) === "err" ? { bad: bgOf(b.id)?.error ?? "止まった" } : {}), // 返事の裏の確かめ (R-20)
});
const done = computed(() => all.value.filter((b) => b.status === "no" || b.status === "used"));
const groups = computed<Group[]>(() => [
  { key: "wait", name: "見る待ち (wait)", rows: all.value.filter((b) => b.status === "wait").map(row), hint: "9:00 に機械が確かめる前" },
  { key: "ok", name: "ok (抽選の候補)", rows: all.value.filter((b) => b.status === "ok").map(row) },
  { key: "done", name: "済み・落とした", rows: done.value.map(row), fold: true, open: con.fold.box,
    hint: `no ${done.value.filter((b) => b.status === "no").length} · used ${done.value.filter((b) => b.status === "used").length}${con.fold.box ? "" : " · 押すと開く"}` },
]);
const ids = computed(() => groups.value.flatMap((g) => (g.fold && !g.open ? [] : g.rows)).map((r) => r.id));
followTodo("box", computed(() => qBox.value.map((b) => b.id)), computed(() => all.value.map((b) => b.id)));
const bx = computed(() => all.value.find((b) => b.id === con.sel.box) ?? null);
function pick(id: string) { void open({ k: "box", id }); }

useViewKeys({ j: () => void stepIn("box", ids.value, 1), k: () => void stepIn("box", ids.value, -1) }, [["j", "/ k 行"]], 1);
</script>

<template>
  <div class="pgcol">
    <TopicBar />
    <div class="pg">
      <aside class="pane">
        <div class="lscroll">
          <div v-if="!res.box.data.value" class="flex flex-col gap-2 p-2"><div class="skel h-5 w-full" /><div class="skel h-5 w-full" /></div>
          <RowList v-else :groups="groups" :cur="con.boxView === 'item' ? con.sel.box : null" @pick="pick" @fold="con.fold.box = !con.fold.box" @resume="(id) => canWrite && void resumeBg(id, 'box')" />
        </div>
      </aside>
      <section class="detail">
        <Transition name="swap">
          <div :key="con.boxView === 'topic' ? 'topic' : bx?.id ?? 'none'" class="cin">
            <CoreTopic v-if="con.boxView === 'topic'" />
            <CoreBox v-else-if="bx" :item="bx" />
            <div v-else class="empty"><span class="big">✓</span>見る待ちの投稿はありません。新しく届いた物は自動で入ります</div>
          </div>
        </Transition>
      </section>
    </div>
  </div>
</template>
