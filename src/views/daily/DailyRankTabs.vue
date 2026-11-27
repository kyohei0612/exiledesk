<!--
  DailyRankTabs.vue — 順位のタブ「ハード n 人」「初心者 n 人」(D-50k、スイッチ dailyEasy)。n = そのコースの挑戦の数 (D-50g と同じ数え、古いサーバーは数なし)。
  初心者のあるお題だけ DailyRank が出す。選んだコースは v-model で DailyRank へ。
  week = 今週のお題の棚の上のタブ (D-39i、スイッチ dailyWeekTabs): 同じ形で「ハード」「初心者」の順 (スイッチ dailyWeekHardFirst、閉じている間は「初心者」「ハード」)・人数なし
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { flag } from "../../web/release-flags";
import type { DailyTopic } from "./daily-api";
import type { Course } from "./daily-course";

const props = defineProps<{ topic?: DailyTopic; week?: boolean }>();
const course = defineModel<Course>({ required: true });
const tabs = (): Array<{ c: Course; ja: string; en: string; n: number | undefined }> => {
  const hard = { c: "hard" as const, ja: "ハード", en: "Hard", n: props.topic?.turnout?.tried };
  const easy = { c: "easy" as const, ja: "初心者", en: "Beginner", n: props.topic?.turnoutEasy?.tried };
  if (!props.week) return [hard, easy];
  const w = [{ ...hard, n: undefined }, { ...easy, n: undefined }];
  return flag("dailyWeekHardFirst") ? w : w.reverse(); // 今週の棚も順位と同じハード → 初心者 (D-39i、スイッチ dailyWeekHardFirst。閉じている間は初心者 → ハード)
};
</script>

<template>
  <div class="daily-rank-tabs" role="tablist" :data-daily-rank-tabs="week ? null : ''" :data-daily-week-tabs="week ? '' : null">
    <button v-for="t in tabs()" :key="t.c" type="button" role="tab" class="daily-rank-tab" :class="{ on: course === t.c }" :aria-selected="course === t.c" :data-daily-rank-tab="week ? null : t.c" :data-daily-week-tab="week ? t.c : null" @click="course = t.c">
      {{ tr(t.ja, t.en) }}<small v-if="t.n != null" class="daily-num">{{ tr(` ${t.n} 人`, ` ${t.n}`) }}</small>
    </button>
  </div>
</template>

<style scoped>
.daily-rank-tabs { display: flex; gap: 6px; margin: 2px 0 8px; }
.daily-rank-tab { min-height: 34px; padding: 0 14px; border: 1px solid var(--skin-line, rgba(255, 255, 255, 0.18)); background: rgba(0, 0, 0, 0.25); color: var(--skin-dim, #aaa); font-size: 14px; letter-spacing: 0.08em; white-space: nowrap; }
.daily-rank-tab small { font-size: 13px; margin-left: 2px; }
.daily-rank-tab:hover { color: var(--skin-text, #ddd); }
.daily-rank-tab:focus-visible { outline: 2px solid var(--skin-title, #e8d7a8); outline-offset: 2px; }
.daily-rank-tab.on { border-color: var(--skin-title, #e8d7a8); color: var(--skin-title, #e8d7a8); background: var(--skin-hover, rgba(255, 255, 255, 0.06)); }
</style>
