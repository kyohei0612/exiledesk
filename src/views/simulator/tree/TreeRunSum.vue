<!--
  TreeRunSum.vue — 100 人回した結果のまとまり (結果の文・飛ばす・中止・止まり・打ち止め・結果のまとめ)。「結果を隠す / 出す」は 11-23 に消した (S-70e)。TreeRunBar から分けた (10-26 夜):
  上の帯の 1 行に置く (オーナー「1 行で表示させてくれ」)。PC の形 (1280 以上、U-53) だけなので置き場は 1 つ (前は 1100px 未満で木の下の右の列にも出していた)
-->
<script setup lang="ts">
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { tr } from "../../../i18n/lang";
import { driveSum } from "./hole-check";
import { runN } from "./use-tree-run";
import { computed, nextTick, onUpdated, ref, watch } from "vue";

/** 回す前の「n 人: まだ回していない」は出さない (スイッチ treeTrim、S-70b。オーナー 11-14「回してないかどうかなんてわかる」)。
    「100 人回す」に乗せた時は押せない訳だけを TreeRunBar が出す */

/** halted = 止まった人が出て途中で止めた (何人目)。walk = 1 人目が進んでいる所 */
const props = defineProps<{ result: TreeRunResult | null; running: boolean; stuck: [string, number][]; halted?: { box: string; n: number } | null; walk?: { step: number; total: number; cost: number } | null; /** 穴チェックの走行の結果 (費用を出さず人数だけ) */ test?: boolean; /** 回す人数 (回す前の文。スマホは 10 人 = S-94e) */ n?: number; /** 中止した時の人数 (S-70e) */ stopped?: number | null; /** 帯の 2 行目の右端に寄せた時 (S-94k2、スイッチ barRight): 文は … で切り、ボタンは切らない */ fit?: boolean; /** fit でも左詰めの置き場 (S-94k3、barOne): 回している間の幅の固定を使う (中止が左へ動かない) */ hold?: boolean }>();
const report = defineModel<boolean>("report", { required: true });
const emit = defineEmits<{ go: [id: string]; skip: []; stop: [] }>();
const pct = (r: TreeRunResult): string => `${Math.round((r.finished / (r.n || 1)) * 100)}`;
/** 沼った人が一番回っていた箱 */
const loopTop = (r: TreeRunResult): string | null => Object.entries(r.loopAt ?? {}).sort((a, z) => z[1] - a[1])[0]?.[0] ?? null;
const div = (x: number): string => (Number.isFinite(x) ? (x >= 100 ? x.toFixed(0) : x.toFixed(1)) : "—");
/** 帯の中の小さなボタン (ゲームの絵の枠は 1 つ 58px あり 1 行に入らなかった) */
/** (S-70e ③) 回している間は文 + 飛ばすの枠を一番広かった幅より縮めない = 中止が左へ動かない (帯が縮んで中止の所に「+ 新規」が来ていた、要望 fb:8204384024605:24bbe4a1) */
const hold = ref<HTMLElement | null>(null);
const holdW = ref(0);
/* fit (S-94k2) の時は使わない: 右寄せなので中止は右端で動かず、幅を固定すると歩きの文が消えた後に中止が帯の右へはみ出した (1397 → 1472) */
const holding = computed(() => props.running && !props.test && (!props.fit || !!props.hold));
const measure = (): void => { if (!holding.value || !hold.value) return; const w = hold.value.offsetWidth; /* CSS の px (getBoundingClientRect は html の拡大 zoom の分大きく、min-width に入れると増え続けた) */ if (w > holdW.value) holdW.value = w; };
watch(holding, (on) => { if (!on) holdW.value = 0; else void nextTick(measure); });
onUpdated(() => void nextTick(measure));
const MINI ="shrink-0 whitespace-nowrap rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[12px] text-sim-body hover:bg-white/10 hover:text-white aria-pressed:border-amber-400/60 aria-pressed:text-amber-100";
</script>

