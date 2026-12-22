<!--
  LedgerCard.vue — ヴァールの天秤 (Web) の段 ④ 収支をつける (U-49g、A-35、U1T 12-21)
  道と回数は ② の頭の「比べ方」1 か所に従う (12-22 に ① から移した。② のジェムの値段 3 つがそろうまで閉じる) (ここに選びを置かない)。単価・売値は ② の値を字で出すだけ (Web は収支の中だけの上書きが無い)。
  12-22 B-3 (オーナー「これで」): 1 本道の一番下の「▸ 収支をつける」の行で、使う時だけ開く (はじめ閉じる、v.ledgerOpen)。ジェムの値段 3 つがそろうまで出さない (「なるべく情報量減らして」)。
  使った数は期待値が入った値 (手で直した欄だけ琥珀の枠と ×、12-22 から空にした欄は 0)、売れた数は空 (0) から自分で打つ。
  12-22 オーナー「デフォですうち入ってる場所は適正で表示して直すボタンで各自直せてそこだけ、その時にもプルダウンで選べる」:
  単価・売値は適正の字 + 行ごとの「直す」(MoneyCell、② の素材と同じ形)。単価は ② の素材と同じ値 (setMaterial)、売値は収支の中だけの上書き (setEach)。
  費用・売上・合計は計算で出る物なので適正の字だけ。「数を期待値に戻す」は売れた数を消さない
  単価・売値の字は丸める前の値 (pinned・market) を渡す。丸めた後の値 (unit・price は表示通貨で切り上げ・切り下げ済み) を MoneyCell がもう一度神で丸めて、
  表示通貨が高貴の時に 5 神 が「6 神」、9 神 が「8 神」と出ていた (12-22 UX の総当たり)。費用・売上の計算は丸めた値のまま
-->
<script setup lang="ts">
import { nameOf, tr } from "../../i18n/lang";
import CountInput from "../../components/CountInput.vue";
import MoneyCell from "./MoneyCell.vue";
import { cost, evClass, income, tidyMoney } from "../../views/gem-corrupt/ui";
import { fmtQty } from "../../views/gem-corrupt/ledger";
import type { VaalWeb } from "./use-vaal-web";
import { computed } from "vue";
import { inUnit, unitFor } from "./one-unit";
import { triesEn } from "./route-text";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;
/** 売れた数をまだ 1 つも打っていない (③ UX の 8: 最初から赤い収支を出すと「損した」と読める) */
const noSales = computed(() => L.ledgerSales.value.every((s) => !s.override));
/** 下の 2 つ (収支・完成品 1 個あたり) は 1 つの通貨で (③ UX の 6)。「1 回あたり」は出さない (オーナー 12-22「おすすめで」、n 回の物差し 1 つ) */
/** ③ と同じく、ジェムを選び ② のジェムの値段 3 つがそろうまで閉じる (オーナー 12-22) */
const open = computed(() => !!g.selected.value && props.v.resultsOpen.value);
/** 費用・売上・合計は計算で出るので適正 (1 以上の一番大きい単位) の字だけ。費用は切り上げ・売上は切り下げ (今までの書き方) */
/** 0 の時は単位を付けない (0 は一番下の通貨 = 高貴に落ちて、列の中で単位がばらつくため) */
const sales = (v: number | null | undefined): string => (v === 0 ? "0" : income(v));
const spent = (v: number | null | undefined): string => (v === 0 ? "0" : cost(v));
const sumUnit = computed(() => unitFor([L.ledgerTotals.value.profit, L.ledgerTotals.value.perFinished]));
/** 使った数の欄を空にしたら 0 (オーナー 12-22「空欄は0とする」)。期待値に戻すのは × だけ */
/** 行の注の「空欄は期待 … × 回数」は Web では成り立たない (空欄は 0) ので落とす。期待の数は「1 回の数」の列に出ている (注の文はアプリと一緒の ledger-rows.ts) */
const hintOf = (h: string | null | undefined): string => (h ?? "").replace(/。空欄は期待.*$/, "").replace(/\. Blank = expected.*$/, "");
type QtyKey = Parameters<typeof L.setQtyValue>[0];
const setUsed = (key: QtyKey, v: number | null): void => L.setQtyValue(key, v ?? 0);
/** 期待値のままの欄を消した時は値が null のまま変わらず親へ届かないので、欄を抜けた時に空なら 0 にする */
function onUsedOut(key: QtyKey, ev: FocusEvent): void {
  const el = ev.target as HTMLInputElement | null;
  if (el?.tagName === "INPUT" && el.value.trim() === "") L.setQtyValue(key, 0);
}
</script>

