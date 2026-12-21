<!--
  VaalInputs.vue — ヴァールの天秤 (Web) の左の列 (U-49g、12-21 デザイン部長)
  1 つの物は 1 か所: 選び (ジェム・表示通貨・道・回数 / 予算) → ① ジェムの値段 (手で打つ + トレードへ) → ② 素材の単価 → 前提
  値の意味と計算はジェム部長の部品 (app.md A-30〜A-35)。ここは並べるだけ
-->
<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { tr } from "../../i18n/lang";
import GemName from "../../components/decor/GemName.vue";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import MoneyInput from "../../components/vaal-scales/MoneyInput.vue";
import { SALE_ROWS, type SaleKey } from "../../views/gem-corrupt/gem-list";
import { setManualBasePrice } from "../../views/gem-corrupt/use-gem-sale-manual";
import { ATTEMPT_OPTIONS, fmtStamp, pct, unit } from "../../views/gem-corrupt/ui";
import type { RowKey } from "../../views/gem-corrupt/ledger";
import type { RouteId } from "../../views/gem-corrupt/model";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;

// ---- ジェムの探し (↑↓ で選び Enter で決め Esc で閉じる、アプリと同じ) ----
const listOpen = ref(false);
const hi = ref(0);
const listEl = ref<HTMLUListElement | null>(null);
function onInput(): void {
  listOpen.value = true;
  hi.value = 0;
  if (g.selected.value && g.query.value !== g.selected.value.ja && g.query.value !== g.selected.value.en) g.selected.value = null;
}
function onKey(e: KeyboardEvent): void {
  const n = g.matches.value.length;
  const shown = listOpen.value && !g.selected.value && n > 0;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!shown) { listOpen.value = true; return; }
    hi.value = (hi.value + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    void nextTick(() => (listEl.value?.children[hi.value] as HTMLElement | undefined)?.scrollIntoView({ block: "nearest" }));
  } else if (e.key === "Enter" && shown) {
    e.preventDefault();
    const m = g.matches.value[Math.min(hi.value, n - 1)];
    if (m) g.select(m);
  } else if (e.key === "Escape") listOpen.value = false;
}

// ---- 道 (帳簿の道と同じ。空 = 最も得に合わせる) ----
const routeValue = computed(() => L.ledger.value.route ?? "");
function onRoute(e: Event): void {
  props.v.chooseRoute((e.target as HTMLSelectElement).value as RouteId | "");
}

// ---- ② 素材の単価 (相場。手で上書き = 帳簿の単価、時刻で固定) ----
const MAT_KEYS: { key: RowKey; ja: string; en: string }[] = [
  { key: "baseGem", ja: "", en: "" },
  { key: "gcp", ja: "宝石細工師のプリズム", en: "Gemcutter's Prism" },
  { key: "perfectJeweller", ja: "宝飾職人のオーブ (完全)", en: "Perfect Jeweller's Orb" },
  { key: "vaal", ja: "ヴァールオーブ", en: "Vaal Orb" },
  { key: "crystal", ja: "コラプトの結晶", en: "Crystallised Corruption" },
  { key: "uncut20", ja: "", en: "" },
];
const mats = computed(() =>
  MAT_KEYS.map((m) => {
    const market = (g.materials.value as unknown as Record<string, number | null>)[m.key] ?? null;
    const pinned = L.ledger.value.prices[m.key] ?? null;
    const label = m.key === "baseGem" ? g.baseGemLabel.value : m.key === "uncut20" ? g.uncutLabel.value : tr(m.ja, m.en);
    return { key: m.key, label, market, pinned, hand: L.ledger.value.unit[m.key] ?? null };
  }),
);
const buyBase = computed(() => g.baseSource.value === "buy");
function setMat(key: RowKey, val: number | null): void {
  // 現物を買う時の本体の値段は、現物の置き場へ (アプリの取引所の値と同じ所、案 F)
  if (key === "baseGem" && buyBase.value && g.selected.value) setManualBasePrice(g.selected.value.en, val);
  else L.setUnit(key, val);
}
function clearUnits(): void {
  for (const m of MAT_KEYS) L.setUnit(m.key, null);
}
const sale = (k: SaleKey) => computed({ get: () => g.sale.value[k], set: (x: number | null) => (g.sale.value = { ...g.sale.value, [k]: x }) });
const saleModel = { level21: sale("level21"), quality23: sale("quality23"), finished: sale("finished") };
const premOpen = ref(false);
</script>

