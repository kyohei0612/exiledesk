<!--
  TreeConfirmBar.vue — 木の枠の下の帯の黄色い「? 要確認 n ▸ 次へ」とカード (end A11 ③、案 B、スイッチ stopWin。オーナー 11-25「b」)。
  数えは輪・道ごと (tree-confirm)。「次へ」で 1 つずつその箱へ寄り、帯の上にその輪のカード (見出し・原因) を出し、通る道を照らす (S-201g)。
  「このままでいい」は無い (全部直すまで回せない、sim-rules-run 原則 1・SG-01。ボタンと「✓ 見た」は 12-03 に消した)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../../i18n/lang";
import type { ConfirmGroup } from "../../../services/simulator/tree/tree-confirm";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { closeConfirm, confirmClose, confirmFocus, confirmPath, confirmWords, goOf, shownGroup } from "./confirm-focus";
import { useTree } from "./use-tree";
import TreeRunCard from "./TreeRunCard.vue";

const props = defineProps<{ groups: readonly ConfirmGroup[]; /** 木 (カードの言葉に使う) */ doc: TreeDoc }>();
const t = useTree();
const emit = defineEmits<{ go: [id: string] }>();
const left = computed(() => props.groups.length);
/** 今カードを出している要確認 (-1 = 閉じている) */
const at = ref(-1);
watch(() => props.groups.map((g) => g.key).join("|"), () => { at.value = -1; });
const card = computed(() => (at.value >= 0 ? props.groups[at.value] ?? null : null));
/** 木に描かれている箱か (重ねた兄弟の後ろの箱は描かれない) */
const drawn = (id: string): boolean => !!document.querySelector(`[data-tree-box][data-box-id="${CSS.escape(id)}"]`);
/** カードの要確認 (頭が描かれていなければ、描かれている同じ手の箱を頭に) */
const shown = computed(() => (card.value ? shownGroup(props.doc, card.value, drawn) : null));
const words = computed(() => (shown.value ? confirmWords(props.doc, shown.value, t.aimShort, drawn) : null));
// (end A11 ③・S-201g) カードを開いている間だけ、「次へ」で寄る時に通る道を全部照らす (1 周目 水色・2 周目 橙・止まる箱 赤、オーナー 11-28)。「組むに戻る」で閉じて木全体を明るく戻す。
// カードの「その箱へ」は出さない (帯の「次へ」で寄るので。オーナー 11-28「要確認押したら次へいくからその箱へもいらんしな」)。帯は「要確認 n・次へ」
watch(() => (shown.value ? `${shown.value.key}|${shown.value.head}` : null), (k) => {
  if (!k || !shown.value) { confirmFocus.value = null; return; }
  const p = confirmPath(props.doc, shown.value); confirmFocus.value = { key: k, boxes: p.boxes, look: p.look };
}, { immediate: true });
watch(confirmClose, () => { at.value = -1; });
onBeforeUnmount(() => { confirmFocus.value = null; });
/** 次の要確認へ (順に回る) */
function next(): void {
  const n = props.groups.length;
  if (!n) return;
  const i = (at.value + 1) % n;
  at.value = i;
  emit("go", goOf(shownGroup(props.doc, props.groups[i]!, drawn), drawn));
}
</script>

<template>
  <div data-tree-confirm class="pointer-events-none relative flex items-center">
    <!-- (end A11 ③) 沼るカードと同じ形・止まりと同じ赤 (オーナー 11-27)。左に段、主役、抜けられない訳、ボタン -->
    <div v-if="card && words" data-tree-confirm-card data-confirm-card-v2 class="pointer-events-auto absolute bottom-full left-1/2 mb-2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 rounded-lg bg-[#1d170c]/95 shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
      <button type="button" data-tree-confirm-close class="absolute right-1.5 top-1.5 z-10 rounded px-1 text-[14px] leading-none text-amber-100/50 hover:text-amber-50" :aria-label="tr('閉じる', 'Close')" @click="at = -1; closeConfirm()">✕</button>
      <TreeRunCard plain tone="review" class="!mt-0 !p-2" :n="words.step" :unit="tr('段目', '')" :label="tr('要確認', 'review')">
        <span class="pr-5">{{ tr(`${words.step} 段目 `, `Step ${words.step} `) }}<span class="text-sky-300">{{ words.hand }}</span>{{ words.tail }}</span>
        <!-- (S-201g) 見出しと理由の 1 行だけ。詳細 ①〜③ と直し方は出さない (道は木の照らしで見える。オーナー 11-28「どうせ道ライトアップされるから詳細１－３いらんね削除でいいんじゃないの？」) -->
        <template #more>
          <span data-confirm-why class="block font-bold">{{ words.why }}</span>
        </template>
      </TreeRunCard>
    </div>
    <button type="button" data-tree-confirm-bar :data-left="left" class="pointer-events-auto flex items-center gap-2 whitespace-nowrap rounded-full border-2 py-1 pl-1.5 pr-3 text-[13px] font-bold hover:bg-[#2a2210] border-amber-300 bg-[#1d170c]/95 text-amber-50 shadow-[0_0_16px_rgba(252,211,77,0.4)]"
      :title="tr('最終チェックで分かった止まり・輪 (全部直すまで試走・100 人回すは押せない)。押すと順にその箱へ寄り、通る道を照らす', 'Stops and loops found by the final check (no runs until all are fixed). Click to visit each and light up its path')" @click="next">
      <span class="flex size-5 items-center justify-center rounded-full bg-amber-400 text-[12px] text-[#1d170c]">?</span>
      <span>{{ tr(`要確認 ${left}`, `${left} to review`) }}</span>
      <span class="text-amber-300">{{ tr("・次へ", "· Next") }}</span>
    </button>
  </div>
</template>
