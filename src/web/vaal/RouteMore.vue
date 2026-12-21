<!--
  RouteMore.vue — ヴァールの天秤 (Web) の ③ の「他の結果も見る」の中 (U-49g、12-22 練り直し デザイン部長)
  答えの下の「▸ 他の結果も見る」の行で開く段 (B-3、オーナー 12-22「これで」。元は「A 作業台」)。選んだ道の数 (1 回の費用・完成の率・N 回の総費用・100 あたり・赤字の率・完成品 1 個以上) と
  結果の内訳の表、ほかの道の小さな札 (完成品を買う道 = 0 の基準は出さない)、比べ方の意味。はじめ閉じる (v.moreOpen)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import { evClass, money, pct, unit } from "../../views/gem-corrupt/ui";
import { outcomeKind, type RouteView, type VaalWeb } from "./use-vaal-web";
import { inUnit, unitFor } from "./one-unit";
import { isBase, perLabel, runLabel } from "./route-text";

const props = defineProps<{ v: VaalWeb }>();
const open = ref<Record<string, boolean>>({});
const shown = computed(() => !!props.v.g.selected.value && props.v.resultsOpen.value);
const c = computed(() => props.v.chosen.value);
const others = computed(() => props.v.others.value.filter((x) => !isBase(x)));
const per100Text = (x: RouteView): string => (isBase(x) ? tr("0 (基準)", "0 (baseline)") : money(x.per100, true));
/** 札 1 枚の中の額は 1 つの通貨で (③ UX の 6) */
const cardUnit = (x: RouteView) => unitFor([x.r.expectedCost, x.run?.cost, x.run?.profit]);
/** 結果の内訳の表も 1 つの通貨で。額はその結果の 1 回の損益 o.profit */
const outUnit = (x: RouteView) => unitFor(x.r.outcomes.map((o) => o.profit));
const bigText = (x: RouteView): string => (x.run ? inUnit(x.run.profit, cardUnit(x), true) : x.short ? tr("予算不足", "Over budget") : "—");
const LOSS_HELP = tr("赤字の率 = この回数を 1 万回試して赤字で終わった割合。出来た物は全部 入れた値段で売れた前提", "Share of 10,000 simulated runs that ended in a loss, assuming everything made sells at the prices you typed");
</script>

