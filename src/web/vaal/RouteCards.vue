<!--
  RouteCards.vue — ヴァールの天秤 (Web) の段 ③ 道を比べる (U-49g、C1 の札、U1T 12-21)
  選んだ道の大きな札 (結果の内訳を開いたまま) + 残りの道の小さな札。「やった場合」の表は作らず、N 回 (か予算) の数は札の中
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import { pricesOpen } from "./vaal-tab";
import { evClass, money, pct, unit } from "../../views/gem-corrupt/ui";
import { outcomeKind, type RouteView, type VaalWeb } from "./use-vaal-web";
import { inUnit, unitFor } from "./one-unit";

const props = defineProps<{ v: VaalWeb }>();
const open = ref<Record<string, boolean>>({});
const isBase = (x: RouteView): boolean => x.r.id === "buyFinished";
const per100Text = (x: RouteView): string => (isBase(x) ? tr("0 (基準)", "0 (baseline)") : money(x.per100, true));
/** 札 1 枚の中の額は 1 つの通貨で (③ UX の 6)。費用・総費用・期待損益で決める */
const cardUnit = (x: RouteView) => unitFor([x.r.expectedCost, x.run?.cost, x.run?.profit]);
/** 結果の内訳の表も 1 つの通貨で。額はその結果の 1 回の損益 o.profit (売値 − 費用。外れ・破壊はマイナス、③ UX の 3) */
const outUnit = (x: RouteView) => unitFor(x.r.outcomes.map((o) => o.profit));
/** 完成品の期待の個数 (③ UX の 5) */
const avgFinished = (n: number): string => tr(`平均 ${n.toFixed(1)} 個`, `avg ${n.toFixed(1)}`);
const LOSS_HELP = tr("赤字の率 = この回数を 1 万回試して赤字で終わった割合。出来た物は全部 ② の値段で売れた前提", "Share of 10,000 simulated runs that ended in a loss, assuming everything made sells at the ② prices");
const runLabel = (): string => (props.v.compareMode.value === "budget" ? tr("予算でやると", "With the budget") : `${props.v.attempts.value} ${tr("回やると", "attempts")}`);
</script>

