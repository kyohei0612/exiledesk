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
import { favs, quickBest, recent, routeLabel, saleAge, socketsOf, toggleFav, type QuickBest } from "../../views/gem-corrupt/vaal-memory";
import { evClass, tidyMoney } from "../../views/gem-corrupt/ui";
import { currencyJa, fmtNum } from "../../state/display-currency";
import { vaalTyped } from "./vaal-cur";
import { fmtWhen, vaalTab } from "./vaal-tab";
import type { VaalWeb } from "./use-vaal-web";
import { triesEn, unlistedText } from "./route-text";
import { inUnit, unitFor } from "./one-unit";

const props = defineProps<{ v: VaalWeb }>();
type Sort = "profit" | "recent";
const sort = ref<Sort>("profit");

const cards = computed(() => {
  const seen = new Map(recent.value.map((r) => [r.en, r.at]));
  const list = favs.value
    .map((en, i) => {
      const gem = GEMS.find((x) => x.en === en);
      if (!gem) return null;
      const app = props.v.app; // アプリの札は自動ジェム監視の記録の値段で数える (A-37)
      const best = quickBest(gem, app?.favSale);
      return { gem, best, age: app?.favAge ? app.favAge(en, socketsOf(en)) : saleAge(en), seen: seen.get(en) ?? 0, order: i };
    })
    .filter((x) => x != null);
  return sort.value === "profit"
    ? list.sort((a, b) => (b.best?.expected ?? Number.NEGATIVE_INFINITY) - (a.best?.expected ?? Number.NEGATIVE_INFINITY))
    : list.sort((a, b) => b.seen - a.seen || b.order - a.order);
});
const goCalc = (): void => void (vaalTab.value = "calc");
const isBase = (route: string | undefined) => route === "buyFinished";
/**
 * 大きな数字 = 開いた計算のタブの答えと同じ字 (A-36 12-23 ジェム部長: 札の数字 = 札を押して開いた計算のタブの答え)。
 * 1 つの通貨は答えと同じ額 (1 回の期待費用・n 回の費用・n 回の収支) で決める (RouteCards の big と同じ unitFor)。予算で 1 回も回せない時は「予算不足」
 */
const bigText = (b: QuickBest): string =>
  b.short ? tr("予算不足", "Not enough budget") : isBase(b.route) ? tr("0 基準", "0 baseline") : inUnit(b.expected, unitFor(b.unitBasis), true);
/** 「/ 10 回」「/ 予算 100 神 (最大 6 回)」(計算のタブの perLabel と同じ形。予算は打った数と単位のまま) */
const perText = (b: QuickBest): string => {
  if (b.budgetTyped == null) return b.attempts == null ? "" : `/ ${b.attempts} ${tr("回", triesEn(b.attempts))}`;
  const t = vaalTyped(b.budgetTyped); // 高貴で打って覚えた予算はカオスに直して出す (12-27)
  const bt = t.v != null && t.v > 0 ? tidyMoney(`${t.c === b.budgetTyped.c ? t.v : fmtNum(t.v)} ${currencyJa(t.c)}`) : "—";
  const n = b.attempts == null ? "" : tr(` (最大 ${tidyMoney(String(b.attempts))} 回)`, ` (up to ${tidyMoney(String(b.attempts))} ${triesEn(b.attempts)})`);
  return `/ ${tr("予算", "budget")} ${bt}${n}`;
};
</script>

<template>
  <section data-vaal-favs>
    <div class="vw-head">
      <h2 class="vw-ttl">★ {{ tr("お気に入り", "Favorites") }}</h2>
      <span class="vw-dim">{{ props.v.app ? "自動ジェム監視の記録の値段 (5 ソケット) と前回の設定のまま今の相場で計算し直した最も得な道 (道を選んだジェムはその道) · 押すと計算のタブで開く · 琥珀 = 記録が 3 日以上前" : tr("前回の値段と設定のまま今の相場で計算し直した最も得な道 (道を選んだジェムはその道) · 押すと計算のタブで同じ答えのまま開く · 琥珀 = 値段が 3 日以上前", "Best route (or your chosen route) recomputed with your last prices and settings at today's market · opens in Calculate with the same answer · amber = prices 3+ days old") }}</span>
      <span v-if="cards.length > 1" class="vw-sort ml-auto">
        {{ tr("並び", "Sort") }}:
        <button type="button" class="vw-lnk" :class="{ on: sort === 'profit' }" data-ui="vaal-favs-sort=profit" @click="sort = 'profit'">{{ tr("収支の期待値", "Expected profit") }}</button> ·
        <button type="button" class="vw-lnk" :class="{ on: sort === 'recent' }" data-ui="vaal-favs-sort=recent" @click="sort = 'recent'">{{ tr("最近", "Recent") }}</button>
      </span>
    </div>
    <div class="vw-favs">
      <article v-for="(c, i) in cards" :key="c.gem.en" class="vw-card vw-fav" :class="{ lead: i === 0 && sort === 'profit' && c.best && c.best.expected != null && c.best.expected > 0 }" data-ui="vaal-fav-card" :data-vaal-fav="c.gem.en" @click="props.v.openGem(c.gem)">
        <div class="vw-fav-top">
          <div class="font-display vw-gem-name"><GemName :en="c.gem.en" :label="nameOf(c.gem)" /><small v-if="socketsOf(c.gem.en) === 2" class="vw-dim vw-fav-sock" data-ui="vaal-fav-sockets"> · {{ tr("2 ソケット", "2 sockets") }}</small></div><!-- 2 ソケットで覚えたジェムだけ (A-31s・A-36) -->
          <button type="button" class="vw-star on" :title="tr('お気に入りから外す', 'Unfavorite')" data-ui="vaal-fav-unstar" @click.stop="toggleFav(c.gem.en)">★</button>
        </div>
        <div class="vw-dim">{{ c.gem.en }}</div>
        <div class="vw-fav-rt">{{ c.best ? routeLabel(c.best.route) : props.v.app ? (socketsOf(c.gem.en) === 2 ? "2 ソケットは記録が無い (自動ジェム監視の記録は 5 ソケット)" : "記録の値段がまだ (自動ジェム監視に入れると数える)") : tr("値段がまだ", "No prices yet") }}<span v-if="c.best?.chosen" class="vw-dim"> · {{ tr("選んだ道", "chosen route") }}</span></div>
        <div class="vw-p" :class="evClass(c.best && !isBase(c.best.route) ? c.best.expected : null)">
          {{ !c.best ? "—" : bigText(c.best) }}<span v-if="c.best" class="vw-dim"> {{ perText(c.best) }}</span>
        </div>
        <div v-if="c.best?.unlisted" class="vw-dim vw-unlisted">{{ unlistedText(c.best.unlisted) }}</div>
        <div class="vw-fav-meta">
          <span :class="{ 'vw-old': c.age.stale }">{{ tr("値段", "Prices") }} {{ c.age.at ? fmtWhen(c.age.at) : "—" }}</span>
          <span class="vw-lnk">{{ tr("開く", "Open") }}</span>
        </div>
      </article>
      <button type="button" class="vw-fav vw-fav-add" data-ui="vaal-favs-go-calc" @click="goCalc">+ {{ tr("計算のタブで ★ を押すと増える", "Star a gem in Calculate to add it") }}</button>
    </div>
  </section>
</template>
