<!--
  StepPrices.vue — ヴァールの天秤 (Web) の値段の段 (U-49g、U1T 12-21・B-3 進むと畳まれる 12-22 デザイン部長、オーナー「これで」)
  ジェムを開いた時に値段 3 つがそろっていれば 1 行の要約に畳む (直すで開く)。開くと ジェムの値段 3 つ (手で打つ + 行ごとに 高貴 / カオス / 神 のプルダウン + トレードへ)、
  その下に 素材の単価 と 確率の前提 をそれぞれ 1 行の要約で畳む (開いたら開いたまま)。素材は相場の値も白の字で、単位は 1 以上の一番大きい単位 (直すの中で選べる)。
  道・回数 / 予算・表示通貨は答えのすぐ下 (CompareRow.vue)。値の意味と計算はジェム部長の部品 (ジェムの値段 A-34・素材 A-33・前提 A-32)
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import NumStep from "../../components/NumStep.vue";
import { currencyJa, fmtNum, rateOf, roundMoney, type DisplayCurrency } from "../../state/display-currency";
import { SALE_ROWS, type SaleKey } from "../../views/gem-corrupt/gem-list";
import { MATERIAL_DATA_KEY, type NamedMaterial } from "../../views/gem-corrupt/material-names";
import { currencyHoverOf } from "../../services/currency/currency-hover";
import { saleAge } from "../../views/gem-corrupt/vaal-memory";
import { fmtStamp, pct, tidyMoney } from "../../views/gem-corrupt/ui";
import type { RowKey } from "../../views/gem-corrupt/ledger";
import { fmtWhen } from "./vaal-tab";
import UnitPick, { type UnitChoice } from "./UnitPick.vue";
import { openOf, setUnitOf, unitOf } from "./unit-memory";
import { ceilMoney } from "../../services/money";
import type { VaalWeb } from "./use-vaal-web";
import HomeAppTradeNote from "../../components/for-share/trade/HomeAppTradeNote.vue";
import { onTradeLinkClick } from "../../utils/home-app-trade";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;

// ---- 素材の単価 (相場。手で上書き = 帳簿の単価、時刻で固定) ----
/** 素材ごとに選んだ単位 (空 = 適正)。ページの中で行ごとに覚える (値段の段を畳む・タブを替えるで作り直されても消えない、unit-memory.ts、12-22) */
const matKey = (key: RowKey): string => `vaal-mat-cur=${key}`;
function setMatCur(key: RowKey, c: UnitChoice): void {
  setUnitOf(matKey(key), c === "auto" ? null : c);
}
/** 欄に打った時は、その時の単位も覚える */
function typedMat(key: RowKey, cur: DisplayCurrency, x: number | null): void {
  if (x != null) setMatCur(key, cur);
  setMat(key, x == null ? null : x * rateOf(cur));
}
/**
 * 「直す」の中で単位を替えた時は、欄の数はそのままで単位だけ替える (値段の中身の方が変わる、手で直した単価になる)。
 * オーナー 12-22「40って打った後に単位変換したら…その神換算で出るから普通に単位だけ変更してくれ」「他も全部そうなってると思うから同じように」
 */
