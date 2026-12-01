<!--
  TreeBackCopy.vue — (S-142s の但し書き ②、スイッチ annulBack) 枝の端に描いた ↩ の箱の下に、戻り先の箱 (同じ枠) の次の手の札を写して描く。
  緑 = 同じ枠の扱い (乗せると戻り先へ緑の弧)。写しなので木の中身は持たない。押すとこの ↩ の箱の手を決める窓 = 置いた手はこの箱だけの手 (↩ を外す)、戻り先の箱と下は触らない
  ただし 1 MOD に戻る箱 (toOrigin = copyPickOf が戻り先を返す) は押すと戻り先の手を替え、説明もそう出す (S-28n ④ の例外、オーナー 12-01)。
  (S-142s ②、オーナー 11-28「自動で決まった手を編集する際はその枠だけ決めるって話やろ」。前は戻り先の窓が開き、替えると理想手の道が下ごと消えた)。
  オーナー 11-28「分けて戻った際、戻った先の枠の次の手の札まで再現させたいな、変えれんと思われかねん」「そしたら緑同じ枠扱いで綺麗やろ？」(ブラック 196 経由)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { Hand } from "../../../services/simulator/tree/tree-model";
import { handIcon, handLabel, handName } from "./tree-names";
import { tr } from "../../../i18n/lang";
import { CHIP_K } from "../../../services/simulator/tree/tree-row-tops";

const props = defineProps<{ id: string; to: string; hand: Hand | null; step: number; x: number; y: number; gap: number; inv: number; off: boolean; /** 幅の上限 (ツリーの座標、TreeCanvas の backCopies。隣の箱・写しへはみ出さない、要望 36b235d4) */ room: number; top?: number; /** 押すと戻り先の手を替える (1 MOD に戻る箱、copyPickOf が戻り先を返す時。S-28n ④ の例外) */ toOrigin?: boolean }>();
defineEmits<{ open: []; hover: [on: boolean]; go: [] }>();
/** 札の幅の上限 (札の座標)。札は inv × CHIP_K で拡げて描くので割り戻す (TreeHandChip の maxW と同じ) */
const maxW = computed(() => `${Math.round(props.room / (props.inv * CHIP_K))}px`);
/** 戻り先にまだ手が無い時 (hand = null) は手の行の代わりに「まだ手が無い」の 1 行 (S-28n ④。押すと戻り先の手の窓、札の上の緑の字を押すと戻り先へ寄る) */
const rows = computed(() => (props.hand ? [props.hand.currency, ...props.hand.omens] : []).map((k) => ({ k, icon: handIcon(k), name: handName(k) })));
</script>

<template>
  <!-- 箱の下の縁から写しの札へ緑の点線 (同じ枠の線の色) -->
  <div data-tree-back-copy-line class="pointer-events-none absolute z-[4] -translate-x-1/2 border-l-2 border-dashed border-[#6fd08c]/80" :style="{ left: `${x}px`, top: `${y - gap}px`, height: `${gap}px` }" />
  <button type="button" data-tree-back-copy :data-back-copy-of="id" :data-back-copy-to="to" class="nodrag nopan pointer-events-auto absolute z-[5] flex w-max -translate-x-1/2 flex-col items-center gap-0.5 rounded-2xl border-2 border-dashed border-[#6fd08c]/80 bg-[#0f1a12] px-3 py-1 text-[12px] font-semibold text-[#d6f5df] shadow-[0_0_12px_rgba(111,208,140,0.45)] hover:bg-[#16261a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9fe3b4]"
    :class="off ? '!pointer-events-none' : ''" :style="{ left: `${x}px`, top: `${y}px`, scale: String(inv * CHIP_K), transformOrigin: 'top center', maxWidth: maxW }"
    :title="!hand ? tr(`同じ枠 (${step} 段目) にはまだ次の手が無い。押すとその箱の手を決める (上の緑の字を押すとそこへ寄る)`, `The same box (step ${step}) has no next craft yet. Click to set its craft (click the green label to go there)`) : toOrigin
      ? tr(`同じ枠 (${step} 段目) の次の手の写し: ${handLabel(hand!)}。押すと戻り先 (${step} 段目) の箱の手を替える`, `Copy of the next craft of the same box (step ${step}): ${handLabel(hand!)}. Click to change the craft of the box it returns to (step ${step})`)
      : tr(`同じ枠 (${step} 段目) の次の手の写し: ${handLabel(hand!)}。押すとこの箱だけの手を決める (戻り先は変わらない)`, `Copy of the next craft of the same box (step ${step}): ${handLabel(hand!)}. Click to set a craft for this box only (the box it returns to stays as is)`)"
    @click="$emit('open')" @mouseenter="$emit('hover', true)" @mouseleave="$emit('hover', false)">
    <span data-tree-back-copy-tag class="max-w-full truncate rounded-sm bg-[#6fd08c]/25 px-1.5 text-[10px] leading-4 text-[#9fe3b4] hover:bg-[#6fd08c]/45" :title="tr(`押すと ${step} 段目の箱へ寄る`, `Click to go to step ${step}`)" @click.stop="!off && $emit('go')">{{ tr(`同じ枠 (${step} 段目) の次の手`, `Same box (step ${step}): next craft`) }}</span>
    <span v-if="!hand" data-tree-back-copy-unset class="flex h-[20px] items-center whitespace-nowrap text-[#9fe3b4]/80">{{ tr("まだ手が無い", "No craft yet") }}</span>
    <span v-for="r in rows" :key="r.k" class="flex h-[20px] max-w-full items-center gap-1 whitespace-nowrap"><img v-if="r.icon" :src="r.icon" alt="" class="size-[20px] shrink-0 object-contain" /><span v-else class="size-[20px] shrink-0" /><span class="min-w-0 truncate">{{ r.name }}</span></span>
  </button>
</template>
