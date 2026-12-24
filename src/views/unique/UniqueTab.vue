<!--
  UniqueTab.vue — カレンシー相場のタブ「ユニーク」の中身 (app.md A-19b、2026-12-24 アプリ部長)。
  オーナー 12-24「ならユニークアプリに合った奴復活させるか1.0仕様で　それよかったらウェブに導入する」→ 案を見て「たてて」。
  12-21 に消した UniqueTrend.vue (09-26〜) を 1.0 の形で: 今のリーグだけ・値段・7 日の線・行を押すと推移 (A-17b の PriceDetail)・★ (A-17c と同じ形)・
  名前にカーソルでカード (1.0 の辞書で訳す)。取引所の最安の見回りは戻さない (検索を開くリンクだけ、Y-42b)。ルーンマスターの行はサーバーが入れない。
  読むのはサーバーの /uniques.json (unique-table.ts)。推移の欄はサーバーに推移を貯めないので応答の 7 日の線で描く (48 時間の札は押せない)。Web にも同じ部品・同じ /uniques.json で出す (12-24 オーナー「ウェブも同じ所見るようにカレンシーと同じ作りに」、スイッチ uniqueWeb、CurrencyRanking.vue の uniqueTabOn)。スマホはカレンシーと同じ縦並び・推移は全面。
  左の分類は CategorySidebar (カレンシーと同じ部品、名前の引きだけ渡す)。言葉は tr で日英 (U-60、英語の時は名前・ベース・カードの MOD も英語)
-->
<script setup lang="ts">
import { computed, onActivated, onMounted, ref, watch } from "vue";
import RefreshButton from "../../components/RefreshButton.vue";
import CategorySidebar from "../../components/currency/CategorySidebar.vue";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import Disclosure from "../../components/ui/Disclosure.vue";
import PriceDetail from "../currency/PriceDetail.vue";
import UniqueRankTable from "./UniqueRankTable.vue";
import { hoverStack } from "../../state/hover-stack";
import { rankingCurrency } from "../../state/display-currency";
import { toCss } from "../../utils/zoom";
import { tr } from "../../i18n/lang";
import { formatTime } from "../currency/format";
import { FAV_CATEGORY } from "../currency/currency-fav";
import type { CategoryDisplay } from "../currency/currency-ranking-cache";
import type { RankedItem } from "../../api/poe2scout";
import { openExternal } from "../../services/trade2/open-external";
import { trade2QueryUrl } from "../../services/trade2/league";
import { UNIQUE_FAV_MAX, uniqueFavs } from "./unique-fav";
import { hydrateUnique, kindId, kindLabel, loadUnique, shownOf, UNIQUE_KINDS, uniqueError, uniqueFromCache, uniqueLoading, uniqueTable, type UniqueShown } from "./unique-table";

const props = defineProps<{ league: string; divineIcon: string; chaosIcon: string; exaltedIcon: string }>();

const categoryFilter = ref<string>("all");
const searchQuery = ref("");
type Sort = "price" | "rise" | "fall";
const sortKey = ref<Sort>("price");
const SORTS: { id: Sort; label: () => string }[] = [
  { id: "price", label: () => tr("値段", "Price") },
  { id: "rise", label: () => tr("高騰率", "Rising") },
  { id: "fall", label: () => tr("下落率", "Falling") },
];