<template>
  <section v-if="open" id="vw-step-ledger" class="vw-card vw-step" data-vaal-ledger data-vaal-step="ledger">
    <button type="button" class="vw-foldrow" :aria-expanded="v.ledgerOpen.value" data-ui="vaal-ledger-toggle" @click="v.ledgerOpen.value = !v.ledgerOpen.value">
      <span class="vw-foldrow-k">{{ v.ledgerOpen.value ? "▾" : "▸" }} {{ tr("収支をつける", "Track results") }}</span><i>{{ v.ledgerOpen.value ? tr("使った数は期待値で入っている · 売れた数は売れた分を打つ", "Used counts start at the expected value · type what you sold") : tr("実際にやった数を打って、本当の収支を見る", "Log what you actually used and sold to see your real profit") }}</i>
    </button>
    <template v-if="v.ledgerOpen.value && g.selected.value">
      <div class="vw-head vw-more-cap">
        <span class="vw-dim">{{ nameOf(g.selected.value) }}<template v-if="v.chosen.value"> · {{ v.chosen.value.r.label }} · <template v-if="v.chosen.value.short">{{ tr("予算不足 (1 回も回せない)", "Not enough budget (not even 1 try)") }}</template><template v-else>{{ tidyMoney(String(v.ledgerAttempts.value)) }} {{ tr("回", triesEn(v.ledgerAttempts.value)) }}</template></template></span>
        <button v-if="v.chosen.value" type="button" class="g-btn sm ml-auto" data-vaal-keep @click="v.keepRecord">{{ v.kept.value ? tr("履歴に残した ✓", "Saved to history ✓") : tr("この収支を履歴に残す", "Save to history") }}</button>
      </div>
      <div class="vw-tiny">
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-to-expected" @click="L.clearCounts">{{ tr("数を期待値に戻す", "Counts to expected") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-sale-clear" @click="v.clearSale">{{ tr("売値を相場に戻す", "Clear typed prices") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-reset" @click="L.resetLedger">{{ tr("全部 0 に", "Reset all") }}</button>
      </div>
      <div class="overflow-x-auto">
        <table class="vw-tbl">
          <thead>
            <tr><th>{{ tr("使った物", "Used") }}</th><th>{{ tr("単価", "Each") }}</th><th>{{ tr("1 回の数", "Per try") }}</th><th>{{ tr("使った数", "Used") }}</th><th>{{ tr("費用", "Cost") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in L.ledgerRows.value" :key="r.key">
              <td>{{ r.label }}<div v-if="r.hint" class="vw-dim">{{ hintOf(r.hint) }}</div></td>
              <td class="vw-num" :data-k="tr('単価', 'Each')"><MoneyCell :value="r.each ?? r.pinned ?? r.market" :hand="r.each != null" :label="r.label" :ui="`vaal-ledger-each=${r.key}`" dir="up" :reset-text="tr('相場に戻す', 'Reset')" @set="v.setMaterial(r.key, $event)" @reset="v.setMaterial(r.key, null)" /></td>
              <td class="vw-num" :data-k="tr('1 回の数', 'Per try')">{{ r.perAttempt == null ? "—" : fmtQty(r.perAttempt) }}</td>
              <td class="vw-num whitespace-nowrap" :data-k="tr('使った数', 'Used')" @focusout="onUsedOut(r.key, $event)">
                <CountInput width="w-16" :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="{ 'vw-hand': r.override != null }" @update:model-value="setUsed(r.key, $event)" />
                <button type="button" class="vw-x" :class="{ off: r.override == null }" :disabled="r.override == null" data-ui="vaal-ledger-qty-clear" @click="L.setQtyValue(r.key, null)">×</button>
              </td>
              <td class="vw-num" :data-k="tr('費用', 'Cost')">{{ spent(r.cost) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("費用合計", "Total cost") }}</td><td /><td /><td /><td class="vw-num">{{ spent(L.ledgerTotals.value.cost) }}</td></tr>
          </tbody>
          <thead>
            <tr><th class="pt-3">{{ tr("売れた物", "Sold") }}</th><th>{{ tr("売値", "Price") }}</th><th /><th>{{ tr("売れた数", "Sold") }}</th><th>{{ tr("売上", "Revenue") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in L.ledgerSales.value" :key="s.qtyKey">
              <td>{{ s.label }}</td>
              <td class="vw-num" :data-k="tr('売値', 'Price')"><MoneyCell :value="s.each ?? s.market" :hand="s.each != null" :label="s.label" :ui="`vaal-ledger-price=${s.qtyKey}`" dir="down" :reset-text="tr('値段に戻す', 'Reset')" @set="L.setEach(s.eachKey, $event)" @reset="L.setEach(s.eachKey, null)" /></td>
              <td />
              <td class="vw-num whitespace-nowrap" :data-k="tr('売れた数', 'Sold')">
                <CountInput width="w-16" :model-value="s.override ?? null" :placeholder-value="0" placeholder-text="0" @update:model-value="L.setSoldValue(s.qtyKey, $event)" />
                <button type="button" class="vw-x" :class="{ off: s.override == null }" :disabled="s.override == null" data-ui="vaal-ledger-sold-clear" @click="L.setSoldValue(s.qtyKey, null)">×</button>
              </td>
              <td class="vw-num" :data-k="tr('売上', 'Revenue')">{{ sales(s.revenue) }}</td>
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
        </template>
        <span class="vw-dim self-end">{{ tr("琥珀の枠 = 手で打った数 (空にした欄は 0。使った数は × で期待値へ、売れた数は × で 0 へ)。売れた数をまとめて消すのは「全部 0 に」だけ", "Amber = typed count (an emptied box counts as 0; × puts used counts back to expected, sold counts back to 0). Only “Reset all” clears every sold count") }}<br />{{ tr("単価は切り上げ・売値は切り下げで計算する (費用は多め、売上は少なめ) ので、費用合計は「他の結果」の n 回の費用より少し多く出る", "Costs round up and sale prices round down, so the total cost here runs a little above the cost in “Other results”") }}</span>
      </div>
    </template>
  </section>
</template>
