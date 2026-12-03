<!--
  TreeBackCopy.vue — (end A2 の但し書き ②、スイッチ annulBack) 枝の端に描いた ↩ の箱の下に、戻り先の箱 (同じ枠) の次の手の札を描く (辞書の名前 = 戻り先の手の札、画面の字「同じ枠 (n 段目) の次の手」)。
  色は ↩ の青 (乗せると戻り先へ青の弧。sim-rules-end D15 ⚠7 勧、前は同じ枠の扱いで緑)。写しなので木の中身は持たない。押すとこの ↩ の箱の手を決める窓 = 置いた手はこの箱だけの手 (↩ を外す)、戻り先の箱と下は触らない
  ただし 1 MOD に戻る箱 (toOrigin = copyPickOf が戻り先を返す) は押すと戻り先の手を替え、説明もそう出す (S-28n ④ の例外、オーナー 12-01)。
  (end A2 ②、オーナー 11-28「自動で決まった手を編集する際はその枠だけ決めるって話やろ」。前は戻り先の窓が開き、替えると理想手の道が下ごと消えた)。
  オーナー 11-28「分けて戻った際、戻った先の枠の次の手の札まで再現させたいな、変えれんと思われかねん」「そしたら緑同じ枠扱いで綺麗やろ？」(ブラック 196 経由)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { Hand } from "../../../services/simulator/tree/tree-model";
import { handIcon, handLabel, handName, sameBoxJa } from "./tree-names";
import { tr } from "../../../i18n/lang";
import { CHIP_K } from "../../../services/simulator/tree/tree-row-tops";

const props = defineProps<{ id: string; to: string; hand: Hand; step: number; x: number; y: number; gap: number; inv: number; off: boolean; /** 幅の上限 (ツリーの座標、TreeCanvas の backCopies。隣の箱・写しへはみ出さない、要望 36b235d4) */ room: number; top?: number; /** 押すと戻り先の手を替える (1 MOD に戻る箱、copyPickOf が戻り先を返す時。S-28n ④ の例外) */ toOrigin?: boolean }>();
defineEmits<{ open: []; hover: [on: boolean]; go: [] }>();
/** 札の幅の上限 (札の座標)。札は inv × CHIP_K で拡げて描くので割り戻す (TreeHandChip の maxW と同じ) */
const maxW = computed(() => `${Math.round(props.room / (props.inv * CHIP_K))}px`);
/** 札の上の青の字を押すと戻り先へ寄る (S-28n ④)。戻り先に手がまだ無い時は札を出さない (TreeCanvas) */
const rows = computed(() => [props.hand.currency, ...props.hand.omens].map((k) => ({ k, icon: handIcon(k), name: handName(k) })));
</script>

<template>
  <!-- 箱の下の縁から写しの札へ青の点線 (↩ の色、sim-rules-end D15) -->
  <div data-tree-back-copy-line class="pointer-events-none absolute z-[4] -translate-x-1/2 border-l-2 border-dashed border-[#5fd0e0]/80" :style="{ left: `${x}px`, top: `${y - gap}px`, height: `${gap}px` }" />
  <button type="button" data-tree-back-copy :data-back-copy-of="id" :data-back-copy-to="to" class="nodrag nopan pointer-events-auto absolute z-[5] flex w-max -translate-x-1/2 flex-col items-center gap-0.5 rounded-2xl border-2 border-dashed border-[#5fd0e0]/80 bg-[#0d181a] px-3 py-1 text-[12px] font-semibold text-[#d6f2f6] shadow-[0_0_12px_rgba(95,208,224,0.45)] hover:bg-[#13252a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9fe3b4]"
    :class="off ? '!pointer-events-none' : ''" :style="{ left: `${x}px`, top: `${y}px`, scale: String(inv * CHIP_K), transformOrigin: 'top center', maxWidth: maxW }"
    :title="toOrigin
      ? tr(`${sameBoxJa()} (${step} 段目) の次の手: ${handLabel(hand!)}。押すと戻り先 (${step} 段目) の箱の手を替える`, `Same box (step ${step}): next craft: ${handLabel(hand!)}. Click to change the craft of the box it returns to (step ${step})`)
      : tr(`${sameBoxJa()} (${step} 段目) の次の手: ${handLabel(hand!)}。押すとこの箱だけの手を決める (戻り先は変わらない)`, `Same box (step ${step}): next craft: ${handLabel(hand!)}. Click to set a craft for this box only (the box it returns to stays as is)`)"
    @click="$emit('open')" @mouseenter="$emit('hover', true)" @mouseleave="$emit('hover', false)">
    <span data-tree-back-copy-tag class="max-w-full truncate rounded-sm bg-[#5fd0e0]/25 px-1.5 text-[10px] leading-4 text-[#a3e6ef] hover:bg-[#5fd0e0]/45" :title="tr(`押すと ${step} 段目の箱へ寄る`, `Click to go to step ${step}`)" @click.stop="!off && $emit('go')">{{ tr(`${sameBoxJa()} (${step} 段目) の次の手`,`Same box (step ${step}): next craft`) }}</span>
    <span v-for="r in rows" :key="r.k" class="flex h-[20px] max-w-full items-center gap-1 whitespace-nowrap"><img v-if="r.icon" :src="r.icon" alt="" class="size-[20px] shrink-0 object-contain" /><span v-else class="size-[20px] shrink-0" /><span class="min-w-0 truncate">{{ r.name }}</span></span>
  </button>
</template>
