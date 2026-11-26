<!--
  TreeRunWhy.vue — 100 人回し・試走の結果のまとめで、完成率のすぐ下に並べる「完成しなかった訳」のカードの組 (スイッチ checkCard)。
  オーナー 11-27「完成率が低い文章のＵＩも沼るとかと一緒のＵＩにしようか。色はそうだな…まぁ止まると一緒の赤でいいや。
  んで沼るとか他の奴一番下に表示してるけど今の完成率が低い理由の位置に持ってこようか、沼と予測不可と、止まりと完成率かな？全部で」。
  並び: 完成率が低い訳 (赤、S-72g の上限ごとに 1 枚) → 止まり (赤、S-72h) → 沼る (紫、S-72) → 予測不可 (茶、S-33e ⑨)。
  数えと言葉の元は今のまま (回しの結果 lowWhy・stuckWhy・loopAt・goalStop など)。カードを押すとその箱へ寄る
-->
<script setup lang="ts">
import { computed } from "vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { useTree } from "./use-tree";
import { handLabel } from "./tree-names";
import { tr } from "../../../i18n/lang";
import TreeRunCard from "./TreeRunCard.vue";
import TreeStopCards from "./TreeStopCards.vue";
import TreeSwampCards from "./TreeSwampCards.vue";
import TreeGoalStop from "./TreeGoalStop.vue";

/** bugStuck = 止まりのうち木の不具合 (予測不可を除いた人、TreeRunReport の数え) */
const props = defineProps<{ result: TreeRunResult; bugStuck: ReadonlyArray<readonly [string, number]> }>();
const emit = defineEmits<{ go: [id: string] }>();
const t = useTree();
const num = (x: number): string => Math.round(x).toLocaleString("en-US");
const div = (x: number): string => (!Number.isFinite(x) ? "—" : x >= 100 ? x.toFixed(0) : x.toFixed(1));
/** 割合を言葉に (S-72g と同じ: 9.5 割以上は「ほぼ全部」、1 割以上は「約 n 割」、それより下は「約 n%」) */
const part = (x: number): string => (x >= 0.95 ? tr("ほぼ全部", "almost all") : x >= 0.095 ? tr(`約 ${Math.round(x * 10)} 割`, `about ${Math.round(x * 10) * 10}%`) : tr(`約 ${Math.max(1, Math.round(x * 100))}%`, `about ${Math.max(1, Math.round(x * 100))}%`));
/** 段と手 (「2 段目 カオスオーブ (狙い無し)」) */
const at = (id: string): { step: number; hand: string } => { const h = t.doc.value.boxes[id]?.hand; return { step: stepOf(t.doc.value, id), hand: h ? handLabel(h) : "" }; };
/** 完成率が低い訳のカード (手の上限・お金の上限ごとに 1 枚)。手の一番多い所はどちらのカードにも同じ物 */
const low = computed(() => {
  const r = props.result, w = r.lowWhy, left = r.n - r.finished;
  if (!w || !left) return [];
  const top = w.top ? { box: w.top.box, ...at(w.top.box), share: part(w.top.share), oneIn: w.top.hits ? num(w.top.tries / w.top.hits) : "" } : null;
  const cards: Array<{ key: string; n: number; main: string; sub: string }> = [];
  if (w.steps) cards.push({ key: "steps", n: w.steps, main: tr(`1 人 ${num(w.capSteps)} 手まで打っても完成しない`, `Not done after ${num(w.capSteps)} crafts each`), sub: tr(`お金は 1 人の使える額の${part(w.moneyShare)}しか使っていない (手の数の上限で止めた)`, `Only ${part(w.moneyShare)} of the money a run may use was spent (stopped at the craft limit)`) });
  if (w.money) cards.push({ key: "money", n: w.money, main: tr(`1 人の使える額 (${div(w.capDiv)} 神) を使い切っても完成しない`, `Not done after spending the ${div(w.capDiv)} div a run may use`), sub: "" });
  return cards.map((c) => ({ ...c, top }));
});
/** 失敗 (ここで終わり) の箱で終わった人 (カードは無く数だけ。前の「ほかの n 人は止まり・失敗」の失敗の側) */
const otherN = computed(() => props.result.failed ?? 0);
</script>

<template>
  <div data-tree-low-why class="-mt-1">
    <TreeRunCard v-for="c in low" :key="c.key" data-tree-low-card tone="stop" :n="c.n" :unit="tr('人', '')" :label="tr('完成せず', 'unfinished')" @go="c.top && emit('go', c.top.box)">
      {{ c.main }}
      <template v-if="c.sub" #sub>{{ c.sub }}</template>
      <template v-if="c.top" #more>{{ tr(`打った手の${c.top.share}は ${c.top.step} 段目の`, `${c.top.share} of their crafts were the `) }}<span class="text-sky-300">{{ c.top.hand }}</span>{{ c.top.oneIn ? tr(`・当たりは約 ${c.top.oneIn} 回に 1 回`, ` at step ${c.top.step}; hits about 1 in ${c.top.oneIn}`) : tr("", ` at step ${c.top.step}`) }}</template>
    </TreeRunCard>
    <TreeStopCards :result="result" :rows="bugStuck" @go="emit('go', $event)" />
    <TreeSwampCards :result="result" @go="emit('go', $event)" />
    <TreeGoalStop :goal-stop="result.goalStop" :ess-stop="result.essStop" :low-stop="result.lowStop" :win="result.stopWin" @go="emit('go', $event)" />
    <p v-if="otherN" data-tree-low-other class="mt-1 text-[11px] text-[#a99d86]">{{ tr(`ほかの ${otherN} 人は失敗の箱で終わった`, `The other ${otherN} ended in a fail box`) }}</p>
  </div>
</template>
