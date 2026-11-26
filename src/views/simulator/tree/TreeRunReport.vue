<!--
  TreeRunReport.vue — 「100 人回す」を回し終えた後の結果のまとめ (2026-10-22 オーナー「回した後の結果レポート的なオーバーレイの実装は?」)。
  木の枠の上に重ねる (組む画面とは別の層、箱の人数の表示は残す)。中身: 1 個の平均・完成率・費用の幅 (安い 10%・中央・高い 10%)・
  止まり / 打ち止めの人数と箱・一番お金を使った箱 (上位 3)・カレンシー別の 1 人あたりの数と神。箱を押すとその箱へ寄る。
  値段は回した時と同じ (今の相場、高貴建て → 神、use-tree-run.ts)。出すのは TreeRunBar (帯) から木の枠へ Teleport。
  10-22 オーナー「どの始め方が安いかは結果のまとめで」: 一番上にこのタブの始め方のベースの値段 (取引所で探す・手で入れる) と、回したタブどうしの比べ
-->
<script setup lang="ts">
import { computed } from "vue";
import NumStep from "../../../components/NumStep.vue";
import DataNote from "../../../components/ui/DataNote.vue"; import { ODDS_NOTE } from "./use-tree-run";
import { startOf, startRarity, startsFractured } from "../../../services/simulator/tree/tree-model";
import { useTreeSearch, type TreeSearchKind } from "./use-tree-search";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { redoLine } from "../../../services/simulator/tree/tree-run-swamp";
import { useTree } from "./use-tree";
import { handLabel, handName, headOf, outName, startName } from "./tree-names";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { tr } from "../../../i18n/lang";
import { driveHead } from "./hole-check";
import { simOp } from "../../../web/track";
import TreeGoalStop from "./TreeGoalStop.vue";
import TreeSwampCards from "./TreeSwampCards.vue";
import TreeStopCards from "./TreeStopCards.vue";
import TreeRunWhy from "./TreeRunWhy.vue";
import { flag, type Flag } from "../../../web/release-flags";
/** (スイッチ checkCard) 完成しなかった訳のカードを完成率のすぐ下に (オーナー 11-27) */
const whyOn = flag("checkCard" as Flag);

/** test = 穴チェックの走行の結果 (10-27 オーナー: 足りない所があっても回し、どの箱で何人止まった・どこでループしたか。費用の欄は出さない) */
/** note = 見出しの下の 1 行 (スマホの 10 人の「振れます」、S-94e。11-07〜11-10 は 100 人で渡していなかった) */
const props = defineProps<{ result: TreeRunResult; test?: boolean; note?: string }>();
const emit = defineEmits<{ close: []; go: [id: string] }>();
const t = useTree();

const div = (x: number): string => (!Number.isFinite(x) ? "—" : x >= 100 ? x.toFixed(0) : x.toFixed(1));
/** 1 人目の挑戦の 1 行 (S-72c) */
const firstTryLine = (f: NonNullable<TreeRunResult["firstTry"]>): string =>
  tr(`1 人目の挑戦 (${props.result.n} 人とは別、失敗しても最初から作り直す): `, `First run (separate from the ${props.result.n}, restarts from scratch on failure): `)
  + (f.end === "done" ? tr(`${f.restarts} 回作り直して完成 · ${div(f.cost)} 神`, `done after ${f.restarts} restart(s) · ${div(f.cost)} div`)
  : f.end === "capped" ? tr(`上限まで挑戦したが完成せず (${f.restarts} 回作り直し)`, `hit the limit without finishing (${f.restarts} restart(s))`)
  : tr("途中で止まった", "got stuck"));
