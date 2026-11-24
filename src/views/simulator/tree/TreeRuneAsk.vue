<!--
  TreeRuneAsk.vue — 最終チェックで刺し忘れのルーンが見つかった時の窓 (S-201d)。中身と動きは tree-rune-ask.ts。TreeOverlays.vue に 1 つ置く。
  見た目は削減の手の窓 (TreeLaneAsk) と同じ。Esc・×・後ろを押すは「そのまま」(印は残る)
-->
<script setup lang="ts">
import ModalShell from "../../../components/ui/ModalShell.vue";
import { tr } from "../../../i18n/lang";
import { answerRune, runeAsk, runeAskText } from "./tree-rune-ask";
</script>

<template>
  <ModalShell :open="!!runeAsk" :title="tr('ルーンの刺し忘れ', 'Missing rune')" layer="confirm" width="w-full max-w-md" body-class="px-4 py-3" rec="tree-rune-ask" @close="answerRune(false)">
    <p data-tree-rune-ask class="text-[13px] leading-relaxed text-[var(--exile-color-text-secondary)]">{{ runeAskText(runeAsk?.n ?? 0, runeAsk?.names ?? "", runeAsk?.aim) }}</p>
    <template #footer>
      <button type="button" data-tree-rune-keep class="g-btn sm ml-auto" @click="answerRune(false)">{{ tr("そのまま", "Leave as is") }}</button>
      <button type="button" data-tree-rune-put class="g-btn sm" @click="answerRune(true)">{{ tr("入れる", "Add") }}</button>
    </template>
  </ModalShell>
</template>
