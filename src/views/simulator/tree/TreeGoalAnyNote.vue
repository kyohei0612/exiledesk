<!--
  TreeGoalAnyNote.vue — 完成形のカードの下の 1 行 (S-22h ①、スイッチ orAimNote): 「いずれかの元素耐性」は 2 つ目・3 つ目も木の手の窓で狙える (S-10h ⑧)。
  猫ごたつさんの要望 ② = 完成形の「いずれか」は 1 行だけで、2 つ狙えることが読めなかった。置いた本が 3 本の時・デイリーのお題の木は出さない
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../../i18n/lang";
import { flag, type Flag } from "../../../web/release-flags"; // orAimNote の表の行はデザインの持ち場なので足すまで as Flag
import { eleDailyOn } from "../../../services/simulator/tree/tree-ele-any";
import { useTree } from "./use-tree";

const props = defineProps<{ big?: boolean }>();
const t = useTree();
const on = computed(() => { const n = t.goals.value.filter((a) => a.anyEle).length; return flag("orAimNote" as Flag) && n > 0 && n < 3 && !eleDailyOn(t.doc.value); });
</script>

<template>
  <p v-if="on" data-tree-goal-any-note class="mt-1.5 rounded border-l-2 border-amber-400/70 bg-amber-400/[.08] px-2 py-1 leading-snug text-amber-100/90" :class="props.big ? 'text-[13px]' : 'text-[12px]'">{{ tr("いずれかの元素耐性は 2 つ目・3 つ目も狙える: 木の「次に打つ手」の窓で ☑ (段はこの行と同じ)。付いた箱で「完成」を押す", "Any Elemental Resistance can be aimed for a 2nd / 3rd time: tick it in the tree's \"next craft\" window (same tier as this line), then press \"Done\" on the box where it landed") }}</p>
</template>