<template>
  <section id="vw-step-routes" class="vw-card vw-step" data-vaal-step="routes" :class="{ 'vw-off': !v.g.selected.value }">
  <h3 class="vw-lab vw-lab0"><span class="vw-n" :class="{ 'vw-n-f': v.g.selected.value }">3</span>{{ tr("道を比べる", "Compare routes") }}<i>{{ !v.g.selected.value ? tr("値段を入れると出る", "Shows after prices") : pricesOpen ? tr("大きな札 = 収支に使う道 (既定は最も得)", "Big card = route used in the ledger (best by default)") : tr("前回の値段・回数・前提で出している", "Using your last prices, attempts and assumptions") }}</i></h3>
  <template v-if="v.g.selected.value">
  <section v-if="v.chosen.value" class="vw-card vw-hero" data-vaal-chosen>
    <div>
      <div class="vw-kick">{{ v.chosen.value.best ? tr("選んだ道 · 今の相場で最も得", "Chosen route · best now") : tr("選んだ道", "Chosen route") }}</div>
      <h2 class="vw-rn">{{ v.chosen.value.r.label }}</h2>
      <template v-if="v.chosen.value.r.ok">
        <div class="vw-big" :class="evClass(isBase(v.chosen.value) ? null : v.chosen.value.per100)">{{ per100Text(v.chosen.value) }}<small>/ 100 {{ unit }}</small></div>
        <p v-if="!isBase(v.chosen.value)" class="vw-dim vw-per100">{{ tr(`この道に 100 ${unit} 使うと、平均でこれだけ増える (− は減る)`, `Average gain for every 100 ${unit} spent on this route (− = loss)`) }}</p>
        <div class="vw-kv">
          <div><small>{{ tr("1 回の費用", "Cost per try") }}</small><b>{{ inUnit(v.chosen.value.r.expectedCost, cardUnit(v.chosen.value)) }}</b></div>
          <div><small>{{ tr("完成の率", "Finish chance") }}</small><b>{{ pct(v.chosen.value.r.pFinished) }}</b></div>
          <template v-if="v.chosen.value.run">
            <div><small>{{ runLabel() }} · {{ tr("総費用", "total cost") }}</small><b>{{ inUnit(v.chosen.value.run.cost, cardUnit(v.chosen.value)) }}</b></div>
            <div><small>{{ tr("期待損益", "Expected P/L") }}</small><b :class="evClass(isBase(v.chosen.value) ? null : v.chosen.value.run.profit)">{{ isBase(v.chosen.value) ? tr("0 (基準)", "0") : inUnit(v.chosen.value.run.profit, cardUnit(v.chosen.value), true) }}</b></div>
            <div><small>{{ tr("赤字の率", "Loss chance") }} <span class="vw-help" tabindex="0" role="note" :title="LOSS_HELP" :aria-label="LOSS_HELP">?</span></small><b>{{ isBase(v.chosen.value) ? "—" : pct(v.chosen.value.run.pLoss) }}</b></div>
            <div><small>{{ tr("完成品 1 個以上", "1+ finished") }}</small><b>{{ pct(v.chosen.value.run.pAnyFinished) }} <span class="vw-dim">{{ avgFinished(v.chosen.value.run.expectedFinished) }}</span></b></div>
          </template>
          <div v-else-if="v.chosen.value.short" class="vw-dim">{{ tr("予算不足", "Over budget") }}</div>
        </div>
      </template>
      <p v-else class="vw-dim">{{ tr("不足", "Missing") }}: {{ v.chosen.value.r.missing.join(tr("、", ", ")) }}</p>
    </div>
    <table v-if="v.chosen.value.r.ok" class="vw-out">
      <thead><tr><th>{{ tr("結果", "Outcome") }}</th><th /><th class="vw-num">{{ tr("率", "Chance") }}</th><th class="vw-num">{{ tr("1 回の損益", "P/L per try") }}</th></tr></thead>
      <tbody>
        <tr v-for="(o, i) in v.chosen.value.r.outcomes" :key="i">
          <td>{{ o.label }}</td>
          <td><span class="vw-pbar"><i :class="'k-' + outcomeKind(o.label, o.net)" :style="{ width: Math.max(o.p * 100, 3) + '%' }" /></span></td>
          <td class="vw-num">{{ pct(o.p) }}</td>
          <td class="vw-num" :class="evClass(o.profit)">{{ inUnit(o.profit, outUnit(v.chosen.value), true) }}</td>
        </tr>
      </tbody>
    </table>
  </section>

  <div class="vw-four">
    <section v-for="x in v.others.value" :key="x.r.id" class="vw-card" :data-vaal-route="x.r.id">
      <h3 class="vw-rn-s">{{ x.r.label }}<span v-if="x.best" class="vw-tag">{{ tr("最も得", "Best") }}</span></h3>
      <template v-if="x.r.ok">
        <div class="vw-p" :class="evClass(isBase(x) ? null : x.per100)">{{ per100Text(x) }}<span class="vw-dim"> / 100</span></div>
        <dl class="vw-dl">
          <dt>{{ tr("1 回の費用", "Cost per try") }}</dt><dd>{{ inUnit(x.r.expectedCost, cardUnit(x)) }}</dd>
          <dt>{{ tr("完成の率", "Finish chance") }}</dt><dd>{{ pct(x.r.pFinished) }}</dd>
          <dt class="vw-dl-h">{{ runLabel() }}</dt>
          <template v-if="x.run">
            <dt>{{ tr("総費用", "Total cost") }}</dt><dd>{{ inUnit(x.run.cost, cardUnit(x)) }}</dd>
            <dt>{{ tr("期待損益", "Expected P/L") }}</dt><dd :class="evClass(isBase(x) ? null : x.run.profit)">{{ isBase(x) ? "0" : inUnit(x.run.profit, cardUnit(x), true) }}</dd>
            <dt>{{ tr("赤字の率", "Loss chance") }} <span class="vw-help" tabindex="0" role="note" :title="LOSS_HELP" :aria-label="LOSS_HELP">?</span></dt><dd>{{ isBase(x) ? "—" : pct(x.run.pLoss) }}</dd>
            <dt>{{ tr("完成品 1 個以上", "1+ finished") }}</dt><dd>{{ pct(x.run.pAnyFinished) }}</dd>
          </template>
          <dd v-else class="col-span-2 vw-dim">{{ x.short ? tr("予算不足", "Over budget") : "—" }}</dd>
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
    <summary data-ui="vaal-route-howto" class="vw-lnk">{{ tr("比べ方と「100 あたりの損益」の意味", "How routes are compared") }}</summary>
    <p class="vw-dim">{{ tr("100 あたりの損益 = 1 回の期待収支 ÷ 1 回の費用 × 100。1 回の費用が道ごとに数十倍違うので、投資額あたりで比べ、一番高い道を「最も得」にする。完成品を買う道が 0 の基準。回数で比べる = どの道も同じ回数、予算で比べる = 回数は予算 ÷ 1 回の費用 (切り捨て)。赤字の率は結果ごとの損益を回数ぶん引く試しを 1 万回やった中で赤字に終わった割合 (出来た物は全部その値段で売れた前提)。", "P/L per 100 = expected profit per try ÷ cost per try × 100. Buying the finished gem is the 0 baseline. Loss chance comes from 10,000 simulated runs.") }}</p>
  </details>
  </template>
  </section>
</template>
