<!--
  TreeStopCards.vue — 100 人回しの結果の「止まり」(ツリーの不具合 = 止まりで終わった人のうち予測不可を除いた人) を、沼った場所・予測不可と同じ形のカードで (S-72h、スイッチ stopCard)。
  オーナー 11-25「止まりに関してはさっきの沼るや予測不可のようにUI直してないからこっちを止まるのUIに変えてくれ。分かりやすく原因もクレ。
  てかツリー不具合ならそこから要望にまんま不具合入れるように改造してくれ」。
  止まった箱ごとに 1 枚・多い順に 3 枚まで (残りは「ほか n 人」)。左に大きく「n 人 / 止まり」、主役「<段> 段目 <手> の後…」、小さく何が起きたか、黄色でどうすれば先へ進むか。
  押すとその箱へ寄る。サイトの不具合 (印 bug) はカードの下の「不具合を送る」で、何が起きたかを入れた要望の窓を開く (木は要望に付く、TreeBugReport)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { useTree } from "./use-tree";
import { tr } from "../../../i18n/lang";
import { stopReport, stopWords } from "./tree-stop-words";
import { reportTreeBug } from "./TreeBugReport.vue";
import TreeRunCard from "./TreeRunCard.vue";

const props = defineProps<{ result: TreeRunResult; rows: ReadonlyArray<readonly [string, number]> }>();
const emit = defineEmits<{ go: [id: string] }>();
const t = useTree();
const MAX = 3;
const cards = computed(() => props.rows.slice(0, MAX).map(([id, n]) => ({ id, n, w: props.result.stuckWhy[id], s: stopWords(t.doc.value, id, props.result.stuckWhy[id]) })));
const restN = computed(() => props.rows.slice(MAX).reduce((a, [, n]) => a + n, 0));
function send(id: string, n: number): void {
  reportTreeBug(t.doc.value, stopReport(t.doc.value, id, props.result.stuckWhy[id], n, props.result.n));
}
</script>

<template>
  <div v-if="cards.length" data-tree-stop-cards class="mt-1">
    <div v-for="c in cards" :key="c.id" data-tree-stop-card>
      <TreeRunCard tone="stop" :n="c.n" :unit="tr('人', '')" :label="tr('止まり', 'stuck')" @go="emit('go', c.id)">
        {{ tr(`${c.s.step} 段目 `, `Step ${c.s.step} `) }}<span class="text-sky-300">{{ c.s.hand }}</span>{{ c.s.head }}
        <template v-if="c.s.cause" #sub>{{ c.s.cause }}</template>
        <template #more>→ {{ c.s.fix }}</template>
      </TreeRunCard>
      <div v-if="c.s.bug" class="mt-0.5 flex justify-end">
        <button type="button" data-tree-stop-send class="g-btn sm" @click="send(c.id, c.n)">{{ tr("不具合を送る", "Send bug") }}</button>
      </div>
    </div>
    <p v-if="restN" class="mt-0.5 text-[10px] text-red-200/75">{{ tr(`ほか ${restN} 人`, `${restN} more`) }}</p>
  </div>
</template>