<template>
  <span class="flex min-w-0 items-center gap-1.5">
    <!-- 文 + 飛ばすの枠 (S-70e ③、runHold で回している間は縮めない) -->
    <span ref="hold" data-tree-run-hold class="flex items-center gap-1.5 empty:hidden" :class="[holdW ? '!flex' : '', fit ? 'min-w-0 justify-end' : 'shrink-0']" :style="holdW ? { minWidth: `${holdW}px` } : undefined">
    <!-- 一番大事な数字なので切らない (縮めるのはレシピの名前、10-22 金の指輪の録画で完成 % が … で切れた)。fit (S-94k2) の時だけ入らない分を … で切る (全文は乗せた時の title) -->
    <span v-if="!(!walk && !result)" data-tree-run-sum class="whitespace-nowrap tabular-nums" :class="[result && !running ? '' : 'opacity-70', fit ? 'min-w-0 truncate' : 'shrink-0']" @mouseenter="fit && (($event.currentTarget as HTMLElement).title = ($event.currentTarget as HTMLElement).textContent?.trim() ?? '')">
      <template v-if="walk">{{ tr(`1 人目が進んでいる ${walk.step}/${walk.total} 箱 · ${div(walk.cost)} 神`, `Run 1 walking ${walk.step}/${walk.total} boxes · ${div(walk.cost)} div`) }}</template>
      <template v-else-if="result && halted && halted.n === 1">{{ tr("1 人目が止まったので止めた (止まった箱を直して回し直す)", "Run 1 got stuck, stopped (fix the box and run again)") }}</template>
      <template v-else-if="result && halted">{{ tr(`${halted.n} 人目で止まったので止めた (止まった箱を直して回し直す)`, `Stopped at run ${halted.n}: a run got stuck (fix the box and run again)`) }}</template>
      <template v-else-if="result && test">{{ driveSum(result.n, result.finished) }}</template>
      <!-- 止まった人・失敗した人も数で並べる (止まりで回すのをやめない、S-205 ③) -->
      <template v-else-if="result">{{ stopped ? tr("中止 · ", "Stopped · ") : "" }}{{ tr(`${result.n} 人: 1 個 ${div(result.perItem)} 神 · 完成 ${pct(result)}%`, `${result.n} runs: ${div(result.perItem)} div/item · ${pct(result)}% done`) }}{{ result.stuck ? tr(` · 止まった ${result.stuck} 人`, ` · ${result.stuck} stuck`) : "" }}{{ result.failed ? tr(` · 失敗 ${result.failed} 人`, ` · ${result.failed} failed`) : "" }}</template>
      <!-- 回す前は「—」を並べず言葉で (壊れて見えた、11-03 オーナー「A でおｋ」、S-70b) -->
      <template v-else>{{ tr(`${n ?? runN} 人: まだ回していない`, `${n ?? runN} runs: not run yet`) }}</template>
    </span>
    <button v-if="walk" type="button" data-tree-run-skip :class="MINI" :title="tr('1 人目を見ずに残りを回す', 'Skip run 1 and play the rest')" @click="emit('skip')">{{ tr("飛ばす", "Skip") }}</button>
    </span>
    <!-- 中止 (S-70e、11-23 オーナー「100 人回しの中止ボタン」): 回している間だけ。押した時に回している人は捨て、それまでに終わった人だけでまとめる。穴チェックの走行には出さない -->
    <button v-if="running && !test" type="button" data-tree-run-stop :class="MINI" :title="tr('回すのをやめ、ここまでに終わった人だけで結果を出す', 'Stop and show results for the runs finished so far')" @click="emit('stop')">{{ tr("中止", "Stop") }}</button>
    <button v-for="[id, n] in running ? [] : stuck.slice(0, 1)" :key="id" type="button" data-tree-run-stuck-sum class="shrink-0 whitespace-nowrap rounded-full bg-rose-700/90 px-2 text-[12px] font-bold text-white hover:bg-rose-600" :title="tr('止まった箱へ寄る', 'Go to the stuck box')" @click="emit('go', id)">{{ tr(`止まり ${result?.stuck ?? n} 人`, `${result?.stuck ?? n} stuck`) }}</button>
    <!-- 沼った場所 = 上限に届いて止まった人。押すとその人たちが一番回っていた箱へ (loopAt、青枠の箱と同じ。S-72) -->
    <button v-if="result && !running && result.capped" type="button" data-tree-run-loop class="shrink-0 whitespace-nowrap rounded-full bg-rose-900/80 px-2 text-[12px] text-rose-100 hover:bg-rose-800" :title="tr('沼った場所 (青枠の箱) へ寄る', 'Go to the swamp (blue box)')" @click="loopTop(result) && emit('go', loopTop(result)!)">{{ tr(`沼った場所 ${result.capped} 人`, `${result.capped} swamped`) }}</button>
    <button v-if="result && !running && !halted" type="button" data-tree-run-report-open :class="MINI" :aria-pressed="report" @click="report = !report">{{ tr("結果のまとめ", "Summary") }}</button>
  </span>
</template>
