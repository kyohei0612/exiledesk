<!--
  TreeRunBar.vue — 帯の「最終チェック」(S-70。前の名前「穴チェック」は 11-29 にやめた)「足りない所 n ▾」「100 人回す」(2026-10-22 オーナー「回すボタンもやろ？」)。回した結果のまとまりは TreeRunSum.vue (10-26 夜に分けた)。
  回す状態は use-tree-run.ts、木の上の層は TreeRunLayer.vue、回し終えた後のまとめは TreeRunReport.vue (木の枠へ Teleport)。回すとまず 1 人目が木を進む。
  帯の幅が狭い時は字を短く (帯の @container、オーナー 10-26 夜「1 行で表示させてくれ」。切らない・… にしない)
-->
<script setup lang="ts">
import { runFx, treeFx, unlitFx } from "./use-tree-fx";
import { computed, ref, watch } from "vue";
import TreeRunReport from "./TreeRunReport.vue";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { tr } from "../../../i18n/lang";
import { sameBoxJa } from "./tree-names";
import { FEW_N, runN } from "./use-tree-run";
import { simOp } from "../../../web/track";
import { isOldRecipe } from "../../../services/simulator/tree/tree-built";
import { useTree } from "./use-tree";
import { finalBusy, finalLockedWhy, finalName, finalTitle, finalUnsetWhy, holesCount, runLockedWhy } from "./hole-check";


/** test = 最終チェック (use-tree-check: 回している・今の道で合格・見つけた穴の数)。合格するまで「100 人回す」は灰色で押せない (S-70)。halted = 止まった人が出て途中で止めた */
const props = defineProps<{ /** ハズレ整理のボタンの状態 (end A7) */ tidy?: { step: string; unset: number; guide: boolean; busy: boolean; empty?: boolean; finalLit: boolean }; result: TreeRunResult | null; running: boolean; ready: boolean; test: { busy: boolean; passed: boolean; holes: number; /** 穴を見せている (札が押された状態) */ shown: boolean; /** まだ見ていない要確認 (end A11 ③、スイッチ stopWin) */ confirm?: number }; halted?: { box: string; n: number } | null; /** 今の結果が穴チェックの走行 (use-tree-run の test) */ drive?: boolean; /** 中止した時の人数 (S-70e) */ stopped?: number | null; /** 回した人数 (100 か 10) */ planned?: number; /** 合格・要確認の札の置き場 (view B2。無ければここ) */ passTo?: string }>();
const emit = defineEmits<{ /** few = 10 人回し (S-70e ⓪) */ run: [few?: boolean]; go: [id: string]; test: []; holes: []; holesOn: []; /** 穴の一覧の窓を開く (札の横の ▾) */ list: []; /** ハズレ整理 (end A7) */ tidy: []; /** 完成の後の案内から組む所へ戻る (S-198) */ tidyBack: [] }>();
/** 穴チェックに合格していないので「100 人回す」を止める (回している間は別の理由) */
const locked = computed(() => (frozenOld.value ? false : !props.test.passed || old.value));
/** 古いレシピ (S-104e): 印の間は 100 人回す・最終チェック (穴チェック) を押せない */
const old = computed(() => isOldRecipe(useTree().doc.value));
/** (スイッチ recipeFrozen、S-104g ②) 古いレシピでも押せる。押すと今の決まりで組み直し、穴チェックが済んでから回す (古い箱のままでは回さない) */
const frozenOld = computed(() => old.value);
const renewing = ref(false);
async function renewThen(run: boolean, few = false): Promise<void> {
  if (renewing.value) return;
  renewing.value = true;
  try {
    const d = await useTree().renewOld();
    if (!d || !run) return;
    // 組み直した木で最終チェックを回し (押した時だけ回る = 11-01 の後は自動で回らない。前はここで自動を待ち 60 秒で諦め、本番の作りで回せなかった、recipe C6)、
    // 済むまで待って、合格なら回す・穴があれば穴の一覧。整理で未設定が出たらそこで止める (光る箱へ寄る、run A5)
    const ok = await new Promise<boolean>((done) => {
      const t0 = setTimeout(() => { stop(); done(false); }, 60_000);
      // ran = 最終チェックが一度回った (回る前の「不合格」で止めない)。sorted = 整理が一度走った (組み直した直後の整理前の未設定で止めない)
      let ran = false, sorted = false;
      const stop = watch(() => `${props.test.busy}|${props.test.passed}|${props.tidy?.step}|${props.tidy?.busy}`, () => {
        if (props.tidy?.busy) { sorted = true; return; }
        if (props.test.busy) { ran = true; return; }
        if (!props.test.passed && !ran && !(sorted && props.tidy?.step === "unset")) return;
        clearTimeout(t0); queueMicrotask(() => stop()); done(props.test.passed);
      });
      emit("test");
    });
    if (ok) emit("run", few); else emit("holesOn");
  } finally { renewing.value = false; }
}
const onRun = (few = false): void => { if (frozenOld.value) void renewThen(true, few); else if (props.test.passed) emit("run", few); else emit("holesOn"); };
/**
 * 押せない訳 (乗せた時だけ帯の下に 1 行、S-70b)。前はボタンの title (ブラウザの吹き出し) と TreeRunSum の「100 人: まだ回していない」が 2 つ同時に出た
 * (オーナー 11-14「100人回すホバーで2種出るな」「回していないを今の合格すると回せる文言に変えるか」)。押せない間は title を付けず、押せる時は title だけ
 */