<template>
  <section v-if="shown && c" class="vw-card vw-step vw-moresec" data-vaal-more>
    <button type="button" class="vw-foldrow" :aria-expanded="v.moreOpen.value" data-ui="vaal-route-more" @click="v.moreOpen.value = !v.moreOpen.value">
      <span class="vw-foldrow-k">{{ v.moreOpen.value ? "▾" : "▸" }} {{ tr("他の結果も見る", "See other results") }}</span><i>{{ tr("ほかの道 · 結果の内訳 · 赤字の率", "Other routes · outcome breakdown · loss chance") }}</i>
    </button>
    <template v-if="v.moreOpen.value">
    <p class="vw-dim vw-more-cap">{{ c.r.label }} · {{ runLabel(v, c) }}</p>
    <div v-if="c.r.ok" class="vw-more-top">
      <div class="vw-kv">
        <div><small>{{ tr("1 回の費用", "Cost per try") }}</small><b>{{ inUnit(c.r.expectedCost, cardUnit(c)) }}</b></div>
        <div><small>{{ tr("完成の率", "Finish chance") }}</small><b>{{ pct(c.r.pFinished) }}</b></div>
        <template v-if="c.run">
          <div><small>{{ tr("総費用", "Total cost") }}</small><b>{{ inUnit(c.run.cost, cardUnit(c)) }}</b></div>
          <div><small>{{ tr(`100 ${unit} あたり`, `Per 100 ${unit}`) }}</small><b :class="evClass(isBase(c) ? null : c.per100)">{{ per100Text(c) }}</b></div>
          <div><small>{{ tr("赤字の率", "Loss chance") }} <span class="vw-help" tabindex="0" role="note" :title="LOSS_HELP" :aria-label="LOSS_HELP">?</span></small><b>{{ isBase(c) ? "—" : pct(c.run.pLoss) }}</b></div>
          <div><small>{{ tr("完成品 1 個以上", "1+ finished") }}</small><b>{{ pct(c.run.pAnyFinished) }}</b></div>
        </template>
      </div>
      <table class="vw-out">
        <thead><tr><th>{{ tr("結果", "Outcome") }}</th><th /><th class="vw-num">{{ tr("率", "Chance") }}</th><th class="vw-num">{{ tr("1 回の損益", "P/L per try") }}</th></tr></thead>
        <tbody>
          <tr v-for="(o, i) in c.r.outcomes" :key="i">
            <td>{{ o.label }}</td>
            <td><span class="vw-pbar"><i :class="'k-' + outcomeKind(o.label, o.net)" :style="{ width: Math.max(o.p * 100, 3) + '%' }" /></span></td>
            <td class="vw-num">{{ pct(o.p) }}</td>
            <td class="vw-num" :class="evClass(o.profit)">{{ inUnit(o.profit, outUnit(c), true) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h4 v-if="others.length" class="vw-sub vw-sub-gap">{{ tr("ほかの道", "Other routes") }}</h4>
    <div class="vw-four">
      <section v-for="x in others" :key="x.r.id" class="vw-card" :data-vaal-route="x.r.id">
        <h3 class="vw-rn-s">{{ x.r.label }}<span v-if="x.best" class="vw-tag">{{ tr("最も得", "Best") }}</span></h3>
        <template v-if="x.r.ok">
          <div class="vw-p" :class="evClass(x.run ? x.run.profit : null)">{{ bigText(x) }}<span class="vw-dim vw-p-per"> {{ perLabel(v, x) }}</span></div>
          <dl class="vw-dl">
            <dt>{{ tr("1 回の費用", "Cost per try") }}</dt><dd>{{ inUnit(x.r.expectedCost, cardUnit(x)) }}</dd>
            <dt>{{ tr("完成の率", "Finish chance") }}</dt><dd>{{ pct(x.r.pFinished) }}</dd>
            <template v-if="x.run"><dt>{{ tr("赤字の率", "Loss chance") }}</dt><dd>{{ pct(x.run.pLoss) }}</dd></template>
          </dl>
          <div class="vw-strip"><i v-for="(o, i) in x.r.outcomes" :key="i" :class="'k-' + outcomeKind(o.label, o.net)" :style="{ width: o.p * 100 + '%' }" /></div>
        </template>
        <p v-else class="vw-dim">{{ tr("不足", "Missing") }}: {{ x.r.missing.join(tr("、", ", ")) }}</p>
        <div class="vw-tiny">
          <button v-if="x.r.ok" type="button" class="vw-lnk" data-ui="vaal-route-details" @click="open[x.r.id] = !open[x.r.id]">{{ tr("内訳", "Details") }} {{ open[x.r.id] ? "▴" : "▾" }}</button>
          <button type="button" class="vw-lnk" data-ui="vaal-route-choose" @click="v.chooseRoute(x.r.id)">{{ tr("この道にする", "Choose") }}</button>
        </div>
        <table v-if="open[x.r.id]" class="vw-out vw-out-s">
          <thead><tr><th>{{ tr("結果", "Outcome") }}</th><th class="vw-num">{{ tr("率", "Chance") }}</th><th class="vw-num">{{ tr("1 回の損益", "P/L per try") }}</th></tr></thead>
          <tbody><tr v-for="(o, i) in x.r.outcomes" :key="i"><td>{{ o.label }}</td><td class="vw-num">{{ pct(o.p) }}</td><td class="vw-num" :class="evClass(o.profit)">{{ inUnit(o.profit, outUnit(x), true) }}</td></tr></tbody>
        </table>
      </section>
    </div>
    <details class="vw-fold vw-fold-s">
      <summary data-ui="vaal-route-howto" class="vw-lnk">{{ tr("比べ方と大きな数字の意味", "How routes are compared") }}</summary>
      <p class="vw-dim">{{ tr("大きな数字 = 選んだ回数 (か予算) でその道をやった時の期待損益 (1 回の期待収支 × 回数)。100 あたりの損益 = 1 回の期待収支 ÷ 1 回の費用 × 100。1 回の費用が道ごとに数十倍違うので、投資額あたりで比べ、一番高い道を「最も得」にする。完成品を買う道が 0 の基準 (札は出さない。完成品の値段はほかの道の損益に入っている)。回数で比べる = どの道も同じ回数、予算で比べる = 回数は予算 ÷ 1 回の費用 (切り捨て)。赤字の率は結果ごとの損益を回数ぶん引く試しを 1 万回やった中で赤字に終わった割合 (出来た物は全部その値段で売れた前提)。", "Big number = expected P/L for the chosen attempts (or budget). P/L per 100 = expected profit per try ÷ cost per try × 100. The best route is the one with the highest P/L per 100. Buying the finished gem is the 0 baseline (its card is hidden; the finished price is already in every other route). Loss chance comes from 10,000 simulated runs.") }}</p>
    </details>
    </template>
  </section>
</template>
