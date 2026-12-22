<!--
  VaalFavs.vue — ヴァールの天秤 (Web) の「お気に入り」のタブ (U-49g、U1T 12-21 デザイン部長)
  ★ のジェムの札: 前回の値段で今の相場から計算し直した最も得な道と、覚えた回数 (か予算) の収支の期待値 (ジェム部長の quickBest。12-22 オーナー「IFストーリーはいらん」で 100 あたりをやめた)、値段を打った日 (古ければ琥珀)。
  押すと計算のタブで前回の値段のまま開く (use-vaal-web の openGem)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { nameOf, tr } from "../../i18n/lang";
import GemName from "../../components/decor/GemName.vue";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { favs, quickBest, recent, routeLabel, saleAge, toggleFav } from "../../views/gem-corrupt/vaal-memory";
import { evClass, money } from "../../views/gem-corrupt/ui";
import { fmtWhen, vaalTab } from "./vaal-tab";
import type { VaalWeb } from "./use-vaal-web";
import { triesEn } from "./route-text";

const props = defineProps<{ v: VaalWeb }>();
type Sort = "profit" | "recent";
const sort = ref<Sort>("profit");

const cards = computed(() => {
  const seen = new Map(recent.value.map((r) => [r.en, r.at]));
  const list = favs.value
    .map((en, i) => {
      const gem = GEMS.find((x) => x.en === en);
      if (!gem) return null;
      const best = quickBest(gem);
      return { gem, best, age: saleAge(en), seen: seen.get(en) ?? 0, order: i };
    })
    .filter((x) => x != null);
  return sort.value === "profit"
    ? list.sort((a, b) => (b.best?.expected ?? Number.NEGATIVE_INFINITY) - (a.best?.expected ?? Number.NEGATIVE_INFINITY))
    : list.sort((a, b) => b.seen - a.seen || b.order - a.order);
});
const goCalc = (): void => void (vaalTab.value = "calc");
const isBase = (route: string | undefined) => route === "buyFinished";
/** 「/ 10 回」「/ 予算 20 神 (19 回)」 */
const perText = (b: { attempts: number; budget: number | null }): string =>
  b.budget == null ? `/ ${b.attempts} ${tr("回", triesEn(b.attempts))}` : `/ ${tr("予算", "budget")} ${money(b.budget)} (${b.attempts} ${tr("回", triesEn(b.attempts))})`;
</script>

<template>
  <section data-vaal-favs>
    <div class="vw-head">
      <h2 class="vw-ttl">★ {{ tr("お気に入り", "Favorites") }}</h2>
      <span class="vw-dim">{{ tr("前回の値段で今の相場から計算し直した最も得な道 · 押すと計算のタブで前回の値段のまま開く · 琥珀 = 値段が 3 日以上前", "Best route recomputed with your last prices and today's market · opens in Calculate · amber = prices 3+ days old") }}</span>
      <span v-if="cards.length > 1" class="vw-sort ml-auto">
        {{ tr("並び", "Sort") }}:
        <button type="button" class="vw-lnk" :class="{ on: sort === 'profit' }" data-ui="vaal-favs-sort=profit" @click="sort = 'profit'">{{ tr("収支の期待値", "Expected profit") }}</button> ·
        <button type="button" class="vw-lnk" :class="{ on: sort === 'recent' }" data-ui="vaal-favs-sort=recent" @click="sort = 'recent'">{{ tr("最近", "Recent") }}</button>
      </span>
    </div>
    <div class="vw-favs">
      <article v-for="(c, i) in cards" :key="c.gem.en" class="vw-card vw-fav" :class="{ lead: i === 0 && sort === 'profit' && c.best && c.best.expected > 0 }" data-ui="vaal-fav-card" :data-vaal-fav="c.gem.en" @click="props.v.openGem(c.gem)">
        <div class="vw-fav-top">
          <div class="font-display vw-gem-name"><GemName :en="c.gem.en" :label="nameOf(c.gem)" /></div>
          <button type="button" class="vw-star on" :title="tr('お気に入りから外す', 'Unfavorite')" data-ui="vaal-fav-unstar" @click.stop="toggleFav(c.gem.en)">★</button>
        </div>
        <div class="vw-dim">{{ c.gem.en }}</div>
        <div class="vw-fav-rt">{{ c.best ? routeLabel(c.best.route) : tr("値段がまだ", "No prices yet") }}</div>
        <div class="vw-p" :class="evClass(c.best && !isBase(c.best.route) ? c.best.expected : null)">
          {{ !c.best ? "—" : isBase(c.best.route) ? tr("0 基準", "0 baseline") : money(c.best.expected, true) }}<span v-if="c.best" class="vw-dim"> {{ perText(c.best) }}</span>
        </div>
        <div class="vw-fav-meta">
          <span :class="{ 'vw-old': c.age.stale }">{{ tr("値段", "Prices") }} {{ c.age.at ? fmtWhen(c.age.at) : "—" }}</span>
          <span class="vw-lnk">{{ tr("開く", "Open") }}</span>
        </div>
      </article>
      <button type="button" class="vw-fav vw-fav-add" data-ui="vaal-favs-go-calc" @click="goCalc">+ {{ tr("計算のタブで ★ を押すと増える", "Star a gem in Calculate to add it") }}</button>
    </div>
  </section>
</template>
