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
import { aimKey, startOf, type StartFrom, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { applyStartChoice, clearStartMods, hasStartMods } from "./tree-start-choice";
import TreeStartPage from "./TreeStartPage.vue";
import { useTree } from "./use-tree";
import { noWhiteBase, rarityName, startBaseWords, startFromWords } from "./tree-names";
import { simOp } from "../../../web/track";

const emit = defineEmits<{ done: []; close: [] }>();
const t = useTree();
simOp("start-ask");
const goals = computed(() => t.goals.value);
/** ✦ の候補 (ブラッド MOD はフラクチャーにしない、hand I8) */
const fracGoals = computed(() => goals.value.filter((a) => a.fractured || !t.isBloodRow(a.modId)));
/** 選んだ狙い (aimKey、null = 白ベースから) と始め方 (a) / (b) */
/**
 * ✦ が 2 つ以上は全部固定したレア (フラクチャー済みから) だけ、✦ が 1 つなら (a) / (b) (start F6・F8、オーナー 12-18「自分でフラクチャーカードクリックでも6つまでに対応しないといけないかもどれかじゃなくて」。前は 10-28 の「単発のみフラクチャースタート」):
 * ✦ にする MOD は ☑ で選ぶ (10-28 夜オーナー「ここは複数選択かってのでチェックボックスに変更」)。☑ が 2 つ以上 = ✦ を全部固定したレアから (6 つまで)、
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
/** 始まりの品の言い方は tree-names の startBaseWords 1 か所 (白の無いベース E-18c は「MOD なしのレア」、start F7)。一言の中身は start F8 */
const noteText = computed(() => { const [ja, en] = startBaseWords(); return multiWhite.value
  ? tr(`⚠ ✦ が 2 つ以上なので、✦ を全部固定したレア (フラクチャー済み) から始める (6 つまで)。白から確定フラクチャーは ✦ が 1 つの時だけ`, `⚠ With 2 or more ✦ you start from a rare with all ✦ mods fractured (up to 6). Sure fracture from white needs just one ✦`)
  : tr(`⚠ ✦ が 1 つならフラクチャー済みからも、${noWhiteBase.value ? " " : ""}${ja}から確定フラクチャーでも始められる。2 つ以上なら ✦ を全部固定したレアから (6 つまで)`, `⚠ With one ✦ you can start from a fractured item or sure-fracture from ${en}. With 2 or more you start from a rare with all ✦ mods fractured (up to 6)`); });
/* ✦ を複数 (10-28 オーナー「✦ を複数設定してよい」「フラクチャーせずに開始にするなよとは思う」): MOD は ☑ で選び、既定は印のある MOD
 * (無ければ完成の MOD 全部 = ✦ 付きで始めるのを勧める)。☑ を全部外すと白ベースから (フラクチャー無し、一番下)
 */
const pickedGoal = computed(() => (onePicks.value.length === 1 ? goals.value.find((a) => aimKey(a) === onePicks.value[0]) ?? null : null));
/**
 * (S-13d) 「白ベースから」を「ベースの始め方を選ぶ」に: ノーマルから (MOD 無し) / MOD を追加したマジック・レアから (複数可)。
 * 後者はスタートの窓 (TreeStartPage) をこの窓の上に開き、「決めた」「キャンセル」でここへ戻る (11-26 夜オーナー)
 */
// 既定は「MOD を追加したマジック・レアから」(11-26 夜オーナー「追加するボタンかな？そこはデフォで」)。何も付けなければノーマルからと同じ
const way = ref<"normal" | "plus">("plus");
const plusOpen = ref(false);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const restore = (old: TreeDoc): void => t.edit((d) => { for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k]; Object.assign(d, clone(old)); });
/** この窓を開いた時の木 (スタートの窓で書き換えた後に「やめる」なら戻す) と、スタートの窓を開いた時の木 (キャンセルで戻す) */
let atOpen: TreeDoc | null = null, atPlus: TreeDoc | null = null;
function pickWay(w: "normal" | "plus"): void { onePicks.value = []; way.value = w; if (w === "plus") openPlus(); }
function openPlus(): void {
  atPlus = clone(t.doc.value);
  atOpen ??= atPlus;
  // スタートの窓は ✦ 無しの白から始める形で見せる (印を外すのは「これで始める」と同じ口)
  t.edit((d) => applyStartChoice(d, null, from.value));
  plusOpen.value = true;
}
function plusCancel(): void { if (atPlus) restore(atPlus); atPlus = null; plusOpen.value = false; if (!hasStartMods(t.doc.value)) way.value = "normal"; }
function plusDone(): void { atPlus = null; plusOpen.value = false; if (!hasStartMods(t.doc.value)) way.value = "normal"; }
/** 付けた物の 1 行 (例「P 外れ MOD · S 最大ライフ · マジック」) */
const plusLine = computed(() => {
  const st = startOf(t.doc.value), j = st.junk ?? {};
  const parts = [...st.mods.map((m) => t.startModLabel(m)), ...Array.from({ length: j.prefix ?? 0 }, () => tr("P 外れ MOD", "P Miss mod")), ...Array.from({ length: j.suffix ?? 0 }, () => tr("S 外れ MOD", "S Miss mod"))];
  return parts.length ? [...parts, rarityName(st.rarity)].join(" · ") : "";
});
const normalTitle = computed(() => (noWhiteBase.value ? tr("MOD なしのレアから", "From a blank rare") : tr("ノーマルから (MOD 無し)", "From Normal (no mods)")));
const plusTitle = computed(() => (noWhiteBase.value ? tr("MOD を追加したレアから (複数可)", "From a Rare with added mods (several OK)") : tr("MOD を追加したマジック・レアから (複数可)", "From a Magic / Rare with added mods (several OK)")));
function cancelAll(): void { if (atOpen) restore(atOpen); emit("close"); }
function decide(): void {
  const k = (onePicks.value.length > 1 ? onePicks.value : onePicks.value[0] ?? null), f = multiWhite.value ? "fractured" : from.value;
  simOp("start-go", k == null || !k.length ? `white-${way.value}` : Array.isArray(k) && k.length > 1 ? "multi" : f);
  t.edit((d) => { applyStartChoice(d, k, f); if (!onePicks.value.length && way.value === "normal") clearStartMods(d); d.fracAsked = true; });
  emit("done");
}
</script>

