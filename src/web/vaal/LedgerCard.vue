<!--
  LedgerCard.vue — ヴァールの天秤 (Web) の収支 (U-49g、A-35)
  道と回数は左の 1 か所に従う (ここに選びを置かない)。単価・売値は左の値を字で出すだけ (Web は収支の中だけの上書きが無い)。
  使った数は期待値が入った値 (手で直した欄だけ琥珀の枠と ×)、売れた数は空 (0) から自分で打つ。「数を期待値に戻す」は売れた数を消さない
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import CountInput from "../../components/CountInput.vue";
import { cost, evClass, income, money } from "../../views/gem-corrupt/ui";
/** 売上が 0 の時は単位を付けない (0 は一番下の通貨 = 高貴に落ちて、神の列の中で単位がばらつくため。U-49g) */
const sales = (v: number | null | undefined): string => (v === 0 ? "0" : income(v));
import { fmtQty } from "../../views/gem-corrupt/ledger";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;
</script>

<template>
  <section class="vw-card" data-vaal-ledger>
    <div class="vw-head">
      <h2 class="vw-ttl">{{ tr("収支", "Ledger") }}</h2>
      <span class="vw-dim">{{ g.selected.value ? tr(g.selected.value.ja, g.selected.value.en) : "" }}<template v-if="v.chosen.value"> · {{ v.chosen.value.r.label }} · {{ v.attempts.value }} {{ tr("回 (左の選びのまま)", "tries (from the left)") }}</template></span>
    </div>
    <p v-if="!g.selected.value" class="vw-dim">{{ tr("ジェムを選ぶと、そのジェムの帳簿が出ます。", "Pick a gem to see its ledger.") }}</p>
    <template v-else>
      <div class="vw-tiny">
        <button type="button" class="vw-lnk" @click="L.clearCounts">{{ tr("数を期待値に戻す", "Counts to expected") }}</button>
        <button type="button" class="vw-lnk" @click="v.clearSale">{{ tr("売値を相場に戻す", "Clear typed prices") }}</button>
        <button type="button" class="vw-lnk" @click="L.resetLedger">{{ tr("全部 0 に", "Reset all") }}</button>
        <span class="vw-dim ml-auto">{{ tr("使った数は期待値で入っている (違う欄だけ直す)。売れた数は売れた分を打つ", "Used counts start at the expected value; type what you sold") }}</span>
      </div>
      <div class="overflow-x-auto">
        <table class="vw-tbl">
          <thead>
            <tr><th>{{ tr("使った物", "Used") }}</th><th>{{ tr("単価 (左の値)", "Each (left)") }}</th><th>{{ tr("1 回の数", "Per try") }}</th><th>{{ tr("使った数", "Used") }}</th><th>{{ tr("費用", "Cost") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in L.ledgerRows.value" :key="r.key">
              <td>{{ r.label }}<div v-if="r.hint" class="vw-dim">{{ r.hint }}</div></td>
              <td class="vw-num vw-dim">{{ money(r.unit) }}</td>
              <td class="vw-num">{{ r.perAttempt == null ? "—" : fmtQty(r.perAttempt) }}</td>
              <td class="vw-num whitespace-nowrap">
                <CountInput width="w-16" :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="{ 'vw-hand': r.override != null }" @update:model-value="L.setQtyValue(r.key, $event)" />
                <button type="button" class="vw-x" :class="{ off: r.override == null }" :disabled="r.override == null" @click="L.setQtyValue(r.key, null)">×</button>
              </td>
              <td class="vw-num">{{ cost(r.cost) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("費用合計", "Total cost") }}</td><td /><td /><td /><td class="vw-num">{{ cost(L.ledgerTotals.value.cost) }}</td></tr>
          </tbody>
          <thead>
            <tr><th class="pt-3">{{ tr("売れた物", "Sold") }}</th><th>{{ tr("売値 (左の値)", "Price (left)") }}</th><th /><th>{{ tr("売れた数", "Sold") }}</th><th>{{ tr("売上", "Revenue") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in L.ledgerSales.value" :key="s.qtyKey">
              <td>{{ s.label }}</td>
              <td class="vw-num vw-dim">{{ money(s.price) }}</td>
              <td />
              <td class="vw-num whitespace-nowrap">
                <CountInput width="w-16" :model-value="s.override ?? null" :placeholder-value="0" placeholder-text="0" @update:model-value="L.setSoldValue(s.qtyKey, $event)" />
                <button type="button" class="vw-x" :class="{ off: s.override == null }" :disabled="s.override == null" @click="L.setSoldValue(s.qtyKey, null)">×</button>
              </td>
              <td class="vw-num">{{ sales(s.revenue) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("売上合計", "Total revenue") }}</td><td /><td /><td /><td class="vw-num">{{ sales(L.ledgerTotals.value.revenue) }}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="vw-sum">
        <div><small>{{ tr("収支", "Profit") }}</small><b :class="evClass(L.ledgerTotals.value.profit)">{{ money(L.ledgerTotals.value.profit, true) }}</b></div>
        <div><small>{{ tr("完成品 1 個あたり", "Per finished") }}</small><b>{{ money(L.ledgerTotals.value.perFinished) }}</b></div>
        <div><small>{{ tr("1 回あたり", "Per try") }}</small><b :class="evClass(L.ledgerTotals.value.perAttempt)">{{ money(L.ledgerTotals.value.perAttempt, true) }}</b></div>
        <span class="vw-dim self-end">{{ tr("琥珀の枠 = 使った数を手で直した欄 (× で期待値へ)。売れた数を消すのは「全部 0 に」だけ", "Amber = edited count (× resets). Only “Reset all” clears sold counts") }}</span>
      </div>
    </template>
  </section>
</template>
