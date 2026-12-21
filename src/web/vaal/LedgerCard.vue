<!--
  LedgerCard.vue — ヴァールの天秤 (Web) の段 ④ 収支をつける (U-49g、A-35、U1T 12-21)
  道と回数は ① の 1 か所に従う (ここに選びを置かない)。単価・売値は ② の値を字で出すだけ (Web は収支の中だけの上書きが無い)。
  使った数は期待値が入った値 (手で直した欄だけ琥珀の枠と ×)、売れた数は空 (0) から自分で打つ。「数を期待値に戻す」は売れた数を消さない
-->
<script setup lang="ts">
import { nameOf, tr } from "../../i18n/lang";
import CountInput from "../../components/CountInput.vue";
import { cost, evClass, income, money } from "../../views/gem-corrupt/ui";
/** 売上が 0 の時は単位を付けない (0 は一番下の通貨 = 高貴に落ちて、神の列の中で単位がばらつくため。U-49g) */
const sales = (v: number | null | undefined): string => (v === 0 ? "0" : income(v));
import { fmtQty } from "../../views/gem-corrupt/ledger";
import type { VaalWeb } from "./use-vaal-web";
import { computed } from "vue";
import { inUnit, unitFor } from "./one-unit";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;
/** 売れた数をまだ 1 つも打っていない (③ UX の 8: 最初から赤い収支を出すと「損した」と読める) */
const noSales = computed(() => L.ledgerSales.value.every((s) => !s.override));
/** 下の 3 つ (収支・完成品 1 個あたり・1 回あたり) は 1 つの通貨で (③ UX の 6) */
const sumUnit = computed(() => unitFor([L.ledgerTotals.value.profit, L.ledgerTotals.value.perFinished, L.ledgerTotals.value.perAttempt]));
</script>

<template>
  <section id="vw-step-ledger" class="vw-card vw-step" data-vaal-ledger data-vaal-step="ledger" :class="{ 'vw-off': !g.selected.value }">
    <div class="vw-head">
      <h3 class="vw-lab vw-lab0"><span class="vw-n" :class="{ 'vw-n-f': g.selected.value }">4</span>{{ tr("収支をつける", "Track results") }}<i>{{ g.selected.value ? tr("使った数は期待値で入っている · 売れた数は売れた分を打つ", "Used counts start at the expected value · type what you sold") : tr("道を選ぶと出る", "Shows after a route") }}</i></h3>
      <button v-if="g.selected.value && v.chosen.value" type="button" class="g-btn sm ml-auto" data-vaal-keep @click="v.keepRecord">{{ v.kept.value ? tr("履歴に残した ✓", "Saved to history ✓") : tr("この収支を履歴に残す", "Save to history") }}</button>
    </div>
    <template v-if="g.selected.value">
      <div class="vw-head">
        <span class="vw-dim">{{ nameOf(g.selected.value) }}<template v-if="v.chosen.value"> · {{ v.chosen.value.r.label }} · {{ v.attempts.value }} {{ tr("回 (① の選びのまま)", "tries (from ①)") }}</template></span>
      </div>
      <div class="vw-tiny">
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-to-expected" @click="L.clearCounts">{{ tr("数を期待値に戻す", "Counts to expected") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-sale-clear" @click="v.clearSale">{{ tr("売値を相場に戻す", "Clear typed prices") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-reset" @click="L.resetLedger">{{ tr("全部 0 に", "Reset all") }}</button>
      </div>
      <div class="overflow-x-auto">
        <table class="vw-tbl">
          <thead>
            <tr><th>{{ tr("使った物", "Used") }}</th><th>{{ tr("単価 (② の値)", "Each (from ②)") }}</th><th>{{ tr("1 回の数", "Per try") }}</th><th>{{ tr("使った数", "Used") }}</th><th>{{ tr("費用", "Cost") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in L.ledgerRows.value" :key="r.key">
              <td>{{ r.label }}<div v-if="r.hint" class="vw-dim">{{ r.hint }}</div></td>
              <td class="vw-num vw-dim">{{ money(r.unit) }}</td>
              <td class="vw-num">{{ r.perAttempt == null ? "—" : fmtQty(r.perAttempt) }}</td>
              <td class="vw-num whitespace-nowrap">
                <CountInput width="w-16" :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="{ 'vw-hand': r.override != null }" @update:model-value="L.setQtyValue(r.key, $event)" />
                <button type="button" class="vw-x" :class="{ off: r.override == null }" :disabled="r.override == null" data-ui="vaal-ledger-qty-clear" @click="L.setQtyValue(r.key, null)">×</button>
              </td>
              <td class="vw-num">{{ cost(r.cost) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("費用合計", "Total cost") }}</td><td /><td /><td /><td class="vw-num">{{ cost(L.ledgerTotals.value.cost) }}</td></tr>
          </tbody>
          <thead>
            <tr><th class="pt-3">{{ tr("売れた物", "Sold") }}</th><th>{{ tr("売値 (② の値)", "Price (from ②)") }}</th><th /><th>{{ tr("売れた数", "Sold") }}</th><th>{{ tr("売上", "Revenue") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in L.ledgerSales.value" :key="s.qtyKey">
              <td>{{ s.label }}</td>
              <td class="vw-num vw-dim">{{ money(s.price) }}</td>
              <td />
              <td class="vw-num whitespace-nowrap">
                <CountInput width="w-16" :model-value="s.override ?? null" :placeholder-value="0" placeholder-text="0" @update:model-value="L.setSoldValue(s.qtyKey, $event)" />
                <button type="button" class="vw-x" :class="{ off: s.override == null }" :disabled="s.override == null" data-ui="vaal-ledger-sold-clear" @click="L.setSoldValue(s.qtyKey, null)">×</button>
              </td>
              <td class="vw-num">{{ sales(s.revenue) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("売上合計", "Total revenue") }}</td><td /><td /><td /><td class="vw-num">{{ sales(L.ledgerTotals.value.revenue) }}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="vw-sum">
        <template v-if="noSales">
          <div class="vw-nosale"><small>{{ tr("収支", "Profit") }}</small><b>{{ tr("売れた数を打つと出る", "Shows after you type sold counts") }}</b></div>
        </template>
        <template v-else>
          <div><small>{{ tr("収支", "Profit") }}</small><b :class="evClass(L.ledgerTotals.value.profit)">{{ inUnit(L.ledgerTotals.value.profit, sumUnit, true) }}</b></div>
          <div><small>{{ tr("完成品 1 個あたり", "Per finished") }}</small><b>{{ inUnit(L.ledgerTotals.value.perFinished, sumUnit) }}</b></div>
          <div><small>{{ tr("1 回あたり", "Per try") }}</small><b :class="evClass(L.ledgerTotals.value.perAttempt)">{{ inUnit(L.ledgerTotals.value.perAttempt, sumUnit, true) }}</b></div>
        </template>
        <span class="vw-dim self-end">{{ tr("琥珀の枠 = 手で打った数 (使った数は × で期待値へ、売れた数は × で 0 へ)。売れた数をまとめて消すのは「全部 0 に」だけ", "Amber = typed count (× puts used counts back to expected, sold counts back to 0). Only “Reset all” clears every sold count") }}<br />{{ tr("単価は切り上げ・売値は切り下げで計算する (費用は多め、売上は少なめ) ので、費用合計は ③ の総費用より少し多く出る", "Costs round up and sale prices round down, so the total cost here runs a little above the total in ③") }}</span>
      </div>
    </template>
  </section>
</template>
