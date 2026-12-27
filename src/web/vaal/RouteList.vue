<!--
  RouteList.vue — ヴァールの天秤の答えの大きな数字のすぐ下の、道の一覧 (U-49g・A-31、ジェム部長 12-27)
  オーナー 12-27「いや別に他の道も新しい道あってもいいでしょそもそおも 非表示にする必要ない」(ブラック 274 経由): 道はどれも隠さずいつも並べる。
  1 行 = 道の名前と収支の期待値 (答えの大きな数字と同じ n 回の収支 = runProfit) だけ。並びは use-vaal-web の views のまま (収支の高い順、計算できない・予算不足は後ろ)。
  選んでいる道は ● と薄い赤、最も得は「最も得」の札。押すとその道を選ぶ (道のプルダウンと同じ chooseRoute)。
  完成品を買う道 (0 の基準) は出さない (札と同じ)。損・予算不足・計算できない道も消さず、短い訳の字で残す。
  入力で 1 mm も動かない: 道の数は決まっていて (基準を除く 5 つ) 1 行の高さも決めるので、順が入れ替わっても一覧の高さは同じ。● と札は場所を取ったまま隠す。名前は 1 行で、幅 560 以下は短い名前 (route-text の routeShort)、それでも入らなければ … で切る
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { evClass } from "../../views/gem-corrupt/ui";
import { fair } from "./one-unit";
import { isBase, overBudget, routeShort } from "./route-text";
import type { RouteView, VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const rows = computed(() => props.v.views.value.filter((x) => !isBase(x)));
/** 選んでいる道 = 答えに出ている道 (chosen、どれも選ばれていない間は先頭 = 最も得) */
const isOn = (x: RouteView): boolean => props.v.chosen.value?.r.id === x.r.id;
/** 右の字: 収支 / 予算不足 / 計算できない訳 (短く。長い訳は札と「他の結果も見る」にある) */
function valueText(x: RouteView): string {
  if (!x.r.ok) return x.r.unlisted ? tr("出品なし", "Not listed") : tr("値段が足りない", "Missing prices");
  if (x.short || !x.run) return overBudget(props.v);
  return fair(x.run.profit, true);
}
</script>

<template>
  <ul class="vw-rlist" data-vaal-route-list :aria-label="tr('道の一覧 (収支の期待値の高い順)', 'Routes (highest expected profit first)')">
    <li v-for="x in rows" :key="x.r.id">
      <button type="button" class="vw-rl" :class="{ on: isOn(x) }" :aria-pressed="isOn(x)" :data-vaal-route-row="x.r.id" data-ui="vaal-route-row" @click="v.chooseRoute(x.r.id)">
        <span class="vw-rl-dot" :class="{ 'vw-keep-hidden': !isOn(x) }" aria-hidden="true">●</span>
        <span class="vw-rl-n" :title="x.r.label"><span class="vw-rl-full">{{ x.r.label }}</span><span class="vw-rl-short">{{ routeShort(x.r.id) }}</span></span>
        <span class="vw-tag vw-rl-tag" :class="{ 'vw-keep-hidden': !x.best }" :aria-hidden="!x.best">{{ tr("最も得", "Best") }}</span>
        <b class="vw-rl-v" :class="x.r.ok && x.run ? evClass(x.run.profit) : 'vw-dim'">{{ valueText(x) }}</b>
      </button>
    </li>
  </ul>
</template>
