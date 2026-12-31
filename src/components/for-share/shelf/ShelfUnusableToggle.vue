<!--
  ShelfUnusableToggle.vue — 棚の「使えない物も表示」の切り替え (U-13、要望 470f833d、オーナー 12-31)。
  棚の一番上の節の見出しの行の右端に置く。行の高さを増やさないよう字は見出しと同じ大きさ、押せる所だけ外へ広げる (スマホの指)
-->
<script setup lang="ts">
import { showUnusable, unusableToggleOn } from "./shelf-unusable";
import { tr } from "../../../i18n/lang";
</script>

<template>
  <label
    v-if="unusableToggleOn"
    data-ui="shelf-show-unusable"
    class="relative ml-auto flex cursor-pointer select-none items-center gap-1 whitespace-nowrap leading-none opacity-70 hover:opacity-100 before:absolute before:-inset-x-2 before:-inset-y-2.5 before:content-['']"
    :title="tr('今のアイテムに打てない物も灰色で出す (乗せると理由)', 'Also show items you can\'t use on this item, greyed out (hover for the reason)')"
  >
    <input v-model="showUnusable" type="checkbox" class="m-0 size-2.5 accent-amber-400" />{{ tr("使えない物も表示", "Show unusable") }}
  </label>
</template>
