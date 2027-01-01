<!--
  ShelfUnusableToggle.vue — 棚の「使えない物も表示」の切り替え (U-13、要望 470f833d、オーナー 12-31・01-01「デザイン案おけ」)。
  ボタンの形 (g-btn sm、スパムシミュレーターと同じ高さ・字・枠)。中にチェックの四角を残し、入の間は枠と字を明るくする。
  head = エミュの棚の見出し (スパムシミュレーターの左隣。CraftStage が置く)。
  inline = シミュの手の棚の一番上の節の見出しの右端。枠なしで設定の欄の「レベル・ソケット含め」と同じ形 (12px の字とチェックの四角)。
  上に揃えて行の中に収め、行の高さは変えない (品を動かさない。前の枠のボタンは上にはみ出して窓の見出しの線で枠が切れた、ブラック 274 01-01)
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
    class="cursor-pointer select-none"
    :class="
      place === 'inline'
        ? ['-mb-px ml-auto flex items-center gap-1 self-start whitespace-nowrap text-[12px] leading-none', showUnusable ? 'text-amber-100' : 'text-[var(--exile-color-text-secondary)] hover:text-[var(--exile-color-text-title)]']
        : ['g-btn sm', showUnusable ? 'text-amber-100 [border-image-source:url(/ui-art/btn-hover.webp)]' : '']
    "
    :data-shelf-unusable-on="showUnusable ? '' : undefined"
    :title="tr('今のアイテムに打てない物も灰色で出す (乗せると理由)', 'Also show items you can\'t use on this item, greyed out (hover for the reason)')"
  >
    <input v-model="showUnusable" data-ui="shelf-show-unusable" type="checkbox" class="m-0" />{{ tr("使えない物も表示", "Show unusable") }}
  </label>
</template>