/** (end A7 ③) 未設定が残る間も最終チェックを消さず、押せない形で出す (訳は未設定の数)。訳は帯の下 (デイリーはすぐ右の注記、D-40c ③) */
const unsetLock = computed(() => props.tidy?.step === "unset");
const lockWhy = computed(() => (props.running || !locked.value ? null : old.value ? tr("古いレシピのため 100 人で回せません (手を触る・組み直すと今の決まりで組み直します)", "Old recipe: can't run 100 (touching a craft or rebuilding rebuilds it with current rules)") : props.test.confirm ? runLockedWhy(props.test.busy, props.test.holes, props.test.confirm) : finalLockedWhy()));
/** 回し終えた後の結果のまとめ (TreeRunReport)。回し終えたら開き、止まって止めた時は開かない。TreeRunSum の「結果のまとめ」・流れの帯の 4 でまた開く (開閉は置き場が持つ) */
const report = defineModel<boolean>("report", { required: true });
// (run C13) 回していない間に結果が替わった (タブを替えた・木を変えた) ら結果の札の金の縁を外す
watch(() => props.result, (r, was) => { if (was && r !== was && !props.running) void unlitFx(); });
watch(() => props.running, (on, was) => {
  if (was && !on && props.result) simOp("run-result", `${Math.round((props.result.finished / (props.result.n || 1)) * 100)}%`); // シミュの操作の流れ (web/sim-trail)
  // 止まる人が残る最終チェックは結果の窓を開かず、光る箱で見せる (run A0)
  // (run C13、スイッチ treeFx) 回し終えても窓は開かず、結果の札を脈打たせて金の縁に (窓は「結果のまとめ」・段の札 4 から)。回し始めは線を点が流れる
  if (treeFx()) { if (on) void runFx(true); else if (was && props.result && !props.halted) void runFx(false); return; }
  if (was && !on && props.result && !props.halted && !(props.tidy && props.drive && props.test.holes)) report.value = true; // 穴チェックの走行も回し終えたら開く (止まった箱・ループの一覧) if (on) report.value = false;
});
</script>

