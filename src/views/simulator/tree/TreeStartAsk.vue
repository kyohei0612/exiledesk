<!--
  TreeStartAsk.vue — ② 完成の MOD から ③ ツリーへ行く時の始め方 (10-26 夜オーナー「ツリーへ行くボタンを押した時に…ポップアップを出して、そこで決める形に統一」、最終形「OK それで作って」)。
  パターン 1 (✦ の印が無い): 「フラクチャーから」= 完成の狙いから MOD を 1 つ選ぶ → (a) フラクチャー済みから / (b) 白から確定フラクチャーのコース + 費用、と「白ベースから (フラクチャー無し)」。
  パターン 2 (② で ✦ を付けてある)・3 (貼り付け / エミュから ✦ 付きで来た): MOD 選びは飛ばし (a) / (b) だけ。白ベースは出さない。
  決める中身は tree-start-choice.ts (スマホと共用)。やめる・Esc・枠の外 = 何も変えず ② に残る
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import ModalShell from "../../../components/ui/ModalShell.vue";
import { tr } from "../../../i18n/lang";
import { aimKey, type StartFrom } from "../../../services/simulator/tree/tree-model";
import { applyStartChoice } from "./tree-start-choice";
import { useTree } from "./use-tree";
import { noWhiteBase, startBaseWords, startFromWords } from "./tree-names";
import { simOp } from "../../../web/track";

const emit = defineEmits<{ done: []; close: [] }>();
const t = useTree();
simOp("start-ask");
const goals = computed(() => t.goals.value);
/** 選んだ狙い (aimKey、null = 白ベースから) と始め方 (a) / (b) */
/**
 * フラクチャーから始められるのは ✦ が 1 つの時だけ (S-13・S-14、10-28 オーナー「単発のみフラクチャースタートできるようにさせるか」):
 * ✦ にする MOD は ☑ で選ぶ (10-28 夜オーナー「ここは複数選択かってのでチェックボックスに変更」)。☑ が 2 つ以上 = 白ベースからだけ (印は残して木の中でフラクチャー)、
 * 1 つ = (a) / (b)、0 = 白ベースから。既定は印、無ければ完成の狙いの先頭のフラクチャーできる MOD (冒涜は飛ばす)。
 * 「(おすすめ)」は完成形の設定で ✦ を付けていない時だけ (10-28 夜オーナー「フラクチャーしてんだからフラチャーお勧めっておかしい」)
 */
const hasMarks = goals.value.some((a) => a.fractured);
/**
 * ✦ にする MOD の ☑ (既定は印の付いた MOD 全部)。印が無ければ勝手に付けない = 全部空 (白ベースから) で開く
 * (10-28 夜オーナー「印つけないのはわざとのひともいるし」、⑦3。前は完成の狙いの先頭に ✦ を付けて開いた)
 */
const onePicks = ref<string[]>(hasMarks ? goals.value.filter((a) => a.fractured).map(aimKey) : []);
const multiWhite = computed(() => onePicks.value.length > 1);
const from = ref<StartFrom>(t.doc.value.start?.from ?? "fractured");
// (a) / (b) の文は tree-names の startFromWords 1 か所 (素材の倍は ✦ の数によらず ×3、S-43a)
const FROMS = computed(() => startFromWords());
/**
 * (スイッチ fracSetting、開発版だけ) 見出しを「フラクチャー設定」に、説明を 1 か所の注意書きに (11-16 オーナー、owner-frac-panel-1116.png)。
 * 注意書きは見出しの下 (11-16 オーナーが見本 A を選んだ)
 */
const NOTE_CLS = "break-words rounded border border-amber-400/50 bg-amber-950/40 px-2.5 py-1.5 text-[12px] font-semibold leading-relaxed text-amber-200";
/** 始まりの品の言い方は tree-names の startBaseWords 1 か所 (白の無いベース E-18c は「MOD なしのレア」、S-13c) */
const noteText = computed(() => { const [ja, en] = startBaseWords(); return multiWhite.value
  ? tr(`⚠ ✦ が 2 つ以上なので、${ja}から始め、フラクチャーはツリーの中で打つ (どの ✦ が固定されても当たり)。フラクチャー済みから始めるなら ✦ を 1 つにする`, `⚠ With 2 or more ✦ you start from ${en} and fracture in the tree (a hit if any ✦ is fixed). To start from a fractured item, keep just one ✦`)
  : tr(`⚠ ✦ が 1 つならフラクチャー済みからも始められる。2 つ以上なら${noWhiteBase.value ? " " : ""}${ja}から始め、フラクチャーはツリーの中で打つ (どの ✦ が固定されても当たり)`, `⚠ With one ✦ you can also start from a fractured item. With 2 or more you start from ${en} and fracture in the tree (a hit if any ✦ is fixed)`); });
