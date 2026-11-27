<!--
  TreeConfirmBar.vue — 木の枠の下の帯の黄色い「? 要確認 n ▸ 次へ」とカード (S-201 ③、案 B、スイッチ stopWin。オーナー 11-25「b」)。
  数えは輪・道ごと (tree-confirm)。「次へ」で 1 つずつその箱へ寄り、帯の上にその輪のカード (見出し・原因・その箱へ / 手を開いて ☑ を付ける / このままでいい) を出す。
  「このままでいい」を全部押すと合格になり「100 人回す」が押せる (use-tree-check の passed)。押した物は「✓ 見た」で薄く残る
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../../i18n/lang";
import type { ConfirmGroup } from "../../../services/simulator/tree/tree-confirm";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { flag, type Flag } from "../../../web/release-flags";
import { closeConfirm, confirmClose, confirmFocus, confirmPath, confirmWords, goOf, shownGroup } from "./confirm-focus";
import { useTree } from "./use-tree";
import TreeRunCard from "./TreeRunCard.vue";

const props = defineProps<{ groups: readonly ConfirmGroup[]; acked: ReadonlySet<string>; /** 木 (スイッチ checkCard のカードの言葉に使う) */ doc?: TreeDoc }>();
/** (スイッチ checkCard、S-201 ③) 沼るカードと同じ形の赤いカード・輪の道 / 訳 / 直し方を分ける・開いている間は輪の箱だけ照らす */
const cardOn = flag("checkCard");
const t = useTree();
const emit = defineEmits<{ go: [id: string]; hand: [id: string]; ack: [key: string] }>();
const left = computed(() => props.groups.filter((g) => !props.acked.has(g.key)).length);
/** 今カードを出している要確認 (-1 = 閉じている) */
const at = ref(-1);
watch(() => props.groups.map((g) => g.key).join("|"), () => { at.value = -1; });
/** (スイッチ checkCard) 輪の道 ①②③ を開いているか (既定は閉じ。次の要確認へ移ると閉じる) */
const detail = ref(false);
watch(at, () => { detail.value = false; });
const card = computed(() => (at.value >= 0 ? props.groups[at.value] ?? null : null));
const seen = computed(() => !!card.value && props.acked.has(card.value.key));
/** 木に描かれている箱か (重ねた兄弟の後ろの箱は描かれない) */
const drawn = (id: string): boolean => !!document.querySelector(`[data-tree-box][data-box-id="${CSS.escape(id)}"]`);
/** カードの要確認 (頭が描かれていなければ、描かれている同じ手の箱を頭に) */
const shown = computed(() => (cardOn && card.value && props.doc ? shownGroup(props.doc, card.value, drawn) : null));
const words = computed(() => (shown.value && props.doc ? confirmWords(props.doc, shown.value, t.aimShort, drawn) : null));
/** (S-201 ④、スイッチ confirmOne。表 FLAGS の行はデザインの持ち場なので足すまで as Flag で読む) 照らすのは輪の入口の箱 (頭) 1 つだけ (オーナー 11-27「複数選ばれちゃってる」) */
const oneOn = flag("confirmOne" as Flag);
// カードを開いている間だけ輪の箱を照らす (見た物も開いていれば照らす)
/** (スイッチ stopConfirm) カードの「その箱へ」は出さない (帯の「次へ」で寄るので。オーナー 11-28「要確認押したら次へいくからその箱へもいらんしな」)。帯は「要確認 n・次へ」 */
/** (スイッチ stopConfirm) 「次へ」で寄る時に通る道を全部照らす (1 周目 水色・2 周目 橙・止まる箱 赤、オーナー 11-28)。「組むに戻る」で閉じて木全体を明るく戻す */
const pathOn = flag("stopConfirm" as Flag);
watch(() => (shown.value ? `${shown.value.key}|${shown.value.head}` : null), (k) => {
  if (!k || !shown.value) { confirmFocus.value = null; return; }
  if (pathOn && props.doc) { const p = confirmPath(props.doc, shown.value); confirmFocus.value = { key: k, boxes: p.boxes, look: p.look }; return; }
  confirmFocus.value = { key: k, boxes: oneOn ? [goOf(shown.value, drawn)] : shown.value.boxes };
}, { immediate: true });
watch(confirmClose, () => { at.value = -1; });
onBeforeUnmount(() => { confirmFocus.value = null; });
/** 次の要確認へ (まだ見ていない物を先に。全部見たら順に回る) */
function next(): void {
  const n = props.groups.length;
  if (!n) return;
  let i = (at.value + 1) % n;
  for (let k = 0; k < n && left.value && props.acked.has(props.groups[i]!.key); k++) i = (i + 1) % n;
  at.value = i;
  emit("go", cardOn && props.doc ? goOf(shownGroup(props.doc, props.groups[i]!, drawn), drawn) : props.groups[i]!.head);
}
function keep(): void {
  if (!card.value) return;
  emit("ack", card.value.key);
  if (left.value > 1) next(); else at.value = -1;
}
</script>

