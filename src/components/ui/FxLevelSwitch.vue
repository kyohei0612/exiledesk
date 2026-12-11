<script setup lang="ts">
/**
 * FxLevelSwitch.vue — 木の動きの強さ「動き 強 ▾」(スイッチ treeFx、12-11 デザイン部長)。置き場は木の寄せ引きの列 (TreeCanvasTools、シミュの係が置く)。
 * 強 = 揺れ・火花・はっきり光る (既定、オーナー 12-11「一旦モリモリでおけ」) / 弱 = 揺れなし・火花少なめ / 切 = 動かさない (水位と札の縁は出す)。
 * 動きを減らす設定では切のまま選べない。部品 web/tree-fx.ts は動的に読む (スイッチが閉じた本番の作りに入れない)。
 */
import { onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import type { FxLevel } from "../../web/tree-fx";

const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
const v = ref<FxLevel>("strong");
let fx: typeof import("../../web/tree-fx") | null = null;
onMounted(async () => { fx = await import("../../web/tree-fx"); v.value = fx.fxLevel(); });
const set = (x: FxLevel): void => { v.value = x; fx?.setFxLevel(x); };
const LABEL: Record<FxLevel, [string, string]> = { strong: ["強", "High"], soft: ["弱", "Low"], off: ["切", "Off"] };
</script>

<template>
  <label data-tree-fx-level class="tap-y relative flex h-8 items-center gap-1 rounded-full border border-[color:var(--exile-color-border-subtle)] bg-[color:var(--exile-color-bg-canvas)] pl-3 pr-2 text-[12px] text-[color:var(--exile-color-text-secondary)]"
    :title="quiet ? tr('動きを減らす設定なので切', 'Off (reduced motion is on)') : tr('木の動きの強さ (強: 揺れ・火花 / 弱: 控えめ / 切: 動かさない)', 'Tree animation (High: shake and sparks / Low: subtle / Off: none)')">
    <span>{{ tr("動き", "Motion") }}</span>
    <select :value="quiet ? 'off' : v" :disabled="quiet" class="cursor-pointer appearance-none bg-transparent pr-3 font-bold text-[color:var(--exile-color-accent-focus)] outline-none" :aria-label="tr('木の動きの強さ', 'Tree animation strength')" @change="set(($event.target as HTMLSelectElement).value as FxLevel)">
      <option v-for="k in (['strong', 'soft', 'off'] as FxLevel[])" :key="k" :value="k">{{ tr(LABEL[k][0], LABEL[k][1]) }}</option>
    </select>
    <span aria-hidden="true" class="pointer-events-none absolute right-2 text-[10px] text-[color:var(--exile-color-accent-focus)]">▾</span>
  </label>
</template>
