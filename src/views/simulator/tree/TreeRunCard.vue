<!--
  TreeRunCard.vue — 100 人回しの結果の「沼った場所」と「止まり (予期せぬ狙い MOD)」で同じ形のカード 1 枚 (S-72・S-33e ⑧、スイッチ stopWin、開発版だけ)。
  オーナー 11-25「UI一緒にしてくれ沼と止まり。んで色分けようか沼は紫で止まりは赤でUIは沼のUIに合わせて止まり作ってくれ」「人はちっちゃく数字の右だな流石に統一しといて」。
  左に大きく数字 (単位は数字のすぐ右に小さく、下に小さく「沼る」/「止まり」)・主役 1 行 (slot)・小さい補足 (slot sub)・黄色の 1 行 (slot more)。押すとその箱へ寄る
-->
<script setup lang="ts">
defineProps<{ n: number; unit: string; label: string; tone: "swamp" | "stop" }>();
const emit = defineEmits<{ go: [] }>();
</script>

<template>
  <button type="button" :data-tree-run-card="tone" class="mt-1 flex w-full items-stretch gap-2 rounded border p-1.5 text-left" :class="tone === 'swamp' ? 'border-violet-400/30 bg-violet-950/40 hover:border-violet-300/60' : 'border-red-400/30 bg-red-950/40 hover:border-red-300/60'" @click="emit('go')">
    <span class="flex w-14 shrink-0 flex-col items-center justify-center rounded py-1" :class="tone === 'swamp' ? 'bg-violet-800/55' : 'bg-red-800/55'">
      <span class="flex items-baseline"><span class="text-[20px] font-bold leading-none text-amber-200">{{ n }}</span><span v-if="unit" class="ml-px text-[10px] text-amber-200/80">{{ unit }}</span></span>
      <span class="mt-0.5 text-[10px]" :class="tone === 'swamp' ? 'text-violet-100/90' : 'text-red-100/90'">{{ label }}</span>
    </span>
    <span class="min-w-0 flex-1">
      <span class="block break-words text-[12px] font-bold" :class="tone === 'swamp' ? 'text-violet-50' : 'text-red-50'"><slot /></span>
      <span v-if="$slots.sub" class="block break-words text-[10px]" :class="tone === 'swamp' ? 'text-violet-200/75' : 'text-red-200/75'"><slot name="sub" /></span>
      <span v-if="$slots.more" class="mt-0.5 block text-[11px]" :class="tone === 'swamp' ? 'text-violet-100' : 'text-red-100'"><slot name="more" /></span>
    </span>
  </button>
</template>
