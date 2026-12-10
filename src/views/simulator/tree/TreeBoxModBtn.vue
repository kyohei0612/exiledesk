<!--
  TreeBoxModBtn.vue — 箱の側の「MOD 一覧」のボタン (layout J5、スイッチ treeBoxModList)。
  次に打つ手の窓のカードの下 (TreeHandShelf) と、箱の大きい写しの窓 (SimTreePage の data-tree-pop) に置く。
  押すと共通の MOD 一覧の窓がその箱の品で開く (窓は TreeBoxModList)。見るだけで木には何もしない。スイッチが閉じている間は出さない
  品の作れない箱 (当たりの MOD が未定など、見本 sampleOf が作れない) には出さない (layout J5。窓の品の作り方は TreeBoxModList の boxItem と同じ)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../../i18n/lang";
import { craftStage as s } from "../../../state/craft-stage";
import { sampleOf } from "../../../services/simulator/tree/tree-sample";
import { openBoxMods } from "./tree-box-mods";
import { useTree } from "./use-tree";

const props = defineProps<{ boxId: string }>();
const emit = defineEmits<{ opened: [] }>();
const t = useTree();
const made = computed(() => { const d = s.data.value; try { return !!d && !!t.doc.value.boxes[props.boxId] && !!sampleOf(d, t.doc.value, props.boxId, 1).item; } catch { return false; } });
function open(): void { openBoxMods(props.boxId); emit("opened"); }
</script>

<template>
  <button v-if="made" type="button" data-tree-box-modlist class="g-btn sm shrink-0 whitespace-nowrap"
    :title="tr('この箱のアイテムに次の手で付く MOD と確率を見る (見るだけ、ツリーは変わらない)', 'See which mods the next craft can roll on this box’s item, with odds (view only; the tree does not change)')"
    @click.stop="open">{{ tr("MOD 一覧", "Mod list") }}</button>
</template>
