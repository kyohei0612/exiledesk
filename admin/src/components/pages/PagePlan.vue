<script setup lang="ts">
/**
 * お題の予定のタブ = 次に出るお題の細かい設定だけ (オーナー 12-06「次に出るお題の修正をすんねんここでは　クラフト箱でもしお題をかえるならそっちでかえてティアとか細かい設定はここでやる予定」)。
 * 左に次のお題を大きく (NextTopic)、右に段・聖別・品質を直す欄 (TopicTune)。今出ているお題は出さない。
 * 週の予定 (daily_plan、D-80g) は箱が先 (D-84) で上書きされて出るお題と違う日があるので、下のボタンで開く奥 (WeekPlan) にしまう。
 */
import { ref } from "vue";
import { CalendarDays, X } from "lucide-vue-next";
import NextTopic from "./NextTopic.vue";
import TopicTune from "./TopicTune.vue";
import WeekPlan from "./WeekPlan.vue";
import { leaveOk } from "../../stores/console";
import { nextEmpty, nextTopic } from "../../stores/topic";

const week = ref(false);
async function toggle() { if (await leaveOk()) week.value = !week.value; }
</script>

<template>
  <div class="pgcol">
    <div class="ptop mb-3">
      <span class="lab">PLAN // 次に出るお題の細かい設定</span>
      <button class="btn sm ml-auto" @click="toggle"><component :is="week ? X : CalendarDays" :size="13" />{{ week ? "週の予定を閉じる" : "週の予定 (出るお題と違う日があります)" }}</button>
    </div>
    <WeekPlan v-if="week" />
    <div v-else class="pg tune">
      <aside class="pane">
        <NextTopic :t="nextTopic" />
      </aside>
      <section class="detail">
        <div v-if="nextTopic" class="cin"><TopicTune :key="nextTopic.id" :t="nextTopic" /></div>
        <div v-else class="empty">次のお題はまだありません — {{ nextEmpty }}</div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.ptop { display: flex; align-items: center; gap: 10px; }
.tune { grid-template-columns: minmax(420px, 46%) minmax(0, 1fr); }
.tune .pane { overflow: auto; }
</style>
