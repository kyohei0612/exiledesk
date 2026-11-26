<!--
  TreeStartPage.vue — スタートの箱の重ね窓 (2026-10-22 オーナー「ツリー特化」、前は右の欄の「始まりの形」)。
  0 完成形の設定のベースから始める: 印から決まる形・＋の MOD・ルーンは TreeStartPick (10-23)、右にその始まりのアイテムのカード。開いている印は use-tree の startPage
  askMode (S-13d、スイッチ startBaseWay) = 始め方の窓の「MOD を追加したマジック・レアから」から開いた時: 下は「キャンセル」「決めた」で、どちらも始め方の窓へ戻る
  (キャンセル = 開く前の形に戻すのは呼ぶ側。木を消す確かめ S-67 は出さない)
-->
<script setup lang="ts">
import { boxesEn } from "./tree-names";
import { computed, onBeforeUnmount } from "vue";
import ModalShell from "../../../components/ui/ModalShell.vue";
import StageItemCard from "../../../components/for-share/item/StageItemCard.vue";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { craftStage as s } from "../../../state/craft-stage";
import { mulberry32 } from "../../../services/craft-stage/engine";
import { startItemOf } from "../../../services/simulator/tree/tree-sample";
import { tr } from "../../../i18n/lang";
import { treeRowTags } from "./tree-row-tags";
import { flag, type Flag } from "../../../web/release-flags";
import TreeStartPick from "./TreeStartPick.vue";
import { useTree } from "./use-tree";
import { useEditReset } from "./use-edit-reset";

const props = defineProps<{ askMode?: boolean }>();
const emit = defineEmits<{ done: []; cancel: [] }>();
const t = useTree();
/** 始め方・始まりの MOD を変えたら木はスタートだけに (出る時に保存を聞く。S-67)。始め方の窓から開いた時は聞かない (その窓の出口に任せる) */
const edits = useEditReset(t);
if (!props.askMode) { edits.remember(); onBeforeUnmount(edits.forgetIfClosed); }
const close = (): void => (props.askMode ? emit("cancel") : edits.leave(() => { t.startPage.value = false; }));
const item = computed(() => (s.data.value ? startItemOf(s.data.value, t.doc.value, mulberry32(1)).item : null));
/** (S-13d、スイッチ startBaseWay) 見本の外れ MOD の行は MOD の文でなく「外れ MOD」。札は木の箱と同じ 1 か所 (tree-row-tags の treeRowTags、スタートの箱の見方 = 完成の狙いに当たらない MOD が外れ。S-82b) */
const baseWay = flag("startBaseWay" as Flag);
const missTags = computed((): Map<string, RowTag> | null => (baseWay && item.value && s.data.value ? treeRowTags(s.data.value, t.doc.value, [], item.value, { out: "start" }) : null));
</script>

<template>
  <ModalShell :open="true" :layer="askMode ? 'confirm' : 'modal'" rec="tree-start" :title="tr('スタート', 'Start')" :close-title="askMode ? tr('キャンセル (始め方の窓へ戻る)', 'Cancel (back to the start options)') : tr('ツリーへ戻る (Esc / 枠の外を押す)', 'Back to the tree (Esc / click outside)')" width="w-full max-w-[72rem]" full-on-phone body-class="px-3 pb-3" @close="close">
    <div v-if="edits.ask.value" data-tree-edit-reset-dim aria-hidden="true" class="fixed inset-0 z-[59] bg-black/70" @pointerdown.prevent.stop @click.prevent.stop />
    <div v-if="edits.ask.value" data-tree-edit-reset-ask class="sticky top-0 mb-2 flex flex-wrap items-center gap-3 rounded-lg border border-rose-400/60 bg-[#2a1416] px-3 py-2 text-[13px]" :class="'z-[60] shadow-[0_0_0_2px_rgba(251,113,133,0.5),0_8px_30px_rgba(0,0,0,0.8)]'">
      <p class="min-w-0 flex-1 break-words">{{ tr(`この変更で今のツリー (スタートの下の箱 ${edits.ask.value.boxes} 個) は消え、スタートからやり直します。保存しますか?`, `This change clears the current tree (${boxesEn(edits.ask.value.boxes)} below the start) and starts over from the start. Save it first?`) }}</p>
      <button type="button" data-tree-edit-reset-save class="g-btn sm" @click="edits.answer('save')">{{ tr("保存して変える", "Save and change") }}</button>
      <button type="button" data-tree-edit-reset-ok class="g-btn sm" @click="edits.answer('drop')">{{ tr("保存せず変える", "Change without saving") }}</button>
      <button type="button" data-tree-edit-reset-cancel class="g-btn sm" @click="edits.answer('cancel')">{{ tr("やめる (変更を戻す)", "Cancel (undo the change)") }}</button>
    </div>
    <div data-tree-start-page :data-ask-mode="askMode ? 1 : undefined" class="flex min-w-0 items-start gap-4 vo:flex-col vo:items-stretch">
      <div class="min-w-0 flex-1"><TreeStartPick :in-ask="askMode" /></div>
      <!-- カードはエミュと同じ既定の幅 (480、スマホは全幅。10-24 オーナー「アイテム絵はシミュと同じ」) -->
      <div class="flex shrink-0 flex-col gap-1 pcv:w-[480px]">
        <p class="text-[12px] opacity-70">{{ baseWay ? tr("始まりのアイテム (✦ の候補は 1 例)", "Starting item (the ✦ pick is one example)") : tr("始まりのアイテム (外れの MOD・✦ の候補は 1 例)", "Starting item (miss mods and the ✦ pick are one example)") }}</p>
        <StageItemCard :row-group="null" v-if="item" :item="item" :added="[]" :removed="[]" :holding="false" :flash-key="0" :row-tags="missTags" />
      </div>
    </div>
    <template #footer>
      <div v-if="askMode" class="flex justify-end gap-2">
        <button type="button" data-tree-start-cancel class="g-btn sm" @click="emit('cancel')">{{ tr("キャンセル", "Cancel") }}</button>
        <button type="button" data-tree-start-done class="g-btn-red min-h-9 px-4" @click="emit('done')">{{ tr("決めた", "Done") }}</button>
      </div>
      <div v-else class="flex justify-end"><button type="button" data-tree-start-done class="g-btn sm" @click="close">{{ tr("決めた (ツリーへ)", "Done (back to the tree)") }}</button></div>
    </template>
  </ModalShell>
</template>
