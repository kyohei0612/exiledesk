<!--
  TreeBackClear.vue — 手の窓の「この手を消す」の隣の「戻りを外す (… をやめる)」(S-142s3、スイッチ boxHandOff)。
  箱 (枠) の × を出さない代わりに、この手の結果の箱のうち、人が引いた ↩ と緑の手の札の出ない戻る箱 (前は水色の行の右に × があった物) の戻りをここで外す。
  外すのは前の × と同じ setBack(null) (人の × の印 noAutoBack が立つ。1 つ戻すで戻せる)。オーナー 11-29「手の札消すだけだし枠にはばつもいらない」、ブラック 201 の案
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../../i18n/lang";
import { setBack } from "../../../services/simulator/tree/tree-model";
import { SAME_HI } from "../../../services/simulator/tree/tree-outcome";
import { annulBackBox, drawnBackOf } from "../../../services/simulator/tree/tree-strip-fold";
import { backAllOn } from "../../../services/simulator/tree/tree-last-one";
import { boxHandOff } from "../../../services/simulator/tree/tree-chip-under";
import { backLabelOf } from "./tree-fail";
import { useTree } from "./use-tree";

const props = defineProps<{ boxId: string }>();
const t = useTree();
/** 外せる戻り = この手の結果の箱で ↩ を持ち、同格以上の箱でなく、人が引いた ↩ (緑の札の有無によらず) か緑の札の出ない自動の戻る箱 */
const backs = computed(() => {
  if (!boxHandOff()) return [];
  const d = t.doc.value, outs = d.boxes[props.boxId]?.outs ?? [];
  return outs.flatMap((id) => {
    const b = d.boxes[id];
    if (!b?.back || (b.out === "blocked" && b.junkKey === SAME_HI)) return [];
    if (b.autoBack) { // 自動の戻りは、手の札の「↩ n 段目へ」に畳んだ物と緑の手の札が下に出る戻る箱 (札で分かる、S-28n ④) を除く
      const drawn = backAllOn() && annulBackBox(d, id), to = drawn ? drawnBackOf(d, id) : null;
      if (!drawn || (to && d.boxes[to]?.hand)) return [];
    }
    return [{ id, label: backLabelOf(d, b) }];
  });
});
</script>

<template>
  <button v-for="x in backs" :key="x.id" type="button" data-tree-back-clear :data-box-id="x.id" class="g-btn sm self-start"
    :title="tr('この手の結果の箱の戻りの矢印を外す (箱に ＋ が出て次の手を選べる。1 つ戻すで戻せる)', 'Remove the return arrow of this craft’s result box (the box gets a + for the next craft; Undo restores)')"
    @click="t.edit((d) => setBack(d, x.id, null))">{{ tr(`戻りを外す (${x.label})`, `Remove return (${x.label})`) }}</button>
</template>