const rows = computed<UniqueShown[]>(() => (uniqueTable.value ? shownOf(uniqueTable.value) : []));
const favSet = computed(() => new Set(uniqueFavs.value));
const favCount = computed(() => rows.value.filter((r) => favSet.value.has(r.id)).length);
const categories = computed<CategoryDisplay[]>(() =>
  UNIQUE_KINDS.map((k) => {
    const of = rows.value.filter((r) => r.type === k.type);
    return { id: kindId(k.type), count: of.length, icon: of[0]?.icon ?? "", content: true };
  }),
);
const isFavView = computed(() => categoryFilter.value === FAV_CATEGORY);
/** 高騰率・下落率で後ろに回す (1 神未満・出品 3 件未満は揺れが大きい。12-21 前の UniqueTrend と同じ) */
const weak = (r: UniqueShown) => r.divinePrice < 1 || r.listings < 3;
const filtered = computed<UniqueShown[]>(() => {
  let list = rows.value;
  const cat = categoryFilter.value;
  if (cat === FAV_CATEGORY) list = list.filter((r) => favSet.value.has(r.id));
  else if (cat !== "all") list = list.filter((r) => kindId(r.type) === cat);
  const q = searchQuery.value.trim().toLowerCase();
  if (q) list = list.filter((r) => [r.nameShown, r.name, r.baseShown, r.base].some((s) => s.toLowerCase().includes(q)));
  const out = list.slice();
  if (sortKey.value === "price") return out.sort((a, b) => b.divinePrice - a.divinePrice);
  const dir = sortKey.value === "rise" ? -1 : 1;
  return out.sort((a, b) => (weak(a) !== weak(b) ? (weak(a) ? 1 : -1) : dir * (a.change - b.change) || b.divinePrice - a.divinePrice));
});
/** 一度に描くのは 100 行ずつ (数百行を一度に描かない) */
const STEP = 100;
const limit = ref(STEP);
watch([categoryFilter, searchQuery, sortKey], () => (limit.value = STEP));
const shown = computed(() => filtered.value.slice(0, limit.value));

// ── 推移の欄 (A-17b の部品をそのまま。サーバーに推移は無いので読まず、7 日の線で描く) ──
const selected = ref<UniqueShown | null>(null);
function onSelect(r: UniqueShown) {
  selected.value = selected.value?.id === r.id ? null : r;
}
const detail = computed(() => {
  const r = selected.value;
  if (!r) return null;
  const ch = rankingCurrency.choice.value;
  const u = ch !== "cheapest"
    ? { unit: ch, price: ch === "divine" ? r.divinePrice : ch === "chaos" ? r.chaosPrice : r.exaltedPrice }
    : r.divinePrice >= 1 ? { unit: "divine" as const, price: r.divinePrice } : r.chaosPrice >= 1 ? { unit: "chaos" as const, price: r.chaosPrice } : { unit: "exalted" as const, price: r.exaltedPrice };
  // PriceDetail は品の形 (RankedItem) を読む。ユニークの行を同じ形に詰める (取引の推奨は無い)
  const item: RankedItem = { apiId: r.id, itemId: 0, text: r.name, icon: r.icon, categoryApiId: r.type, groupId: kindId(r.type), subJa: null, exaltedPrice: r.exaltedPrice, divinePrice: r.divinePrice, chaosPrice: r.chaosPrice, bestPay: null };
  return { item, ...u, name: r.nameShown, spark: r.spark, change: r.spark.length >= 2 ? r.change : null };
});

// ── 名前のカード (hover-stack の kind "unique"、UniqueHoverCard.vue) ──
function showTip(r: UniqueShown, ev: MouseEvent) {
  hoverStack.openRoot({ kind: "unique", row: r }, toCss(ev.clientX), toCss(ev.clientY));
}

// ── 取引所: 検索を開くだけ (Y-42b)。名前 + ベースの即時購入、コラプトの行だけコラプトを指定 (前の UniqueTrend と同じ、09-26 オーナー「コラプト指定なし」) ──
function openTrade(r: UniqueShown) {
  const league = uniqueTable.value?.league || props.league;
  if (!league) return;
  const q: Record<string, unknown> = { query: { status: { option: "securable" }, name: r.name, type: r.base, ...(r.corrupted ? { filters: { misc_filters: { filters: { corrupted: { option: "true" } } } } } : {}) }, sort: { price: "asc" } };
  void openExternal(trade2QueryUrl(league, q));
}

const favFullNote = ref(false);
let favTimer: ReturnType<typeof setTimeout> | undefined;
function onFavFull() {
  favFullNote.value = true;
  clearTimeout(favTimer);
  favTimer = setTimeout(() => (favFullNote.value = false), 4000);
}

const skipNote = ref<string | null>(null);
async function load(force: boolean) {
  const left = await loadUnique(force);
  skipNote.value = left != null ? tr(`見送り (あと ${left} 分)`, `Skipped (${left} min left)`) : null;
}
/** リーグが替わったら前の表は使わない (A-12 と同じ) */
watch(() => props.league, (lg) => {
  if (lg && uniqueTable.value && uniqueTable.value.league !== lg) { uniqueTable.value = null; void load(true); }
});
onMounted(() => {
  hydrateUnique(props.league || null);
  void load(false);
});
onActivated(() => void load(false));
</script>