const whiteTitle = computed(() => (noWhiteBase.value ? tr("MOD なしのレアから (フラクチャー無し)", "From a blank rare (no fracture)") : tr("白ベースから (フラクチャー無し)", "From a white base (no fracture)")));
/* ✦ を複数 (10-28 オーナー「✦ を複数設定してよい」「フラクチャーせずに開始にするなよとは思う」): MOD は ☑ で選び、既定は印のある MOD
 * (無ければ完成の MOD 全部 = ✦ 付きで始めるのを勧める)。☑ を全部外すと白ベースから (フラクチャー無し、一番下)
 */
const pickedGoal = computed(() => (onePicks.value.length === 1 ? goals.value.find((a) => aimKey(a) === onePicks.value[0]) ?? null : null));
function decide(): void {
  const k = (onePicks.value.length > 1 ? onePicks.value : onePicks.value[0] ?? null), f = multiWhite.value ? "four" : from.value;
  simOp("start-go", k == null || !k.length ? "white" : Array.isArray(k) && k.length > 1 ? "multi" : f);
  t.edit((d) => { applyStartChoice(d, k, f); d.fracAsked = true; });
  emit("done");
}
</script>

<template>
  <ModalShell :open="true" layer="confirm" rec="tree-start-ask" :title="tr('どこから始める?', 'Where to start?')" width="w-full max-w-xl" full-on-phone body-class="px-4 py-3" @close="emit('close')">
    <div data-tree-start-ask :data-pattern="multiWhite ? 'multi-white' : 1" class="flex flex-col gap-3 text-[13px]">
      <!-- ✦ にする MOD を ☑ で。☑ が 2 つ以上なら白ベースからだけ、「(おすすめ)」は ✦ を付けていない時だけ -->
      <section data-tree-start-ask-one class="g-item flex flex-col gap-2 bg-black/50 px-3 py-2.5">
        <b class="text-[15px] text-[var(--exile-color-text-title)]">{{ hasMarks ? tr("フラクチャー設定", "Fracture settings") : tr("フラクチャー設定 (おすすめ)", "Fracture settings (recommended)") }}</b>
        <p data-tree-start-ask-note role="note" :class="NOTE_CLS">{{ noteText }}</p>
        <p class="text-[12px] opacity-70">{{ tr("フラクチャー (✦) にする MOD を選ぶ", "Pick the mods to fracture (✦)") }}</p>
        <label v-for="a in goals" :key="aimKey(a)" data-tree-start-ask-mod class="flex min-w-0 cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-white/[0.06]" :class="onePicks.includes(aimKey(a)) ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input v-model="onePicks" type="checkbox" :value="aimKey(a)" class="mt-1 shrink-0" />
          <span class="min-w-0 break-words" :class="onePicks.includes(aimKey(a)) ? 'text-mod-fractured' : 'text-[#c8c8ff]'">{{ onePicks.includes(aimKey(a)) ? "✦ " : "" }}{{ t.aimLabel(a) }}</span>
        </label>
      </section>
      <!-- (a) / (b): MOD が決まっている時だけ -->
      <div v-if="pickedGoal && !multiWhite" data-tree-start-ask-from class="flex flex-col gap-1.5 pl-4">
        <label v-for="o in FROMS" :key="o.k" :data-tree-start-ask-from-k="o.k" class="g-item flex cursor-pointer items-start gap-2 bg-black/50 px-3 py-2 hover:bg-white/[0.06]" :class="from === o.k ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input v-model="from" type="radio" name="tree-start-ask-from" :value="o.k" class="mt-1 shrink-0" />
          <span class="flex min-w-0 flex-col gap-0.5"><b class="text-[var(--exile-color-text-title)]">{{ tr(...o.title) }}</b><span class="break-words text-[12px] opacity-75">{{ tr(...o.sub) }}</span></span>
        </label>
      </div>
      <!-- パターン 1: 白ベースから (フラクチャー無し、オーナー「普通にフラクチャー無しで行く人もいる」) -->
      <label v-if="!multiWhite" data-tree-start-ask-white class="g-item flex cursor-pointer items-start gap-2 bg-black/50 px-3 py-2.5 hover:bg-white/[0.06]" :class="!onePicks.length ? 'bg-[rgba(163,52,42,0.35)]' : ''">
        <input type="radio" :checked="!onePicks.length" class="mt-1.5 shrink-0" @change="onePicks = []" />
        <span class="flex min-w-0 flex-col gap-1">
          <b class="text-[15px] text-[var(--exile-color-text-title)]">{{ whiteTitle }}</b>
          <span class="text-[12px] opacity-70">{{ tr("✦ を付けない。狙いが全部ランダムで付くまで回すので、ふつうは高くつく", "No ✦. Every target has to roll at random, so it usually costs more") }}</span>
        </span>
      </label>
      <div class="flex justify-end gap-2">
        <button type="button" class="g-btn sm" @click="emit('close')">{{ tr("やめる", "Cancel") }}</button>
        <button type="button" data-tree-start-ask-go class="g-btn-red min-h-10 px-4" @click="decide">{{ tr("これで始める (ツリーへ)", "Start (to the tree)") }}</button>
      </div>
    </div>
  </ModalShell>
</template>