const pct = computed(() => Math.round((props.result.finished / (props.result.n || 1)) * 100));
/** 1 個 (高貴建ての値段 → 神、回した時と同じ) */
const price = (k: string): number => t.treePrice(k) / (t.treePrice("divine") || 1);
/** 箱の名前 (打つ手の名前、無ければ結果の名前) */
// 手の無い箱は木の箱の題と段で出す (前は結果の種類だけで「外れ で 65 人」「外れ で 38 人」と同じ字が並んだ、11-16 オーナー「日本語上手く分かりやすい感じで調整してくれ」)
const boxName = (id: string): string => { const b = t.doc.value.boxes[id]; if (!b) return id; if (b.hand) return handLabel(b.hand); if (id === "start") return tr("始まり", "Start"); const n = stepOf(t.doc.value, id), h = headOf(b, t.aimShort) || outName(b.out); return tr(`${n} 段目「${h}」`, `step ${n} "${h}"`); };
/** カレンシー別 (1 人あたりの数・神、神の多い順) */
const uses = computed(() => Object.entries(props.result.uses).map(([k, n]) => ({ k, name: handName(k), n, div: n * price(k) })).sort((a, z) => z.div - a.div || z.n - a.n));
const SHOW = 8;
const rest = computed(() => uses.value.slice(SHOW).reduce((a, u) => a + u.div, 0));
/** 確定フラクチャーで足した始まりの品 (1 人あたりの数・神)。値段が無ければ神は — */
const startRedo = computed(() => { const n = (props.result.persons ?? []).reduce((a, p) => a + (p.redo ?? 0), 0) / (props.result.n || 1); return n > 0.005 ? { n, div: props.result.startCost > 0 ? n * props.result.startCost : NaN } : null; });
const stuck = computed(() => Object.entries(props.result.stuckAt).sort((a, z) => z[1] - a[1]));
/** 止まりのうち木の不具合 (予期せぬ狙い MOD で止まった人を除く。直すと先へ進む、S-72g。11-16 オーナー「箱が止まった時→原因→予期せぬかマジバグか」) */
/** 予期せぬ狙い MOD の止まり (やり直して完成・失敗で終わった人も含む回数)。止まりで終わった人が 0 でも欄を出す */
const oddN = computed(() => [props.result.goalStop, props.result.essStop, props.result.lowStop].reduce((a, m) => a + Object.values(m ?? {}).reduce((x, n) => x + n, 0), 0));
const bugStuck = computed(() => stuck.value.map(([id, n]) => [id, n - (props.result.stuckOdd?.[id] ?? 0)] as const).filter(([, n]) => n > 0));
/** 沼った場所 (上限に届いた人が一番回っていた箱、多い順。青枠の箱と同じ) */
const loops = computed(() => Object.entries(props.result.loopAt ?? {}).sort((a, z) => z[1] - a[1]));
/** 止まりの窓・沼った場所のカード (スイッチ stopWin) */
const winOn = flag("stopWin");
/** 頭の行の 3 つ目に「予測不可 n 回」、欄の外枠は赤でなく他の欄と同じ地 (赤は木の不具合の行だけ) (S-33e ⑨、スイッチ unpredict) */
const oddOn = flag("unpredict");
/** 止まり (ツリーの不具合) のカード (S-72h、スイッチ stopCard) */
const cardOn = flag("stopCard");
/** 沼った場所 (戻される元) ごとの、戻された先で打ち直した箱と 1 人あたりの手の数・約何回に 1 回当たるか (S-72) */
const redosOf = (from: string): Redo[] => Object.entries(props.result.swampRedo ?? {}).filter(([, r]) => r.from === from).map(([box]) => ({ box, ...redoLine(t.doc.value, props.result.swampRedo, box)! }));
type Redo = { box: string; step: number; per: number; oneIn: number | null };
/** 段 + 手の名前 (「8 段目のカオスオーブ」)。手の無い箱は boxName */
const stepHand = (id: string): string => { const b = t.doc.value.boxes[id]; return b?.hand ? tr(`${stepOf(t.doc.value, id)} 段目の${handLabel(b.hand)}`, `step ${stepOf(t.doc.value, id)} ${handLabel(b.hand)}`) : boxName(id); };
const num = (x: number): string => Math.round(x).toLocaleString("en-US");
/** 割合 (0〜1) を言葉に: 9.5 割以上は「ほぼ全部」、1 割以上は「約 n 割」、それより下は「約 n%」 */
const part = (x: number): string => (x >= 0.95 ? tr("ほぼ全部", "almost all") : x >= 0.095 ? tr(`約 ${Math.round(x * 10)} 割`, `about ${Math.round(x * 10) * 10}%`) : tr(`約 ${Math.max(1, Math.round(x * 100))}%`, `about ${Math.max(1, Math.round(x * 100))}%`));
/** 打ち直しの行 (S-72): 段と手・1 人あたりの手の数・約何回に 1 回当たり・戻された段 */
const redoText = (r: Redo): string =>
  tr(`→ ${stepHand(r.box)}で打ち直し 約 ${num(r.per)} 回 (1 人あたり${r.oneIn ? `、約 ${num(r.oneIn)} 回に 1 回で当たり` : ""}。${r.step} 段目の外れで戻された)`,
    `→ redone at ${stepHand(r.box)} ×~${num(r.per)} each${r.oneIn ? ` (hits about 1 in ${num(r.oneIn)})` : ""}, sent back by misses at step ${r.step}`);
