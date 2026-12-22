<!--
  CompareRow.vue — ヴァールの天秤 (Web) の「比べ方」(U-49g、オーナー 12-22 デザイン部長)。案 A 作業台で右の答えの札のすぐ下に置く (RouteCards.vue)
  ① にあった 道・回数で比べる / 予算で比べる・回数・表示通貨 を ② へ移し (「1 のここは 2 で設定させた方が良い」)、
  比べ方の切り替えと回数 / 予算の 2 つを 1 つのプルダウン (回数の組 / 予算の組) にまとめた (「設定項目多いな極力少なく」)。
  道・回数・予算の選びはここ 1 か所だけ (見張り check-vaal-look ④)。並びは 比べる量 → 道 → 表示通貨 (答えに効く順)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import { ATTEMPT_OPTIONS, tidyMoney, unit } from "../../views/gem-corrupt/ui";
import type { RouteId } from "../../views/gem-corrupt/model";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
// 道 (帳簿の道と同じ。空 = 最も得に合わせる)
const routeValue = computed(() => props.v.ledger.ledger.value.route ?? "");
function onRoute(e: Event): void {
  props.v.chooseRoute((e.target as HTMLSelectElement).value as RouteId | "");
}
</script>

<template>
  <div class="vw-cmp" data-vaal-compare>
    <label class="vw-cmp-i">
      <span class="vw-k">{{ tr("比べる量", "Compare by") }}</span>
      <select v-model="v.amountKey.value" class="num vw-sel-s" data-ui="vaal-amount-pick">
        <optgroup :label="tr('回数で比べる', 'By attempts')">
          <option v-for="n in ATTEMPT_OPTIONS" :key="'a' + n" :value="'a' + n">{{ n }} {{ tr("回", "times") }}</option>
        </optgroup>
        <optgroup :label="tr('予算で比べる', 'By budget')">
          <option v-for="b in v.budgetOptions.value" :key="'b' + b" :value="'b' + b">{{ tr("予算", "Budget") }} {{ tidyMoney(String(b)) }} {{ unit }}</option>
        </optgroup>
      </select>
    </label>
    <label class="vw-cmp-i">
      <span class="vw-k">{{ tr("道", "Route") }}</span>
      <select class="num vw-sel" data-ui="vaal-route-pick" :value="routeValue" @change="onRoute">
        <option value="">{{ tr("最も得に合わせる", "Follow the best") }}</option>
        <option v-for="r in v.g.routes.value" :key="r.id" :value="r.id">{{ r.label }}</option>
      </select>
    </label>
    <CurrencyPicker />
  </div>
</template>
