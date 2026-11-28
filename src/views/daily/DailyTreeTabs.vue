<!--
  DailyTreeTabs.vue — 挑戦の木のタブ「ツリー①・②・③」(D-33b ①、スイッチ dailyTrees)。最初から 3 本で、足す・写す・消すボタンは無い。名前は番号のまま。
  木の枠のすぐ上 (始め方の画面の時も出す = 始め方を選ぶ前の木から、ほかの木へ戻れる)。各タブに小さく 始め方の前 / 最終チェック済み の印
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import type { TreeChoice } from "./daily-trees";
import { flag, type Flag } from "../../web/release-flags";

defineProps<{ choices: readonly TreeChoice[]; cur: number }>();
const emit = defineEmits<{ go: [i: number] }>();
const CIRCLED = "①②③";
const name = (i: number): string => tr(`ツリー${CIRCLED[i]}`, `Tree ${i + 1}`);
const topB = flag("dailyTopB" as Flag);
</script>

<template>
  <!-- (D-40c、スイッチ dailyTopB) 道具の帯の枠の中の上の段へ移す (枠を上へ伸ばしてタブを入れる)。並びは daily-top-b.css の order -->
  <Teleport defer to="[data-daily-play] [data-tree-head]" :disabled="!flag('dailyTopB' as Flag)">
  <div data-daily-tree-tabs class="daily-tree-tabs" role="tablist" :aria-label="tr('挑戦のツリー', 'Challenge trees')">
    <button v-for="c in choices" :key="c.i" type="button" role="tab" class="g-tab daily-tree-tab" :class="c.i === cur ? 'on' : ''" :aria-selected="c.i === cur" :aria-label="topB ? name(c.i) : undefined" :data-daily-tree-tab="c.i" @click="emit('go', c.i)">
      <!-- (D-40c ②「鍛冶場の火」) 大きな刻印の数字 + 小さく「ツリー」。読み上げは aria-label の「ツリー①」 -->
      <template v-if="topB"><b class="dn" aria-hidden="true">{{ c.i + 1 }}</b><span class="dl" aria-hidden="true">{{ tr("ツリー", "Tree") }}</span></template>
      <span v-else>{{ name(c.i) }}</span>
      <small v-if="!c.started" class="daily-tree-tab-sub">{{ tr("始め方の前", "Not started") }}</small>
      <small v-else-if="c.ok" class="daily-tree-tab-sub daily-tree-tab-ok" data-daily-tree-tab-ok>{{ tr("✓ 最終チェック済み", "✓ Checked") }}</small>
    </button>
  </div>
  </Teleport>
</template>

<style scoped>
.daily-tree-tabs { display: flex; gap: 6px; margin: 0 0 6px; }
.daily-tree-tab { display: inline-flex; align-items: baseline; gap: 6px; min-height: 30px !important; padding: 0 12px !important; font-size: 13px !important; }
.daily-tree-tab-sub { font-size: 11px; opacity: 0.65; }
.daily-tree-tab-ok { color: var(--skin-title); opacity: 0.9; }
.daily-tree-tab.on .daily-tree-tab-sub { color: inherit; opacity: 0.8; } /* 今のタブは金の地なので字は地の色に合わせる */
</style>