<template>
  <div data-tree-confirm class="pointer-events-none relative flex items-center">
    <!-- (スイッチ checkCard) 沼るカードと同じ形・止まりと同じ赤 (オーナー 11-27)。左に段、主役、輪の道、抜けられない訳、直し方、ボタン -->
    <div v-if="card && words" data-tree-confirm-card data-confirm-card-v2 :data-seen="seen ? '' : undefined" class="pointer-events-auto absolute bottom-full left-1/2 mb-2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 rounded-lg bg-[#1d170c]/95 shadow-[0_6px_24px_rgba(0,0,0,0.55)]" :class="seen ? 'opacity-70' : ''">
      <button type="button" data-tree-confirm-close class="absolute right-1.5 top-1.5 z-10 rounded px-1 text-[14px] leading-none text-amber-100/50 hover:text-amber-50" :aria-label="tr('閉じる', 'Close')" @click="at = -1; closeConfirm()">✕</button>
      <TreeRunCard plain tone="review" class="!mt-0 !p-2" :n="words.step" :unit="tr('段目', '')" :label="tr('要確認', 'review')">
        <span class="pr-5">{{ tr(`${words.step} 段目 `, `Step ${words.step} `) }}<span class="text-sky-300">{{ words.hand }}</span>{{ words.tail }}<span v-if="seen" class="ml-1.5 font-normal text-emerald-300/80">{{ tr("✓ 見た", "✓ Seen") }}</span></span>
        <!-- (スイッチ stopConfirm) 見出しと理由の 1 行だけ。詳細 ①〜③ と直し方は出さない (道は木の照らしで見える。オーナー 11-28「どうせ道ライトアップされるから詳細１－３いらんね削除でいいんじゃないの？」) -->
        <!-- 上段に訳と直し方、①②③ の輪の道は「詳細」で開く (既定は閉じ。オーナー 11-27「アドバイスと直し方を上段にもっていって詳細ボタンで１から３を開くようにしようか」) -->
        <template #more>
          <span data-confirm-why class="block font-bold">{{ words.why }}</span><span v-if="words.fix && !pathOn" data-confirm-fix class="mt-0.5 block text-amber-200">{{ words.fix }}</span>
          <button v-if="!pathOn" type="button" data-tree-confirm-detail class="mt-1 block text-[11px] text-amber-200/80 underline-offset-2 hover:text-amber-50 hover:underline" :aria-expanded="detail" @click="detail = !detail">{{ detail ? tr("▾ 詳細を閉じる", "▾ Hide details") : shown?.stopAt ? tr("▸ 詳細 (止まる道 ①〜③)", "▸ Details (the path, ①–③)") : tr("▸ 詳細 (輪の道 ①〜③)", "▸ Details (the loop, ①–③)") }}</button>
          <span v-if="detail && !pathOn" data-confirm-paths class="mt-1 block border-t border-amber-300/20 pt-1"><span v-for="(l, i) in words.path" :key="i" data-confirm-path class="block text-[11px] leading-snug text-amber-100/75">{{ l }}</span></span>
        </template>
        <template v-if="!seen && !pathOn" #foot>
          <button v-if="!pathOn" type="button" data-tree-confirm-go class="g-btn sm" @click="emit('go', shown ? goOf(shown, drawn) : card.head)">{{ tr("その箱へ", "Go to box") }}</button>
          <button v-if="shown?.aimBox" type="button" data-tree-confirm-hand class="g-btn sm" @click="emit('hand', shown!.aimBox!)">{{ tr("手を開いて ☑ を付ける", "Open the craft and tick a target") }}</button>
          <button v-if="!pathOn" type="button" data-tree-confirm-keep class="g-btn sm" :title="tr('この輪を残したまま回せるようにする (回した結果の沼った場所に出る)', 'Keep this loop and allow running (it shows up where runs got stuck)')" @click="keep">{{ tr("このままでいい", "Keep as is") }}</button>
        </template>
      </TreeRunCard>
    </div>
    <div v-else-if="card" data-tree-confirm-card :data-seen="seen ? '' : undefined" class="pointer-events-auto absolute bottom-full left-1/2 mb-2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 rounded-lg border bg-[#1d170c]/95 px-3.5 py-2.5 text-left shadow-[0_6px_24px_rgba(0,0,0,0.55)]" :class="seen ? 'border-amber-200/20' : 'border-amber-300/60'">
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
      :title="pathOn ? tr('最終チェックで分かった止まり・輪 (全部直すまで試走・100 人回すは押せない)。押すと順にその箱へ寄り、通る道を照らす', 'Stops and loops found by the final check (no runs until all are fixed). Click to visit each and light up its path') : tr('完成に着かない輪・道 (止まりではない)。押すと順にその箱へ寄り、原因を出す。「このままでいい」を全部押すと回せる', 'Loops or paths that never reach a done box (not a stop). Click to visit each and see why. Press Keep as is on all of them to run')" @click="next">
      <span class="flex size-5 items-center justify-center rounded-full text-[12px]" :class="left ? 'bg-amber-400 text-[#1d170c]' : 'bg-amber-200/30 text-amber-50'">{{ left ? "?" : "✓" }}</span>
      <span>{{ left ? tr(`要確認 ${left}`, `${left} to review`) : tr(`要確認 ${groups.length} 見た`, `${groups.length} reviewed`) }}</span>
      <span class="text-amber-300">{{ pathOn ? tr("・次へ", "· Next") : tr("▸ 次へ", "▸ Next") }}</span>
    </button>
  </div>
</template>
