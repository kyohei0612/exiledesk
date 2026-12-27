<!--
  MoneyCell.vue — ヴァールの天秤 (Web) の、自動で入っている額を 1 行ずつ直す欄 (U-49g、オーナー 12-22)
  「デフォですうち入ってる場所は適正で表示して直すボタンで各自直せてそこだけ、その時にもプルダウンで選べる」
  ふだん: 適正 (1 以上の一番大きい単位) の字 + 「直す」。額は丸めない (答えと同じ値、オーナー 12-23)。直した行は琥珀の字と「戻す」。
  直している時: 欄 + 単位 (高貴 / カオス / 神) + 戻す + 閉じる。打った値は選んだ単位で読み、中は高貴で渡す (式は変えない)。
  単位を替えた時は欄の数はそのままで単位だけ替わる (額が変わる、手で直した扱い。オーナー 12-22)。
  使う所: 収支の単価・売値 (LedgerCard)。② の素材の単価 (StepPrices) と同じ形。
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import NumStep from "../../components/NumStep.vue";
import { currencyJa, fmtNum, rateOf, type DisplayCurrency } from "../../state/display-currency";
import UnitPick, { type UnitChoice } from "./UnitPick.vue";
import { setUnitOf, unitOf } from "./unit-memory";
import { vaalCur, vaalFair } from "./vaal-cur";

const props = defineProps<{
  /** 今使っている額 (高貴)。直した時は直した額 */
  value: number | null;
  /** 手で直してある */
  hand: boolean;
  /** 行の名前 (読み上げ用) */
  label: string;
  /** data-ui の頭 (例 vaal-ledger-each=vaal) */
  ui: string;
  /** 「戻す」の字 */
  resetText: string;
}>();
/** set の 2 つ目 = 打った数と単位 (収支の売値・買値を ② のジェムの値段へ書く時に、打った単位のまま残す。A-34・A-35) */
const emit = defineEmits<{ set: [ex: number | null, typed?: { v: number; c: DisplayCurrency }]; reset: [] }>();

const editing = ref(false);
/** 選んだ単位 (空 = 適正)。ページの中で行ごとに覚える (畳む・タブを替えるで部品が作り直されても消えない、12-22) */
const picked = computed<DisplayCurrency | null>({ get: () => unitOf(props.ui), set: (c) => setUnitOf(props.ui, c) });
const r3 = (x: number): number => Math.round(x * 1000) / 1000;
/** 単位は 1 以上になる一番大きい単位 (神 → カオス → 高貴)。額は丸めない (切り上げ・切り下げると答えの値とずれる、オーナー 12-23) */
const fair = computed(() => (props.value == null ? null : vaalFair(props.value)));
// 天秤では高貴を使わない (前に高貴で選んだ単位もカオスで出す、12-27 vaal-cur.ts)
const cur = computed<DisplayCurrency>(() => vaalCur(picked.value ?? fair.value ?? "divine"));
const shown = computed<number | null>(() => {
  const v = props.value;
  if (v == null || !Number.isFinite(v)) return null;
  const x = v / rateOf(cur.value);
  return props.hand ? r3(x) : Number(fmtNum(x));
});
/** 単位を替えても欄の数はそのまま、単位だけ替える (額の方が変わる。オーナー 12-22「普通に単位だけ変更してくれ」) */
function pick(c: UnitChoice): void {
  const typed = shown.value;
  picked.value = c === "auto" ? null : c;
  if (c !== "auto" && typed != null) emit("set", typed * rateOf(c), { v: typed, c });
}
/** 欄に打った時は、その時の単位も覚える (適正の単位で打った後に開き直しても同じ単位で出す) */
function typed(x: number | null): void {
  if (x != null) picked.value = cur.value;
  emit("set", x == null ? null : x * rateOf(cur.value), x == null ? undefined : { v: x, c: cur.value });
}
function reset(): void {
  emit("reset");
  picked.value = null;
  editing.value = false;
}
</script>

<template>
  <!-- 字の形と直す形は同じ升に重ね、大きい方の幅と高さを先に取る (「直す」「閉じる」で表の列も行も動かない、オーナー 12-25「入力しても１ｍｍもずれないでほしい」)。見せない方は visibility で押せない・読まれない -->
  <span class="vw-slot vw-cell-slot">
  <span class="vw-mat-v vw-cellm" :class="{ 'vw-keep-hidden': editing }">
    <span class="vw-mat-n" :class="{ 'vw-old': hand }">{{ shown == null ? "—" : `${shown} ${currencyJa(cur)}` }}</span>
    <button type="button" class="vw-lnk" :class="{ 'vw-keep-hidden': !hand }" :data-ui="`${ui}:clear`" @click="reset">{{ resetText }}</button>
    <button type="button" class="vw-lnk" :data-ui="`${ui}:edit`" @click="editing = true">{{ tr("直す", "Edit") }}</button>
  </span>
  <label class="vw-mat-v vw-cellm" :class="{ 'vw-keep-hidden': !editing }"><span class="sr-only">{{ label }}</span>
    <span class="vw-moneyin"><NumStep :model-value="shown" width="w-20" placeholder-text="—" :class="{ 'vw-hand': hand }" @update:model-value="typed($event)" /><UnitPick :model-value="cur" :ui="`${ui}:cur`" :label="`${label} ${tr('の単位', 'currency')}`" @update:model-value="pick" /></span>
    <button type="button" class="vw-lnk" :class="{ 'vw-keep-hidden': !hand }" :data-ui="`${ui}:clear`" @click="reset">{{ resetText }}</button>
    <button type="button" class="vw-lnk" :data-ui="`${ui}:done`" @click="editing = false">{{ tr("閉じる", "Done") }}</button>
  </label>
  </span>
</template>
