<!--
  StageRoutesIntro.vue — スパムシミュレーターの最初の画面 (狙いを選ぶ前。2026-10-19 オーナー「最初の画面はこれでおｋ、こっちのがかわいい」
  「もっと情報多くていい、大きくしていいし文字もアイコンも」「AI の UI みたい。PoE2 の雰囲気出した UI で」)。
  ゲームの部品だけで組む: 今のアイテムはアイテムの額 (.g-item)、道はカレンシーの説明のカード (styles/poe-card.css) で、
  上にカレンシーの絵を棚の枠 (.g-slot) に入れて (12-26 に高貴を外して 2 つ)、始めの状態 = 性能の行、打ち方 = MOD の青い行、等級 = 棚の枠。下の真ん中に嵌めるルーン (StageRouteRunes) と選ぶボタン
-->
<script setup lang="ts">
import { baseArt } from "../../components/art/base-art";
import { computed } from "vue";
import { craftStage as s, iconOf } from "../../state/craft-stage";
import { tr } from "../../i18n/lang";
import { routeKey, type Grade, type RouteKind } from "../../services/craft-stage/engine";
import StageRouteRunes from "./StageRouteRunes.vue";
import StageRoutePick from "./StageRoutePick.vue";
import { spamPick, spamPickable, type SpamRoute } from "../../state/emulator/spam-pick";

type Route = { route: SpamRoute; ja: string; en: string; main: string; grades: string[]; start: [string, string]; steps: Array<{ ja: string; en: string }> };
defineProps<{ routes: Route[]; runs: string; picked: readonly string[]; required: readonly string[] }>();
const emit = defineEmits<{ pick: []; runes: [ids: string[]] }>();
const GRADE: Record<string, [string, string]> = { base: ["無印", "Regular"], greater: ["上級", "Greater"], perfect: ["完全", "Perfect"] };
const art = computed(() => (s.item.value ? baseArt(s.item.value.base) : null));
const ilvl = computed(() => s.item.value?.itemLevel ?? s.itemLevel.value);
</script>

<template>
  <div data-routes-intro class="g-panel px-6 py-6 max-md:px-3">
    <!-- 今のアイテム (アイテムの額) -->
    <div class="flex flex-wrap items-center justify-center gap-5">
      <div v-if="art" class="g-item grid size-28 place-items-center bg-black/60"><img :src="art" alt="" class="max-h-full max-w-full object-contain" draggable="false" /></div>
      <div class="text-center">
        <p class="g-antique text-[12px] tracking-[0.3em] text-[var(--exile-color-text-tertiary)]">{{ tr("このアイテムで比べる", "Comparing on") }}</p>
        <p class="g-brush text-[28px] text-[var(--exile-color-text-title)] [text-shadow:0_2px_2px_#000] max-md:text-[21px]">{{ tr(s.item.value?.baseJa ?? s.base.value, s.item.value?.base ?? s.base.value) }}</p>
        <p class="g-antique text-[14px] text-[var(--exile-color-text-secondary)]">{{ tr("アイテムレベル", "Item level") }}: <span class="text-white">{{ ilvl }}</span></p>
      </div>
    </div>

    <!-- 2 つの道 (カレンシーの説明のカード。高貴は 12-26 に外した)。下に回す / 回さないと人数 (PC だけ、M-61) -->
    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <div v-for="r in routes" :key="r.route" class="flex flex-col items-center">
        <span class="g-slot z-10 -mb-5 grid size-[88px] place-items-center"><img :src="iconOf(r.main)" alt="" class="size-[72px] object-contain" /></span>
        <article class="poe-card w-full flex-1 pt-4" :class="spamPickable && !spamPick[r.route].on ? 'opacity-50' : ''">
          <div class="poe-card-head"><p class="poe-card-name">{{ tr(r.ja, r.en) }}</p></div>
          <div class="poe-card-body">
            <p class="poe-prop">{{ tr("始めの状態", "Start") }}: <b>{{ tr(...r.start) }}</b></p>
            <div class="poe-sep" />
            <p v-for="(st, i) in r.steps" :key="i" class="poe-mod text-[13px] leading-snug [&+&]:mt-1">{{ tr(st.ja, st.en) }}</p>
            <div class="poe-sep" />
            <p class="poe-prop mb-1">{{ tr("比べる等級", "Grades compared") }}</p>
            <div class="flex justify-center gap-2">
              <span v-for="g in r.grades" :key="g" class="flex flex-col items-center gap-0.5">
                <span class="g-slot grid size-12 place-items-center"><img :src="iconOf(routeKey(r.route as RouteKind, g as Grade))" alt="" class="size-10 object-contain" /></span>
                <span class="poe-desc text-[12px]">{{ tr(GRADE[g]![0], GRADE[g]![1]) }}</span>
              </span>
            </div>
          </div>
        </article>
        <StageRoutePick v-if="spamPickable" class="mt-2 justify-center" :route="r.route" />
      </div>
    </div>

    <!-- 嵌めるルーンと「狙う MOD を選ぶ」は真ん中下 (使い方のカードは外した。2026-10-19 オーナー「これいらんかも、真ん中下に配置した方がシンプル」) -->
    <div class="mt-6 flex flex-col items-center gap-5">
      <StageRouteRunes :picked="picked" :required="required" @change="emit('runes', $event)" />
      <button type="button" data-routes-pick data-to-top-avoid class="g-btn-red min-h-14 w-full max-w-[22rem] text-[17px]" @click="emit('pick')">{{ tr("狙う MOD を選ぶ", "Pick a target mod") }}</button>
      <p class="text-[12px] text-[var(--exile-color-text-tertiary)]">{{ tr(`各道 ${runs}。値段は今の相場、ベース代と始めの状態を作る費用は入れない`, `${runs} per route. Current prices; base and start-state costs not included`) }}</p>
    </div>
  </div>
</template>

<style src="../../styles/poe-card.css"></style>
