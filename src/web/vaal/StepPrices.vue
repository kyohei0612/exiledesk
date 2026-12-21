<!--
  StepPrices.vue — ヴァールの天秤 (Web) の段 ② 値段 (U-49g、U1T 12-21 デザイン部長)
  開いた時 = 左にジェムの値段 3 つ (手で打つ + トレードへ)、右に素材の単価 (相場。手で直した欄だけ琥珀の枠と ×)、下に前提。
  畳んだ時 (値段がそろったジェムを開いた 2 回目以降) = 1 行の要約と「値段を打ったのは いつ」「直す」。値の意味と計算はジェム部長の部品 (ジェムの値段 A-34・前提 A-32)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import MoneyInput from "../../components/vaal-scales/MoneyInput.vue";
import { SALE_ROWS, type SaleKey } from "../../views/gem-corrupt/gem-list";
import { materialName, type NamedMaterial } from "../../views/gem-corrupt/material-names";
import { setManualBasePrice } from "../../views/gem-corrupt/use-gem-sale-manual";
import { saleAge } from "../../views/gem-corrupt/vaal-memory";
import { fmtStamp, money, pct } from "../../views/gem-corrupt/ui";
import type { RowKey } from "../../views/gem-corrupt/ledger";
import { fmtWhen, pricesOpen } from "./vaal-tab";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;

// ---- 素材の単価 (相場。手で上書き = 帳簿の単価、時刻で固定)。名前はジンのデータから (G-05) ----
const MAT_KEYS: { key: RowKey; named?: NamedMaterial; ja?: string }[] = [
  { key: "baseGem" },
  { key: "gcp", named: "gcp", ja: "宝石細工師のプリズム" },
  { key: "perfectJeweller", named: "perfectJeweller", ja: "宝飾職人のオーブ (完全)" },
  { key: "vaal", named: "vaal", ja: "ヴァールオーブ" },
  { key: "crystal", named: "crystal", ja: "コラプトの結晶" },
  { key: "uncut20" },
];
const mats = computed(() =>
  MAT_KEYS.map((m) => {
    const market = (g.materials.value as unknown as Record<string, number | null>)[m.key] ?? null;
    const pinned = L.ledger.value.prices[m.key] ?? null;
    const label = m.key === "baseGem" ? g.baseGemLabel.value : m.key === "uncut20" ? g.uncutLabel.value : materialName(m.named!, m.ja!);
    return { key: m.key, label, market, pinned, hand: L.ledger.value.unit[m.key] ?? null };
  }),
);
const handCount = computed(() => mats.value.filter((m) => m.hand != null).length);
const buyBase = computed(() => g.baseSource.value === "buy");
function setMat(key: RowKey, val: number | null): void {
  // 現物を買う時の本体の値段は、現物の置き場へ (アプリの取引所の値と同じ所)
  if (key === "baseGem" && buyBase.value && g.selected.value) setManualBasePrice(g.selected.value.en, val);
  else L.setUnit(key, val);
}
function clearUnits(): void {
  for (const m of MAT_KEYS) L.setUnit(m.key, null);
}
const sale = (k: SaleKey) => computed({ get: () => g.sale.value[k], set: (x: number | null) => (g.sale.value = { ...g.sale.value, [k]: x }) });
const saleModel = { level21: sale("level21"), quality23: sale("quality23"), finished: sale("finished") };
const premOpen = ref(false);
/** 値段を打った時刻 (古ければ琥珀)。ジェム部長の saleAge 1 つから */
const age = computed(() => (g.selected.value ? saleAge(g.selected.value.en) : { at: null, stale: false }));
</script>

