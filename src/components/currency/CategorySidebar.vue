<!--
  CategorySidebar.vue — 左サイドバー: 検索ボックス + カテゴリ縦リスト (POE2 trade2 風)
  CurrencyRanking.vue から切り出し (2026-09-07)。
  2026-10-09 オーナー「カテゴリも左つぶれてる、真ん中に持ってきたらアイコンで合わせて列」: 左のメインのサイドバーの縁の飾り (g-sidebar::after) が
  10px 被ってアイコンの左が隠れ、幅も足りず名前が切れていた → 幅を広げ、検索・見出し・カテゴリを同じ幅のまとまりにして真ん中に (アイコンは縦に揃う)
-->
<script setup lang="ts">
import { categoryLabel } from "../../views/currency/currency-ranking-cache";
import { tr } from "../../i18n/lang";
import type { CategoryDisplay } from "../../views/currency/useCurrencyRanking";
import { FAV_CATEGORY } from "../../views/currency/currency-fav";

// 根が 2 つ (スマホの上の行と左の欄) なので、親の class は左の欄に付ける
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  categories: CategoryDisplay[];
  totalCount: number;
  /** ★ お気に入りの数 (今の表にある物、A-17c) */
  favCount: number;
  /** 分類の名前の引き (無ければカレンシーの分類の名前)。タブ「ユニーク」が渡す (A-19b) */
  labelOf?: (id: string) => string;
}>();
const label = (id: string): string => (props.labelOf ?? categoryLabel)(id);
const categoryFilter = defineModel<string>("categoryFilter", { required: true });
const searchQuery = defineModel<string>("searchQuery", { required: true });

const btnBase = "g-side-row w-full text-left py-2 flex items-center gap-2 g-antique text-[14px] transition";
/** 選んでいる行 (取引所の左の絞り込みの行の絵、src/styles/game-ui.css の .g-side-on。2026-10-09 オーナーが案 2 を選んだ) */
const btnActive = "g-side-on";
/** 押した数の名札の分類の id (`c:Currency` → `Currency`、英数と - _ だけ、Y-67) */
const catKey = (id: string) => id.replace(/^c:/, "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24) || "other";
const btnIdle ="text-[var(--exile-color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--exile-color-text-primary)]";
</script>

<template>
  <!-- スマホ (Web、A-19): 左の欄の代わりに上に 検索 + 分類の選び を 1 行で -->
  <div class="md:hidden flex w-full gap-2 px-3 pt-3">
    <input v-model="searchQuery" type="text" :placeholder="tr('商品で検索…', 'Search items…')" class="min-w-0 flex-1 px-3 py-2 rounded bg-[var(--exile-color-bg-canvas)] border border-[var(--exile-color-border-subtle)] text-sm focus:outline-none focus:border-[var(--exile-color-accent-focus)]" />
    <select data-ui="market-cat-pick" v-model="categoryFilter" :aria-label="tr('カテゴリ', 'Category')" class="max-w-[50%] px-2 py-2 rounded bg-[var(--exile-color-bg-canvas)] border border-[var(--exile-color-border-subtle)] text-sm">
      <option :value="FAV_CATEGORY">★ {{ tr("お気に入り", "Favorites") }} ({{ favCount }})</option>
      <option value="all">{{ tr("すべて", "All") }} ({{ totalCount }})</option>
      <template v-for="(cat, i) in categories" :key="cat.id">
        <option v-if="!cat.content && (i === 0 || categories[i - 1]!.content)" disabled>── {{ tr("種類", "Types") }} ──</option>
        <option :value="cat.id">{{ label(cat.id) }} ({{ cat.count }})</option>
      </template>
    </select>
  </div>
  <aside
    v-bind="$attrs"
    class="g-sidebar relative z-[1] w-60 shrink-0 overflow-y-auto overflow-x-hidden flex flex-col items-center max-md:hidden"
  >
    <div class="w-52 py-3">
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="tr('商品で検索…', 'Search items…')"
          class="w-full px-3 py-2 pr-8 rounded bg-[var(--exile-color-bg-canvas)] border border-[var(--exile-color-border-subtle)] text-sm focus:outline-none focus:border-[var(--exile-color-accent-focus)]"
        />
        <button data-ui="market-search-clear"
          v-if="searchQuery"
          @click="searchQuery = ''"
          class="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--exile-color-text-secondary)] hover:text-[var(--exile-color-text-primary)] text-sm"
          :title="tr('クリア', 'Clear')"
        >
          ✕
        </button>
      </div>
    </div>
    <div class="g-brush w-52 px-3.5 py-2 text-[13px] tracking-[0.2em] text-[var(--exile-color-text-tertiary)]">{{ tr("カテゴリ", "Category") }}</div>
    <nav class="w-52 flex-1 pb-3">
      <!-- ★ お気に入り (A-17c): 一番上。押すと ★ の物だけの表 (オーナー 12-23「タブで一覧で見たいかな別で」) -->
      <button data-ui="market-cat=fav" @click="categoryFilter = FAV_CATEGORY" :class="[btnBase, categoryFilter === FAV_CATEGORY ? btnActive : btnIdle]">
        <span class="w-6 h-6 inline-flex items-center justify-center text-base text-[var(--exile-color-accent-focus)]">★</span>
        <span>{{ tr("お気に入り", "Favorites") }}</span>
        <span class="ml-auto text-[10px] text-[var(--exile-color-text-secondary)] tabular-nums">{{ favCount }}</span>
      </button>
      <button data-ui="market-cat=all" @click="categoryFilter = 'all'" :class="[btnBase, categoryFilter === 'all' ? btnActive : btnIdle]">
        <!-- 印は ◆ (★ は行のお気に入りと紛れる、A-17c) -->
        <span class="w-6 h-6 inline-flex items-center justify-center text-base">◆</span>
        <span>{{ tr("すべて", "All") }}</span>
        <span class="ml-auto text-[10px] text-[var(--exile-color-text-secondary)] tabular-nums">{{ totalCount }}</span>
      </button>
      <template v-for="(cat, i) in categories" :key="cat.id">
      <!-- コンテンツの分類の後に「種類」の見出し (コンテンツの無い物、A-18) -->
      <div v-if="!cat.content && (i === 0 || categories[i - 1]!.content)" class="g-brush px-3.5 pt-3 pb-1 text-[12px] tracking-[0.2em] text-[var(--exile-color-text-tertiary)]">{{ tr("種類", "Types") }}</div>
      <button :data-ui="`market-cat=${catKey(cat.id)}`"
        @click="categoryFilter = cat.id"
        :class="[btnBase, categoryFilter === cat.id ? btnActive : btnIdle]"
      >
        <img v-if="cat.icon" :src="cat.icon" :alt="cat.id" class="w-6 h-6 object-contain shrink-0" loading="lazy" />
        <span v-else class="w-6 h-6 inline-flex items-center justify-center text-base">·</span>
        <!-- 名前は切らない (Web の字の詰めで「エクスペディシ…」と切れていた、01-02)。言葉の途中では折らず、足りない分は数が右の余白へ寄り、英語の長い名前は語の間で 2 行 -->
        <span class="leading-tight [word-break:keep-all]">{{ label(cat.id) }}</span>
        <span class="ml-auto shrink-0 text-[10px] text-[var(--exile-color-text-secondary)] tabular-nums">{{ cat.count }}</span>
      </button>
      </template>
    </nav>
  </aside>
</template>
