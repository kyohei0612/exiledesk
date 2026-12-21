<!--
  RouteCards.vue — ヴァールの天秤 (Web) の右の札 (U-49g、C1)
  選んだ道の大きな札 (結果の内訳を開いたまま) + 残りの道の小さな札。「やった場合」の表は作らず、N 回 (か予算) の数は札の中
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import { evClass, money, pct, unit } from "../../views/gem-corrupt/ui";
import { outcomeKind, type RouteView, type VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const open = ref<Record<string, boolean>>({});
const isBase = (x: RouteView): boolean => x.r.id === "buyFinished";
const per100Text = (x: RouteView): string => (isBase(x) ? tr("0 (基準)", "0 (baseline)") : money(x.per100, true));
const runLabel = (): string => (props.v.compareMode.value === "budget" ? tr("予算でやると", "With the budget") : `${props.v.attempts.value} ${tr("回やると", "attempts")}`);
</script>

<template>
  <section v-if="v.chosen.value" class="vw-card vw-hero" data-vaal-chosen>
    <div>
      <div class="vw-kick">{{ v.chosen.value.best ? tr("選んだ道 · 今の相場で最も得", "Chosen route · best now") : tr("選んだ道", "Chosen route") }}</div>
      <h2 class="vw-rn">{{ v.chosen.value.r.label }}</h2>
      <template v-if="v.chosen.value.r.ok">
        <div class="vw-big" :class="evClass(isBase(v.chosen.value) ? null : v.chosen.value.per100)">{{ per100Text(v.chosen.value) }}<small>/ 100 {{ unit }}</small></div>
        <div class="vw-kv">
          <div><small>{{ tr("1 回の費用", "Cost per try") }}</small><b>{{ money(v.chosen.value.r.expectedCost) }}</b></div>
          <div><small>{{ tr("完成の率", "Finish chance") }}</small><b>{{ pct(v.chosen.value.r.pFinished) }}</b></div>
          <template v-if="v.chosen.value.run">
            <div><small>{{ runLabel() }} · {{ tr("総費用", "total cost") }}</small><b>{{ money(v.chosen.value.run.cost) }}</b></div>
            <div><small>{{ tr("期待損益", "Expected P/L") }}</small><b :class="evClass(isBase(v.chosen.value) ? null : v.chosen.value.run.profit)">{{ isBase(v.chosen.value) ? tr("0 (基準)", "0") : money(v.chosen.value.run.profit, true) }}</b></div>
            <div><small>{{ tr("赤字の率", "Loss chance") }}</small><b>{{ isBase(v.chosen.value) ? "—" : pct(v.chosen.value.run.pLoss) }}</b></div>
            <div><small>{{ tr("完成品 1 個以上", "1+ finished") }}</small><b>{{ pct(v.chosen.value.run.pAnyFinished) }} <span class="vw-dim">({{ v.chosen.value.run.expectedFinished.toFixed(2) }})</span></b></div>
          </template>
          <div v-else-if="v.chosen.value.short" class="vw-dim">{{ tr("予算不足", "Over budget") }}</div>
        </div>
      </template>
      <p v-else class="vw-dim">{{ tr("不足", "Missing") }}: {{ v.chosen.value.r.missing.join("、") }}</p>
    </div>
    <table v-if="v.chosen.value.r.ok" class="vw-out">
      <tbody>
        <tr v-for="(o, i) in v.chosen.value.r.outcomes" :key="i">
          <td>{{ o.label }}</td>
          <td><span class="vw-pbar"><i :class="'k-' + outcomeKind(o.label, o.net)" :style="{ width: Math.max(o.p * 100, 3) + '%' }" /></span></td>
          <td class="vw-num">{{ pct(o.p) }}</td>
          <td class="vw-num" :class="evClass(o.net)">{{ money(o.net, true) }}</td>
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
          <dt>{{ tr("1 回の費用", "Cost per try") }}</dt><dd>{{ money(x.r.expectedCost) }}</dd>
          <dt>{{ tr("完成の率", "Finish chance") }}</dt><dd>{{ pct(x.r.pFinished) }}</dd>
          <dt class="vw-dl-h">{{ runLabel() }}</dt>
          <template v-if="x.run">
            <dt>{{ tr("総費用", "Total cost") }}</dt><dd>{{ money(x.run.cost) }}</dd>
            <dt>{{ tr("期待損益", "Expected P/L") }}</dt><dd :class="evClass(isBase(x) ? null : x.run.profit)">{{ isBase(x) ? "0" : money(x.run.profit, true) }}</dd>
            <dt>{{ tr("赤字の率", "Loss chance") }}</dt><dd>{{ isBase(x) ? "—" : pct(x.run.pLoss) }}</dd>
            <dt>{{ tr("完成品 1 個以上", "1+ finished") }}</dt><dd>{{ pct(x.run.pAnyFinished) }}</dd>
          </template>
          <dd v-else class="col-span-2 vw-dim">{{ x.short ? tr("予算不足", "Over budget") : "—" }}</dd>
        </dl>
        <div class="vw-strip"><i v-for="(o, i) in x.r.outcomes" :key="i" :class="'k-' + outcomeKind(o.label, o.net)" :style="{ width: o.p * 100 + '%' }" /></div>
      </template>
      <p v-else class="vw-dim">{{ tr("不足", "Missing") }}: {{ x.r.missing.join("、") }}</p>
      <div class="vw-tiny">
        <button v-if="x.r.ok" type="button" class="vw-lnk" @click="open[x.r.id] = !open[x.r.id]">{{ tr("内訳", "Details") }} {{ open[x.r.id] ? "▴" : "▾" }}</button>
        <button type="button" class="vw-lnk" @click="v.chooseRoute(x.r.id)">{{ tr("この道にする", "Choose") }}</button>
      </div>
      <table v-if="open[x.r.id]" class="vw-out vw-out-s">
        <tbody><tr v-for="(o, i) in x.r.outcomes" :key="i"><td>{{ o.label }}</td><td class="vw-num">{{ pct(o.p) }}</td><td class="vw-num" :class="evClass(o.net)">{{ money(o.net, true) }}</td></tr></tbody>
      </table>
    </section>
  </div>
</template>
