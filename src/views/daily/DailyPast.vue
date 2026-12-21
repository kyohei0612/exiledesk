<!--
  DailyPast.vue — 過去のお題の一覧 (設計図 D-50m、スイッチ dailyPast。要望 fb-6f787b59「クラフトの勉強にものすごく向いた教材」)。
  締めた日のお題を新しい順に 1 行ずつ: 日付・品・完成形の MOD・挑戦 / 完成の数・1 位のスコア。押すとその日のお題のページ (今週の締めた日と同じ見せ方、読むだけ)
-->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import { jaTypeName } from "../../i18n/item-names-ja";
import { baseArt } from "../../components/art/base-art";
import { SLOT_NAMES } from "./daily-api";
import { goDaily } from "./daily-open";
import { loadPastList, loadPastMore, past, type PastRow } from "./daily-past";

onMounted(() => void loadPastList());

const WD: readonly (readonly [string, string])[] = [["日", "Sun"], ["月", "Mon"], ["火", "Tue"], ["水", "Wed"], ["木", "Thu"], ["金", "Fri"], ["土", "Sat"]];
const dayLabel = (d: string): string => { const w = WD[new Date(`${d}T00:00:00Z`).getUTCDay()]!; return `${d.slice(0, 4)}/${d.slice(5).replace("-", "/")} (${tr(w[0], w[1])})`; };
/** 部位で絞る (勉強で同じ部位を続けて見る)。空 = 全部 */
const slot = ref<number | "">("");
const slotsIn = computed(() => [...new Set((past.list ?? []).map((r) => r.slot))].sort((a, b) => a - b));
const rows = computed(() => (past.list ?? []).filter((r) => slot.value === "" || r.slot === slot.value));
const partOf = (n: number): string => { const s = SLOT_NAMES[n]; return s ? tr(s.ja, s.en) : "?"; };
const rateOf = (r: PastRow): string => (r.tried ? `${Math.round((r.solved / r.tried) * 100)}%` : "—");
</script>

<template>
  <div class="g-panel daily-board one daily-past" data-daily-past>
    <button type="button" class="g-btn sm daily-back" data-daily-back @click="goDaily({ view: 'list' })">{{ tr("一覧へ戻る", "Back to the list") }}</button>
    <h2 class="daily-title"><span class="daily-title-plate">{{ tr("過去のお題", "Past challenges") }}</span></h2>
    <p class="daily-sub">{{ tr("締めた日のお題と順位を見られる (挑戦はできない)。押すとその日の完成形・みんなの結果・上位のツリーが見られる。", "Browse closed challenges and their rankings (no new entries). Open a day to see the target, everyone's results, and the top players' trees.") }}</p>
    <p v-if="!past.list && past.failed" class="daily-note">{{ tr("サーバーにつながらない。少し待ってからもう一度読む。", "Couldn't reach the server. Wait a moment and reload.") }} <button type="button" class="g-btn sm" data-ui="daily-past-reload" @click="loadPastList()">{{ tr("もう一度読む", "Reload") }}</button></p>
    <p v-else-if="!past.list" class="daily-note">{{ tr("読み込み中", "Loading") }}</p>
    <p v-else-if="!past.list.length" class="daily-note">{{ tr("締めた日のお題はまだ無い。", "No closed challenges yet.") }}</p>
    <template v-else>
      <label class="daily-past-filter" data-daily-past-slot>{{ tr("部位:", "Slot:") }}
        <select v-model="slot" class="g-input sm" data-ui="daily-past-slot"><option value="">{{ tr(`全部 (${past.list.length}${past.more ? "+" : ""})`, `All (${past.list.length}${past.more ? "+" : ""})`) }}</option><option v-for="s in slotsIn" :key="s" :value="s">{{ partOf(s) }}</option></select>
      </label>
      <ul class="daily-past-list">
        <li v-for="r in rows" :key="r.id">
          <button type="button" class="daily-past-row" :data-daily-past-open="r.id" @click="goDaily({ view: 'detail', q: r.id })">
            <span class="g-slot daily-past-art"><img v-if="baseArt(r.base)" :src="baseArt(r.base)!" alt="" /></span>
            <span class="daily-past-main">
              <small class="daily-past-day">{{ dayLabel(r.day) }}<span v-if="r.fromBox" class="daily-past-tag">{{ tr("投稿", "Posted") }}</span><span v-if="r.easyN" class="daily-past-tag">{{ tr("初心者あり", "Beginner") }}</span></small>
              <b class="daily-past-name">{{ tr(jaTypeName(r.base) || r.baseJa, r.base) }}</b>
              <span class="daily-past-aims">{{ tr(`MOD ${r.modCount} つ`, `${r.modCount} mods`) }}: {{ r.aims.map((a) => tr(a.ja, a.en)).join(" / ") }}</span>
            </span>
            <span class="daily-past-nums">
              <span>{{ tr(`${r.tried} 人挑戦`, `${r.tried} tried`) }}</span>
              <span>{{ tr(`完成 ${r.solved} 人 (${rateOf(r)})`, `${r.solved} finished (${rateOf(r)})`) }}</span>
              <span v-if="r.top" class="daily-past-top">{{ tr(`1 位 ${r.top.name}`, `1st ${r.top.name}`) }}<template v-if="r.top.score != null"> · {{ tr(`スコア ${r.top.score}`, `score ${r.top.score}`) }}</template></span>
            </span>
          </button>
        </li>
      </ul>
      <button v-if="past.more" type="button" class="g-btn sm mt-3" data-daily-past-more :disabled="past.busy" @click="loadPastMore()">{{ past.busy ? tr("読み込み中", "Loading") : tr("もっと前のお題を見る", "Show older challenges") }}</button>
    </template>
  </div>
</template>

<style scoped>
@reference "../../style.css";
.daily-past-filter { display: inline-flex; align-items: center; gap: 6px; margin: 4px 0 8px; font-size: 14px; color: var(--skin-dim); }
.daily-past-list { display: flex; flex-direction: column; gap: 2px; }
.daily-past-row { display: flex; width: 100%; align-items: center; gap: 12px; padding: 6px 8px; text-align: left; border-bottom: 1px solid var(--skin-line); }
.daily-past-row:hover { background: var(--skin-hover); }
.daily-past-art { flex: none; display: grid; place-items: center; width: 52px; height: 52px; }
.daily-past-art img { width: 40px; height: 40px; object-fit: contain; }
.daily-past-main { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 1px; }
.daily-past-day { font-size: 13px; color: var(--skin-dim); white-space: nowrap; }
.daily-past-tag { margin-left: 6px; padding: 0 5px; border: 1px solid var(--skin-line); border-radius: 3px; font-size: 12px; }
.daily-past-name { font-size: 15px; color: var(--skin-title); }
.daily-past-aims { font-size: 13px; color: var(--skin-text); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
.daily-past-nums { display: flex; flex: none; flex-direction: column; align-items: flex-end; gap: 1px; font-size: 13px; color: var(--skin-dim); white-space: nowrap; }
.daily-past-top { color: var(--skin-title); }
/* スマホの形 (1280 未満 = max-md、U-53b・U-53g ③): 数の欄を下の段へ。幅の境は style.css の 1 か所から引く (U-53) */
.daily-past-row { @variant max-md { flex-wrap: wrap; gap: 8px; } }
.daily-past-nums { @variant max-md { flex-direction: row; flex-wrap: wrap; width: 100%; justify-content: flex-start; gap: 4px 12px; padding-left: 60px; white-space: normal; } }
.daily-past-nums > span { @variant max-md { white-space: nowrap; } }
</style>
