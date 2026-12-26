<!--
  StageSaves.vue — アイテムの保存の窓 (M-15c、要望 939d54db・オーナー 12-26「アイテム保存ボタンつけたらいいね　保存の仕組みはシミュの保存と同じＵＩＵＸで行こうか」)。
  工程の見出しの「保存」で開く。上 = 名前 (既定はベースの名前と日時) と「今の品を保存」、下 = 保存した品 (新しい順)。行を押すとその品と工程に戻る
  (今の品に工程・始めの MOD があればその行の中で確かめる。ただし今の品がその保存から来た時 = 保存した・開いた直後から打っただけの時は確かめず開く = 2 タップ)。
  持っていた物と掛けていたお告げも覚えて持ち直す (開いてすぐ同じ打ち方を続けられる)。行の × で消す (その行の中で「消しますか?」)。15 個まで (シミュのレシピと同じ形と言葉、TreeRoomModal・TreeRecipeBar)。
  エミュはシミュの画面のコードを import しない (M-92) ので、形と言葉だけそろえ、部品は共通の ModalShell・baseArt を使う
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import ModalShell from "../../components/ui/ModalShell.vue";
import Icon from "../../components/ui/Icon.vue";
import { baseArt } from "../../components/art/base-art";
import { craftStage as s } from "../../state/craft-stage";
import { SAVE_CAP, addStageSave, cameFromSave, removeStageSave, saveDate, saveWriteFailed, stageSaves, type StageSave } from "../../state/emulator/stage-saves";
import { playBack, playBackSpecNow } from "./use-stage-keep";
import { jaTypeName } from "../../i18n/item-names-ja";
import { track } from "../../utils/track";
import { tr } from "../../i18n/lang";

const open = ref(false);
const name = ref("");
const nameInput = ref<HTMLInputElement | null>(null);
/** 知らせの 1 行 (保存した・開けなかった)。窓を閉じる・次の操作で消える */
const note = ref<{ text: string; bad?: boolean } | null>(null);
const baseName = (en: string): string => tr(jaTypeName(en), en);
const defaultName = (): string => `${baseName(s.base.value)} ${saveDate(Date.now())}`;
const list = computed(() => [...stageSaves.value].sort((a, b) => b.at - a.at));
const full = computed(() => stageSaves.value.length >= SAVE_CAP);
/** 今の品を保存できるか (再生中・品が無い時はできない) */
const canSave = computed(() => !s.replay.value && !!s.item.value);
/** 今の品に工程か始めの MOD がある (開くと置き換わる = 行の中で確かめる) */
const inMaking = computed(() => s.log.value.length > 0 || s.startMods.value.length > 0 || !!s.startPlaced.value);
const askOpen = ref<string | null>(null);
// ベースを変えた・白に戻した後は、もう保存から来た品ではない (開く時は確かめる)
// (源は 1 つずつ。配列を返す getter にすると手を打つたびに新しい配列で動き、保存から来た印が毎回消えていた)
watch([() => s.base.value, () => s.log.value.length === 0 && s.startMods.value.length === 0], () => { if (!opening) cameFromSave.value = null; });
let opening = false;
const askDel = ref<string | null>(null);
const RARITY = { normal: ["ノーマル", "Normal"], magic: ["マジック", "Magic"], rare: ["レア", "Rare"], unique: ["ユニーク", "Unique"] } as const;
const sub = (r: StageSave): string => [
  baseName(r.spec.base),
  tr(RARITY[r.sum.rarity][0], RARITY[r.sum.rarity][1]),
  tr(`MOD ${r.sum.mods}`, `${r.sum.mods} mod${r.sum.mods === 1 ? "" : "s"}`),
  tr(`${r.sum.steps} 手`, `${r.sum.steps} step${r.sum.steps === 1 ? "" : "s"}`),
].join(" · ");

function show(): void {
  open.value = true; note.value = null; askOpen.value = null; askDel.value = null;
  name.value = defaultName();
  void nextTick(() => nameInput.value?.select());
}
function close(): void { open.value = false; askOpen.value = null; askDel.value = null; }
watch(open, (o) => { if (!o) note.value = null; });

function save(): void {
  askOpen.value = null; askDel.value = null;
  const spec = playBackSpecNow();
  if (!spec || !s.item.value || full.value) return;
  const steps = s.last.value?.out.index ?? 0;
  const id = addStageSave(name.value.trim() || defaultName(), spec, s.item.value, steps, { held: s.held.value, omens: [...s.omens.value] });
  if (id) {
    cameFromSave.value = id;
    track("stage-save:save");
    note.value = { text: tr("✓ 保存しました", "✓ Saved") };
    name.value = defaultName();
  } else if (!full.value) note.value = { text: tr("⚠ この端末に保存できませんでした (ブラウザーの保存の枠が一杯かもしれません)", "⚠ Couldn't save on this device (browser storage may be full)"), bad: true };
}
function pick(r: StageSave): void {
  askDel.value = null;
  if (inMaking.value && cameFromSave.value !== r.id && askOpen.value !== r.id) { askOpen.value = r.id; return; }
  go(r);
}
function go(r: StageSave): void {
  askOpen.value = null;
  opening = true;
  const ok = playBack(r.spec);
  if (ok && r.hold) { s.held.value = r.hold.held; s.omens.value = [...r.hold.omens]; }
  void nextTick(() => { opening = false; });
  if (ok) { cameFromSave.value = r.id; track("stage-save:open"); close(); }
  else note.value = { text: tr(`「${r.name}」はこの版では開けませんでした`, `Couldn't open "${r.name}" in this version`), bad: true };
}
function del(r: StageSave): void {
  askDel.value = null;
  removeStageSave(r.id);
  track("stage-save:delete");
}
</script>