<template>
  <!-- 穴チェック (木を変えるたびに必ず自動で回る、S-70) → 合格 / 穴 n → 100 人回す。中身はルート精査 (5 人を辿り 30 人を回して穴を探す、費用は出さない) -->
  <!-- 未設定の間の灰色の「未設定 n つ」は出さない (赤い「未設定 n つ ▾」と同じ数が 2 つ並んでいた。11-11 オーナー「おすすめ」= 上の行を 1 行にする案 A) -->
  <button v-if="tidy && tidy.step !== 'check' && tidy.step !== 'unset'" type="button" data-tree-tidy :data-step="tidy.step" class="g-btn sm shrink-0 whitespace-nowrap" :class="tidy.guide && tidy.step === 'tidy' ? 'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.75)]' : ''" :disabled="tidy.busy || running || tidy.empty || tidy.step === 'unset'" :title="tidy.empty ? tr('手を足すと押せる', 'Add a craft first') : tidy.step === 'unset' ? tr('光る箱を決めると最終チェックへ進める', 'Decide the lit boxes to reach the final check') : tr(`${sameBoxJa()}へ自動でつなぎ、残りを未設定として洗い出す`,'Link outcomes to matching boxes and list what is left')" @click="emit('tidy')">{{ tidy.busy ? tr("整理中", "Sorting") : tidy.step === "unset" ? holesCount(tidy.unset) : tr("外れ整理", "Sort misses") }}</button>
  <button v-if="tidy?.guide" type="button" data-tree-tidy-back class="g-btn sm shrink-0 whitespace-nowrap" :title="tr('案内を閉じて手を足せる形に戻す (決めた所はそのまま)', 'Leave the guide and go back to building (your choices stay)')" @click="emit('tidyBack')">{{ tr("組むに戻る", "Back to building") }}</button>
  <button v-if="!tidy || tidy.step === 'check' || unsetLock" type="button" data-tree-test class="g-btn sm shrink-0 whitespace-nowrap" :class="tidy?.finalLit && !unsetLock ? 'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.75)]' : ''" :disabled="test.busy || running || (old && !frozenOld) || renewing || unsetLock" :data-test-locked="unsetLock ? '' : undefined" :title="unsetLock ? undefined : finalTitle()" @click="frozenOld ? void renewThen(false) : emit('test')">
    <template v-if="tidy?.busy">{{ tr("整理中", "Sorting") }}</template>
    <template v-else-if="test.busy">{{ finalBusy() }}</template>
    <template v-else>{{ finalName() }}</template>
  </button>
  <!-- 押せない訳 (end A7 ③): シミュは乗せた時だけ帯の下 (回すの訳 S-70b と同じ出し方)、デイリーはすぐ右の注記 (D-40c ③)。回すボタンの手前に置く -->
  <span v-if="unsetLock && tidy" data-tree-test-why class="shrink-0 whitespace-nowrap text-[12px] opacity-70">{{ finalUnsetWhy(tidy.unset) }}</span>
  <!-- 要確認が残る間は「✓ 合格」でなく黄色い「要確認 n」(end A11 ③、オーナー「要確認の癖に合格は」)。全部「このままでいい」を押すと合格に変わる -->
  <!-- (view B2) 合格・要確認の札は押した後に出る物なので 2 行目の右端 (passTo) へ。ここに残すと札の有無で 100 人回すが動いた -->
  <Teleport defer :to="passTo ?? 'body'" :disabled="!passTo">
  <span v-if="!test.passed && !test.busy && test.confirm" data-tree-test-confirm class="shrink-0 whitespace-nowrap rounded-full border border-amber-300/70 bg-amber-400/15 px-2 text-[12px] font-bold text-amber-200">{{ tr(`要確認 ${test.confirm}`, `${test.confirm} to review`) }}</span>
  <span v-if="test.passed && !test.busy" data-tree-test-ok class="shrink-0 whitespace-nowrap rounded-full bg-emerald-700/80 px-2 text-[12px] font-bold text-white">{{ tr("✓ 合格", "✓ Passed") }}</span>
  </Teleport>
  <!-- 未設定の札 = 一覧の窓の開け閉めだけ (11-08 オーナー「押したら未設定マーク消えるけどツリーの その挙動削除して未設定一覧ってので矢印の挙動に変えてくれ」「未設定もっかい押したら閉じるで」)。
       箱の ! は消さない (前の 10-25 の「押すとオフ」は撤回)。shown = 一覧を開いている。
       スイッチ unsetTopJump の間は出さない (下の「! 未設定 n つ ▸ 次へ」があるので。一覧は箱の右上の ! から。11-14 オーナー「なら上の未設定削除してええやろ」、end A8) -->
  <button type="button" data-tree-run class="g-btn sm shrink-0 whitespace-nowrap" :disabled="running || !ready || locked" :data-run-locked="locked && !running ? '' : undefined" :title="locked && !running ? undefined : test.passed ? tr(`${runN} 人をエンジンで回し、箱ごとに来た人数をツリーの上に重ねて出す (値段は結果のまとめで入れたベースの値段と今の相場)`, `Run ${runN} times with the engine and overlay how many reached each box (prices: the base price from the summary + current market)`) : tr('未設定を直すと回せる。押すと一覧を開く', 'Fix what is unset to run. Click to open the list')" @click="onRun()">{{ tr(`${runN} 人回す`, `Run ${runN}`) }}</button>
  <!-- 試走 = 10 人回す (S-70e ⓪、11-23 オーナー「ボタンの名前は試走って名前にしようかホバーで試走の中身教えてあげる感じで」): 100 人回すと同じ動きで人数だけ 10。押せない時の訳は 100 人回すと同じ (乗せた時に帯の下) -->
  <button type="button" data-tree-run-few class="g-btn sm shrink-0 whitespace-nowrap" :disabled="running || !ready || locked" :data-run-locked="locked && !running ? '' : undefined" :title="locked && !running ? undefined : tr(`試走: まず ${FEW_N} 人で回してみる (${runN} 人回すと同じ動きで、早く目安を見る)`, `Trial run: try ${FEW_N} runs first (same as Run ${runN}, a quick estimate)`)" @click="onRun(true)">{{ tr("試走", "Trial run") }}</button><span v-if="renewing" data-tree-old-renew-note class="shrink-0 whitespace-nowrap text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("新しい版で組み直してから回します", "Rebuilding with current rules before running") }}</span>
  <span v-if="lockWhy" data-tree-run-why class="shrink-0 whitespace-nowrap text-[12px] opacity-70">{{ lockWhy }}</span>
  <Teleport defer to="[data-tree-frame]"><TreeRunReport v-if="report && result && !running" :result="result" :test="drive" :note="stopped ? tr(`中止したので ${planned ?? runN} 人のうち終わった ${stopped} 人だけの結果`, `Stopped: results for the ${stopped} of ${planned ?? runN} runs that finished`) : undefined" @close="report = false" @go="(id) => emit('go', id)" /></Teleport>
