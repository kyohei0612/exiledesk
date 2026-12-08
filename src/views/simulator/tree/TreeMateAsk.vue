<!--
  TreeMateAsk.vue — 手を替える時の「ほかの同じ箱も変更しますか」の窓 (run E9、スイッチ mateAsk、オーナー 12-08)。
  聞くかどうかと数は tree-mate-ask.ts。TreeOverlays.vue に 1 つ置く。Esc・×・後ろを押すは「やめる」(何も変えない)
-->
<script setup lang="ts">
import ModalShell from "../../../components/ui/ModalShell.vue";
import { tr } from "../../../i18n/lang";
import { answerMates, mateAsk, mateAskText } from "./tree-mate-ask";
</script>

<template>
  <ModalShell :open="!!mateAsk" :title="tr('ほかの同じ箱も変更しますか？', 'Change the other same boxes too?')" layer="confirm" width="w-full max-w-md" body-class="px-4 py-3" rec="tree-mate-ask" @close="answerMates(null)">
    <p data-tree-mate-ask class="text-[13px] leading-relaxed text-[var(--exile-color-text-secondary)]">{{ mateAskText(mateAsk?.mates ?? 0, mateAsk?.hands ?? 0) }}</p>
    <template #footer>
      <button type="button" data-tree-mate-no class="g-btn sm ml-auto" @click="answerMates(false)">{{ tr("いいえ (この箱だけ)", "No (this box only)") }}</button>
      <button type="button" data-tree-mate-yes class="g-btn sm" @click="answerMates(true)">{{ tr("はい", "Yes") }}</button>
    </template>
  </ModalShell>
</template>
