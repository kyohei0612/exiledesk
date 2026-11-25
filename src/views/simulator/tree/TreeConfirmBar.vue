<!--
  TreeConfirmBar.vue — 木の枠の下の帯の黄色い「? 要確認 n ▸ 次へ」とカード (S-201 ③、案 B、スイッチ stopWin。オーナー 11-25「b」)。
  数えは輪・道ごと (tree-confirm)。「次へ」で 1 つずつその箱へ寄り、帯の上にその輪のカード (見出し・原因・その箱へ / 手を開いて ☑ を付ける / このままでいい) を出す。
  「このままでいい」を全部押すと合格になり「100 人回す」が押せる (use-tree-check の passed)。押した物は「✓ 見た」で薄く残る
-->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { tr } from "../../../i18n/lang";
import type { ConfirmGroup } from "../../../services/simulator/tree/tree-confirm";

const props = defineProps<{ groups: readonly ConfirmGroup[]; acked: ReadonlySet<string> }>();
const emit = defineEmits<{ go: [id: string]; hand: [id: string]; ack: [key: string] }>();
const left = computed(() => props.groups.filter((g) => !props.acked.has(g.key)).length);
/** 今カードを出している要確認 (-1 = 閉じている) */
const at = ref(-1);
watch(() => props.groups.map((g) => g.key).join("|"), () => { at.value = -1; });
const card = computed(() => (at.value >= 0 ? props.groups[at.value] ?? null : null));
const seen = computed(() => !!card.value && props.acked.has(card.value.key));
/** 次の要確認へ (まだ見ていない物を先に。全部見たら順に回る) */
function next(): void {
  const n = props.groups.length;
  if (!n) return;
  let i = (at.value + 1) % n;
  for (let k = 0; k < n && left.value && props.acked.has(props.groups[i]!.key); k++) i = (i + 1) % n;
  at.value = i;
  emit("go", props.groups[i]!.head);
}
function keep(): void {
  if (!card.value) return;
  emit("ack", card.value.key);
  if (left.value > 1) next(); else at.value = -1;
}
</script>

<template>
  <div data-tree-confirm class="pointer-events-none relative flex items-center">
    <div v-if="card" data-tree-confirm-card :data-seen="seen ? '' : undefined" class="pointer-events-auto absolute bottom-full left-1/2 mb-2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 rounded-lg border bg-[#1d170c]/95 px-3.5 py-2.5 text-left shadow-[0_6px_24px_rgba(0,0,0,0.55)]" :class="seen ? 'border-amber-200/20' : 'border-amber-300/60'">
      <div class="flex items-start gap-2">
        <p class="min-w-0 flex-1 text-[13px] font-bold leading-snug" :class="seen ? 'text-amber-100/55' : 'text-amber-50'">
          {{ card.title }}<span v-if="seen" class="ml-1.5 text-[12px] font-normal text-emerald-300/80">{{ tr("✓ 見た", "✓ Seen") }}</span>
        </p>
        <button type="button" data-tree-confirm-close class="-mr-1 -mt-0.5 shrink-0 rounded px-1 text-[14px] leading-none text-amber-100/50 hover:text-amber-50" :aria-label="tr('閉じる', 'Close')" @click="at = -1">✕</button>
      </div>
      <p class="mt-1 text-[12px] leading-snug" :class="seen ? 'text-amber-100/45' : 'text-amber-100/85'"><span class="font-bold text-amber-300">{{ tr("原因: ", "Why: ") }}</span>{{ card.why }}</p>
      <div v-if="!seen" class="mt-2 flex flex-wrap gap-1.5">
        <button type="button" data-tree-confirm-go class="g-btn sm" @click="emit('go', card.head)">{{ tr("その箱へ", "Go to box") }}</button>
        <button v-if="card.aimBox" type="button" data-tree-confirm-hand class="g-btn sm" @click="emit('hand', card.aimBox)">{{ tr("手を開いて ☑ を付ける", "Open the craft and tick a target") }}</button>
        <button type="button" data-tree-confirm-keep class="g-btn sm" :title="tr('この輪を残したまま回せるようにする (回した結果の沼った場所に出る)', 'Keep this loop and allow running (it shows up where runs got stuck)')" @click="keep">{{ tr("このままでいい", "Keep as is") }}</button>
      </div>
    </div>
    <button type="button" data-tree-confirm-bar :data-left="left" class="pointer-events-auto flex items-center gap-2 whitespace-nowrap rounded-full border-2 py-1 pl-1.5 pr-3 text-[13px] font-bold hover:bg-[#2a2210]"
      :class="left ? 'border-amber-300 bg-[#1d170c]/95 text-amber-50 shadow-[0_0_16px_rgba(252,211,77,0.4)]' : 'border-amber-200/30 bg-[#1d170c]/90 text-amber-100/60'"
      :title="tr('完成に着かない輪・道 (止まりではない)。押すと順にその箱へ寄り、原因を出す。「このままでいい」を全部押すと回せる', 'Loops or paths that never reach a done box (not a stop). Click to visit each and see why. Press Keep as is on all of them to run')" @click="next">
      <span class="flex size-5 items-center justify-center rounded-full text-[12px]" :class="left ? 'bg-amber-400 text-[#1d170c]' : 'bg-amber-200/30 text-amber-50'">{{ left ? "?" : "✓" }}</span>
      <span>{{ left ? tr(`要確認 ${left}`, `${left} to review`) : tr(`要確認 ${groups.length} 見た`, `${groups.length} reviewed`) }}</span>
      <span class="text-amber-300">{{ tr("▸ 次へ", "▸ Next") }}</span>
    </button>
  </div>
</template>