/**
 * 完成率が低い訳 (S-72g、オーナー 11-23「アとウで分かりやすく書いてくれ完成率が低い理由というか」): 完成率のすぐ下に、上限に届いた人が何の上限で止まったか・
 * その人たちの手の一番多い所と当たりの割合を短く。止まり・失敗の人は数だけ (訳は下の欄)。全員完成した時と上限に届いた人がいない時は出さない
 */
const lowWhy = computed(() => {
  const r = props.result, w = r.lowWhy, left = r.n - r.finished;
  if (!w || !left) return null;
  const lines: string[] = [], other = left - w.steps - w.money;
  if (w.steps) lines.push(tr(`完成しなかった ${left} 人${other || w.money ? ` のうち ${w.steps} 人は、` : "は、みな "}1 人 ${num(w.capSteps)} 手まで打っても完成しなかった (お金は 1 人の使える額の${part(w.moneyShare)}しか使っていない)`,
    `${other || w.money ? `${w.steps} of the ${left} unfinished runs` : `All ${left} unfinished runs`} made ${num(w.capSteps)} crafts each without finishing (spending only ${part(w.moneyShare)} of the money a run may use)`));
  if (w.money) lines.push(tr(`${w.steps ? "" : `完成しなかった ${left} 人のうち `}${w.money} 人は、1 人の使える額 (${div(w.capDiv)} 神) を使い切っても完成しなかった`, `${w.money} unfinished run(s) used up the money a run may use (${div(w.capDiv)} div) without finishing`));
  if (other > 0) lines.push(tr(`ほかの ${other} 人は止まり・失敗 (下の欄)`, `The other ${other} got stuck or failed (see below)`));
  return { lines, top: w.top };
});
/** 手の一番多い所の 1 行 (押すとその箱へ) */
const topText = (x: { box: string; share: number; tries: number; hits: number }): string =>
  tr(`打った手の${part(x.share)}は ${stepHand(x.box)}${x.hits ? `で、当たりになるのは約 ${num(x.tries / x.hits)} 回に 1 回` : ""}`,
    `${part(x.share).replace(/^./, (c) => c.toUpperCase())} of their crafts were ${stepHand(x.box)}${x.hits ? `, which hits about 1 in ${num(x.tries / x.hits)}` : ""}`);
