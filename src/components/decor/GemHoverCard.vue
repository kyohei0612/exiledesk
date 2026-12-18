<!--
  GemHoverCard.vue — スキルジェム / リネージュサポートの名前にカーソルを乗せた時のカード (2026-09-26)

  オーナー:「スキルジェム関連にも同じように、名前の下に下線で詳細カード、仕組み同じにして」
  「リネージュサポはゲーム内表記くらい詳しく書いて。スキルジェムも同じくらい詳しく」「品質と追加品質は分けて、それぞれ」。
  ジェムの表にある物はゲームの札の並び [[GemCardGame.vue]] (shared-ui U-12u、オーナー 12-16「ゲーム仕様にしてくれ他と同じく」「札の形をゲームに」。
  12-18 にスイッチ gemCardGame を片付け、前の「レベル 1 / 20 / 21 を切り替える札」を外した)。
  中身は [[gem-hover.ts]] (クライアント原本、scripts/build-gem-hover-ja.mjs)。下線からさらに奥へ辿れる ([[RichText.vue]])。
-->
<script setup lang="ts">
import { computed, onMounted } from "vue";
import GameItemCard from "./GameItemCard.vue";
import RichText from "./RichText.vue";
import GemIcon from "./GemIcon.vue";
import { gemHoverOf, loadGemHover } from "../../i18n/gem-hover";
import grantedSkills from "../../data/granted-skills.json";
import { lang, tr } from "../../i18n/lang";
import GemCardGame from "./GemCardGame.vue";

const props = defineProps<{ en: string; x: number; y: number; layerKey: number; pinned: boolean; z: number }>();
onMounted(() => void loadGemHover()); // 言語を切り替えた時は gemHoverOf がその言語の辞書を読み込む

const gem = computed(() => gemHoverOf(props.en));
/** ジェムの表に無い付与スキルは下の小さい札 */
const g2 = computed(() => (grantedSkills as Record<string, { ja: string; dja: string; den: string }>)[props.en] ?? null);
const grantedName = computed(() => (g2.value ? (lang.value === "en" ? props.en : g2.value.ja) : null));
const granted = computed(() => (g2.value ? (lang.value === "en" ? g2.value.den : g2.value.dja) || null : null));
</script>

<template>
  <GemCardGame v-if="gem" :en="en" :x="x" :y="y" :layer-key="layerKey" :pinned="pinned" :z="z" />
  <GameItemCard v-else :show="true" :x="x" :y="y" :name="grantedName ?? en" tone="gem" :width="420" :layer-key="layerKey" :pinned="pinned" :z="z">
    <!-- ジェムの表に無い付与スキル (スピアスロー・レイズシールドなど): ゲームのスキルの表の説明 (granted-skills.json、2026-10-10) -->
    <template v-if="granted">
      <div class="flex justify-center"><GemIcon :en="en" :size="48" class="my-1.5" /></div>
      <p class="g-white text-[13px] leading-relaxed"><RichText :text="granted" /></p>
    </template>
    <p v-else class="g-dim text-[12px]">{{ tr("説明のデータがありません", "No description data") }}</p>
  </GameItemCard>
</template>