function pickMatCur(key: RowKey, shown: number | null, c: UnitChoice): void {
  setMatCur(key, c);
  if (c !== "auto" && shown != null) setMat(key, shown * rateOf(c));
}
/** 高貴建ての額を選んだ単位で (1 以上は切り上げ、1 未満はそのまま 3 桁) */
function inCurUp(ex: number | null, c: DisplayCurrency): number | null {
  if (ex == null || !Number.isFinite(ex)) return null;
  const v = ex / rateOf(c);
  return Math.abs(v) >= 1 ? ceilMoney(v) : r3(v);
}
const MAT_KEYS: RowKey[] = ["baseGem", "gcp", "perfectJeweller", "vaal", "crystal", "uncut20"];
/** 素材 4 つの名前はジンのデータを鍵で引くだけ (今の言語の名前、読み込み前は …。G-05) */
const named = (k: RowKey): string | null => (k in MATERIAL_DATA_KEY ? currencyHoverOf(MATERIAL_DATA_KEY[k as NamedMaterial])?.n ?? "…" : null);
const mats = computed(() =>
  MAT_KEYS.map((key) => {
    const market = (g.marketMaterials.value as unknown as Record<string, number | null>)[key] ?? null; // 灰色の参考値は相場だけの値 (手で打った上書きを重ねない、ジェム部長の口)
    const pinned = L.ledger.value.prices[key] ?? null;
    const label = key === "baseGem" ? g.baseGemLabel.value : key === "uncut20" ? g.uncutLabel.value : (named(key) ?? key);
    const hand = L.ledger.value.unit[key] ?? null;
    // 単位は既定で 1 以上になる一番大きい単位 (神 → カオス → 高貴。20 カオスを 0.95 神とは書かない)。相場の値で決め、打っている間に変わらない。
    // 「直す」で開いた時だけ単位を選べる (オーナー 12-22「素材に関しては…必ず1以上の一番大きい単位で書くこと」「単位とかは修正するときにつけて」)。費用なので切り上げ
    const r = roundMoney(pinned ?? market, "up", "divine");
    const picked = unitOf(matKey(key));
    const cur: DisplayCurrency = picked ?? r?.cur ?? "divine";
    const base = pinned ?? market;
    const auto = picked ? inCurUp(base, cur) : r == null ? null : r.rounded ? r.value : r3(r.value);
    return { key, label, cur, hand, shown: hand != null ? r3(hand / rateOf(cur)) : auto };
  }),
);
function r3(x: number): number {
  return Math.round(x * 1000) / 1000;
}
const buyBase = computed(() => g.baseSource.value === "buy");
/** 素材の単価を入れる口は use-vaal-web の 1 つ (収支の単価の「直す」と同じ値) */
const setMat = props.v.setMaterial;
/** 直している素材の行 (ページの中だけ) */
const editMat = ref<Partial<Record<RowKey, boolean>>>({});
/** 1 行を相場に戻す (打った単価・選んだ単位を消して、字の行に戻す) */
function resetMat(key: RowKey): void {
  setMat(key, null);
  setMatCur(key, "auto");
  editMat.value = { ...editMat.value, [key]: false };
}
function clearUnits(): void {
  for (const k of MAT_KEYS) {
    L.setUnit(k, null);
    g.setMaterialOverride(k, null);
    setMatCur(k, "auto");
  }
  editMat.value = {};
}
/** ジェムの値段 3 つは行ごとに選んだ単位 (高貴 / カオス / 神) で打つ。中は高貴のまま (オーナー 12-22「高貴カオス神で選ばせてそれぞれ反映させてくれ」) */
const saleCurs = props.v.saleCurs;
/**
 * 打った数と単位はジェム部長の typedSale にそのまま入れる (読み直しても打った数のまま。前は高貴に直して小数 2 桁で残し、
 * 0.37 神が 0.369993412 神に化け、390 幅で欄が切れていた。12-22 2 回目の総当たり)。行の単位 = 打った単位、まだ打っていなければ覚えた単位
 */