<template>
  <aside class="vw-col" data-vaal-inputs>
    <!-- 選び (1 か所だけ) -->
    <div class="relative">
      <input v-model="g.query.value" type="text" spellcheck="false" class="vw-in" :placeholder="tr('ジェムを探す (日本語 / 英語)', 'Search gems')" @input="onInput" @focus="listOpen = true" @blur="listOpen = false" @keydown="onKey" />
      <ul v-if="listOpen && !g.selected.value && g.matches.value.length > 0" ref="listEl" class="vw-list">
        <li v-for="(m, i) in g.matches.value" :key="m.en" :class="{ on: i === hi }" @mouseenter="hi = i" @mousedown.prevent="g.select(m)">
          <span>{{ m.ja }}</span><span class="vw-dim">{{ m.en }}</span>
        </li>
      </ul>
    </div>
    <div v-if="g.selected.value" class="vw-gem">
      <div class="font-display vw-gem-name"><GemName :en="g.selected.value.en" :label="tr(g.selected.value.ja, g.selected.value.en)" /></div>
      <div class="vw-dim">{{ g.selected.value.en }} · {{ g.selected.value.spirit ? tr("スピリットジェム", "Spirit gem") : tr("スキルジェム", "Skill gem") }}<template v-if="g.selected.value.minLevel > 0"> · {{ tr("必要レベル", "Req. level") }} {{ g.selected.value.minLevel }}</template></div>
    </div>
    <p v-else class="vw-dim vw-gem">{{ tr("ジェムを選ぶと、道の比べと収支が出ます。", "Pick a gem to compare routes.") }}</p>

    <div class="vw-ctl">
      <div class="vw-full"><CurrencyPicker /></div>
      <span class="vw-k">{{ tr("道", "Route") }}</span>
      <select class="num vw-sel" :value="routeValue" @change="onRoute">
        <option value="">{{ tr("最も得に合わせる", "Follow the best") }}{{ g.best.value ? ` (${g.best.value.label})` : "" }}</option>
        <option v-for="r in g.routes.value" :key="r.id" :value="r.id">{{ r.label }}</option>
      </select>
      <div class="vw-seg">
        <button type="button" :class="{ on: v.compareMode.value === 'attempts' }" @click="v.compareMode.value = 'attempts'">{{ tr("回数で比べる", "By attempts") }}</button>
        <button type="button" :class="{ on: v.compareMode.value === 'budget' }" @click="v.compareMode.value = 'budget'">{{ tr("予算で比べる", "By budget") }}</button>
      </div>
      <select v-if="v.compareMode.value === 'attempts'" v-model.number="v.attempts.value" class="num vw-sel-s">
        <option v-for="n in ATTEMPT_OPTIONS" :key="n" :value="n">{{ n }} {{ tr("回", "times") }}</option>
      </select>
      <select v-else v-model.number="v.budgetDisplay.value" class="num vw-sel-s">
        <option v-for="b in v.budgetOptions.value" :key="b" :value="b">{{ b }} {{ unit }}</option>
      </select>
    </div>

    <!-- ① ジェムの値段 = 売値であり、買う道の買値 (A-34 の Web) -->
    <h3 class="vw-lab"><span class="vw-n">1</span>{{ tr("ジェムの値段", "Gem prices") }}<i>{{ tr("手で入れる · 売値と買う道の買値に使う", "Type them · used as sell and buy price") }}</i></h3>
    <div v-for="row in SALE_ROWS" :key="row.key" class="vw-sale">
      <div class="vw-sale-top">
        <div class="min-w-0 flex-1">{{ row.label }}<small>{{ row.condition }}</small></div>
        <MoneyInput v-model="saleModel[row.key].value" width="w-24" />
      </div>
      <a v-if="g.tradeUrl(row.key)" class="vw-trade" :href="g.tradeUrl(row.key) ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
    </div>

    <!-- ② 素材の単価 (相場。手で直した欄だけ琥珀の枠と ×) -->
    <h3 class="vw-lab"><span class="vw-n">2</span>{{ tr("素材の単価", "Material prices") }}<i>{{ g.marketLabel.value }}</i></h3>
    <div v-for="m in mats" :key="m.key" class="vw-mat">
      <span class="min-w-0">{{ m.label }}</span>
      <span class="whitespace-nowrap">
        <MoneyInput :model-value="m.hand" :placeholder-exalted="m.pinned ?? m.market" round="up" width="w-20" :class="{ 'vw-hand': m.hand != null }" @update:model-value="setMat(m.key, $event)" />
        <button type="button" class="vw-x" :class="{ off: m.hand == null }" :disabled="m.hand == null" @click="setMat(m.key, null)">×</button>
      </span>
      <small v-if="m.key === 'baseGem'">
        {{ buyBase ? tr("原石から作れないので、トレードで現物 (コラプト無し) の値段を使う", "Not craftable from uncut: uses a bought plain gem") : tr("原石 (レベル 15〜20) の一番安い物", "Cheapest uncut gem (level 15-20)") }}
        · <button type="button" class="vw-lnk" @click="g.setBaseSource(buyBase ? 'uncut' : 'buy')">{{ buyBase ? tr("原石から作る に切替", "Use uncut gem") : tr("現物を買う に切替", "Buy the gem") }}</button>
        <a v-if="buyBase && g.baseTradeUrl()" class="vw-trade" :href="g.baseTradeUrl() ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
      </small>
    </div>
    <div class="vw-tiny">
      <span v-if="L.ledger.value.pricesAt">{{ tr("単価は", "Prices fixed at") }} {{ fmtStamp(L.ledger.value.pricesAt) }} {{ tr("時点で固定", "") }}</span>
      <button type="button" class="vw-lnk" @click="L.refreshLedgerPrices">{{ tr("今の相場に更新", "Update to market") }}</button>
      <button type="button" class="vw-lnk" @click="clearUnits">{{ tr("単価を相場に戻す", "Reset to market") }}</button>
    </div>

    <!-- 前提 (A-32、保存しない) -->
    <div class="vw-fold">
      <button type="button" class="vw-lnk vw-fold-btn" @click="premOpen = !premOpen">{{ premOpen ? "▾" : "▸" }} {{ tr("前提 (確率は公開されていないので推定。ここで変えられる、保存しない)", "Assumptions (odds are not public; edit here, not saved)") }}</button>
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
  </aside>
</template>
