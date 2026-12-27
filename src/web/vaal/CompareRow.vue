<!--
  CompareRow.vue — ヴァールの天秤 (Web) の「計算のしかた」(U-49g、オーナー 12-22 デザイン部長)。答えの札のすぐ下に置く (RouteCards.vue)
  道・回数 / 予算・表示通貨の選びはここ 1 か所だけ (見張り check-vaal-look ④)。並びは 計算のしかた → 道 → 表示通貨 (答えに効く順)。
  計算のしかたは「予算で計算 / 回数で計算」の切り替え (既定は予算、見出しは置かない = ボタンの字で分かる) + その欄。予算は数を打つ欄と単位 (高貴 / カオス / 神) のプルダウン、回数は回数の組のプルダウン
  (12-23 オーナー「予算は入力と単位さってできるようにかな」「デフォは予算だろうな」「比べる量分かりづらいから他の言葉で」。前は「比べる量」の 1 つのプルダウン)。
  予算の数と単位はジェムごとに覚える (use-vaal-web → vaal-memory の setup)。単位を替えても数はそのまま (ジェムの値段の欄と同じ)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import NumStep from "../../components/NumStep.vue";
import UnitPick, { type UnitChoice } from "./UnitPick.vue";
import { ATTEMPT_OPTIONS } from "../../views/gem-corrupt/ui";
import { currencyJa, displayCurrency, setDisplayCurrency, type DisplayChoice, type DisplayCurrency } from "../../state/display-currency";
import { BUDGET_MAX_DIVINE, budgetMaxIn, capBudget } from "../../views/gem-corrupt/open-shape";
import type { RouteId } from "../../views/gem-corrupt/model";
import type { CompareMode, VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
/**
 * 表示通貨 (アプリ全体で共通の displayCurrency を読み書き)。天秤では高貴を使わないので 適正 / カオス / 神 だけ (オーナー 12-27、vaal-cur.ts)。
 * ほかの画面で高貴を選んでいる時はカオスとして出す (天秤の字もカオス)。共通の部品 CurrencyPicker と同じ見た目
 */
const CUR_OPTIONS = computed(() => displayCurrency.options.filter((o) => o.value !== "exalted"));
const curValue = computed<DisplayChoice>(() => (displayCurrency.choice.value === "exalted" ? "chaos" : displayCurrency.choice.value));
// 道 (帳簿の道と同じ。空 = 最も得に合わせる)
const routeValue = computed(() => props.v.ledger.ledger.value.route ?? "");
function onRoute(e: Event): void {
  props.v.chooseRoute((e.target as HTMLSelectElement).value as RouteId | "");
}
const MODES: { id: CompareMode; ja: string; en: string }[] = [
  { id: "budget", ja: "予算で計算", en: "By budget" },
  { id: "attempts", ja: "回数で計算", en: "By tries" },
];
/** 予算の数 (空・0 は未入力のまま欄に残す。負の数は NumStep が入れない) */
const budgetNum = computed<number | null>({
  get: () => props.v.budgetTyped.value.v,
  set: (x) => {
    props.v.budgetTouched.value = true;
    props.v.budgetTyped.value = { ...props.v.budgetTyped.value, v: x };
  },
});
function setBudgetCur(c: UnitChoice): void {
  if (c === "auto") return;
  props.v.budgetTouched.value = true;
  props.v.budgetTyped.value = capBudget({ ...props.v.budgetTyped.value, c: c as DisplayCurrency });
}
/** 打てる上限 (500 神分)。上限に当たっている時だけ「500 神まで」と書く */
const budgetMax = computed(() => budgetMaxIn(props.v.budgetTyped.value.c));
const atMax = computed(() => budgetMax.value != null && (props.v.budgetTyped.value.v ?? 0) >= budgetMax.value);
</script>

<template>
  <div class="vw-cmp" data-vaal-compare>
    <div class="vw-cmp-i vw-cmp-amt">
      <span class="vw-amt">
        <span class="vw-seg" role="group" :aria-label="tr('予算で計算するか回数で計算するか', 'Work out by budget or by tries')">
          <button v-for="m in MODES" :key="m.id" type="button" :class="{ on: v.compareMode.value === m.id }" :aria-pressed="v.compareMode.value === m.id" :data-ui="`vaal-amount-mode=${m.id}`" @click="v.compareMode.value = m.id">{{ tr(m.ja, m.en) }}</button>
        </span>
        <select v-if="v.compareMode.value === 'attempts'" v-model.number="v.attempts.value" class="num vw-sel-s" data-ui="vaal-amount-pick" :aria-label="tr('回数', 'Tries')">
          <option v-for="n in ATTEMPT_OPTIONS" :key="n" :value="n">{{ n }} {{ tr("回", "times") }}</option>
        </select>
        <!-- まだ一度も打っていない予算は入れる印 (U-31: 破線の縁 + 光 + 「ここに入れる」、既定の額は入れたまま) -->
        <span v-else class="vw-moneyin" :class="{ 'vw-need': v.budgetNeed.value }" data-vaal-budget>
          <NumStep v-model="budgetNum" :max="budgetMax" width="w-24" placeholder-text="—" />
          <UnitPick :model-value="v.budgetTyped.value.c" ui="vaal-budget-cur" :label="tr('予算の単位', 'Budget currency')" @update:model-value="setBudgetCur" />
          <!-- 上限の字と入れる印は同じ升に重ねて場所を取ったまま (出入りで横が動かない、オーナー 12-25「入力しても１ｍｍもずれないでほしい」) -->
          <span class="vw-slot vw-budget-slot">
            <small class="vw-dim whitespace-nowrap" :class="{ 'vw-keep-hidden': !atMax }" :aria-hidden="!atMax" data-vaal-budget-max>{{ tr(`${BUDGET_MAX_DIVINE} ${currencyJa("divine")}まで`, `Max ${BUDGET_MAX_DIVINE} ${currencyJa("divine")}`) }}</small>
            <b class="vw-need-tag" :class="{ 'vw-keep-hidden': !v.budgetNeed.value }" :aria-hidden="!v.budgetNeed.value">{{ tr("ここに入れる", "Type here") }}</b>
          </span>
        </span>
      </span>
    </div>
    <label class="vw-cmp-i">
      <span class="vw-k">{{ tr("道", "Route") }}</span>
      <select class="num vw-sel" data-ui="vaal-route-pick" :value="routeValue" @change="onRoute">
        <option value="">{{ tr("最も得に合わせる", "Follow the best") }}</option>
        <option v-for="r in v.g.routes.value" :key="r.id" :value="r.id">{{ r.label }}</option>
      </select>
    </label>
    <label class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px] text-[var(--exile-color-text-secondary)]">
      <span class="max-md:hidden">{{ tr("表示通貨", "Currency") }}</span>
      <select data-ui=".currency" :value="curValue" class="text-[12px] px-2 py-0.5 rounded bg-[var(--exile-color-bg-surface)] border border-[var(--exile-color-border-subtle)] focus:outline-none focus:border-[var(--exile-color-accent-focus)]" @change="setDisplayCurrency(($event.target as HTMLSelectElement).value as DisplayChoice)">
        <option v-for="o in CUR_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </label>
  </div>
</template>
