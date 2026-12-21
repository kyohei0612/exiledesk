<!--
  RouteCards.vue — ヴァールの天秤 (Web) の段 ③ の結果の札 (U-49g、C1 の札、U1T 12-21・練り直し 12-22)
  B-3 (オーナー 12-22「これで」) の ● 答えの段。値段の段のすぐ下で、値段・回数・前提を触るとすぐ数字が変わる。中は 選んだ道 (既定は最も得) の名前と大きな数字だけ
  (オーナー 12-22「ここも情報過多みずらい」「注目する所はしっかり強調で大きく」)。大きな数字は ② で選んだ回数 (か予算) でやった時の期待損益。
  答えのすぐ下に 比べる量 (回数 / 予算)・道・表示通貨 (CompareRow.vue、答えを見ながら触れる)。
  費用・率・結果の内訳・ほかの道の札は下の「▸ 他の結果も見る」(RouteMore.vue)。ジェムの値段 3 つがそろうまで答えは待ちの字 (v.resultsOpen)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { evClass } from "../../views/gem-corrupt/ui";
import { expLabel, isBase } from "./route-text";
import { inUnit, unitFor } from "./one-unit";
import type { VaalWeb } from "./use-vaal-web";
import CompareRow from "./CompareRow.vue";

const props = defineProps<{ v: VaalWeb }>();
const c = computed(() => props.v.chosen.value);
const open = computed(() => !!props.v.g.selected.value && props.v.resultsOpen.value);
/** 大きな数字 = 選んだ回数 (か予算) の期待損益。完成品を買う道 (基準) が選ばれた時は 0 */
const big = computed(() => {
  const x = c.value;
  if (!x || !x.r.ok) return "—";
  if (isBase(x)) return tr("0 (基準)", "0 (baseline)");
  if (!x.run) return x.short ? tr("予算不足", "Over budget") : "—";
  return inUnit(x.run.profit, unitFor([x.r.expectedCost, x.run.cost, x.run.profit]), true);
});
const bigClass = computed(() => {
  const x = c.value;
  return evClass(!x || isBase(x) || !x.run ? null : x.run.profit);
});
/** 大きな数字の下の 1 行 */
const note = computed(() => {
  const x = c.value;
  if (!x || !x.r.ok) return "";
  if (isBase(x)) return tr("どの道も、完成品を買うより損になる", "Every route loses against buying the finished gem");
  if (!x.run) return "";
  return `${expLabel(props.v, x)} ${tr("(− は損)", "(− = loss)")}`;
});
</script>

<template>
  <section id="vw-step-routes" class="vw-card vw-step vw-res" data-vaal-step="routes" :class="{ 'vw-res-on': open }">
    <div class="vw-kick">{{ !open || !c ? tr("一番得な道", "Best route") : c.best ? tr("一番得な道 · 今の相場", "Best route · today's prices") : tr("選んだ道", "Chosen route") }}</div>
    <p v-if="!open" class="vw-res-wait">{{ tr("上のジェムの値段 3 つを入れると、ここに一番得な道と期待値が出ます", "Type the 3 gem prices above to see the best route and its expected value here") }}</p>
    <div v-else-if="c" class="vw-hero" data-vaal-chosen>
      <h2 class="vw-rn">{{ c.r.label }}</h2>
      <template v-if="c.r.ok">
        <div class="vw-big" :class="bigClass">{{ big }}</div>
        <div v-if="note" class="vw-per">{{ note }}</div>
      </template>
      <p v-else class="vw-dim">{{ tr("不足", "Missing") }}: {{ c.r.missing.join(tr("、", ", ")) }}</p>
    </div>
    <CompareRow :v="v" />
  </section>
</template>