<template>
  <div class="flex-1 min-h-0 flex p-4 max-md:p-2">
    <!-- スマホは縦に積む (分類は上の選び、カレンシーと同じ A-19) -->
    <div class="g-panel flex min-h-0 flex-1 overflow-hidden max-md:flex-col">
      <CategorySidebar
        class="!bg-none"
        v-model:category-filter="categoryFilter"
        v-model:search-query="searchQuery"
        :categories="categories"
        :total-count="rows.length"
        :fav-count="favCount"
        :label-of="kindLabel"
      />
      <div class="flex-1 overflow-auto px-5 py-2 max-md:px-2">
        <div class="flex items-start justify-between mb-3 gap-4 flex-wrap">
          <div class="min-w-0">
            <p class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("poe.ninja のユニークの相場 (出品の値、1 時間ごと)。行を押すと推移、☆ でお気に入り。", "Unique prices from poe.ninja (listings, hourly). Click a row for the history, ☆ to favorite.") }}</p>
            <p class="note mt-0.5">
              {{ tr("相場: poe.ninja", "Prices: poe.ninja") }}<template v-if="uniqueTable"> · {{ formatTime(new Date(uniqueTable.at)) }} {{ tr("取得", "fetched") }}</template>
              <span v-if="uniqueFromCache"> {{ tr("(前回のデータ)", "(previous data)") }}</span>
              <span v-if="rows.length"> / {{ rows.length }} {{ tr("件", "items") }}</span>
              <span v-if="skipNote"> / {{ skipNote }}</span>
            </p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <CurrencyPicker ranking />
            <div class="inline-flex rounded-lg border border-[var(--exile-color-border-subtle)] overflow-hidden bg-[var(--exile-color-bg-surface)]" role="group" :aria-label="tr('並び', 'Sort')">
              <button v-for="s in SORTS" :key="s.id" type="button" class="h-7 px-3 text-[12px] transition" :class="sortKey === s.id ? 'bg-[var(--exile-color-bg-elevated)] text-[var(--exile-color-accent-focus)] font-semibold' : 'text-[var(--exile-color-text-secondary)] hover:text-[var(--exile-color-text-primary)]'" :data-ui="`unique-sort=${s.id}`" @click="sortKey = s.id">{{ s.label() }}</button>
            </div>
            <span class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("リーグ", "League") }} <span class="font-mono text-[var(--exile-color-text-primary)]">{{ uniqueTable?.league || league || "—" }}</span></span>
            <RefreshButton :label="uniqueLoading ? tr('更新中…', 'Refreshing…') : tr('更新', 'Refresh')" :disabled="uniqueLoading" :title="tr('ユニークの相場を読み直します', 'Load the unique prices again')" @click="load(true)" />
          </div>
        </div>

        <div v-if="uniqueError" class="p-4 mb-4 rounded bg-[color-mix(in_srgb,var(--exile-color-signal-error)_10%,transparent)] border-l-2 border-[var(--exile-color-signal-error)] text-[var(--exile-color-signal-error)] text-sm">
          <p class="font-semibold">{{ uniqueError }}</p>
        </div>
        <div v-if="uniqueTable?.failed.length" class="p-3 mb-4 rounded bg-[color-mix(in_srgb,var(--exile-color-signal-warning,#c9a227)_12%,transparent)] border-l-2 border-[var(--exile-color-signal-warning,#c9a227)] text-sm">
          ⚠️ {{ tr("取れなかった分類 (前の値のまま)", "Categories not fetched (previous values)") }}: {{ [...new Set(uniqueTable.failed.map((f) => kindLabel(kindId(f.split(" ")[0]!))))].join("・") }}
        </div>
        <p v-if="favFullNote" class="mb-2 text-[12px] text-[var(--exile-color-signal-warning,#c9a227)]" role="status">{{ tr(`お気に入りは ${UNIQUE_FAV_MAX} 品まで (どれかの ★ を外すと足せます)`, `Up to ${UNIQUE_FAV_MAX} favorites (unstar one to add another)`) }}</p>

        <div v-if="uniqueLoading && !rows.length" class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm">{{ tr("読み込み中…", "Loading…") }}</div>
        <div v-else-if="rows.length && isFavView && favCount === 0" class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm rounded-xl border border-white/10 bg-white/[0.03]" data-ui="unique-favs-empty">
          <p class="mb-2">{{ tr("☆ を押すとここに集まります", "Star items with ☆ to collect them here") }}</p>
          <p class="text-xs text-[var(--exile-color-text-tertiary)]">{{ tr("ほかのカテゴリの表で、名前の左の ☆ を押してください", "Press ☆ left of a name in any other category") }}</p>
        </div>
        <div v-else-if="rows.length && !filtered.length" class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm rounded-xl border border-white/10 bg-white/[0.03]">
          <p class="mb-2">{{ tr("該当するアイテムがありません", "No matching items") }}</p>
          <button v-if="searchQuery" class="text-xs underline hover:text-[var(--exile-color-accent-focus)]" @click="searchQuery = ''">{{ tr("検索クリア", "Clear search") }}</button>
          <button v-if="categoryFilter !== 'all'" class="ml-2 text-xs underline hover:text-[var(--exile-color-accent-focus)]" @click="categoryFilter = 'all'">{{ tr("「すべて」に戻す", "Show all") }}</button>
        </div>
        <template v-else-if="rows.length">
          <UniqueRankTable :rows="shown" :divine-icon="divineIcon" :chaos-icon="chaosIcon" :exalted-icon="exaltedIcon" :open-id="selected?.id ?? null" :compact="!!detail" @hover="showTip" @leave="hoverStack.leave()" @select="onSelect" @trade="openTrade" @fav-full="onFavFull" />
          <div v-if="filtered.length > shown.length" class="mt-2 flex items-center justify-center gap-3 text-xs">
            <span class="text-[var(--exile-color-text-secondary)]">{{ tr(`${shown.length} 件を表示中 (全 ${filtered.length} 件)`, `Showing ${shown.length} of ${filtered.length}`) }}</span>
            <Disclosure :rest="filtered.length - shown.length" @update:open="limit += STEP" />
          </div>
        </template>

        <p class="mt-4 text-[10px] text-[var(--exile-color-text-secondary)] text-right">
          Powered by <a href="https://poe.ninja/poe2/economy" target="_blank" class="hover:text-[var(--exile-color-accent-focus)] underline">poe.ninja</a>
          / {{ tr("値段は表示通貨 (カレンシーと同じ選び) / 出品の値 (poe.ninja) / 7 日は最初と最後の比 / 高騰率・下落率は 1 神未満と出品 3 件未満を後ろに / ルーンマスターの品は出さない / 「トレードへ」は検索を開くだけ", "Prices in the display currency (same as Currency) / listing prices (poe.ninja) / 7 days = first vs last / rising and falling put items under 1 div or with fewer than 3 listings last / Runemastered items are hidden / Trade only opens the search") }}
        </p>
      </div>
      <!-- 推移の欄: 表の右 (スマホは全面で重ねる、A-17b) -->
      <aside v-if="detail" class="w-[380px] shrink-0 overflow-auto border-l border-[rgba(150,120,70,0.35)] p-4 max-md:fixed max-md:inset-0 max-md:z-50 max-md:w-auto max-md:bg-[var(--exile-color-bg-canvas)]">
        <PriceDetail :item="detail.item" :unit="detail.unit" :price="detail.price" :change="detail.change" :spark="detail.spark" :name="detail.name" no-history @close="selected = null" />
        <!-- 欄を開いている間は表の列を詰めるので、出品の数と取引所の口はここに (Y-42b、検索を開くだけ) -->
        <div v-if="selected" class="mt-3 flex items-center justify-between gap-2 text-[12px] text-[var(--exile-color-text-secondary)]">
          <span>{{ tr("出品", "Listed") }} <span class="tabular-nums text-[var(--exile-color-text-primary)]">{{ selected.listings }}</span><span v-if="selected.corrupted" class="ml-2 text-red-400">{{ tr("コラプト", "Corrupted") }}</span></span>
          <button type="button" class="g-btn sm" data-ui="unique-trade-detail" @click="openTrade(selected)">{{ tr("トレードへ ↗", "Trade ↗") }}</button>
        </div>
      </aside>
    </div>
  </div>
</template>
