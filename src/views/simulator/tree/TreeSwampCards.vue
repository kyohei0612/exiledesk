<!--
  TreeSwampCards.vue — 100 人回しの結果の「沼った場所」を止まりの窓 (TreeGoalStop の案イ) と同じ形のカードで (S-72、スイッチ stopWin、開発版だけ)。
  オーナー 11-25「沼った場所もクソ分かりやすく変えようぜせっかくなら」→ 案「ア」。沼った場所ごとに 1 枚、多い順に 3 枚まで:
  左に大きく人数、主役「n 段目 <手> で沼る」、小さく戻される先 (と約何回に 1 回当たるか)、黄色で 1 人あたりの打ち直しの回数。押すとその箱へ寄る。
  カードは止まりと同じ TreeRunCard (紫。オーナー 11-25「沼は紫で止まりは赤」)。
  数えは今のまま (loopAt・swampRedo、tree-run-swamp の redoLine)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { redoLine } from "../../../services/simulator/tree/tree-run-swamp";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { useTree } from "./use-tree";
import { handName } from "./tree-names";
import { tr } from "../../../i18n/lang";
import TreeRunCard from "./TreeRunCard.vue";

const props = defineProps<{ result: TreeRunResult }>();
const emit = defineEmits<{ go: [id: string] }>();
const t = useTree();
const MAX = 3;
const loops = computed(() => Object.entries(props.result.loopAt ?? {}).sort((a, z) => z[1] - a[1]));
const restN = computed(() => loops.value.slice(MAX).reduce((a, [, n]) => a + n, 0));
const num = (x: number): string => Math.round(x).toLocaleString("en-US");
/** 段と手の短い名前 (「8 段目」「カオスオーブ」)。手の無い箱は段だけ */
const at = (id: string): { step: number; hand: string } => { const h = t.doc.value.boxes[id]?.hand; return { step: stepOf(t.doc.value, id), hand: h ? handName(h.currency) : "" }; };
/** 戻された先で一番多く打ち直した箱 (1 つ) */
const redoOf = (from: string): { box: string; per: number; oneIn: number | null } | null => {
  const rs = Object.entries(props.result.swampRedo ?? {}).filter(([, r]) => r.from === from).map(([box]) => ({ box, ...redoLine(t.doc.value, props.result.swampRedo, box)! }));
  return rs.sort((a, z) => z.per - a.per)[0] ?? null;
};
function backText(from: string): string {
  const r = redoOf(from);
  if (!r) return "";
  const b = at(r.box), hit = r.oneIn ? tr(`・約 ${num(r.oneIn)} 回に 1 回当たり`, `; hits about 1 in ${num(r.oneIn)}`) : "";
  return tr(`外れると ${b.step} 段目の${b.hand}へ戻される${hit}`, `Misses send runs back to the ${b.hand} at step ${b.step}${hit}`);
}
</script>

<template>
  <div v-if="loops.length" data-tree-swamp-cards class="mt-1">
    <TreeRunCard v-for="[id, n] in loops.slice(0, MAX)" :key="id" data-tree-swamp-card tone="swamp" :n="n" :unit="tr('人', '')" :label="tr('沼る', 'swamped')" @go="emit('go', id)">
      {{ tr(`${at(id).step} 段目 `, `Step ${at(id).step} `) }}<span class="text-sky-300">{{ at(id).hand }}</span>{{ tr(" で沼る", ": runs get swamped") }}
      <template v-if="backText(id)" #sub>{{ backText(id) }}</template>
      <template v-if="redoOf(id)" #more>↻ {{ tr("打ち直し", "Redone") }} <b class="text-[13px] text-amber-200">{{ tr(`約 ${num(redoOf(id)!.per)} 回`, `~${num(redoOf(id)!.per)} times`) }}</b> {{ tr("/ 人", "per run") }}</template>
    </TreeRunCard>
    <p v-if="restN" class="mt-0.5 text-[10px] text-violet-200/75">{{ tr(`ほか ${restN} 人`, `${restN} more`) }}</p>
  </div>
</template>
