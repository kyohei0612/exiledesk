<!--
  CurrencyRanking.vue — カレンシー相場 (前の名前はカレンシーランキング、2026-12-21 オーナー「カレンシー相場って名前のタブにしようか」。poe.ninja の economy)
  ---------------------------------------------------------------------------
  2026-09-07 リファクタ: 735 行あった画面を分割した。この画面は配線とレイアウトだけ持つ。
    views/currency/useCurrencyRanking.ts   取得・状態・絞り込み
    views/currency/format.ts               数値 / 時刻 / スパークライン / カテゴリ順 / 効果辞書
    components/currency/CategorySidebar    左サイドバー (検索 + カテゴリ)
    components/currency/RateHeader         基準レート帯 (3 行)
    components/currency/RankingTable       本体テーブル
    components/currency/CurrencyHoverCard  ゲーム風ホバーカード (枠は GameItemCard)
    components/currency/Sparkline          7 日折れ線 + %
  2026-12-21 (G-07): 隣のタブ「ユニーク」(poe.ninja の相場・お気に入りの最安値の見回り) は消した (poe.ninja はもう使えない)
  2026-12-24 タブ「ユニーク」を 1.0 の形で戻した (A-19b、views/unique/UniqueTab.vue。読むのはサーバーの /uniques.json、見回りは戻さない)。アプリは上の帯、Web は表の上の切り替え (12-24 オーナー「ウェブも同じ所見るようにカレンシーと同じ作りにしようか」、uniqueTabOn・uniqueOn)
  決まり: A-10 (相場は poe.ninja の economy)・A-11 (開いた時と 1 時間)・A-16 (取れなかった時の帯)
  2026-12-21 Web のランキング (A-19): Web のタブ「相場」はこの画面を embedded で置く (上の帯を出さず、相場ストアに流さず、言葉は日英、スマホは縦に積む)
  2026-12-23 ★ お気に入り (A-17c): 行の ☆ で覚え、左の分類の一番上「★ お気に入り」で ★ の物だけの表 (覚える口 views/currency/currency-fav.ts。オーナー 12-23「タブで一覧で見たいかな別で」)
  2026-12-21 値段の推移 (A-17b): 行を押すと表の右の欄 (スマホは全面) に推移の線 (views/currency/PriceDetail.vue)
-->
<script setup lang="ts">
import { toCss } from "../utils/zoom";
import RefreshButton from "../components/RefreshButton.vue";
import TabBar from "../components/ui/TabBar.vue";
import { onActivated, onMounted } from "vue";
import type { RankedItem } from "../api/poe2scout";
import CategorySidebar from "../components/currency/CategorySidebar.vue";
import RateHeader from "../components/currency/RateHeader.vue";
import RankingTable from "../components/currency/RankingTable.vue";
import CurrencyPicker from "../components/vaal-scales/CurrencyPicker.vue";
import { hoverStack } from "../state/hover-stack";
import { formatTime } from "./currency/format";
import { useCurrencyRanking } from "./currency/useCurrencyRanking";
import { tr } from "../i18n/lang";
import { computed, defineAsyncComponent, ref } from "vue";
import PriceDetail from "./currency/PriceDetail.vue";
import { rankingCurrency } from "../state/display-currency";
import { filterRanking } from "./currency/currency-ranking-cache";
import { CURRENCY_FAV_MAX, FAV_CATEGORY, favs } from "./currency/currency-fav";

// タブ「ユニーク」(A-19b)。開いた時に初めて読む (MOD の訳の辞書が大きい。Web もタブを開いた時だけ)
const UniqueTab = defineAsyncComponent(() => import("./unique/UniqueTab.vue"));

const props = defineProps<{
  /** Web のタブ「相場」に置く時 (A-19)。上の帯を出さず、取った値を相場ストアに流さない */
  embedded?: boolean;
  /** Web でタブ「ユニーク」を出すか (A-19b)。Web の側がスイッチ uniqueWeb を渡す (この画面はスイッチの名前を知らない) */
  uniqueOn?: boolean;
}>();