</template>
<style>
/* 「100 人回す」(TreeRunBar の data-tree-run、灰色で押せない間も) に乗せた時だけ押せない訳を出す (S-70b)。置き場 SimTreePage の帯の送りの中で兄弟 */
@media (hover: hover) {
  /* 場所を取らない (横の物が詰まる、オーナー 11-14「全部1行で左詰めで」)。乗せた時は帯のすぐ下に浮かせて出す。
     帯の送り (data-tree-bar-scroll) は位置の基にならないので、浮いた字は送りに切られず、外の帯 (relative) の下に出る */
  [data-tree-run-why] { position: absolute; top: 100%; z-index: 40; margin-top: 2px; padding: 1px 8px; border-radius: 6px; background: rgba(21, 17, 12, 0.95); pointer-events: none; opacity: 0 !important; transition: opacity 120ms; }
  [data-tree-bar-scroll]:has([data-tree-run]:hover, [data-tree-run-few]:hover) [data-tree-run-why] { opacity: 0.75 !important; }
  /* 押せない最終チェックの訳も同じ出し方 (end A7 ③、乗せた時だけ帯の下) */
  [data-tree-test-why] { position: absolute; top: 100%; z-index: 40; margin-top: 2px; padding: 1px 8px; border-radius: 6px; background: rgba(21, 17, 12, 0.95); pointer-events: none; opacity: 0 !important; transition: opacity 120ms; }
  [data-tree-bar-scroll]:has([data-tree-test]:hover) [data-tree-test-why] { opacity: 0.75 !important; }
}
</style>