<template>
  <ModalShell :open="true" layer="confirm" rec="tree-start-ask" :title="tr('どこから始める?', 'Where to start?')" width="w-full max-w-xl" full-on-phone body-class="px-4 py-3" @close="cancelAll">
    <div data-tree-start-ask :data-pattern="multiWhite ? 'multi-fixed' : 1" class="flex flex-col gap-3 text-[13px]">
      <!-- ✦ にする MOD を ☑ で。☑ が 2 つ以上なら ✦ を全部固定したレアからだけ、「(おすすめ)」は ✦ を付けていない時だけ。候補 (ブラッド MOD を除く) が無ければ節ごと出さない -->
      <section v-if="fracGoals.length" data-tree-start-ask-one class="g-item flex flex-col gap-2 bg-black/50 px-3 py-2.5">
        <b class="text-[15px] text-[var(--exile-color-text-title)]">{{ hasMarks ? tr("フラクチャー設定", "Fracture settings") : tr("フラクチャー設定 (おすすめ)", "Fracture settings (recommended)") }}</b>
        <p data-tree-start-ask-note role="note" :class="NOTE_CLS">{{ noteText }}</p>
        <p class="text-[12px] opacity-70">{{ tr("フラクチャー (✦) にする MOD を選ぶ", "Pick the mods to fracture (✦)") }}</p>
        <label v-for="a in fracGoals" :key="aimKey(a)" data-tree-start-ask-mod class="tap-row flex min-w-0 cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-white/[0.06]" :class="onePicks.includes(aimKey(a)) ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input data-ui="tree-start-ask-mod" v-model="onePicks" type="checkbox" :value="aimKey(a)" class="mt-1 shrink-0" />
          <span class="min-w-0 break-words" :class="onePicks.includes(aimKey(a)) ? 'text-mod-fractured' : 'text-[#c8c8ff]'">{{ onePicks.includes(aimKey(a)) ? "✦ " : "" }}{{ t.aimLabel(a) }}</span>
        </label>
      </section>
      <!-- (a) / (b): MOD が決まっている時だけ -->
      <div v-if="pickedGoal && !multiWhite" data-tree-start-ask-from class="flex flex-col gap-1.5 pl-4">
        <label v-for="o in FROMS" :key="o.k" :data-tree-start-ask-from-k="o.k" class="g-item flex cursor-pointer items-start gap-2 bg-black/50 px-3 py-2 hover:bg-white/[0.06]" :class="from === o.k ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input :data-ui="'tree-start-ask-from=' + o.k" v-model="from" type="radio" name="tree-start-ask-from" :value="o.k" class="mt-1 shrink-0" />
          <span class="flex min-w-0 flex-col gap-0.5"><b class="text-[var(--exile-color-text-title)]">{{ tr(...o.title) }}</b><span class="break-words text-[12px] opacity-75">{{ tr(...o.sub) }}</span></span>
        </label>
      </div>
      <!-- (S-13d) ベースの始め方を選ぶ: ノーマルから / MOD を追加したマジック・レアから (スタートの窓を開く) -->
      <section v-if="!multiWhite" data-tree-start-base-way class="g-item flex flex-col gap-1.5 bg-black/50 px-3 py-2.5" :class="!onePicks.length ? 'ring-1 ring-[rgba(163,52,42,0.8)]' : ''">
        <b class="text-[15px] text-[var(--exile-color-text-title)]">{{ tr("ベースの始め方を選ぶ (フラクチャー無し)", "Choose how the base starts (no fracture)") }}</b>
        <span class="text-[12px] opacity-70">{{ tr("✦ を付けない。狙いが全部ランダムで付くまで回すので、ふつうは高くつく", "No ✦. Every target has to roll at random, so it usually costs more") }}</span>
        <label data-tree-start-base-normal class="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-white/[0.06]" :class="!onePicks.length && way === 'normal' ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input data-ui="tree-start-base=normal" type="radio" name="tree-start-base-way" :checked="!onePicks.length && way === 'normal'" class="mt-1 shrink-0" @change="pickWay('normal')" />
          <b class="text-[var(--exile-color-text-title)]">{{ normalTitle }}</b>
        </label>
        <label data-tree-start-base-plus class="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-white/[0.06]" :class="!onePicks.length && way === 'plus' ? 'bg-[rgba(163,52,42,0.35)]' : ''">
          <input data-ui="tree-start-base=plus" type="radio" name="tree-start-base-way" :checked="!onePicks.length && way === 'plus'" class="mt-1 shrink-0" @change="pickWay('plus')" />
          <span class="flex min-w-0 flex-col gap-0.5">
            <b class="text-[var(--exile-color-text-title)]">{{ plusTitle }}</b>
            <span class="text-[12px] opacity-75">{{ tr("選ぶとスタートの窓が開き、狙いの MOD・外れ MOD を付けて始められる", "Opens the start window to add target or miss mods") }}</span>
          </span>
        </label>
        <div v-if="!onePicks.length && way === 'plus'" data-tree-start-base-plus-line class="flex min-w-0 items-center gap-2 pl-7 text-[12px]">
          <span class="min-w-0 flex-1 break-words text-sim-crafted">{{ plusLine || tr("まだ何も付けていない (このままならノーマルから)", "Nothing added yet (starts from Normal as is)") }}</span>
          <button type="button" data-tree-start-base-plus-edit class="g-btn sm shrink-0" @click="openPlus">{{ plusLine ? tr("変える", "Change") : tr("追加する", "Add") }}</button>
        </div>
      </section>
      <div class="flex justify-end gap-2">
        <button data-ui="tree-start-ask-cancel" type="button" class="g-btn sm" @click="cancelAll">{{ tr("やめる", "Cancel") }}</button>
        <button type="button" data-tree-start-ask-go class="g-btn-red min-h-10 px-4" @click="decide">{{ tr("これで始める (ツリーへ)", "Start (to the tree)") }}</button>
      </div>
    </div>
    <TreeStartPage v-if="plusOpen" ask-mode @done="plusDone" @cancel="plusCancel" />
  </ModalShell>
</template>