const r = useCurrencyRanking({ adoptMarket: !props.embedded });

// ── 値段の推移 (行を押すと右の欄、A-17b。2026-12-21 オーナー「クリックで忍者よろしく値段の推移見ようか」→ 案 1 を「おすすめ」で) ──
const selected = ref<RankedItem | null>(null);
function onSelect(p: RankedItem) {
  selected.value = selected.value?.apiId === p.apiId ? null : p;
}
/** 表示の通貨と値段 (表の値段の列と同じ: 表示通貨の選び、最安値なら 神 → 1 未満はカオス → 高貴) */
function unitOfItem(p: RankedItem): { unit: "divine" | "chaos" | "exalted"; price: number } {
  const ch = rankingCurrency.choice.value;
  if (ch !== "cheapest") return { unit: ch, price: ch === "divine" ? p.divinePrice : ch === "chaos" ? p.chaosPrice : p.exaltedPrice };
  if (p.divinePrice >= 1) return { unit: "divine", price: p.divinePrice };
  if (p.chaosPrice >= 1) return { unit: "chaos", price: p.chaosPrice };
  return { unit: "exalted", price: p.exaltedPrice };
}
const detail = computed(() => {
  const p = selected.value;
  if (!p) return null;
  const t = r.rowTrend(p);
  return { p, ...unitOfItem(p), spark: t?.spark, change: t?.changePct ?? null };
});

// ── ★ お気に入り (A-17c): 左の分類の「★ お気に入り」を選んだ時は、今の表にある ★ の品だけ (検索も効く、並びは表と同じ神に換えた値段の高い順) ──
const favAll = computed(() => {
  const set = new Set(favs.value);
  return r.ranking.value.filter((p) => set.has(p.apiId));
});
const isFavView = computed(() => r.categoryFilter.value === FAV_CATEGORY);
/** 表に出す行 (★ お気に入りの時は ★ の物だけ、ほかは今まで通り分類 + 検索) */
const rows = computed(() => (isFavView.value ? filterRanking(favAll.value, "all", r.searchQuery.value) : r.filteredRanking.value));
/** 30 品を超えて ★ を押した時の 1 行 (4 秒) */
const favFullNote = ref(false);
let favFullTimer: ReturnType<typeof setTimeout> | undefined;
function onFavFull() {
  favFullNote.value = true;
  clearTimeout(favFullTimer);
  favFullTimer = setTimeout(() => (favFullNote.value = false), 4000);
}

// ホバーカード (名前にカーソル。重なりは hover-stack。説明が無い物も「説明のデータがありません」で出す)
function showTip(p: RankedItem, ev: MouseEvent) {
  // リネージュサポートはジェムのカード (タグ・レベルごとの効果まで。オーナー 2026-09-26「ゲーム内表記くらい詳しく」)
  const payload = p.categoryApiId === "LineageSupportGems" ? { kind: "gem" as const, en: p.text } : { kind: "currency" as const, item: p };
  hoverStack.openRoot(payload, toCss(ev.clientX), toCss(ev.clientY));
}
function moveTip(_ev: MouseEvent) {
  /* 位置は開いた時のまま (カードへカーソルを移せるように) */
}
function hideTip() {
  hoverStack.leave();
}

onMounted(() => {
  // 起動時は前回の保存分をすぐ出したうえで取り直す (真っ白にしない)
  void r.refresh();
});
// keep-alive なのでタブを開き直しても mount されない。開いた時にここで更新する
// (前回から 1 時間経っていなければ見送り、A-11)
onActivated(() => {
  void r.refreshIfStale();
});

/**
 * 赤い帯の文 (A-16)。取りの英語の文 (`poe.ninja 503` など) から状態の番号を拾って日本語にする。生の文は title と小さい字で残す
 */
