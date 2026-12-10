<!--
  StageHomeBar.vue — エミュの入口の細い帯 (スイッチ maceHome、M-02・M-03。オーナー 12-04「１P目は頑丈なハンマーからスタート」、ブラック 263 経由)。
  前のベース選びのページにあった紹介文を 1 行だけ残し、同じ帯に今日のデイリー・記事・シミュへの入口を並べる。
  スマホ縦でも棚を下へ押しすぎないよう 1 本 (文は 1 行で切り、入口は小さいボタン)。移り方は上のタブと同じ道 (page.ts・tab-arrive)
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { BLOG_ON } from "../../state/web-page";
import { openDailyPage, openTreePage, topOfPage } from "../../web/page";
import { tabPicked } from "../../utils/tab-arrive";
import { todayId } from "../daily/daily-time";

/** 今日のお題 (16:00 JST 区切りの日) */
function toDaily(): void {
  openDailyPage({ view: "detail", q: todayId() });
  topOfPage();
}
/** シミュレーター (上のタブ「シミュレーター」と同じ: 最初のベース選びから) */
function toSim(): void {
  tabPicked("sim", () => { openTreePage("base"); topOfPage(); });
}
</script>

<template>
  <div data-home-bar class="mb-3 flex items-center gap-2 rounded-lg border border-[var(--exile-color-border-brass)]/40 bg-black/40 px-3 py-1.5 max-md:flex-wrap max-md:gap-1.5 max-md:px-2">
    <p class="g-antique min-w-0 flex-1 truncate text-[13px] leading-snug text-[var(--exile-color-text-title)] max-md:basis-full max-md:text-[12px]" :title="tr('ExileDesk は PoE2 のクラフトを無料で試せるエミュレーターです。カレンシーを押して持ち、アイテムを押すと 1 回使います', 'ExileDesk is a free crafting emulator for Path of Exile 2. Tap a currency to hold it, then tap the item to use it')">
      {{ tr("ExileDesk は PoE2 のクラフトを無料で試せるエミュレーターです", "ExileDesk is a free crafting emulator for Path of Exile 2") }}
    </p>
    <span class="flex shrink-0 items-center gap-1.5 max-md:flex-1">
      <button type="button" data-home-daily class="g-btn sm max-md:flex-1" @click="toDaily">{{ tr("今日のデイリー", "Today's Daily") }}</button>
      <a v-if="BLOG_ON" data-home-blog :href="tr('/blog/', '/en/blog/')" class="g-btn sm max-md:flex-1">{{ tr("記事", "Articles") }}</a>
      <button type="button" data-home-sim class="g-btn sm max-md:flex-1" @click="toSim">{{ tr("シミュレーター", "Simulator") }}</button>
    </span>
  </div>
</template>

<!-- 一新 B (印 data-look="forge"、U-49) の時だけ: 紹介文は 13px なので明朝の見出しの字間 (.g-antique → U-48 の 6) を外し本文の字へ (明朝は 16px 以上だけ、U-41)。帯は面 2 段目と線。印の無い画面は変えない (12-11 エミュ部長) -->
<style>
:root:root[data-look="forge"] [data-home-bar] {
  border-color: var(--exile-color-border-subtle);
  border-radius: var(--exile-radius-base);
  background: var(--exile-color-bg-elevated);
}
:root:root[data-look="forge"] [data-home-bar] > p.g-antique {
  font-family: var(--exile-font-family-sans);
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--exile-color-text-secondary);
}
</style>
