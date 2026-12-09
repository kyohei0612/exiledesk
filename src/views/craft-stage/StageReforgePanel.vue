<!--
  StageReforgePanel.vue — 1.0 のフォージマーク・ブラッドマークの「リフォージ」(M-18c、開発版 flag mark100)。
  冒涜の発現 (RevealPanel.vue) と同じ所・同じ形: 印の付いた MOD (品の StageMod.mark) を並べ、下の「リフォージ」(鍵 REFORGE) で打つ。色はゲームの印の帯の赤〜橙。
  オーナー 12-09「冒涜の発現みたいな感じでリフォージってボタンに変えたらいいのでは」「リフォージマークはオレンジ色のゲーム仕様で」。
  選ぶのはアイテムのカードの MOD (CraftStage.vue)、状態は state/emulator/forge-pick.ts。
-->
<script setup lang="ts">
import { modText, tr } from "../../i18n/lang";
import { forgeKey, forgePending, forgeReforge, forgeShown, forgeWhy } from "../../state/emulator/forge-pick";
import { craftStage, nameOf } from "../../state/craft-stage";
</script>

<template>
  <section v-if="forgeShown && !craftStage.replay.value" data-reforge-panel class="forge-panel relative mt-5 w-[380px] max-md:w-full rounded border px-2 pb-2 pt-3">
    <p class="mb-1.5 text-center font-display text-[12px] tracking-wider text-[#ffb27a] [text-shadow:0_0_6px_rgba(255,110,40,0.6)]">
      {{ tr("リフォージ — 印の MOD を固定する", "Reforge — fix the marked modifiers") }}
    </p>
    <p v-if="forgeKey" class="mb-1.5 text-center text-[11px] text-white/55">{{ nameOf(forgeKey) }} · {{ tr("アイテムの MOD を押して印 (もう一度で外す)", "Click a mod on the item to mark it (again to unmark)") }}</p>
    <div class="space-y-1">
      <p
        v-for="m in forgePending"
        :key="m.modId"
        data-reforge-picked
        class="flex items-center gap-2 rounded border border-[#c2551e] bg-black/80 px-2 py-1.5 text-center text-[13px] leading-snug text-[#f3d2b8] shadow-[0_0_10px_rgba(230,100,30,0.35)]"
      >
        <span class="w-8 shrink-0 text-left text-[12px] font-bold tabular-nums" :class="m.side === 'prefix' ? 'text-[#e0846a]' : 'text-[#6aa8e8]'">{{ m.side === "prefix" ? "P" : "S" }}{{ (m.tierName ?? "").replace(/^T/, "") }}</span>
        <span class="min-w-0 flex-1">{{ modText(m) }}</span>
        <span class="forge-band shrink-0 rounded-sm px-1 text-[9px] font-bold tracking-wider text-white">{{ m.mark === "bloodmark" ? tr("ブラッドマーク", "BLOODMARKED") : tr("フォージマーク", "FORGEMARKED") }}</span>
      </p>
      <p v-if="!forgePending.length" class="rounded border border-dashed border-[#6b3a1e] px-2 py-2 text-center text-[12px] text-white/45">{{ tr("まだ選んでいない", "Nothing marked yet") }}</p>
    </div>
    <p v-if="forgeWhy && forgePending.length" data-reforge-why class="mt-1.5 text-center text-[11px] text-rose-300">{{ forgeWhy }}</p>
    <div class="mt-1.5 flex items-center justify-center">
      <button type="button" data-reforge-confirm class="g-btn sm min-w-[120px] justify-center" :disabled="!!forgeWhy" :title="forgeWhy ?? undefined" @click="forgeReforge">{{ tr("リフォージ", "Reforge") }}</button>
    </div>
  </section>
</template>

<style scoped>
/* ゲームの印の帯 (品の下の赤〜橙の「FORGEMARKED」、docs/org/research/notes/forge-icons/scene-icyveins-reforging-tooltip-crop.jpg) に寄せる */
.forge-panel { border-color: #7a3414; background: linear-gradient(180deg, rgba(60, 22, 8, 0.92), rgba(24, 10, 4, 0.95)); box-shadow: 0 0 14px rgba(220, 90, 30, 0.25) inset; }
.forge-band { background: linear-gradient(90deg, #9c1f12, #e0661e); }
</style>
