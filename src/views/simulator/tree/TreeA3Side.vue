<!--
  TreeA3Side.vue — 案 3 の右の列「人の行き先」(スイッチ treeFx、view G9・run C14。見た目はデザインの tree-a3.css の .a3-side)。
  回した後 (回している間も) だけ出す: 完成 n / 回した人・1 個あたり、行き先の帯 = 完成 / ↩ 戻り続けて打ち止め / 止まり・失敗 (足すと回した人)。
  数は結果 (tree-run) をそのまま出すだけ (自前で計算しない、G-06)。
-->
<script setup lang="ts">
import { computed } from "vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { tr } from "../../../i18n/lang";

const props = defineProps<{ result: TreeRunResult }>();
const n = computed(() => Math.max(1, props.result.n));
const per = computed(() => { const x = props.result.perItem; return Number.isFinite(x) ? (x >= 100 ? x.toFixed(0) : x.toFixed(1)) : "—"; });
const rows = computed(() => [
  { k: "done", label: tr("完成", "Done"), v: props.result.finished, c: "var(--exile-color-signal-up)", title: tr("完成した人", "Runs that finished") },
  { k: "cap", label: tr("↩ 戻り続けて打ち止め", "↩ Kept retrying (capped)"), v: props.result.capped, c: "var(--exile-color-accent-cold)", title: tr("戻って打ち直し続け、神か手の上限で打ち止めになった人", "Runs that kept going back and hit the currency / craft cap") },
  { k: "stop", label: tr("止まり・失敗", "Stuck / failed"), v: props.result.stuck + props.result.failed, c: "var(--exile-color-signal-down)", title: tr("組んでいない芽・打てない手で止まった人と、失敗の箱で止めた人", "Runs stuck on an unbuilt or unusable step, plus runs stopped at a fail box") },
]);
</script>

<template>
  <section data-tree-a3-side class="a3-side">
    <h4>{{ tr("人の行き先", "Where the runs went") }}</h4>
    <div class="a3-kpis">
      <div class="a3-kpi"><span>{{ tr("完成", "Done") }}</span><b>{{ result.finished }}<small> / {{ result.n }}</small></b></div>
      <div class="a3-kpi"><span>{{ tr("1 個あたり", "Per item") }}</span><b>{{ per }}<small> {{ tr("神", "div") }}</small></b></div>
    </div>
    <div class="a3-dist">
      <div v-for="r in rows" :key="r.k" class="a3-r" :data-a3-dist="r.k" :title="r.title"><span>{{ r.label }}</span><div class="a3-track" :style="{ '--p': String(Math.min(1, r.v / n)) }"><i :style="{ background: r.c }" /></div><b>{{ r.v }}</b></div>
    </div>
  </section>
</template>