function errorJa(raw: string): string {
  const m = raw.match(/^poe\.ninja (\d+)/);
  if (m) return tr(`poe.ninja から相場を取れませんでした (状態 ${m[1]})`, `Could not get prices from poe.ninja (status ${m[1]})`);
  if (raw.startsWith("poe.ninja") || raw.startsWith("相場") || raw.startsWith("Prices") || raw.startsWith("Could not")) return raw;
  return props.embedded ? tr("相場の表を読めませんでした (ネットの接続を確かめてください)", "Could not load the price table (check your connection)") : tr("poe.ninja に繋がりませんでした (ネットの接続を確かめてください)", "Could not reach poe.ninja (check your connection)");
}

/**
 * タブ「ユニーク」を出すか (A-19b)。アプリはいつも、Web は Web の側が渡す uniqueOn (スイッチ uniqueWeb) の時だけ。
 * Web は上の帯を出さないので、表の上に「カレンシー / ユニーク」の切り替えを置く
 */
const uniqueTabOn = computed(() => !props.embedded || !!props.uniqueOn);
/** 上のタブの帯 (カレンシー・ユニーク。2026-12-21 にユニークを消し、12-24 に 1.0 の形で戻した) */
const TABS = [{ id: "currency", icon: "☉", label: "カレンシー" }, { id: "unique", icon: "◈", label: "ユニーク" }] as const;
/** 今のタブ。Web は v-model:tab で URL (?page=market / ?page=market-unique) と結ぶ。アプリは渡さないのでこの中だけ */
const tab = defineModel<string>("tab", { default: "currency" });
</script>

