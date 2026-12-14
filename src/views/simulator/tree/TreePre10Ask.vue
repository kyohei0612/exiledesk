<!--
  TreePre10Ask.vue — 1.0 より前のレシピの木を触ろうとした時の案内の窓 (recipe C13、スイッチ pre10View)。
  出す印は tree-pre10.ts の pre10Ask (use-tree の renewOld の頭で立つ)。「新しい版で組み直す」= 同じ品と狙いのまま木を初めから (1 つ戻すで見ていた木へ)。
  Esc・×・後ろを押すは「やめる」(何も変えない)。TreeOverlays.vue に 1 つ置く
-->
<script setup lang="ts">
import ModalShell from "../../../components/ui/ModalShell.vue";
import { tr } from "../../../i18n/lang";
import { useTree } from "./use-tree";
import { freshOf, pre10Ask } from "./tree-pre10";

const t = useTree();
function answer(go: boolean): void {
  pre10Ask.value = false;
  if (go) t.putTree(freshOf(t.doc.value));
}
</script>

<template>
  <ModalShell :open="pre10Ask" :title="tr('1.0 より前のレシピ', 'Pre-1.0 Recipe')" layer="confirm" width="w-full max-w-md" body-class="px-4 py-3" rec="tree-pre10" @close="answer(false)">
    <p data-tree-pre10-ask class="text-[13px] leading-relaxed text-[var(--exile-color-text-secondary)]">
      {{ tr("ゲーム 1.0 より前の決まりで組んだツリーは見るだけです。新しい版で組み直すと、同じベースと狙いのまま、ツリーを初めから作ります (1 つ戻すで今のツリーに戻せます)。",
        "Trees built before game version 1.0 are view-only. Rebuilding starts the tree over with the same base and target mods (Undo brings this tree back).") }}
    </p>
    <template #footer>
      <button type="button" data-tree-pre10-cancel class="g-btn sm ml-auto" @click="answer(false)">{{ tr("やめる", "Cancel") }}</button>
      <button type="button" data-tree-pre10-ok class="g-btn sm" @click="answer(true)">{{ tr("新しい版で組み直す", "Rebuild with current rules") }}</button>
    </template>
  </ModalShell>
</template>