<template>
  <section id="vw-step-prices" class="vw-card vw-step" data-vaal-step="prices" :class="{ 'vw-off': !g.selected.value }">
    <h3 v-if="!g.selected.value" class="vw-lab vw-lab0"><span class="vw-n">2</span>{{ tr("値段を入れる", "Enter prices") }}<i>{{ tr("ジェムを選ぶと開く", "Opens after you pick a gem") }}</i></h3>

    <!-- 畳んだ 1 行 -->
    <div v-else-if="!pricesOpen" class="vw-fold1">
      <span class="vw-n vw-n-f">2</span>
      <div class="vw-fsum">
        <span>{{ tr("ジェムの値段", "Gem prices") }} <template v-for="(row, i) in SALE_ROWS" :key="row.key">{{ i ? " · " : "" }}{{ row.label }} <b>{{ money(g.sale.value[row.key]) }}</b></template></span>
        <span>{{ g.marketLabel.value }}<template v-if="handCount"> · {{ tr("直した", "edited") }} {{ handCount }}</template></span>
        <span :class="{ 'vw-old': age.stale }">{{ tr("値段を打ったのは", "Prices typed") }} {{ age.at ? fmtWhen(age.at) : tr("いつか分からない", "unknown") }}</span>
      </div>
      <button type="button" class="g-btn sm vw-r" @click="pricesOpen = true">{{ tr("直す ▾", "Edit ▾") }}</button>
    </div>

    <!-- 開いた形 -->
    <template v-else>
      <div class="vw-head">
        <h3 class="vw-lab vw-lab0"><span class="vw-n vw-n-f">2</span>{{ tr("値段", "Prices") }}<i>{{ tr("ジェムの値段は手で入れる (売値と買う道の買値) · 素材は相場", "Type gem prices (sell and buy) · materials from the market") }}</i></h3>
        <button v-if="g.sale.value.level21 != null && g.sale.value.quality23 != null && g.sale.value.finished != null" type="button" class="vw-lnk ml-auto" @click="pricesOpen = false">{{ tr("畳む ▴", "Collapse ▴") }}</button>
      </div>
      <div class="vw-prices">
        <div>
          <h4 class="vw-sub">{{ tr("ジェムの値段", "Gem prices") }}</h4>
          <div class="vw-three">
            <div v-for="row in SALE_ROWS" :key="row.key" class="vw-sale">
              <div>{{ row.label }}<small>{{ row.condition }}</small></div>
              <div class="vw-sale-in"><MoneyInput v-model="saleModel[row.key].value" width="w-24" /></div>
              <a v-if="g.tradeUrl(row.key)" class="vw-trade" :href="g.tradeUrl(row.key) ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
            </div>
          </div>
          <p :class="age.stale ? 'vw-old' : 'vw-dim'" class="vw-age">{{ tr("値段を打ったのは", "Prices typed") }} {{ age.at ? fmtWhen(age.at) : "—" }}</p>
        </div>
        <div>
          <h4 class="vw-sub">{{ tr("素材の単価", "Material prices") }}</h4>
          <div class="vw-mats">
            <div v-for="m in mats" :key="m.key" class="vw-mat">
              <span class="min-w-0">{{ m.label }}</span>
              <span class="whitespace-nowrap">
                <MoneyInput :model-value="m.hand" :placeholder-exalted="m.pinned ?? m.market" round="up" width="w-20" :class="{ 'vw-hand': m.hand != null }" @update:model-value="setMat(m.key, $event)" />
                <button type="button" class="vw-x" :class="{ off: m.hand == null }" :disabled="m.hand == null" @click="setMat(m.key, null)">×</button>
              </span>
            </div>
          </div>
          <div class="vw-tiny">
            <span>{{ g.marketLabel.value }}<template v-if="L.ledger.value.pricesAt"> · {{ tr("単価は", "Prices fixed at") }} {{ fmtStamp(L.ledger.value.pricesAt) }} {{ tr("時点で固定", "") }}</template></span>
            <button type="button" class="vw-lnk" @click="L.refreshLedgerPrices">{{ tr("今の相場に更新", "Update to market") }}</button>
            <button type="button" class="vw-lnk" @click="clearUnits">{{ tr("単価を相場に戻す", "Reset to market") }}</button>
          </div>
          <div class="vw-tiny">
            <span>{{ buyBase ? tr("原石から作れないので、トレードで現物 (コラプト無し) の値段を使う", "Not craftable from uncut: uses a bought plain gem") : tr("低レベルのジェム本体は原石 (レベル 15〜20) の一番安い物", "Base gem: cheapest uncut gem (level 15-20)") }}</span>
            <button type="button" class="vw-lnk" @click="g.setBaseSource(buyBase ? 'uncut' : 'buy')">{{ buyBase ? tr("原石から作る に切替", "Use uncut gem") : tr("現物を買う に切替", "Buy the gem") }}</button>
            <a v-if="buyBase && g.baseTradeUrl()" class="vw-trade" :href="g.baseTradeUrl() ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
          </div>
        </div>
      </div>

      <!-- 前提 (確率は推定、ジェムごとに覚える) -->
      <div class="vw-fold">
        <button type="button" class="vw-lnk vw-fold-btn" @click="premOpen = !premOpen">{{ premOpen ? "▾" : "▸" }} {{ tr("前提 (確率は公開されていないので推定。ここで変えられる、ジェムごとに覚える)", "Assumptions (odds are not public; edit here, kept per gem)") }}</button>
        <div v-if="premOpen" class="vw-prem">
          <label>{{ tr("変化なし", "No change") }}</label><input v-model.number="g.params.value.vaalNone" type="number" min="0" step="0.05" class="num" />
          <label>{{ tr("レベル ±1 (半々)", "Level ±1") }}</label><input v-model.number="g.params.value.vaalLevel" type="number" min="0" step="0.05" class="num" />
          <label>{{ tr("品質 −3〜+3 (均等)", "Quality −3 to +3") }}</label><input v-model.number="g.params.value.vaalQuality" type="number" min="0" step="0.05" class="num" />
          <label>{{ tr("ソケット ±1", "Sockets ±1") }}</label><input v-model.number="g.params.value.vaalSockets" type="number" min="0" step="0.05" class="num" />
          <label>{{ tr("品質の刻みの数", "Quality steps") }}</label><input v-model.number="g.params.value.qualitySteps" type="number" min="2" step="1" class="num" />
          <label>{{ tr("破壊される確率", "Destroy chance") }}</label><input v-model.number="g.params.value.crystalDestroy" type="number" min="0" max="1" step="0.05" class="num" />
          <label>{{ tr("外れた生存品の価値", "Leftover value") }}</label><input v-model.number="g.params.value.leftoverFraction" type="number" min="0" max="1" step="0.05" class="num" />
          <p class="vw-dim col-span-2">{{ tr("レベル +1", "Level +1") }} {{ pct(g.vaalP.value.levelUp) }} / {{ tr("品質 23%", "23% quality") }} {{ pct(g.vaalP.value.qualityTop) }} / {{ tr("外れ", "Miss") }} {{ pct(g.vaalP.value.junk) }}</p>
          <button type="button" class="vw-lnk col-span-2 justify-self-start" @click="g.resetParams">{{ tr("既定に戻す", "Reset") }}</button>
        </div>
      </div>
    </template>
  </section>
</template>