<template>
  <button type="button" data-stage-saves-open class="g-btn sm shrink-0" :title="tr('今のアイテムを保存する・保存したアイテムを開く', 'Save this item, or open a saved one')" @click="show">
    <Icon name="save" class="size-3.5" />{{ tr("アイテムの保存・一覧", "Saved items") }}<span v-if="stageSaves.length" class="tabular-nums opacity-60">{{ stageSaves.length }}</span>
  </button>
  <ModalShell :open="open" :title="tr('アイテムの保存・一覧', 'Saved items')" width="w-full max-w-[26rem]" body-class="flex min-h-0 flex-col gap-2 px-3 py-2" @close="close">
    <div data-stage-saves-new class="flex min-w-0 flex-wrap items-center gap-1.5">
      <input
        ref="nameInput" v-model="name" type="text" maxlength="60" data-stage-saves-name
        class="min-h-9 min-w-0 flex-1 rounded border border-white/15 bg-black/30 px-2 text-[13px]"
        :aria-label="tr('名前', 'Name')" :disabled="!canSave || full" @keydown.enter="save"
      />
      <button type="button" data-stage-saves-save class="g-btn sm min-h-9 shrink-0" :disabled="!canSave || full" @click="save">{{ tr("保存", "Save") }}</button>
    </div>
    <p class="text-[11px] opacity-60">{{ tr("今のアイテム (MOD・持っているカレンシーとお告げ・工程) をこの端末に保存します。開くとその時に戻り、そこから打ち直せます", "Saves this item (mods, the held currency and omens, and its steps) on this device. Opening one brings it back so you can craft again from there") }}</p>
    <p v-if="full" data-stage-saves-full class="break-words rounded-md border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-[13px] text-amber-100">
      {{ tr(`アイテムは ${SAVE_CAP} 個まで保存できます。どれか 1 つを消してから保存してください`, `You can keep up to ${SAVE_CAP} items. Delete one, then save.`) }}
    </p>
    <p v-if="note || saveWriteFailed" data-stage-saves-note class="break-words text-[12px]" :class="note?.bad || (!note && saveWriteFailed) ? 'text-rose-200' : 'text-emerald-200'">
      {{ note?.text ?? tr("⚠ この端末に保存できませんでした", "⚠ Couldn't save on this device") }}
    </p>
    <div data-stage-saves-list class="-mx-1 flex max-h-[55vh] min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain px-1 text-[12px]">
      <p v-if="!list.length" class="px-1.5 py-2 opacity-50">{{ tr("まだ保存したアイテムはありません", "No saved items yet") }}</p>
      <div v-for="r in list" :key="r.id" data-stage-saves-row class="flex min-w-0 flex-wrap items-center gap-1 rounded hover:bg-white/[0.06]">
        <template v-if="askDel === r.id">
          <span class="min-w-0 basis-full break-words px-1.5 pt-2 text-rose-100">{{ tr(`「${r.name}」を消しますか?`, `Delete "${r.name}"?`) }}</span>
          <button type="button" data-stage-saves-del-ok class="g-btn-red mb-1.5 ml-auto min-h-8 shrink-0 px-2 text-[12px]" @click="del(r)">{{ tr("消す", "Delete") }}</button>
          <button type="button" data-stage-saves-del-cancel class="g-btn sm mb-1.5 mr-1" @click="askDel = null">{{ tr("やめる", "Cancel") }}</button>
        </template>
        <template v-else-if="askOpen === r.id">
          <span class="min-w-0 basis-full break-words px-1.5 pt-2 text-amber-100">{{ tr(`今のアイテムと工程は「${r.name}」に置き換わります (今のを残すなら先に保存)`, `This replaces the current item and steps with "${r.name}" (save the current one first to keep it)`) }}</span>
          <button type="button" data-stage-saves-open-ok class="g-btn sm mb-1.5 ml-auto min-h-8 shrink-0" @click="go(r)">{{ tr("開く", "Open") }}</button>
          <button type="button" data-stage-saves-open-cancel class="g-btn sm mb-1.5 mr-1" @click="askOpen = null">{{ tr("やめる", "Cancel") }}</button>
        </template>
        <template v-else>
          <button type="button" data-stage-saves-pick class="g-plain flex min-h-11 min-w-0 flex-1 items-center gap-2 px-1.5 py-1 text-left" :disabled="!!s.replay.value" :title="tr('このアイテムに戻る', 'Go back to this item')" @click="pick(r)">
            <img v-if="baseArt(r.spec.base)" :src="baseArt(r.spec.base)!" alt="" class="size-9 shrink-0 object-contain" draggable="false" />
            <span v-else class="size-9 shrink-0 rounded bg-white/[0.06]" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="break-words">{{ r.name }}</span>
              <span class="break-words text-[11px] opacity-70">{{ sub(r) }}</span>
              <span class="tabular-nums text-[11px] opacity-50">{{ saveDate(r.at) }}</span>
            </span>
          </button>
          <button type="button" data-stage-saves-del class="flex size-8 shrink-0 items-center justify-center rounded text-white/40 hover:bg-rose-900/40 hover:text-rose-200" :title="tr('このアイテムを消す', 'Delete this item')" @click="askOpen = null; askDel = r.id"><Icon name="x" class="size-3.5" /></button>
        </template>
      </div>
    </div>
    <template #footer>
      <button type="button" data-stage-saves-close class="g-btn sm" @click="close">{{ tr("閉じる", "Close") }}</button>
    </template>
  </ModalShell>
</template>
