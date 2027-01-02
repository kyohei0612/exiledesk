<!--
  StepPrices.vue — ヴァールの天秤 (Web) の値段の段 (U-49g、U1T 12-21・B-3 進むと畳まれる 12-22 デザイン部長、オーナー「これで」)
  ジェムを決めたらいつも開いて出す (12-25 オーナー、案 A)。頭の ▾ 閉じる で 1 行の要約に畳め (そのジェムの間だけ、直すで開く)。開くと ジェムの値段 3 つ (手で打つ + 行ごとに 高貴 / カオス / 神 のプルダウン + トレードへ)、
  答えの前はジェムの値段 3 つだけ。素材の単価と確率の前提は答えの下の StepInputs.vue (オーナー 12-23「素材出すのは個々から下じゃね？」)。
  道・回数 / 予算・表示通貨は答えのすぐ下 (CompareRow.vue)。値の意味と計算はジェム部長の部品 (ジェムの値段 A-34・素材 A-33・前提 A-32)
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import NumStep from "../../components/NumStep.vue";
import { currencyJa, fmtNum, rateOf, type DisplayCurrency } from "../../state/display-currency";
import { SALE_ROWS, SOCKET_PLANS, socketCondition, type SaleKey } from "../../views/gem-corrupt/gem-list";
import { materialDataName } from "../../views/gem-corrupt/material-names";
import { saleAge } from "../../views/gem-corrupt/vaal-memory";
import { tidyMoney } from "../../views/gem-corrupt/ui";
import { fair } from "./one-unit";
import { fmtWhen } from "./vaal-tab";
import UnitPick, { type UnitChoice } from "./UnitPick.vue";
import { vaalCur, vaalTyped } from "./vaal-cur";
import type { VaalWeb } from "./use-vaal-web";
import HomeAppTradeNote from "../../components/for-share/trade/HomeAppTradeNote.vue";
import { onTradeLinkClick } from "../../utils/home-app-trade";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;

/** ジェムの値段 3 つは行ごとに選んだ単位 (高貴 / カオス / 神) で打つ。中は高貴のまま (オーナー 12-22「高貴カオス神で選ばせてそれぞれ反映させてくれ」) */
const saleCurs = props.v.saleCurs;
/**
 * 打った数と単位はジェム部長の typedSale にそのまま入れる (読み直しても打った数のまま。前は高貴に直して小数 2 桁で残し、
 * 0.37 神が 0.369993412 神に化け、390 幅で欄が切れていた。12-22 2 回目の総当たり)。行の単位 = 打った単位、まだ打っていなければ覚えた単位
 */
const typedSale = g.typedSale;
/** 欄と要約に出す読む桁 (1 以上 = fmtNum、1 より下 = 3 桁) */
const shownNum = (y: number): number => Number(Math.abs(y) >= 1 ? fmtNum(y) : y.toPrecision(3));
// 天秤では高貴を使わない: 高貴で打って覚えた値は今のレートでカオスに直して出す (額は変えない、12-27 vaal-cur.ts)
const curOf = (k: SaleKey): DisplayCurrency => vaalCur(typedSale?.value[k]?.c ?? saleCurs.value[k]);
const sale = (k: SaleKey) =>
  computed({
    get: () => {
      const t = typedSale?.value[k];
      if (t) return t.c === "exalted" ? shownNum(vaalTyped(t).v) : t.v;
      const x = g.sale.value[k];
      // 打っていない値 (アプリの取引所から自動で入った値) は読む桁に丸めて出す (12-25 オーナー「アプリ適正でおｋ 表示」:
      // 高貴の値を神で出すと 0.972839898 神・11.3498094 神 と出ていた)。丸めは要約の字 (shortNum) と同じ: 1 以上は fmtNum (100 以上は整数・
      // 10 以上は 1 桁・1 以上は 2 桁)、1 より下は 3 桁 (0.0001 は 0 にならない、12-22 UX の総当たり)。計算は丸めない取引所の値のまま (A-34)
      return x == null ? null : shownNum(x / rateOf(curOf(k)));
    },
    set: (x: number | null) => {
      // 空にしても行の単位は残す (前は打った単位が消え、既定の単位に戻っていた。12-22 3 回目の確かめ)
      if (x == null && saleCurs.value[k] !== curOf(k)) saleCurs.value = { ...saleCurs.value, [k]: curOf(k) };
      if (typedSale) typedSale.value = { ...typedSale.value, [k]: x == null ? null : { v: x, c: curOf(k) } };
      else g.sale.value = { ...g.sale.value, [k]: x == null ? null : x * rateOf(curOf(k)) };
    },
  });
