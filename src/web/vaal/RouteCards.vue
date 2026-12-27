<!--
  RouteCards.vue — ヴァールの天秤 (Web) の段 ③ の結果の札 (U-49g、C1 の札、U1T 12-21・練り直し 12-22)
  B-3 (オーナー 12-22「これで」) の ● 答えの段。値段の段のすぐ下で、値段・回数・前提を触るとすぐ数字が変わる。中は 選んだ道 (既定は最も得) の名前と大きな数字だけ
  (オーナー 12-22「ここも情報過多みずらい」「注目する所はしっかり強調で大きく」)。大きな数字は ② で選んだ回数 (か予算) でやった時の収支の期待値 (経費を引いた後)、
  下の 1 行にその回数で完成品が何個できる見込みか (12-22「10回やって完成１つなのか２つなのかもわからんし」)。
  答えのすぐ下に道の一覧 (RouteList.vue、名前と収支の期待値、押すと選ぶ。12-27 オーナー「非表示にする必要ない」)、その下に 比べる量 (回数 / 予算)・道・表示通貨 (CompareRow.vue、答えを見ながら触れる)。
  費用・率・結果の内訳・ほかの道の札は下の「▸ 他の結果も見る」(RouteMore.vue)。ジェムの値段 3 つがそろうまで答えは待ちの字 (v.resultsOpen)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { evClass } from "../../views/gem-corrupt/ui";
import { cantText, expLabel, isBase, overBudget, shortReason } from "./route-text";
import { fair } from "./one-unit";
import { splitHelp, splitText } from "./budget-split";
import type { VaalWeb } from "./use-vaal-web";
import CompareRow from "./CompareRow.vue";
import RouteList from "./RouteList.vue";

const props = defineProps<{ v: VaalWeb }>();
const c = computed(() => props.v.chosen.value);
const open = computed(() => !!props.v.g.selected.value && props.v.resultsOpen.value);
/** 大きな数字 = 選んだ回数 (か予算) の期待損益。完成品を買う道 (基準) が選ばれた時は 0 */
const big = computed(() => {
  const x = c.value;
  if (!x || !x.r.ok) return "—";
  // 予算が完成品 1 個の値段に届かない時は「0 (基準)・0 回」でなく予算不足 (12-22 2 回目の総当たり)
  if (isBase(x)) return x.short ? overBudget(props.v) : tr("0 (基準)", "0 (baseline)");
  if (!x.run) return x.short ? overBudget(props.v) : "—";
  return fair(x.run.profit, true); // その額だけで単位を決める (12-27)
});
const bigClass = computed(() => {
  const x = c.value;
  return evClass(!x || isBase(x) || !x.run ? null : x.run.profit);
});
/** 大きな数字の下の 1 行 */
const note = computed(() => {
  const x = c.value;
  if (!x || !x.r.ok) return "";
  // 最も得が基準の時だけ「どの道も損」。手で基準を選んだ時は、ほかの道が得でもそう読めないように基準の意味だけ (12-22 総当たり A)
  // 予算不足はどの道でも理由の 1 行 (買う道は買う物、12-22 3 回目の確かめ)
  if (x.short) return shortReason(props.v, x, fair(x.r.expectedCost));
  if (isBase(x))
    return x.best
      ? tr("どの道も、完成品を買うより損になる", "Every route loses against buying the finished gem")
      : tr("比べる基準 (0)。ほかの道の収支はこの道との差", "The 0 baseline other routes are compared against");
  if (!x.run) return "";
  return `${expLabel(props.v, x)} ${tr("(− は損)", "(− = loss)")}`;
});
/** 「先に買う · 当たり用に残す」の 1 行と ? (A-31 12-28)。出さない時も 1 行の高さを取る (打っても行が動かない、オーナー 12-25「１ｍｍもずれないでほしい」) */
const split = computed(() => splitText(props.v, c.value));
const splitTip = computed(() => splitHelp(props.v));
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
        <div class="vw-per vw-split" data-vaal-split><template v-if="split">{{ split }} <span class="vw-help" tabindex="0" role="note" :title="splitTip" :aria-label="splitTip">?</span></template><template v-else>&nbsp;</template></div>
      </template>
      <p v-else class="vw-dim">{{ cantText(c.r) }}</p>
    </div>
    <!-- 道はどれも隠さずいつも並べる (オーナー 12-27「非表示にする必要ない」、RouteList.vue) -->
    <RouteList v-if="open && c" :v="v" />
    <CompareRow :v="v" />
  </section>
</template>
