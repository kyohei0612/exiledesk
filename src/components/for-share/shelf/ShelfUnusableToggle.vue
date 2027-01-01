<!--
  ShelfUnusableToggle.vue — 棚の「使えない物も表示」の切り替え (U-13、要望 470f833d、オーナー 12-31・01-01「デザイン案おけ」)。
  ボタンの形 (g-btn sm、スパムシミュレーターと同じ高さ・字・枠)。中にチェックの四角を残し、入の間は枠と字を明るくする。
  head = エミュの棚の見出し (スパムシミュレーターの左隣。CraftStage が置く)。
  inline = シミュの手の棚の一番上の節の見出しの右端。見出しの行は低いので上下にはみ出させ、行の高さは変えない (品を動かさない)
  チェックの四角の色と大きさは設定の欄の「レベル・ソケット含め」(StageSettings.vue) と同じ既定のまま
-->
<script setup lang="ts">
import { showUnusable, unusableToggleOn } from "./shelf-unusable";
import { tr } from "../../../i18n/lang";

withDefaults(defineProps<{ place?: "head" | "inline" }>(), { place: "inline" });
</script>

<template>
  <label
    v-if="unusableToggleOn"
    class="g-btn sm cursor-pointer select-none"
    :class="[place === 'inline' ? 'ml-auto -mb-[4px] -mt-[6px] !min-h-[20px] !text-[11px]' : '', showUnusable ? 'text-amber-100 [border-image-source:url(/ui-art/btn-hover.webp)]' : '']"
    :data-shelf-unusable-on="showUnusable ? '' : undefined"
    :title="tr('今のアイテムに打てない物も灰色で出す (乗せると理由)', 'Also show items you can\'t use on this item, greyed out (hover for the reason)')"
  >
    <input v-model="showUnusable" data-ui="shelf-show-unusable" type="checkbox" class="m-0" />{{ tr("使えない物も表示", "Show unusable") }}
  </label>
</template>
