<!--
  TreeInfoChips.vue — 板 (data-tree-frame) の右上の説明の札 (スイッチ treeRoom、オーナー 12-11「ツリーを作る枠が狭い」「個々の説明もどっかにやりたい」)。
  1 回だけの説明の 1 行を流れから外し、ⓘ + 1 行で切った字のボタン 1 つにする (知らせが 2 つ以上なら +n。12-11 オーナー「1個だけでいいよ」)。押す (Enter・Space も) と下に全部の知らせの小窓、もう 1 回押す・外を押す・Esc で閉じる (useDismiss)。
  札: デイリーの順位から開いた木の数 (TreeDailyPast と同じ dailyPastOf)・古いレシピ (TreeOldRecipe と同じ印、「新しい版で組み直す」は小窓の中)。
  ジュエルの木を開かなかった 1 行 (TreeJewelNote) と右の列の「前の版の決め n つは…外した」(TreeRecipeBar) もここへ (× で消す。12-11 オーナー「1カ所だな基本これは」)。
  指の端末 (pointer: coarse) は押せる所を 44px
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../../i18n/lang";
import { jaTypeName } from "../../../i18n/item-names-ja";
import { dailyPastOf, isOldRecipe } from "../../../services/simulator/tree/tree-built";
import { useDismiss } from "../../../utils/use-dismiss";
import { useTree } from "./use-tree";
import { oldChecking } from "./tree-old-same";
import { freshOf, pre10On } from "./tree-pre10";
import { jewelBlocked, jewelLockText } from "./tree-jewel-lock";

const t = useTree();
/** 札 1 つ: key = 印、line = 札の 1 行、more = 小窓で足す文 */
interface Chip { key: "daily" | "old" | "jewel" | "dropped"; line: string; more?: string }

const chips = computed<Chip[]>(() => {
  const out: Chip[] = [], d = t.doc.value;
  if (jewelBlocked.value) out.push({ key: "jewel", line: tr(`ジュエル (${jaTypeName(jewelBlocked.value)}) のツリーは開けません`, `Jewel trees (${jewelBlocked.value}) can't be opened`), more: tr(`${jewelLockText()}。レシピは消さずに残しています。`, `${jewelLockText()}. The recipe is kept.`) });
  const p = dailyPastOf(d);
  if (p) out.push({ key: "daily", line: tr(`提出した時の数: 完成 1 個あたり ${p.cost} 神・完成率 ${p.rate}% (順位と同じ)`, `At submission: ${p.cost} div per finished item, ${p.rate}% finished (same as the ranking)`), more: p.rebuilt ? tr("このツリーは打ち方から組み直しています。提出した時と箱の形・数が違う事があります (順位の数は提出した時の物)。", "This tree was rebuilt from its steps. Its boxes and numbers may differ from when it was submitted (the ranking shows the numbers at submission).") : undefined });
  if (isOldRecipe(d) && !oldChecking.value) out.push({ key: "old", line: pre10On(d) ? tr("1.0 より前のレシピ: ゲーム 1.0 より前の決まりで組んだツリーです (見るだけ)。", "Pre-1.0 recipe: built under rules from before game version 1.0 (view only).") : tr("古いレシピ: 前の版の決まりで組んだツリーを、保存した時のまま出しています。", "Old recipe: shown as saved, built under earlier rules.") });
  if (d.droppedOld) out.push({ key: "dropped", line: tr(`前の版の決め ${d.droppedOld} つは今のツリーに無いので外した`, `Removed ${d.droppedOld} decision(s) from an older version that this tree no longer has`) });
  return out;
});

/** 札は 1 つだけ (12-11 オーナー「ここわちゃわっちゃしなくていいから1個だけでいいよ」)。開いた小窓に知らせを全部並べ、組み直し・× も小窓の中 */
const open = ref(false);
const root = ref<HTMLElement | null>(null);
useDismiss(() => open.value && chips.value.length > 0, [root], () => { open.value = false; }, { always: true });
/** × = その知らせを消す (ジュエル = 開けなかった印を消す、外した決め = 木の印を消す。前の置き場の × と同じ) */
function drop(k: Chip["key"]): void {
  if (chips.value.length <= 1) open.value = false;
  if (k === "jewel") jewelBlocked.value = null;
  else if (k === "dropped") t.edit((d) => { delete d.droppedOld; });
}
</script>

<template>
  <div v-if="chips.length" ref="root" data-tree-info class="relative flex max-w-full flex-col items-end">
    <button type="button" data-tree-info-chip :data-tree-info-keys="chips.map((c) => c.key).join(' ')" :aria-expanded="open" aria-controls="tree-info-pop" :title="chips.map((c) => c.line).join('\n')" class="chip flex min-w-0 max-w-[300px] items-center gap-1.5 rounded-full border border-[rgba(255,214,150,.28)] bg-[rgba(16,12,9,.94)] py-[3px] pl-2 pr-2.5 text-[12px] leading-[18px] text-[var(--exile-color-text-title)] shadow-[0_4px_14px_rgba(0,0,0,.6)] hover:border-[rgba(255,214,150,.5)]" @click="open = !open">
      <span aria-hidden="true" class="grid size-4 shrink-0 place-items-center rounded-full bg-[rgba(255,214,150,.85)] font-serif text-[11px] font-bold leading-none text-[#1a1208]">i</span>
      <span class="min-w-0 truncate">{{ chips[0].line }}</span>
      <span v-if="chips.length > 1" data-tree-info-more class="shrink-0 rounded-full bg-white/10 px-1.5 text-[11px] leading-[16px]">+{{ chips.length - 1 }}</span>
    </button>
    <div v-if="open" id="tree-info-pop" data-tree-info-pop role="note" class="absolute right-0 top-full z-30 mt-1 flex w-max max-w-[min(440px,calc(100vw-32px))] flex-col gap-2 rounded-[10px] border border-[rgba(255,214,150,.28)] bg-[rgba(16,12,9,.97)] px-3 py-2 text-[12px] leading-snug text-[var(--exile-color-text-secondary)] shadow-[0_8px_24px_rgba(0,0,0,.7)]">
      <div v-for="(c, i) in chips" :key="c.key" :data-tree-info-item="c.key" class="flex items-start gap-2" :class="i ? 'border-t border-white/[0.08] pt-2' : ''">
        <div class="min-w-0 flex-1">
          <p class="m-0 text-[var(--exile-color-text-title)]">{{ c.line }}</p>
          <p v-if="c.more" class="m-0 mt-1">{{ c.more }}</p>
          <button v-if="c.key === 'old'" type="button" data-tree-old-rebuild class="g-btn sm chip mt-1.5 whitespace-nowrap" :disabled="t.loading.value" @click="pre10On(t.doc.value) ? t.putTree(freshOf(t.doc.value)) : t.renewOld()">{{ tr("新しい版で組み直す", "Rebuild with current rules") }}</button>
        </div>
        <button v-if="c.key === 'jewel' || c.key === 'dropped'" type="button" :data-tree-info-close="c.key" class="chip grid size-6 shrink-0 place-items-center rounded-full border border-white/10 text-[13px] text-sim-body hover:text-white" :aria-label="tr('閉じる', 'Close')" @click="drop(c.key)">×</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 指の端末は押せる所を 44px (U-55)。見た目の大きさは変えず、外側の見えない所で広げる */
@media (pointer: coarse) {
  .chip { position: relative; }
  .chip::after { content: ""; position: absolute; inset: 50% auto auto 50%; width: max(100%, 44px); height: 44px; transform: translate(-50%, -50%); }
}
</style>