const saleModel = { level21: sale("level21"), quality23: sale("quality23"), finished: sale("finished") };
/** 単位を替えても打った数はそのまま、単位だけ替える (40 神 → 40 カオス。中の高貴の値の方が変わる、オーナー 12-22) */
function setSaleCur(k: SaleKey, c: UnitChoice): void {
  if (c === "auto") return;
  const typed = saleModel[k].value;
  saleCurs.value = { ...saleCurs.value, [k]: c };
  if (typed == null) return;
  if (typedSale) typedSale.value = { ...typedSale.value, [k]: { v: typed, c } };
  else g.sale.value = { ...g.sale.value, [k]: typed * rateOf(c) };
}
/** ジェムの値段の 0 は使えない (計算は未入力と同じに扱う。収支も 0 を使わない、12-22 総当たり D) */
const zeroSale = computed(() => SALE_ROWS.some((r) => g.sale.value[r.key] != null && g.sale.value[r.key]! <= 0));
/** 値段を打った時刻 (古ければ琥珀)。ジェム部長の saleAge 1 つから */
const age = computed(() => (g.selected.value ? saleAge(g.selected.value.en) : { at: null, stale: false }));
/**
 * ジェムを決めたら値段の段はいつも開いて出す (オーナー 12-25「ジェム決めた後に値段がデフォで閉じられてるんだよね 設計としておかしいよね」→「値段 3 つだけ」、U-49g)。
 * 頭の「▾ 閉じる」で 1 行の要約に畳め (そろっている時だけ、▸ 直す で開く)。畳んだのはそのジェムの間だけで覚えない (覚えると次のジェムも閉じて出る)。
 * 前 (12-22 B-3) は 3 つそろっていれば畳んで出し、アプリは取引所から自動で入るのでほぼ毎回閉じていた
 */
const editing = ref(true);
watch(() => g.selected.value?.en, () => (editing.value = true), { immediate: true });
const folded = computed(() => props.v.salesReady.value && !editing.value);
/** 収支の「直す」から来た時: 開いてその行へ移り、欄に印を付ける (値段はここ 1 か所、A-35 12-23)。印は数秒で消える */
const jumped = ref<SaleKey | null>(null);
let jumpTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => props.v.editAbove.value, async (j) => {
  if (!j?.sale) return;
  editing.value = true;
  jumped.value = j.sale;
  await nextTick();
  const row = document.querySelector<HTMLElement>(`[data-vaal-sale-row="${j.sale}"]`);
  row?.scrollIntoView({ block: "center", behavior: "smooth" });
  row?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  if (jumpTimer) clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => (jumped.value = null), 4000);
});
/** まだ入っていない値段 (入れる印、U-31) */
const needOf = (k: SaleKey): boolean => g.calcSale.value[k] == null && !none(k);
/** 出品なしの印 (A-34): トレードに 1 件も無い物。買う道は外れ、作って売る道では売れない物 (売上 0・原石も使わない) で数える。値段を打つと外れる */
const none = (k: SaleKey): boolean => g.unlisted.value[k] === true;
/**
 * 品質 23% を買って結晶の境目 (A-31b、オーナー 12-25「両方作る」の案 A)。23% の行の下に 1 行。
 * 「境目 8.13 神 (これより安ければ買って結晶で黒字) · 今 5 神 = 安い」。23% か完成品が空・出品なしの時は出さない (g.buy23 が null)
 */
const b23Kind = (k: "cheap" | "near" | "high"): string => (k === "cheap" ? tr("安い", "cheap") : k === "near" ? tr("ほぼ境目", "near the line") : tr("高い", "expensive"));
/** 境目の 1 行の字 (line = 境目の字・無ければ null = 境目なし、price = 今の 23% の字) */
function b23Line(line: string | null, price: string, kind: string): string {
  const cc = materialDataName("crystal");
  const head = line != null
    ? tr(`境目 ${line} (これより安ければ買って結晶で黒字)`, `Break-even ${line} (cheaper = buying + ${cc} pays)`)
    : tr("境目なし (いくらで買っても買って結晶は赤字)", `No break-even (buying + ${cc} loses at any price)`);
  return `${head} · ${tr(`今 ${price} = ${kind}`, `now ${price} = ${kind}`)}`;
}
const b23 = computed(() => {
  const b = g.buy23.value;
  if (!b) return null;
  return { text: b23Line(b.line > 0 ? fair(b.line) : null, fair(b.price), b23Kind(b.kind)), cls: `is-${b.kind}` };
});
/**
 * 境目の字が出ても消えても・安い / 高いが替わっても 23% の箱の高さを変えない (オーナー「入力しても１ｍｍもずれないでほしい」、01-02 ブラック):
 * 一番長くなる字 (数は 4 桁 + 小数 + カオス、種類は一番長い「ほぼ境目」) を見せずに同じ升に重ね、その行数を先に取る (vw-slot)
 */
