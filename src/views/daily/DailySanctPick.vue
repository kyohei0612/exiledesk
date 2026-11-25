<!--
  DailySanctPick.vue — 箱の投稿の「聖別あり難易度」(D-14f、スイッチ dailySanctPost)。確かめの画面の狙いのカードの下・ひと言の上に置く。
  チェックを付けると、お題の MOD から 1 つまで「フラクチャーで固定できない MOD」を選べる (「選ばない」も)。選んだ狙いは投稿の時に印 noFrac を付けて送る (DailyPost)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import type { DailyAim } from "./daily-api";

const props = defineProps<{ aims: readonly DailyAim[] }>();
/** チェック (聖別あり難易度にする) */
const on = defineModel<boolean>("on", { default: false });
/** 選んだ狙いの番号 (null = 選ばない) */
const pick = defineModel<number | null>("pick", { default: null });
const chosen = computed(() => (on.value && pick.value != null ? props.aims[pick.value] ?? null : null));
</script>

<template>
  <fieldset data-daily-sanct class="daily-sanct mb-3">
    <label class="daily-sanct-head">
      <input v-model="on" type="checkbox" data-daily-sanct-on />
      <span>{{ tr("聖別あり難易度にする (なくてもよい)", "Make it a Sanctification challenge (optional)") }}</span>
    </label>
    <p class="daily-sanct-sub">{{ tr("付けると、お題の MOD から 1 つ、フラクチャーで固定できない MOD を選べる。", "Pick up to one mod from the challenge that can't be locked in with a fracture.") }}</p>
    <div v-if="on" class="daily-sanct-list" role="radiogroup" :aria-label="tr('フラクチャーできない MOD', 'Mod that cannot be fractured')">
      <label class="daily-sanct-row"><input v-model="pick" type="radio" :value="null" name="daily-sanct" data-daily-sanct-none /><span>{{ tr("選ばない", "None") }}</span></label>
      <label v-for="(a, i) in aims" :key="a.modId + i" class="daily-sanct-row">
        <input v-model="pick" type="radio" :value="i" name="daily-sanct" data-daily-sanct-pick :data-mod="a.modId" /><span>{{ tr(a.ja, a.en) }}</span>
      </label>
      <p v-if="chosen" data-daily-sanct-preview class="daily-sanct-sub mt-1">
        {{ tr(`挑戦の画面の注意書き:「このお題は聖別を入れて組むクラフトです。${chosen.ja} はフラクチャーできません。」`, `Note on the challenge screen: "This topic is meant to be crafted with Sanctification. ${chosen.en} cannot be fractured."`) }}
      </p>
    </div>
  </fieldset>
</template>

<style scoped>
.daily-sanct { border: 1px solid var(--exile-color-border-subtle); border-radius: 4px; padding: 10px 12px; max-width: 640px; }
.daily-sanct-head { display: flex; align-items: center; gap: 8px; font-size: 15px; cursor: pointer; color: var(--exile-color-text-title); }
.daily-sanct-sub { font-size: 13px; opacity: 0.75; margin-top: 4px; }
.daily-sanct-list { display: grid; gap: 4px; margin: 8px 0 0 22px; }
.daily-sanct-row { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; cursor: pointer; }
.daily-sanct-row input { margin-top: 3px; }
.daily-sanct input:focus-visible { outline: 2px solid var(--exile-color-accent-focus); outline-offset: 2px; }
</style>
