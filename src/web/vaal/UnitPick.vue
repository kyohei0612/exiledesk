<!--
  UnitPick.vue — ヴァールの天秤 (Web) の単位のプルダウン (高貴 / カオス / 神、U-49g・A-34、オーナー 12-22)
  「ジェムの値段入力時神の所プルダウンで高貴カオス神で選ばせてそれぞれ反映させてくれ。これは収支のとこもそう」。
  auto を付けると先頭に「適正」(額ごとに 1 以上になる一番大きい単位) を置く。名前はジンのデータの通貨名 (currencyJa)
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { currencyJa, type DisplayCurrency } from "../../state/display-currency";

export type UnitChoice = DisplayCurrency | "auto";
defineProps<{ modelValue: UnitChoice; auto?: boolean; ui: string; label: string }>();
defineEmits<{ "update:modelValue": [v: UnitChoice] }>();
// 天秤では高貴を使わない (カオスと神だけ、オーナー 12-27「高貴は捨ててカオス以上にしようか」、vaal-cur.ts)
const CURS: DisplayCurrency[] = ["chaos", "divine"];
</script>

<template>
  <select class="vw-unit" :value="modelValue" :data-ui="ui" :aria-label="label" @change="$emit('update:modelValue', ($event.target as HTMLSelectElement).value as UnitChoice)">
    <option v-if="auto" value="auto">{{ tr("適正", "Auto") }}</option>
    <option v-for="c in CURS" :key="c" :value="c">{{ currencyJa(c) }}</option>
  </select>
</template>