const typedSale = g.typedSale;
const curOf = (k: SaleKey): DisplayCurrency => typedSale?.value[k]?.c ?? saleCurs.value[k];
const sale = (k: SaleKey) =>
  computed({
    get: () => {
      const t = typedSale?.value[k];
      if (t) return t.v;
      const x = g.sale.value[k];
      // 3 桁で丸めると 0.0001 が欄に「0」と出て、中の値 (計算) と食い違う。換算のずれだけ消す (12-22 UX の総当たり)
      return x == null ? null : Number((x / rateOf(curOf(k))).toPrecision(9));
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
/**
 * 素材の単価・前提は、はじめ 1 行の要約で閉じる。開いたら開いたまま (B-3、オーナー 12-22「A 作業台」)。
 * 開き具合はページの中で覚える (タブを替えるとこの部品が作り直されて閉じていた、12-22 総当たり J)
 */
const matsOpen = openOf("vaal-mats");
const premOpen = openOf("vaal-prem");
/** 要約の破壊の率。欄を空にすると "" が入り字が消え、1 を超えると 200% と出ていた (計算は 0〜1 に収める)。計算と同じ幅で書く (12-22 UX の総当たり) */
const destroyPct = computed(() => {
  const x = Number(g.params.value.crystalDestroy);
  return pct(Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);
});
/** 前提の欄は計算が使う幅 (重み 0 以上・刻み 2 以上の整数・率 0〜1) に欄を抜けた時に収める。-5 と出たまま計算は 0 で食い違っていた (12-22 総当たり2、E と同じ) */
type ParamKey = "vaalNone" | "vaalLevel" | "vaalQuality" | "vaalSockets" | "qualitySteps" | "crystalDestroy" | "leftoverFraction";
function fitParam(k: ParamKey, lo: number, hi?: number): void {
  const x = Number(g.params.value[k]);
  if (String(g.params.value[k]) === "" || !Number.isFinite(x)) return;
  const v = Math.min(hi ?? Infinity, Math.max(lo, k === "qualitySteps" ? Math.round(x) : x));
  if (v !== x) g.params.value[k] = v;
}
const handCount = computed(() => mats.value.filter((m) => m.hand != null).length);
/** 値段を打った時刻 (古ければ琥珀)。ジェム部長の saleAge 1 つから */
const age = computed(() => (g.selected.value ? saleAge(g.selected.value.en) : { at: null, stale: false }));
/** B-3 (オーナー 12-22「これで」): 値段 3 つがそろったら 1 行の要約に畳む (直すで開く、開いたら開いたまま。ジェムを変えると畳み直す) */
// 打っている途中で畳まない: ジェムを開いた時に 3 つがそろっていなければ開いたまま (そろえた後もそのジェムの間は開いたまま)
const editing = ref(false);
watch(() => g.selected.value?.en, () => (editing.value = !props.v.salesReady.value), { immediate: true });
const folded = computed(() => props.v.salesReady.value && !editing.value);
/** 要約の数は読む字 (欄は換算のずれだけ消した 9 桁のまま)。高貴で打った値を神で出すと「8.99703557 神」と出ていた (12-22 総当たり2、I と同じ形) */
const shortNum = (x: number | null): string => (x == null ? "—" : tidyMoney(Math.abs(x) >= 1 ? fmtNum(x) : String(Number(x.toPrecision(3)))));
const sumText = computed(() =>
  SALE_ROWS.map((r) => `${r.label} ${shortNum(saleModel[r.key].value)} ${currencyJa(curOf(r.key))}`).join(" · "),
);
</script>

<template>
  <section id="vw-step-prices" class="vw-card vw-step vw-bench" :class="{ 'vw-bench-folded': folded, 'vw-bench-done': v.salesReady.value }" data-vaal-step="prices">
    <div v-if="folded" class="vw-sumrow vw-psum">
      <span class="vw-sum-k">{{ tr("値段", "Prices") }}</span>
      <span class="vw-psum-v">{{ sumText }}</span>
      <button type="button" class="vw-lnk vw-sum-btn" data-ui="vaal-prices-edit" @click="editing = true">{{ tr("▸ 直す", "▸ Edit") }}</button>
    </div>
    <template v-else>
    <div class="vw-subrow">
      <h3 class="vw-sec-h">{{ tr("ジェムの値段", "Gem prices") }}<i>{{ tr("手で入れる · 売値にも買値にも使う", "Typed by you · used to sell and to buy") }}</i></h3>
    </div>
    <div class="vw-rows">
      <div v-for="row in SALE_ROWS" :key="row.key" class="vw-row">
        <div class="vw-row-l">{{ row.label }}<small>{{ row.condition }}</small></div>
        <label><span class="sr-only">{{ row.label }} {{ tr("の値段", "price") }}</span><span class="vw-moneyin"><NumStep v-model="saleModel[row.key].value" width="w-28" placeholder-text="—" /><!-- 10 桁でも端が切れない幅 (w-24 = 82px で切れた、12-22 3 回目の確かめ) --><UnitPick :model-value="curOf(row.key)" :ui="`vaal-sale-cur=${row.key}`" :label="`${row.label} ${tr('の単位', 'currency')}`" @update:model-value="setSaleCur(row.key, $event)" /></span></label><!-- 欄の名前は label で包んで付ける (③ UX の 12) -->
        <a v-if="g.tradeUrl(row.key)" class="vw-trade" :data-ui="`vaal-trade=${row.key}`" :href="g.tradeUrl(row.key) ?? undefined" target="_blank" rel="noopener" @click="onTradeLinkClick($event, g.tradeUrl(row.key))">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
      </div>
    </div>
    <p v-if="zeroSale" class="vw-old vw-age" data-ui="vaal-sale-zero">{{ tr("0 は使えません (空と同じ未入力として扱います)", "0 can't be used (treated as not entered)") }}</p>
    <HomeAppTradeNote class="mt-1" />
    <p :class="age.stale ? 'vw-old' : 'vw-dim'" class="vw-age">{{ tr("値段を打ったのは", "Prices typed") }} {{ age.at ? fmtWhen(age.at) : "—" }}</p>

    <!-- 素材の単価 (1 行の要約 → 開く) -->
    <div class="vw-fold">
      <div class="vw-sumrow">
        <span class="vw-sum-k">{{ tr("素材の単価", "Material prices") }}</span>
        <span class="vw-ok">{{ tr("相場で入っています ✓", "Filled from the market ✓") }}</span>
        <span class="vw-dim">{{ g.marketLabel.value }}<template v-if="handCount"> · <b class="vw-old">{{ tr("直した", "edited") }} {{ handCount }}</b></template></span>
        <button type="button" class="vw-lnk vw-sum-btn" :aria-expanded="matsOpen" data-ui="vaal-mats-toggle" @click="matsOpen = !matsOpen">{{ matsOpen ? tr("▾ 閉じる", "▾ Close") : tr("▸ 直す", "▸ Edit") }}</button>
      </div>
      <template v-if="matsOpen">
        <div class="vw-mats">
          <div v-for="m in mats" :key="m.key" class="vw-mat" :class="{ 'vw-mat-hand': m.hand != null }">
            <span class="min-w-0" aria-hidden="true">{{ m.label }}<b v-if="m.hand != null" class="vw-mat-tag">{{ tr("直した", "Edited") }}</b></span>
            <!-- ふだんは値と単位を字で出すだけ。行の「直す」を押した行だけ欄と単位のプルダウンに変わる (オーナー 12-22「直すってボタンおしたらそこだけ直せるように」) -->
            <span v-if="!editMat[m.key]" class="vw-mat-v">
              <span class="vw-mat-n" :class="{ 'vw-old': m.hand != null }">{{ m.shown ?? "—" }} {{ currencyJa(m.cur) }}</span>
              <button v-if="m.hand != null" type="button" class="vw-lnk" data-ui="vaal-mat-clear" @click="resetMat(m.key)">{{ tr("相場に戻す", "Reset") }}</button>
              <button type="button" class="vw-lnk" data-ui="vaal-mat-edit" @click="editMat[m.key] = true">{{ tr("直す", "Edit") }}</button>
            </span>
            <label v-else class="whitespace-nowrap vw-mat-v"><span class="sr-only">{{ m.label }}</span>
              <span class="vw-moneyin"><NumStep :model-value="m.shown" width="w-20" placeholder-text="—" :class="{ 'vw-hand': m.hand != null }" @update:model-value="typedMat(m.key, m.cur, $event)" /><UnitPick :model-value="m.cur" :ui="`vaal-mat-cur=${m.key}`" :label="`${m.label} ${tr('の単位', 'currency')}`" @update:model-value="pickMatCur(m.key, m.shown, $event)" /></span>
              <button v-if="m.hand != null" type="button" class="vw-lnk" data-ui="vaal-mat-clear" @click="resetMat(m.key)">{{ tr("相場に戻す", "Reset") }}</button>
              <button type="button" class="vw-lnk" data-ui="vaal-mat-done" @click="editMat[m.key] = false">{{ tr("閉じる", "Done") }}</button>
            </label>
          </div>
        </div>
        <div class="vw-tiny">
          <span v-if="L.ledger.value.pricesAt">{{ tr("単価は", "Prices fixed at") }} {{ fmtStamp(L.ledger.value.pricesAt) }} {{ tr("時点で固定", "") }}</span>
          <button type="button" class="vw-lnk" data-ui="vaal-mat-refresh" @click="L.refreshLedgerPrices">{{ tr("今の相場に更新", "Update to market") }}</button>
          <button type="button" class="vw-lnk" data-ui="vaal-mat-reset" @click="clearUnits">{{ tr("単価を相場に戻す", "Reset to market") }}</button>
        </div>
        <div class="vw-tiny">
          <span>{{ buyBase ? tr("本体 = 現物を買う (原石から作れない)", "Base gem: bought (not craftable from uncut)") : tr("本体 = 原石 (レベル 15〜20) の一番安い物", "Base gem: cheapest uncut (level 15-20)") }}</span>
          <button type="button" class="vw-lnk" data-ui="vaal-base-source" @click="g.setBaseSource(buyBase ? 'uncut' : 'buy')">{{ buyBase ? tr("原石から作る に切替", "Use uncut gem") : tr("現物を買う に切替", "Buy the gem") }}</button>
          <a v-if="buyBase && g.baseTradeUrl()" class="vw-trade" data-ui="vaal-trade=base" :href="g.baseTradeUrl() ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
        </div>
      </template>
    </div>

    <!-- 確率の前提 (1 行の要約 → 開く。推定、ジェムごとに覚える) -->
    <div class="vw-fold">
      <div class="vw-sumrow">
        <span class="vw-sum-k">{{ tr("確率の前提", "Odds") }}</span>
        <span class="vw-ok">{{ tr("推定値 ✓", "Estimated ✓") }}</span>
        <span class="vw-dim">{{ tr("レベル +1", "Level +1") }} <b>{{ pct(g.vaalP.value.levelUp) }}</b> · {{ tr("品質 23%", "23% quality") }} <b>{{ pct(g.vaalP.value.qualityTop) }}</b> · {{ tr("破壊", "Destroy") }} <b>{{ destroyPct }}</b></span>
        <button type="button" class="vw-lnk vw-sum-btn" :aria-expanded="premOpen" data-ui="vaal-prem-toggle" @click="premOpen = !premOpen">{{ premOpen ? tr("▾ 閉じる", "▾ Close") : tr("▸ 直す", "▸ Edit") }}</button>
      </div>
      <div v-if="premOpen" class="vw-prem">
        <label>{{ tr("変化なし", "No change") }}</label><input v-model.number="g.params.value.vaalNone" type="number" min="0" @change="fitParam('vaalNone', 0)" step="0.05" class="num" />
        <label>{{ tr("レベル ±1 (半々)", "Level ±1") }}</label><input v-model.number="g.params.value.vaalLevel" type="number" min="0" @change="fitParam('vaalLevel', 0)" step="0.05" class="num" />
        <label>{{ tr("品質 −3〜+3 (均等)", "Quality −3 to +3") }}</label><input v-model.number="g.params.value.vaalQuality" type="number" min="0" @change="fitParam('vaalQuality', 0)" step="0.05" class="num" />
        <label>{{ tr("ソケット ±1", "Sockets ±1") }}</label><input v-model.number="g.params.value.vaalSockets" type="number" min="0" @change="fitParam('vaalSockets', 0)" step="0.05" class="num" />
        <label>{{ tr("品質の刻みの数", "Quality steps") }}<small>{{ tr("品質の変化 −3〜+3 を何通りに分けるか。23% になるのは一番上の +3 だけ", "How many outcomes the −3 to +3 quality change has; only the top (+3) reaches 23%") }}</small></label><input v-model.number="g.params.value.qualitySteps" type="number" min="2" @change="fitParam('qualitySteps', 2)" step="1" class="num" />
        <label>{{ tr("破壊される確率", "Destroy chance") }}</label><input v-model.number="g.params.value.crystalDestroy" type="number" min="0" max="1" @change="fitParam('crystalDestroy', 0, 1)" step="0.05" class="num" />
        <label>{{ tr("外れた生存品の価値", "Leftover value") }}<small>{{ tr("当たりを外して残ったジェム (レベル −1・品質 21〜22% など) を、元の値段の何割で売れるとみるか (0.5 = 半値)", "Share of the original price a missed-but-surviving gem still sells for (0.5 = half)") }}</small></label><input v-model.number="g.params.value.leftoverFraction" type="number" min="0" max="1" @change="fitParam('leftoverFraction', 0, 1)" step="0.05" class="num" />
        <p class="vw-dim col-span-2">{{ tr("確率は公開されていないので推定。重みは比 (足して 1 でなくてよい) · ジェムごとに覚える", "Odds are not public, so these are estimates. Weights are ratios · kept per gem") }} · {{ tr("外れ", "Miss") }} {{ pct(g.vaalP.value.junk) }}</p>
        <button type="button" class="vw-lnk col-span-2 justify-self-start" data-ui="vaal-prem-reset" @click="g.resetParams">{{ tr("既定に戻す", "Reset") }}</button>
      </div>
    </div>
    </template>
  </section>
</template>
