<!--
  StageReforgePanel.vue — 1.0 のフォージマーク・ブラッドマークの「リフォージ」(M-18c、開発版 flag mark100)。
  冒涜の発現 (RevealPanel.vue) と同じ所・同じ作り: 上に紋章 (持っている / 印を付けた素材の絵)、出るたびに光が走る、印の MOD (元の文と段の札) を濃い札で並べ、下の「リフォージ」(鍵 REFORGE) で打つ。
  色は 1.0 のリーグ (城) に合わせて白い石・銀・淡い金 (オーナー 12-09「今回城がテーマだから白っぽく。んで冒涜みたいにおしゃれに」)。ボタンはゲームの作業台の REFORGE と同じ赤。
  印を付けるのはアイテムのカードの MOD (CraftStage.vue)、状態は state/emulator/forge-pick.ts。
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { modText, tr } from "../../i18n/lang";
import { forgeKey, forgePending, forgeReforge, forgeShown, forgeWhy } from "../../state/emulator/forge-pick";
import { craftStage, iconOf, nameOf } from "../../state/craft-stage";
import { markKey } from "../../services/craft-stage/apply-mark";
import { markWord } from "./use-forge-rows";

/** 上の紋章: 持っている素材、無ければ待っている印の素材 */
const emblem = computed((): string | null => {
  const k = forgeKey.value ?? (forgePending.value[0]?.markBy ? markKey(forgePending.value[0].markBy) : null);
  return k ? iconOf(k) || null : null;
});
/** 印が増減するたびに光を走らせる (発現の欄と同じ) */
const wave = ref(0);
watch(() => forgePending.value.length, () => { wave.value++; });
</script>

<template>
  <section v-if="forgeShown && !craftStage.replay.value" data-reforge-panel class="castle-panel mt-7 w-[380px] max-md:w-full px-3 pb-3 pt-5">
    <img v-if="emblem" :src="emblem" alt="" aria-hidden="true" class="castle-emblem pointer-events-none absolute -top-[30px] left-1/2 size-12 -translate-x-1/2 object-contain" />
    <span :key="`sweep-${wave}`" class="castle-sweep pointer-events-none absolute inset-0" aria-hidden="true" />
    <p class="castle-title mb-0.5 text-center font-display text-[13px] tracking-[0.12em]">{{ tr("リフォージの作業台", "Reforging Bench") }}</p>
    <p class="mb-2 text-center text-[11px] italic text-[#4a4538]">
      <template v-if="forgeKey">{{ nameOf(forgeKey) }} · </template>{{ tr("印の MOD をリフォージで固定する", "Reforge to fracture the marked modifiers") }}
    </p>
    <div :key="`list-${wave}`" class="space-y-1">
      <p v-for="(m, i) in forgePending" :key="m.modId" :style="{ '--i': i }" data-reforge-picked class="castle-row flex items-center gap-2 px-2 py-1.5 text-center text-[13px] leading-snug">
        <span class="w-8 shrink-0 text-left text-[12px] font-bold tabular-nums" :class="m.side === 'prefix' ? 'text-[#e0846a]' : 'text-[#6aa8e8]'">{{ m.side === "prefix" ? "P" : "S" }}{{ (m.tierName ?? "").replace(/^T/, "") }}</span>
        <span class="castle-text min-w-0 flex-1">{{ modText(m) }}</span>
        <span class="castle-mark shrink-0 px-1.5 text-[9px] tracking-wider">{{ markWord(m) }}</span>
      </p>
      <p v-if="!forgePending.length" class="castle-empty px-2 py-2 text-center text-[12px] italic">{{ tr("アイテムの MOD を押して印を付ける", "Click a modifier on the item to mark it") }}</p>
    </div>
    <p v-if="forgeWhy && forgePending.length" data-reforge-why class="mt-1.5 text-center text-[11px] font-bold text-[#8a1c14]">{{ forgeWhy }}</p>
    <div class="mt-2 flex items-center justify-center">
      <button type="button" data-reforge-confirm class="g-btn-red min-h-9 min-w-[140px] justify-center px-4 text-[14px] tracking-[0.12em] max-md:min-h-11" :disabled="!!forgeWhy" :title="forgeWhy ?? undefined" @click="forgeReforge">{{ tr("リフォージ", "Reforge") }}</button>
    </div>
  </section>