<template>
  <div class="flex flex-col" :class="embedded ? 'min-w-0 flex-1' : 'h-full overflow-hidden'">
    <!-- タブの帯 (2026-10-03 統合)。帯の見た目は components/ui/TabBar.vue で 4 画面共通。画面名はここに 1 回だけ (本文に h1 は無い)。Web は上のタブが画面名なので出さない -->
    <TabBar v-if="!embedded" art="currency" title="カレンシー相場" :tabs="uniqueTabOn ? TABS : TABS.slice(0, 1)" v-model="tab" />
    <!-- Web の切り替え (上の帯が無いので表の上に。カレンシーと同じ枠の幅) -->
    <div v-if="embedded && uniqueTabOn" class="px-4 pt-3 max-md:px-2 max-md:pt-2">
      <div class="inline-flex rounded-lg border border-[var(--exile-color-border-subtle)] overflow-hidden bg-[var(--exile-color-bg-surface)]" role="tablist" :aria-label="tr('相場の種類', 'Market')">
        <button v-for="t in TABS" :key="t.id" type="button" role="tab" :aria-selected="tab === t.id" class="h-8 px-4 text-[13px] transition" :class="tab === t.id ? 'bg-[var(--exile-color-bg-elevated)] text-[var(--exile-color-accent-focus)] font-semibold' : 'text-[var(--exile-color-text-secondary)] hover:text-[var(--exile-color-text-primary)]'" :data-ui="`market-tab=${t.id}`" @click="tab = t.id">
          <span class="mr-1.5 opacity-80">{{ t.icon }}</span>{{ t.id === "currency" ? tr("カレンシー", "Currency") : tr("ユニーク", "Uniques") }}
        </button>
      </div>
    </div>
    <UniqueTab v-if="uniqueTabOn && tab === 'unique'" :league="r.league.value" :divine-icon="r.divineIcon.value" :chaos-icon="r.chaosIcon.value" :exalted-icon="r.exaltedIcon.value" />

   <!-- 1 つの枠の中で、左 = 分類 / 右 = 相場 (2026-10-09 オーナー「1 枠でいい、別々で動くんかと思う、1 枠の中で左と右で区別」) -->
   <div v-show="tab !== 'unique' || !uniqueTabOn" class="flex-1 min-h-0 flex p-4 max-md:p-2">
   <!-- スマホは縦に積む (分類は上の選び、A-19) -->
   <div class="g-panel flex min-h-0 flex-1 overflow-hidden max-md:flex-col">
    <CategorySidebar
      class="!bg-none"
      v-model:category-filter="r.categoryFilter.value"
      v-model:search-query="r.searchQuery.value"
      :categories="r.categoryDisplayList.value"
      :total-count="r.ranking.value.length"
      :fav-count="favAll.length"
    />

    <div class="flex-1 overflow-auto px-5 py-2 max-md:px-2">
     <div>
      <div class="flex items-start justify-between mb-3 gap-4 flex-wrap">
        <div class="min-w-0">
          <!-- 画面名は上の帯に出しているので、ここは説明と出どころだけ (2026-10-03) -->
          <p class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ embedded ? tr("poe.ninja の相場 (取引所の値、1 時間ごと)。", "Prices from poe.ninja (currency exchange, hourly).") : tr("poe.ninja の相場 (取引所の値)。素材の単価はこの数字を使います。", "Prices from poe.ninja (currency exchange). Material costs use these numbers.") }}</p>
          <!-- 出どころと取得時刻は他の画面と同じ並び (2026-09-21) -->
          <p class="note mt-0.5">
            {{ tr("相場: poe.ninja", "Prices: poe.ninja") }} · {{ formatTime(r.lastUpdated.value) }} {{ tr("取得", "fetched") }}
            <span v-if="r.fromCache.value">{{ tr("(前回のデータ)", "(previous data)") }}</span>
            <span v-if="r.ranking.value.length"> / {{ r.ranking.value.length }} {{ tr("件", "items") }}</span>
            <span v-if="r.autoNote.value"> / {{ r.autoNote.value }}</span>
          </p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <CurrencyPicker ranking />
          <!-- リーグは今のリーグだけ (選びは無い、2026-12-21 A-12) -->
          <span class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("リーグ", "League") }} <span class="font-mono text-[var(--exile-color-text-primary)]">{{ r.league.value || "—" }}</span></span>
          <RefreshButton
            :label="r.loading.value ? tr('更新中…', 'Refreshing…') : tr('更新', 'Refresh')"
            :disabled="r.loading.value"
            :title="tr('相場を取り直します', 'Fetch the prices again')"
            @click="r.refresh"
          />
        </div>
      </div>

      <!-- リーグ自動判定の警告: 前リーグのまま表示する事故を可視化 -->
      <div
        v-if="r.leagueWarning.value"
        class="p-3 mb-4 rounded bg-[color-mix(in_srgb,var(--exile-color-signal-warning,#c9a227)_12%,transparent)] border-l-2 border-[var(--exile-color-signal-warning,#c9a227)] text-sm"
      >
        ⚠️ {{ r.leagueWarning.value }}
      </div>

      <RateHeader
        v-if="r.ranking.value.length"
        :divine-price="r.divinePrice.value"
        :chaos-divine-price="r.chaosDivinePrice.value"
        :divine-icon="r.divineIcon.value"
        :chaos-icon="r.chaosIcon.value"
        :exalted-icon="r.exaltedIcon.value"
        :divine-vs-exalted="r.divineVsExalted.value"
        :divine-vs-chaos="r.divineVsChaos.value"
        :chaos-vs-exalted="r.chaosVsExalted.value"
      />

      <div
        v-if="r.error.value"
        class="p-4 mb-4 rounded bg-[color-mix(in_srgb,var(--exile-color-signal-error)_10%,transparent)] border-l-2 border-[var(--exile-color-signal-error)] text-[var(--exile-color-signal-error)] text-sm"
      >
        <p class="font-semibold mb-1" :title="r.error.value">{{ errorJa(r.error.value) }}</p>
        <p v-if="errorJa(r.error.value) !== r.error.value" class="font-mono text-[10px] opacity-70">{{ r.error.value }}</p>
      </div>

      <p v-if="favFullNote" class="mb-2 text-[12px] text-[var(--exile-color-signal-warning,#c9a227)]" role="status">{{ tr(`お気に入りは ${CURRENCY_FAV_MAX} 品まで (どれかの ★ を外すと足せます)`, `Up to ${CURRENCY_FAV_MAX} favorites (unstar one to add another)`) }}</p>

      <div v-if="r.loading.value && !r.ranking.value.length" class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm">{{ tr("読み込み中…", "Loading…") }}</div>

      <!-- ★ お気に入りがまだ 0 の時 (A-17c) -->
      <div
        v-else-if="r.ranking.value.length && isFavView && favAll.length === 0"
        class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm rounded-xl border border-white/10 bg-white/[0.03]"
        data-ui="market-favs-empty"
      >
        <p class="mb-2">{{ tr("☆ を押すとここに集まります", "Star items with ☆ to collect them here") }}</p>
        <p class="text-xs text-[var(--exile-color-text-tertiary)]">{{ tr("ほかのカテゴリの表で、名前の左の ☆ を押してください", "Press ☆ left of a name in any other category") }}</p>
      </div>

      <!-- フィルタ後 0 件案内 (元データはあるが categoryFilter / searchQuery で消えた時) -->
      <div
        v-else-if="r.ranking.value.length && rows.length === 0"
        class="p-12 text-center text-[var(--exile-color-text-secondary)] text-sm rounded-xl border border-white/10 bg-white/[0.03]"
      >
        <p class="mb-2">{{ tr("該当するアイテムがありません", "No matching items") }}</p>
        <p class="text-xs text-[var(--exile-color-text-tertiary)]">
          {{ tr("カテゴリ / 検索条件を変更してください", "Change the category or search") }}
          <button v-if="r.searchQuery.value" @click="r.searchQuery.value = ''" class="ml-2 underline hover:text-[var(--exile-color-accent-focus)]">{{ tr("検索クリア", "Clear search") }}</button>
          <button v-if="r.categoryFilter.value !== 'all'" @click="r.categoryFilter.value = 'all'" class="ml-2 underline hover:text-[var(--exile-color-accent-focus)]">
            {{ tr("「すべて」に戻す", "Show all") }}
          </button>
        </p>
      </div>

      <RankingTable
        v-else-if="r.ranking.value.length"
        :rows="rows"
        :divine-icon="r.divineIcon.value"
        :chaos-icon="r.chaosIcon.value"
        :exalted-icon="r.exaltedIcon.value"
        :row-trend="r.rowTrend"
        @hover="showTip"
        @move="moveTip"
        @leave="hideTip"
        :open-id="selected?.apiId ?? null"
        @select="onSelect"
        @fav-full="onFavFull"
      />

      <p class="mt-4 text-[10px] text-[var(--exile-color-text-secondary)] text-right">
        Powered by
        <a href="https://poe.ninja/poe2/economy" target="_blank" class="hover:text-[var(--exile-color-accent-focus)] underline">poe.ninja</a>
        / <span class="font-mono">{{ r.league.value }}</span>
        / {{ tr("値段は表示通貨 (最安値 = 神、1 未満はカオス、1 カオス未満は高貴。この画面だけの設定) / 取引の推奨 = 一番よく取引される通貨 (1 個あたりの値段) / 取引が 10 本未満の品は出さない", "Prices in the display currency (cheapest: div, c below 1 div, ex below 1 c; this screen only) / Trade in = the currency it is traded for most (price per item) / items with fewer than 10 trades are hidden") }}
      </p>
     </div>
    </div>
    <!-- 値段の推移: 表の右の欄 (別の行を押すと中身が替わる。スマホは表の上に全面で重ねる、A-17b) -->
    <aside v-if="detail" class="w-[380px] shrink-0 overflow-auto border-l border-[rgba(150,120,70,0.35)] p-4 max-md:fixed max-md:inset-0 max-md:z-50 max-md:w-auto max-md:bg-[var(--exile-color-bg-canvas)]">
      <PriceDetail :item="detail.p" :unit="detail.unit" :price="detail.price" :change="detail.change" :spark="detail.spark" @close="selected = null" />
    </aside>
   </div>
   </div>
  </div>
</template>
