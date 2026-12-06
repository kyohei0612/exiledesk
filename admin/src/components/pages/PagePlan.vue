<script setup lang="ts">
/**
 * お題の予定のページ (D-80g): 頭に次のお題を大きく (NextTopic)、左に週の表 (日・曜日・品・狙いの数・聖別・品質・手で直した印。お題になった日は灰色で「出た / 出る」)、
 * 右に押した日の直す欄 (PlanEdit)。cols = false の間は黄色の帯を出し、書くボタンを止める。
 */
import { computed, watch } from "vue";
import Tag from "../Tag.vue";
import PlanEdit from "./PlanEdit.vue";
import NextTopic from "./NextTopic.vue";
import { nextTopic } from "../../stores/topic";
import type { PlanRow } from "../../api/types";
import { leaveOk, con } from "../../stores/console";
import { res } from "../../stores/app";
import { useViewKeys } from "../../stores/keys";

const plan = computed(() => res.plan.data.value);
const rows = computed(() => plan.value?.rows ?? []);
const WD = ["日", "月", "火", "水", "木", "金", "土"];
const wd = (day: string) => WD[new Date(`${day}T12:00:00+09:00`).getUTCDay()];
const holy = (r: PlanRow) => (r.aims ?? []).some((a) => !!a.noFrac);
const shownAs = (r: PlanRow) => (Date.now() >= Date.parse(`${r.day}T16:00:00+09:00`) ? "出た" : "出る");
const cur = computed(() => rows.value.find((r) => r.day === con.planDay) ?? null);
watch(rows, (list) => { if (!list.some((r) => r.day === con.planDay)) con.planDay = (list.find((r) => r.editable) ?? list[0])?.day ?? null; }, { immediate: true });

async function pick(day: string) { if (day !== con.planDay && (await leaveOk())) con.planDay = day; }
const move = (d: number) => { const i = rows.value.findIndex((r) => r.day === con.planDay); const r = rows.value[i + d]; if (r) void pick(r.day); };
useViewKeys({ j: () => move(1), k: () => move(-1) }, [["j", "/ k 日"]], 1);
</script>

<template>
  <div class="pgcol">
    <NextTopic :t="nextTopic" class="mb-3" />
    <div v-if="plan && plan.cols === false" class="band warn mb-3" role="status"><b>D1</b>品質・手で直した印の列は次の出し (migration 0026) の後に使えます — それまで書くボタンは止めています</div>
    <div v-else-if="plan && !plan.checker" class="band warn mb-3" role="status"><b>CHECK</b>書く前の検査 (planCheck) がまだありません — 書くボタンは止めています</div>
    <div class="pg">
      <aside class="pane">
        <div class="lscroll">
          <div v-if="!plan" class="flex flex-col gap-2 p-2"><div class="skel h-5 w-full" /><div class="skel h-5 w-full" /></div>
          <table v-else class="ptab">
            <thead><tr><th>日</th><th>品</th><th>狙い</th><th>聖別</th><th>品質</th><th /></tr></thead>
            <tbody>
              <tr v-for="r in rows" :key="r.day" :class="{ cur: r.day === con.planDay, gone: !r.editable }" @click="pick(r.day)">
                <td class="font-mono">{{ r.day.slice(5) }} <small>{{ wd(r.day) }}</small></td>
                <td class="t" :title="r.base">{{ r.baseJa || r.base }}<small v-if="r.ilvl"> {{ r.ilvl }}</small></td>
                <td class="font-mono">{{ r.aims?.length ?? "—" }}</td>
                <td><Tag v-if="holy(r)" tone="info" text="聖別あり" /></td>
                <td class="font-mono">{{ r.quality ? `${r.quality.tag} ${r.quality.value}` : "—" }}</td>
                <td>
                  <Tag v-if="r.topic" tone="used" :text="shownAs(r)" />
                  <Tag v-else-if="r.pinned" tone="hold" text="手で直した" />
                </td>
              </tr>
              <tr v-if="!rows.length"><td colspan="6" class="text-ink-2">予定がありません (週の予定は日曜 16:05 に組みます)</td></tr>
            </tbody>
          </table>
        </div>
      </aside>
      <section class="detail">
        <Transition name="swap">
          <div :key="cur?.day ?? 'none'" class="cin">
            <PlanEdit v-if="cur && plan" :row="cur" :cols="plan.cols" :checker="plan.checker" />
            <div v-else class="empty">左の表から日を選んでください</div>
          </div>
        </Transition>
      </section>
    </div>
  </div>
</template>