/** 止まった理由 (最初の 1 人、tree-run の stuckWhy) */
const whyOf = (id: string): string => props.result.stuckWhy[id]?.reason ?? "";
/** 止まり方の 1 行の要約 (無い古い結果は詳しい文) */
const shortOf = (id: string): string => props.result.stuckWhy[id]?.short ?? whyOf(id);
/** 取引所で探す (開くだけ、値段は手で入れる。ノーマル = 白、フラクチャー済み = ✦ の MOD がフラクチャー、ほかは ✦ が無いので探せない) */
const ts = useTreeSearch();
simOp("report-open");
// (S-75b、スイッチ tradeRarity) ✦ の無いマジック・レアの始まりは、その品のレアリティと ＋ の MOD で探す (前は押せなかった)
const searchKind = computed((): TreeSearchKind | null => (startsFractured(t.doc.value) ? "fractured" : startRarity(t.doc.value) === "normal" ? "white" : flag("tradeRarity" as Flag) ? "plus" : null));
const priceIn = computed(() => startOf(t.doc.value).price ?? null);
</script>

<template>
  <section data-tree-run-report class="nodrag nopan pointer-events-auto absolute right-3 top-3 z-40 flex max-h-[calc(100%-24px)] w-[360px] flex-col overflow-hidden rounded-xl border border-amber-400/40 bg-[#14100b]/[0.97] text-[13px] text-[#e6dcc6] shadow-[0_10px_30px_rgba(0,0,0,0.7)] vo:inset-x-2 vo:bottom-2 vo:top-auto vo:max-h-[72%] vo:w-auto">
    <header class="flex items-center gap-2 border-b border-white/10 px-3 py-2">
      <b class="text-[14px] text-amber-200">{{ test ? driveHead(result.n) : tr(`${result.n} 人回した結果`, `Result of ${result.n} runs`) }}</b>
      <DataNote v-if="!test" small :text="tr('目安', 'Estimate')" :hint="ODDS_NOTE(result.n)" />
      <button type="button" data-tree-run-report-close class="g-btn sm ml-auto" @click="emit('close')">{{ tr("ツリーに戻る", "Back to tree") }}</button>
    </header>
    <p v-if="note" data-tree-run-report-note class="border-b border-white/10 px-3 py-1 text-[12px] text-amber-100/80">{{ note }}</p>
    <div class="flex min-h-0 flex-col gap-3 overflow-y-auto px-3 py-3">
      <!-- 穴チェックの走行: 完成・止まり・ループの人数と、止まった箱 (理由)・ループの箱。押すとその箱へ -->
      <div v-if="test" data-tree-test-drive class="flex flex-col gap-2">
        <div class="flex flex-wrap items-baseline gap-x-3 tabular-nums">
          <span class="text-[20px] font-bold text-amber-100">{{ tr(`完成 ${result.finished} 人`, `${result.finished} finished`) }}</span>
          <span :class="result.stuck ? 'text-rose-300' : 'text-[#a99d86]'">{{ tr(`止まり ${result.stuck} 人`, `${result.stuck} stuck`) }}</span>
          <span :class="result.capped ? 'text-rose-300' : 'text-[#a99d86]'">{{ tr(`ループ ${result.capped} 人`, `${result.capped} looping`) }}</span>
          <!-- 失敗 (ここで終わり) の箱で止めた人 (止まりとは別) -->
          <span v-if="result.failed" data-tree-run-failed class="text-rose-200/80">{{ tr(`失敗 ${result.failed} 人`, `${result.failed} failed`) }}</span>
        </div>
        <p v-if="!result.stuck && !result.capped" class="text-emerald-300">{{ tr("止まった人・ループした人はいない", "No run got stuck or looped") }}</p>
        <div v-if="stuck.length || oddN" class="rounded-md border border-rose-400/40 bg-rose-900/20 px-2 py-1.5">
          <h4 v-if="bugStuck.length" class="mb-1 text-[12px] text-rose-200">{{ tr("ツリーの不具合 (直すと先へ進む)", "Tree problems (fix these to continue)") }}</h4>
          <!-- 1 行の要約 + 人数、詳しい文は開いた時だけ (11-08、止まりの訳 10 種) -->
          <div v-for="[id, n] in bugStuck" :key="id" class="py-0.5">
            <button type="button" data-tree-test-drive-stuck class="block w-full break-true text-left text-[12px] text-rose-100 underline-offset-2 hover:underline" @click="emit('go', id)">{{ tr(`${boxName(id)} で ${n} 人`, `${n} at ${boxName(id)}`) }}<span v-if="shortOf(id)" class="block text-[11px] text-rose-200/85">→ {{ shortOf(id) }}</span></button>
            <details v-if="whyOf(id) && whyOf(id) !== shortOf(id)" class="text-[11px] text-rose-200/70"><summary class="cursor-pointer select-none">{{ tr("詳しく", "Details") }}</summary><p class="break-true">{{ whyOf(id) }}</p></details>
          </div>
          <TreeGoalStop :goal-stop="result.goalStop" :ess-stop="result.essStop" :low-stop="result.lowStop" :win="result.stopWin" @go="emit('go', $event)" />
        </div>
        <div v-if="loops.length" class="rounded-md border border-amber-400/40 bg-amber-900/20 px-2 py-1.5">
          <h4 class="mb-1 text-[12px] text-amber-200">{{ tr("沼った場所 (青枠の箱)", "Swamps (blue boxes)") }}</h4>
          <template v-for="[id, n] in loops" :key="id">
            <button type="button" data-tree-test-drive-loop class="block w-full break-true py-0.5 text-left text-[12px] text-amber-100 underline-offset-2 hover:underline" @click="emit('go', id)">{{ tr(`${boxName(id)} の辺りで ${n} 人`, `${n} around ${boxName(id)}`) }}</button>
            <button v-for="r in redosOf(id)" :key="r.box" type="button" data-tree-test-drive-redo class="block w-full break-true pl-3 text-left text-[11px] text-amber-200/85 underline-offset-2 hover:underline" @click="emit('go', r.box)">{{ redoText(r) }}</button>
          </template>
        </div>
      </div>
      <template v-else>
      <!-- 1 個の平均・完成率 -->
      <div class="flex items-baseline gap-3">
        <span class="text-[26px] font-bold tabular-nums text-amber-100">{{ div(result.perItem) }}<small class="ml-1 text-[14px] font-normal">{{ tr("神 / 1 個", "div / item") }}</small></span>
        <span class="ml-auto tabular-nums" :class="pct < 100 ? 'text-rose-300' : 'text-emerald-300'">{{ tr(`完成 ${pct}%`, `${pct}% done`) }}</span>
      </div>
      <!-- (スイッチ checkCard) 完成率のすぐ下に 完成率が低い訳・止まり・沼る・予測不可 のカード (オーナー 11-27)。下の止まりの欄は出さない -->
      <TreeRunWhy v-if="whyOn" :result="result" :bug-stuck="bugStuck" @go="emit('go', $event)" />
      <!-- 完成率が低い訳 (S-72g): 何の上限で止まったか・手の一番多い所と当たりの割合。押すとその箱へ -->
      <div v-else-if="lowWhy" data-tree-run-report-why class="-mt-1 rounded-md border border-rose-400/30 bg-rose-950/30 px-2 py-1.5 text-[12px] leading-snug">
        <h4 class="mb-0.5 text-rose-200">{{ tr("完成率が低い訳", "Why the finish rate is low") }}</h4>
        <p v-for="(l, i) in lowWhy.lines" :key="i" class="break-true text-rose-100/90">{{ l }}</p>
        <button v-if="lowWhy.top" type="button" data-tree-run-report-why-top class="mt-0.5 block w-full break-true text-left text-sky-200 underline-offset-2 hover:underline" @click="emit('go', lowWhy.top.box)">{{ topText(lowWhy.top) }}</button>
      </div>
      <!-- 1 人目の挑戦 (S-72c、スイッチ firstTry): 失敗でも作り直して完成まで続けた 1 人。100 人の数には入っていない -->
      <p v-if="result.firstTry" data-tree-run-first-try :data-end="result.firstTry.end" class="-mt-2 break-true text-[12px] leading-snug" :class="result.firstTry.end === 'done' ? 'text-emerald-200/90' : 'text-[#a99d86]'">{{ firstTryLine(result.firstTry) }}<span class="ml-1 opacity-70">{{ tr("1 人の例 (運でぶれる)", "One example run (luck varies)") }}</span></p>
      <!-- この始め方のベースの値段 (取引所の値段を手で入れる。入れると回し直さずに 1 個の神へ足し直す = use-tree-run の withStartCost、10-25 オーナー) -->
      <div data-tree-run-report-start class="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5">
        <h4 class="mb-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-true text-[12px] text-[#a99d86]">{{ tr(`ベースの値段 · ${startName(t.doc.value)}`, `Base price · ${startName(t.doc.value)}`) }}</h4>
        <div class="flex items-center gap-2">
          <NumStep data-tree-run-report-price :model-value="priceIn" width="w-24" placeholder-text="—" @update:model-value="t.setStartPrice" /><span>{{ tr("神", "div") }}</span>
          <button type="button" data-tree-run-report-search class="g-btn sm ml-auto" :disabled="!searchKind || !ts.can(searchKind)" :title="searchKind ? tr('取引所で探す (開くだけ。値段は手で入れる)', 'Search the trade site (opens it; type the price yourself)') : tr('ノーマル・フラクチャー済みの始め方で探せる', 'Available for normal and fractured starts')" @click="searchKind && ts.search(searchKind)">{{ tr("取引所で探す", "Search trade") }}</button>
        </div>
      </div>
      <!-- 費用の幅 (完成した人) -->
      <div>
        <h4 class="mb-1 text-[12px] text-[#a99d86]">{{ tr("完成した人の費用 (神)", "Cost of finished runs (div)") }}</h4>
        <div class="grid grid-cols-3 gap-1.5 text-center tabular-nums">
          <div class="rounded-md bg-white/[0.04] py-1"><div class="text-[11px] text-[#a99d86]">{{ tr("安い 10%", "Cheapest 10%") }}</div>{{ div(result.p10) }}</div>
          <div class="rounded-md bg-white/[0.06] py-1"><div class="text-[11px] text-[#a99d86]">{{ tr("中央", "Median") }}</div><b>{{ div(result.median) }}</b></div>
          <div class="rounded-md bg-white/[0.04] py-1"><div class="text-[11px] text-[#a99d86]">{{ tr("高い 10%", "Priciest 10%") }}</div>{{ div(result.p90) }}</div>
        </div>
      </div>
      <!-- カレンシー別 (スイッチ runSumWords の間は主の欄 = 費用の幅のすぐ下、オーナー「下の一人当たりの金額のが知りたいこと多い」。閉じている間は今までどおり一番下) -->
      <div v-if="!test" data-tree-run-report-uses>
        <h4 class="mb-1 text-[12px] text-[#a99d86]">{{ tr("カレンシー別の数 (1 人あたり)", "Currency used (per run)") }}</h4>
        <div v-for="u in uses.slice(0, SHOW)" :key="u.k" class="flex items-center gap-2 py-0.5">
          <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-true">{{ u.name }}</span>
          <span class="shrink-0 tabular-nums text-[#a99d86]">{{ tr(`${div(u.n)} 個`, `×${div(u.n)}`) }}</span>
          <span class="w-16 shrink-0 text-right tabular-nums">{{ div(u.div) }} {{ tr("神", "div") }}</span>
        </div>
        <div v-if="uses.length > SHOW" class="flex py-0.5 text-[#a99d86]"><span class="flex-1">{{ tr(`ほか ${uses.length - SHOW} 種`, `${uses.length - SHOW} more`) }}</span><span class="w-16 text-right tabular-nums">{{ div(rest) }} {{ tr("神", "div") }}</span></div>
        <!-- (S-70d) 確定フラクチャーで足した始まりの品 (作り直し)。上の合計と 1 個の値段が合うように -->
        <div v-if="startRedo" data-tree-run-report-start-redo class="flex items-center gap-2 py-0.5">
          <span class="min-w-0 flex-1 truncate vo:overflow-visible vo:whitespace-normal vo:break-true">{{ tr("始まりの品 (作り直し)", "Starting item (redo)") }}</span>
          <span class="shrink-0 tabular-nums text-[#a99d86]">{{ tr(`${div(startRedo.n)} 個`, `×${div(startRedo.n)}`) }}</span>
          <span class="w-16 shrink-0 text-right tabular-nums">{{ div(startRedo.div) }} {{ tr("神", "div") }}</span>
        </div>
      </div>
      <!-- 止まり・沼った場所 -->
      <div v-if="!whyOn && (result.stuck || result.capped || oddN)" data-tree-run-report-stuck class="rounded-md border px-2 py-1.5" :class="oddOn ? 'border-white/10 bg-white/[0.03]' : 'border-rose-400/40 bg-rose-900/20'">
        <div :class="oddOn ? 'text-[#d9ccb4]' : 'text-rose-200'">{{ tr(`止まり ${result.stuck} 人 · 沼った場所 ${result.capped} 人`, `${result.stuck} stuck · ${result.capped} swamped`) }}<span v-if="oddOn && oddN" data-tree-run-report-odd class="text-[#e3c9a3]">{{ tr(` · 予測不可 ${oddN} 回`, ` · ${oddN} unpredictable`) }}</span></div>
        <!-- (スイッチ stopCard、S-72h) 止まりも沼・予測不可と同じカード。原因は遊びの言葉、不具合はカードから要望へ -->
        <TreeStopCards v-if="cardOn" :result="result" :rows="bugStuck" @go="emit('go', $event)" />
        <h4 v-if="bugStuck.length && !cardOn" class="mt-1 text-[12px] text-rose-200">{{ tr("ツリーの不具合 (直すと先へ進む)", "Tree problems (fix these to continue)") }}</h4>
        <button v-for="[id, n] in cardOn ? [] : bugStuck" :key="id" type="button" data-tree-run-report-bug class="block w-full break-true py-0.5 text-left text-[12px] text-rose-100 underline-offset-2 hover:underline" @click="emit('go', id)">{{ tr(`${boxName(id)} で ${n} 人`, `${n} at ${boxName(id)}`) }}<span v-if="shortOf(id)" class="block text-[11px] text-rose-200/85">→ {{ shortOf(id) }}</span></button>
        <!-- (スイッチ stopWin、S-72) 沼った場所は止まりの窓と同じ形のカード -->
        <TreeSwampCards v-if="winOn" :result="result" @go="emit('go', $event)" />
        <template v-for="[id, n] in winOn ? [] : loops" :key="id">
          <button type="button" data-tree-run-report-swamp class="block w-full break-true text-left text-[12px] text-sky-200 underline-offset-2 hover:underline" @click="emit('go', id)">{{ tr(`${stepHand(id)} で沼った ${n} 人`, `${n} swamped at ${stepHand(id)}`) }}</button>
          <!-- 戻された先で打ち直した箱は分けて出す (S-72、沼った場所 = 戻される元) -->
          <button v-for="r in redosOf(id)" :key="r.box" type="button" data-tree-run-report-redo class="block w-full break-true pl-3 text-left text-[11px] text-sky-200/80 underline-offset-2 hover:underline" @click="emit('go', r.box)">{{ redoText(r) }}</button>
        </template>
        <TreeGoalStop :goal-stop="result.goalStop" :ess-stop="result.essStop" :low-stop="result.lowStop" :win="result.stopWin" @go="emit('go', $event)" />
      </div>
      </template>
      <!-- 一番お金を使った箱 (S-70d 11-20 夜: スイッチ runSumWords の間は出さない。オーナー「なら金のかかった手いらんわ」) -->
    </div>
  </section>
</template>