</template>

<style scoped>
/* 城の白い石の窓: 地は淡い石の色 (上が明るく下へ灰に)、縁はゲームの枠 (frame.webp) を銀に抜いた物、外に淡い白の光 */
.castle-panel {
  position: relative;
  border-radius: 4px;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0) 60%),
    repeating-linear-gradient(0deg, rgba(90, 82, 66, 0.05) 0 2px, rgba(0, 0, 0, 0) 2px 26px),
    linear-gradient(180deg, #efebe1 0%, #d8d2c3 55%, #b9b2a1 100%);
  box-shadow: 0 0 0 1px #5d5647, 0 0 0 3px #e9e3d2, 0 0 0 4px #7d7560, 0 18px 40px rgba(0, 0, 0, 0.6), 0 0 30px rgba(245, 236, 210, 0.22);
}
.castle-panel::before {
  content: ""; position: absolute; inset: -10px; pointer-events: none;
  border: 14px solid transparent; border-image: url("/ui-art/frame.webp") 76 / 24px / 0 round;
  filter: grayscale(1) brightness(1.75) contrast(0.95); opacity: 0.85;
}
.castle-emblem { filter: drop-shadow(0 0 8px rgba(255, 245, 220, 0.85)); }
.castle-title { color: #3a3326; text-shadow: 0 1px 0 rgba(255, 255, 255, 0.8), 0 0 8px rgba(214, 186, 120, 0.55); }
/* 印の MOD の札: 濃い地に銀の縁 (発現の候補と同じ組み)、字は白っぽい淡い金 */
.castle-row { border: 1px solid #8f8a7c; border-radius: 3px; background: linear-gradient(180deg, rgba(20, 19, 17, 0.92), rgba(6, 6, 6, 0.92)); color: #eee7d6; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06), 0 0 8px rgba(240, 230, 205, 0.25); }
.castle-text { animation: castle-in 0.45s ease-out both; animation-delay: calc(0.08s + var(--i, 0) * 0.08s); }
/* 札の小さな赤い帯 (品の中の FORGEMARKED の行と同じ色) */
.castle-mark { border-radius: 2px; color: #ece2f6; font-variant: small-caps; background: linear-gradient(90deg, #4a0a0a, #a8161c 50%, #4a0a0a); }
.castle-empty { border: 1px dashed #8f8a7c; border-radius: 3px; color: #5a5446; background: rgba(255, 255, 255, 0.25); }
@keyframes castle-in {
  0% { opacity: 0; color: #fffbe8; text-shadow: 0 0 10px rgba(255, 248, 220, 0.95); }
  25% { opacity: 1; color: #fffbe8; text-shadow: 0 0 10px rgba(255, 248, 220, 0.95); }
  100% { opacity: 1; color: inherit; text-shadow: none; }
}
/* 下から上へ走る白い光 (発現の欄の黄緑の光と同じ動き) */
.castle-sweep { overflow: hidden; border-radius: inherit; }
.castle-sweep::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(0deg, rgba(255, 252, 240, 0) 0%, rgba(255, 252, 240, 0.45) 50%, rgba(255, 252, 240, 0) 100%);
  transform: translateY(100%); animation: castle-sweep 0.45s ease-out both;
}
@keyframes castle-sweep { from { transform: translateY(100%); } to { transform: translateY(-100%); } }
@media (prefers-reduced-motion: reduce) { .castle-text, .castle-sweep::after { animation: none; } }
</style>