const b23Sizers = computed(() => {
  const w = tr("9,999.99 カオス", "9,999.99 chaos");
  const k = b23Kind("near");
  return [b23Line(w, w, k), b23Line(null, w, k)];
});
/** 要約の数は読む字 (欄は換算のずれだけ消した 9 桁のまま)。高貴で打った値を神で出すと「8.99703557 神」と出ていた (12-22 総当たり2、I と同じ形) */
const shortNum = (x: number | null): string => (x == null ? "—" : tidyMoney(String(shownNum(x))));
// 2 ソケットで売る時は要約にも「· 2 ソケット」(5 の時は今の字のまま、A-31s・U-49g)
const sumText = computed(() =>
  SALE_ROWS.map((r) => `${r.label} ${none(r.key) ? tr("出品なし", "not listed") : `${shortNum(saleModel[r.key].value)} ${currencyJa(curOf(r.key))}`}`).join(" · ") + (g.sockets.value === 2 ? ` · ${tr("2 ソケット", "2 sockets")}` : ""),
);
</script>

<template>
  <section id="vw-step-prices" class="vw-card vw-step vw-bench" :class="{ 'vw-bench-folded': folded, 'vw-bench-done': v.salesReady.value }" data-vaal-step="prices">
    <div v-if="folded" class="vw-sumrow vw-psum">
      <span class="vw-sum-k">{{ tr("値段", "Prices") }}</span>
      <span class="vw-psum-v">{{ sumText }}</span>
      <button type="button" class="vw-lnk vw-sum-btn" data-ui="vaal-prices-edit" :aria-expanded="false" @click="editing = true">{{ tr("▸ 直す", "▸ Edit") }}</button>
    </div>
    <template v-else>
    <div class="vw-subrow">
      <h3 class="vw-sec-h">{{ tr("ジェムの値段", "Gem prices") }}<i>{{ v.app ? tr("取引所から自動 · 手で直せる · 売値にも買値にも使う", "Filled from trade · editable · used to sell and to buy") : tr("手で入れる · 売値にも買値にも使う", "Typed by you · used to sell and to buy") }}</i></h3>
      <!-- アプリだけ: 取引所の自動検索の「取り直す」(12-25 アプリの統一。Web は v.app が null) -->
      <span class="vw-subrow-r">
        <component :is="v.app.head" v-if="v.app?.head" :v="v" />
        <!-- 閉じる (案 A 12-25): そろうまでは畳めないので場所だけ取って見せない (出た時に横が動かない、オーナー「入力しても１ｍｍもずれないでほしい」) -->
        <button type="button" class="vw-lnk vw-sum-btn" :class="{ 'vw-keep-hidden': !v.salesReady.value }" :aria-hidden="!v.salesReady.value" :tabindex="v.salesReady.value ? undefined : -1" :aria-expanded="true" data-ui="vaal-prices-close" @click="editing = false">{{ tr("▾ 閉じる", "▾ Close") }}</button>
      </span>
    </div>
    <!-- 売るソケット (A-31s、12-24): 5 = 既定 (宝飾職人のオーブ (完全) を使う) / 2 = 使わない。値段・トレードの条件はそのソケット以上、値段はソケットごとに覚える -->
    <div class="vw-sockets" data-vaal-sockets>
      <span class="vw-k">{{ tr("売るソケット", "Sell with") }}</span>
      <span class="vw-seg" role="group" :aria-label="tr('売るソケットの数', 'Sockets to sell with')">
        <button v-for="s in SOCKET_PLANS" :key="s" type="button" :class="{ on: g.sockets.value === s }" :aria-pressed="g.sockets.value === s" :data-ui="`vaal-sockets=${s}`" @click="g.setSocketPlan(s)">{{ tr(`${s} ソケット`, `${s} sockets`) }}</button>
      </span>
      <small class="vw-dim">{{ g.sockets.value === 2 ? tr(`値段は 2 ソケット以上の物 · ${materialDataName('perfectJeweller')} は使わない`, `Prices for 2+ sockets · no ${materialDataName('perfectJeweller')}`) : tr("値段は 5 ソケット以上の物", "Prices for 5+ sockets") }}</small>
    </div>
    <div class="vw-rows">
      <div v-for="row in SALE_ROWS" :key="row.key" class="vw-row" :class="{ 'vw-jumped': jumped === row.key }" :data-vaal-sale-row="row.key">
        <div class="vw-row-l">{{ row.label }}<small>{{ row.condition }} · {{ socketCondition(g.sockets.value) }}</small><component :is="v.app.row" v-if="v.app?.row" :v="v" :row-key="row.key" /><small v-if="row.key === 'quality23'" class="vw-b23 vw-slot" :class="b23?.cls" data-vaal-buy23><span v-for="(t, i) in b23Sizers" :key="i" class="vw-keep-hidden" aria-hidden="true">{{ t }}</span><span :class="{ 'vw-keep-hidden': !b23 }" :aria-hidden="!b23">{{ b23 ? b23.text : "\u00a0" }}</span></small></div>
        <label><span class="sr-only">{{ row.label }} {{ tr("の値段", "price") }}</span><span class="vw-moneyin" :class="{ 'vw-need': needOf(row.key) }"><NumStep v-model="saleModel[row.key].value" width="w-28" placeholder-text="—" /><!-- 10 桁でも端が切れない幅 (w-24 = 82px で切れた、12-22 3 回目の確かめ) --><UnitPick :model-value="curOf(row.key)" :ui="`vaal-sale-cur=${row.key}`" :label="`${row.label} ${tr('の単位', 'currency')}`" @update:model-value="setSaleCur(row.key, $event)" /><span class="vw-slot" :aria-hidden="!needOf(row.key) && jumped !== row.key"><b class="vw-need-tag" :class="{ 'vw-keep-hidden': !needOf(row.key) }">{{ tr("ここに入れる", "Type here") }}</b><b class="vw-need-tag" :class="{ 'vw-keep-hidden': needOf(row.key) || jumped !== row.key }">{{ tr("ここで直す", "Edit here") }}</b></span></span></label><!-- まだ入っていない値段は入れる印 (U-31、打った値段は覚えて普通の見た目) --><!-- 欄の名前は label で包んで付ける (③ UX の 12) -->
        <span class="vw-row-acts">
        <button type="button" class="vw-trade vw-none" :class="{ on: none(row.key) }" :aria-pressed="none(row.key)" :data-ui="`vaal-sale-none=${row.key}`" :title="tr('トレードに 1 件も無い時に押す。買う道は外し、作る道ではできても売れない物として数える (値段を打つと外れる)', 'Press when there are none on trade. Routes that buy it are left out; when you make one it counts as unsellable (typing a price clears this)')" @click="g.setSaleNone?.(row.key, !none(row.key))">{{ tr("出品なし", "Not listed") }}</button>
        <a v-if="g.tradeUrl(row.key)" class="vw-trade" :data-ui="`vaal-trade=${row.key}`" :href="g.tradeUrl(row.key) ?? undefined" target="_blank" rel="noopener" @click="onTradeLinkClick($event, g.tradeUrl(row.key))">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
        </span>
      </div>
    </div>
    <HomeAppTradeNote class="mt-1" />
    <!-- 0 の注意と打った時刻は同じ 1 行の場所に重ねる (出入りで下が動かない、オーナー 12-25「入力しても１ｍｍもずれないでほしい」)。アプリは取った時刻を頭の「取り直す」の横に出す (打った時刻は無い) -->
    <p class="vw-age vw-slot">
      <span class="vw-old" :class="{ 'vw-keep-hidden': !zeroSale }" :aria-hidden="!zeroSale" data-ui="vaal-sale-zero">{{ tr("0 は使えません (空と同じ未入力として扱います)", "0 can't be used (treated as not entered)") }}</span>
      <span v-if="!v.app" :class="[age.stale ? 'vw-old' : 'vw-dim', { 'vw-keep-hidden': zeroSale }]">{{ tr("値段を打ったのは", "Prices typed") }} {{ age.at ? fmtWhen(age.at) : "—" }}</span>
    </p>

    </template>
  </section>
</template>
