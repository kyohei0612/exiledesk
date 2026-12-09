<!--
  ModGoalBox.vue — MOD 一覧の窓の一番上の「完成形の MOD」の枠 (U-12s、スイッチ modGoalBox。要望 e97f5b18 猫ごたつさん 12-09)。
  渡された完成形 (デイリーのお題・シミュの完成形の設定) の狙いを 1 つ 1 行で: 側 (プレ / サフィ)・一覧の行と同じ文・段の条件 (T3 以上)・今の % (表と同じ)。
  押すと下の表のその行へ飛んで光らせる (表の jumpTo)。完成形が無い時は呼ぶ側が出さない。行の側の印 (色の帯と札) は ModListWin が表の slot で付ける
-->
<script setup lang="ts">
import { computed } from "vue";
import { groupLabelOf, type ListRow, type StageItem } from "../../../services/craft-stage/engine";
import { fmtPct } from "../../../utils/format-pct";
import { tr } from "../../../i18n/lang";
import { goalTierText, type GoalHit } from "./mod-goal";

const props = defineProps<{ hits: readonly GoalHit[]; rows: readonly ListRow[]; item: StageItem | null; share: (r: ListRow) => number; tone?: "amber" | "sky" }>();
const emit = defineEmits<{ jump: [hit: GoalHit] }>();
/** この品に行の無い狙いは出さない (起きない筈。ベースの違う完成形を渡された時の守り) */
const shown = computed(() => props.hits.filter((h) => h.row));
const sideText = (r: ListRow): string => (r.side === "prefix" ? tr("プレ", "Pre") : tr("サフィ", "Suf"));
/** 畳む行の仲間 (いずれかの元素耐性) は畳む行の文と、仲間の % の和 */
const textOf = (h: GoalHit): string => h.fold?.text ?? h.row!.text;
const pctOf = (h: GoalHit): string => fmtPct(h.fold ? props.rows.filter((r) => h.fold!.members.includes(r.id)).reduce((n, r) => n + props.share(r), 0) : props.share(h.row!));
</script>

<template>
  <section v-if="shown.length" data-mod-goal-box class="mod-goal-box">
    <h3 class="mod-goal-head">
      <span class="mod-goal-title">◎ {{ tr("完成形の MOD", "Target mods") }}</span>
      <span data-chip="count" class="opacity-60">{{ shown.length }}</span>
      <span class="mod-goal-hint">{{ tr("押すと下の一覧のその行へ", "Press to jump to its row below") }}</span>
    </h3>
    <ul class="mod-goal-list">
      <li v-for="(h, i) in shown" :key="`${h.goal.modId}:${i}`">
        <button type="button" class="mod-goal-item" :data-mod-goal="h.goal.modId" @click="emit('jump', h)">
          <span class="mod-goal-side" :data-side="h.row!.side">{{ sideText(h.row!) }}</span>
          <span class="mod-goal-text text-stage-mod">{{ textOf(h) }}<span v-if="h.row!.group !== 'normal'" class="mod-goal-grp">{{ groupLabelOf(h.row!.group, item) }}</span></span>
          <span class="mod-goal-tier">{{ goalTierText(h.goal) }}</span>
          <span data-chip="share" class="mod-goal-pct" :class="tone === 'sky' ? 'text-sky-200' : 'text-amber-100'">{{ pctOf(h) }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<!-- 色は 1 か所 (--mod-goal)。行の側の印 (.mod-goal-bar・.mod-goal-chip) も ModListWin が表の slot に出すので scoped にしない -->
<style>
:root { --mod-goal: #ff9a52; }
.mod-goal-box { margin: 0.5rem 0 0.75rem; border-radius: 8px; padding: 0.375rem 0.5rem 0.5rem; background: color-mix(in srgb, var(--mod-goal) 8%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mod-goal) 45%, transparent); }
.mod-goal-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; margin-bottom: 0.25rem; font-size: 13px; }
.mod-goal-title { font-weight: 700; color: color-mix(in srgb, var(--mod-goal) 60%, white); }
.mod-goal-hint { font-size: 11px; color: var(--exile-color-text-tertiary); }
.mod-goal-list { display: grid; gap: 0.25rem 0.75rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr)); }
.mod-goal-item { display: flex; width: 100%; align-items: center; gap: 0.375rem; border-radius: 6px; padding: 0.25rem 0.375rem; text-align: left; font-size: 13px; transition: background 0.15s; }
.mod-goal-item:hover { background: rgba(255, 255, 255, 0.06); }
.mod-goal-side { flex-shrink: 0; border-radius: 3px; padding: 1px 4px; font-size: 10px; line-height: 1.2; background: rgba(0, 0, 0, 0.3); color: var(--exile-color-text-secondary); }
.mod-goal-text { min-width: 0; flex: 1; word-break: auto-phrase; }
.mod-goal-grp { margin-left: 0.25rem; display: inline-block; border-radius: 3px; padding: 0 4px; font-size: 10px; vertical-align: 1px; background: rgba(0, 0, 0, 0.3); color: var(--exile-color-text-secondary); }
.mod-goal-tier, .mod-goal-chip { flex-shrink: 0; white-space: nowrap; border-radius: 3px; padding: 1px 5px; font-size: 11px; line-height: 1.2; font-weight: 700; background: color-mix(in srgb, var(--mod-goal) 22%, transparent); color: color-mix(in srgb, var(--mod-goal) 45%, white); box-shadow: 0 0 0 1px color-mix(in srgb, var(--mod-goal) 55%, transparent); }
.mod-goal-chip { font-size: 10px; padding: 1px 4px; line-height: 1; font-weight: 600; }
.mod-goal-pct { flex-shrink: 0; min-width: 3.5rem; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
/* 一覧の行の頭の色の帯 (row-lead・fold-lead の slot) */
/* 畳む行へ飛んだ時の光り (表の行の row-jump と同じ金) */
.mod-goal-flash { animation: mod-goal-flash 1.4s ease-out; border-radius: 6px; }
@keyframes mod-goal-flash { 0% { background: rgba(250, 204, 21, 0); } 15% { background: rgba(250, 204, 21, 0.18); } 100% { background: rgba(250, 204, 21, 0); } }
.mod-goal-bar { align-self: stretch; flex-shrink: 0; width: 3px; margin-right: 2px; border-radius: 2px; background: var(--mod-goal); }
</style>
