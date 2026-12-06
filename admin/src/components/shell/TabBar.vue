<script setup lang="ts">
/**
 * 上のタブ (本番のサイトの上の切り替えと同じ考え): 左に入口へ戻る (0)、1〜6 のタブ。タブには待ちの数と新着の数 (桃の札)。
 * 今のタブは青緑の下線。見張りで数が変わるとその場で動く。
 */
import { ChevronLeft } from "lucide-vue-next";
import Dec from "../Dec.vue";
import CountUp from "../CountUp.vue";
import { con, goPage, PAGE_EN, PAGE_JA, PAGES } from "../../stores/console";
import { counts } from "../../stores/counts";
</script>

<template>
  <nav class="tabs frame unf" style="--d: 260" aria-label="管理の切り替え">
    <span class="tagline"><Dec :text="`OPS // ${PAGE_EN[con.page]}`" :at="320" /></span>
    <button class="tab back" :aria-label="'入口へ (0)'" @click="goPage('home')"><ChevronLeft :size="14" />入口<span class="kbd">0</span></button>
    <span class="sep" aria-hidden="true" />
    <button
      v-for="(p, i) in PAGES"
      :key="p"
      class="tab"
      :class="{ on: con.page === p, warn: counts[p].warn }"
      :aria-current="con.page === p ? 'page' : undefined"
      :title="`${PAGE_JA[p]} (${i + 1}) · ${counts[p].label} ${counts[p].n ?? '—'}`"
      @click="goPage(p)"
    >
      <span class="kbd">{{ i + 1 }}</span>{{ PAGE_JA[p] }}
      <span v-if="counts[p].n !== null" class="cnt" :class="{ zero: !counts[p].n }"><CountUp :value="counts[p].n ?? 0" /></span>
      <span v-if="counts[p].fresh" class="newb" :aria-label="`新着 ${counts[p].fresh}`">+{{ counts[p].fresh }}</span>
    </button>
  </nav>
</template>
