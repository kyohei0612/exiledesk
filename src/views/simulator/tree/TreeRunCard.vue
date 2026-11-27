<!--
  TreeRunCard.vue — 100 人回しの結果の「沼った場所」と「止まり (予期せぬ狙い MOD)」で同じ形のカード 1 枚 (S-72・S-33e ⑧、スイッチ stopWin、開発版だけ)。
  オーナー 11-25「UI一緒にしてくれ沼と止まり。んで色分けようか沼は紫で止まりは赤でUIは沼のUIに合わせて止まり作ってくれ」「人はちっちゃく数字の右だな流石に統一しといて」。
  左に大きく数字 (単位は数字のすぐ右に小さく、下に小さく「沼る」/「止まり」)・主役 1 行 (slot)・小さい補足 (slot sub)・黄色の 1 行 (slot more)。押すとその箱へ寄る
  tone odd = 予測不可 (S-33e ⑨、スイッチ unpredict): 目に優しい茶色 (オーナー 11-25「予測不可は3つめに出して色は茶色にしようか目に優しい」)
-->
<script setup lang="ts">
import { computed } from "vue";

/** plain = 押せる 1 枚でなく中にボタンを置く形 (要確認のカード、スイッチ checkCard)。下の行 (slot foot) にボタンを並べる */
const props = defineProps<{ n: number; unit: string; label: string; tone: "swamp" | "stop" | "odd" | "review"; plain?: boolean }>();
const emit = defineEmits<{ go: [] }>();
/** 色の組 (枠と地・左の数字の地・下の札・主役・補足・黄色の行) */
const TONES = {
  swamp: { box: "border-violet-400/30 bg-violet-950/40 hover:border-violet-300/60", num: "bg-violet-800/55", label: "text-violet-100/90", main: "text-violet-50", sub: "text-violet-200/75", more: "text-violet-100" },
  stop: { box: "border-red-400/30 bg-red-950/40 hover:border-red-300/60", num: "bg-red-800/55", label: "text-red-100/90", main: "text-red-50", sub: "text-red-200/75", more: "text-red-100" },
  // review = 要確認のカード (S-201g): 下の帯と同じ黄色 (amber-300) (オーナー 11-28「紛らわしいから要確認の枠は黄色だな流石にここの色」。止まり / 未設定の赤と分ける)
  review: { box: "border-2 border-amber-300 bg-[#1d170c] shadow-[0_0_16px_rgba(252,211,77,0.4)]", num: "border border-amber-300/70 bg-[#1d170c]", label: "text-amber-300", main: "text-amber-50", sub: "text-amber-100/75", more: "text-amber-100" }, // 下の帯「? 要確認 n ▸ 次へ」と同じ形 (黒い地・黄色の枠と字、オーナー 11-28「下の枠のような形で見た目整えて欲しいかな」)
  odd: { box: "border-[#b08a5e]/30 bg-[#2a1d12]/70 hover:border-[#c9a274]/60", num: "bg-[#6e4c2e]/60", label: "text-[#ead6b8]/90", main: "text-[#f5e8d4]", sub: "text-[#d8bf9c]/75", more: "text-[#eedcc0]" },
} as const;
const c = computed(() => TONES[props.tone]);
</script>

<template>
  <component :is="plain ? 'div' : 'button'" :type="plain ? undefined : 'button'" :data-tree-run-card="tone" class="mt-1 flex w-full items-stretch gap-2 rounded border p-1.5 text-left" :class="c.box" @click="plain || emit('go')">
    <span class="flex min-w-14 shrink-0 flex-col px-1 items-center justify-center rounded py-1" :class="c.num">
      <span class="flex items-baseline"><span class="text-[20px] font-bold leading-none text-amber-200">{{ n }}</span><span v-if="unit" class="ml-px text-[10px] text-amber-200/80">{{ unit }}</span></span>
      <span class="mt-0.5 text-[10px]" :class="c.label">{{ label }}</span>
    </span>
    <span class="min-w-0 flex-1">
      <span class="block break-words text-[12px] font-bold" :class="c.main"><slot /></span>
      <span v-if="$slots.sub" class="block break-words text-[10px]" :class="c.sub"><slot name="sub" /></span>
      <span v-if="$slots.more" class="mt-0.5 block text-[11px]" :class="c.more"><slot name="more" /></span>
      <span v-if="$slots.foot" class="mt-1.5 flex flex-wrap gap-1.5"><slot name="foot" /></span>
    </span>
  </component>
</template>
