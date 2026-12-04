<script setup lang="ts">
/**
 * TreeRevealCard.vue — 未発現の冒涜が付いた箱の棚の「発現」の札 (10-27 夜オーナー「未発現のまま次へ」の後で打つ発現)。
 * 形はカオススパムオーブの札と同じ (棚の札の枠・名前)。絵は相場に無いのでアビスの反響のお告げの絵。持つと発現で出うる MOD から当たりを ☑ で選ぶ
 */
import { handIcon as iconOf } from "./tree-names";
import { ECHO } from "../../../services/simulator/tree/tree-hands";
import { tr } from "../../../i18n/lang";
import { flag } from "../../../web/release-flags";

defineProps<{ on: boolean }>();
/** 名前の下に「—」= 棚の札 (ShelfButton) の相場に無い時と同じ見た目 (hand F6b・U-13f、スイッチは棚の札と同じ shelfPriceAll) */
const noPrice = flag("shelfPriceAll");
const emit = defineEmits<{ hold: [] }>();
</script>

<template>
  <button type="button" data-tree-reveal-card :aria-pressed="on" class="group relative mb-2 flex w-[74px] flex-col items-center px-0.5 pb-1 text-[10px] transition pcv:w-[80px] pcv:text-[11px]" :class="on ? 'text-[var(--exile-color-text-title)]' : ''"
    :title="tr('発現 (魂の井戸): 未発現の冒涜 MOD を 3 つの候補から選んで付ける', 'Reveal (the Well of Souls): pick one of 3 options for the unrevealed desecrated mod')" @click="emit('hold')">
    <span class="g-slot grid size-[52px] place-items-center ring-1 ring-violet-400/50 pcv:size-[56px]" :class="on ? 'on' : ''"><img v-if="iconOf(ECHO)" :src="iconOf(ECHO)" alt="" class="h-9 w-9 object-contain pcv:h-[42px] pcv:w-[42px]" draggable="false" /></span>
    <span class="mt-0.5 min-h-[2.5em] text-center leading-tight">{{ tr("発現", "Reveal") }}</span>
    <span v-if="noPrice" data-rec-part="shelf-price" data-no-price="" class="mt-auto pt-px text-[9px] vo:text-[10px] tabular-nums opacity-60" :title="tr('相場に値段が無い', 'No market price')">—</span>
  </button>
</template>
