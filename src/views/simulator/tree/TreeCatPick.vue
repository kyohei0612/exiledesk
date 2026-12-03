<!--
  TreeCatPick.vue — 木の途中の手の窓のカタリスト (S-31b、本番の要望 18774cd7・10-29 オーナー「手の途中でカタリストが付けれないね」)。
  持っていない時: 「カタリスト」の札 (このアイテムに打てる物だけ、エンジンの useReason)。押すと持つ。
  持っている時: 品質の上限まで上げる 1 手の一行 (上限 = 今の品質の上限 maxQualityOf)。「何 % まで」の欄は無い (sim-rules-hand E3・B11、オーナー 12-03「A」。前は「品質を n % まで」の欄があった)。
  種類は窓の上のカタリストの札で替える (TreeHandShelf)
-->
<script setup lang="ts">
import { computed } from "vue";
import { maxQualityOf, useReason, type StageItem } from "../../../services/craft-stage/engine";
import { craftStage as s } from "../../../state/craft-stage";
import { TREE_CATALYSTS, isCatalyst } from "../../../services/simulator/tree/tree-hands";
import { handName } from "./tree-names";
import { tr } from "../../../i18n/lang";
import { shelfCardOff, shelfCardOn } from "./use-shelf-card";

const props = defineProps<{ item: StageItem | null; held: string | null }>();
const emit = defineEmits<{ hold: [key: string] }>();
/** このアイテムに打てるカタリスト (無ければ札を出さない) */
const usable = computed(() => { const d = s.data.value, it = props.item; return d && it ? TREE_CATALYSTS.filter((k) => !useReason(d, it, k)) : []; });
const max = computed(() => (props.item ? maxQualityOf(props.item) : 0));
const now = computed(() => props.item?.catalystQuality ?? 0);
</script>

<template>
  <p v-if="isCatalyst(held ?? '')" data-tree-cat-to class="text-[12px]">{{ tr(`品質を上限 (${max}%) まで上げる (今 ${now}%)`, `Raise quality to the max (${max}%, now ${now}%)`) }}</p>
  <button v-else-if="usable.length" type="button" data-tree-cat-hold class="g-btn sm self-start" :aria-label="tr(`カタリストで品質を上限まで上げる (結果は 1 箱、費用は打った個数)。種類: ${usable.map(handName).join(' / ')}`, `Raise quality to the max with a catalyst (one result box; cost = catalysts used)`)" @mouseenter="shelfCardOn($event, usable[0]!, item)" @mouseleave="shelfCardOff()" @click="shelfCardOff(); emit('hold', usable[0]!)">{{ tr("カタリスト (品質を上げる)", "Catalyst (raise quality)") }}</button>
</template>
