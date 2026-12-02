<!--
  TreeRunLayer.vue — 「100 人回す」の結果を木の上に重ねる層 (2026-10-22 オーナー「回すボタンもやろ？」「オーバーレイでいい、修正しやすい」)。
  組む画面 (箱・線・欄) には手を入れず、Vue Flow の zoom-pane の中に重ねる: 通った線は回数で太く明るく (実線だけ、点線・1px は使わない)、
  箱の右上に来た人数「n 人」、線の先に通った回数「n 回」、戻りの弧は箱の下に「↩ n 回」、誰も来ない箱は暗く、止まった箱に赤い札。
  数字は前の値から 0.3 秒で数え上げる (回している間に 2 人ごとに増える)。
  回す前の 1 人目が進む間は result が無く、今いる箱 (walk) を光らせ、まだ通っていない箱を暗くする (光は 1 箱の間の半分で次の箱へ滑る。長いと滑っている途中ばかりで箱からずれて見えた)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { BOX_H, BOX_W, type TreeBox } from "../../../services/simulator/tree/tree-model";
import { boxWord, type TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { redoLine } from "../../../services/simulator/tree/tree-run-swamp";
import { useSurfaceDoc } from "./tree-surface";
import type { MergeLine } from "./tree-merge";
import { tr } from "../../../i18n/lang";
import { reportTreeBug } from "./TreeBugReport.vue";
import { veilKeep } from "../../../services/simulator/tree/tree-veil";
const sd = useSurfaceDoc(); // この描き面の木 (S-09c。面の外では今のタブの木)
/** 止まりの札に乗せた時、その人の MOD と来た道 (S-72) */
/** 止まりの札の小窓は 1 行 (S-72f、スイッチ stuckOneLine。11-18 オーナー「止まりの説明絶対誰も理解できんし俺もできない。1行で」)。
 *  木の途中で行き先が無い止まり (印 bug) はサイトの不具合として要望へ促し、押すと木を付けた要望の窓を開く (「ツリー途中だからこれこそ関係なく要望へ送るボタンでしょ」) */
/** 不具合の 1 行 (文 B、11-18 オーナー「Ｂ　そのまま送れるように」): 「n 段目「…」の後の行き先がありません (サイトの不具合)」 */
const noWay = (id: string): string => { const b = boxWord(sd.doc.value, id); return tr(`${b}の後の行き先がありません (サイトの不具合)`, `No next box after ${b} (site bug)`); };
const bugLine = (id: string): string => tr(`${noWay(id)}。押すと要望・バグを送れます`, `${noWay(id)}. Click to send feedback`);
/** (案、頼み A Q3) 手の無い箱の親が ☑ なしの骨 (未発現のまま次へ) = 前の「☑ なしでその場で発現」で作った木の下の手が外れた所。やり直しを促し、押すと要望の窓も開く */
const veilRedo = (id: string): boolean => { const d = sd.doc.value, b = d.boxes[id], p = b?.parent ? d.boxes[b.parent] : null; return !!b && !b.hand && !b.back && !b.done && veilKeep(p?.hand); };
const redoLineOf = (id: string): string => tr(`${boxWord(sd.doc.value, id)}: 冒涜を ☑ なしで打つと未発現のまま次へ進む形に変わりました (12-02)。この箱に「発現」の手を置き直してください。押すと要望・バグも送れます`, `${boxWord(sd.doc.value, id)}: a desecration with no ticked mod now stays unrevealed (12-02). Put a Reveal craft on this box again. Click to send feedback too`);
const oneLine = (id: string): string => { const w = props.result?.stuckWhy[id]; return !w ? "" : w.bug ? bugLine(id) : veilRedo(id) ? redoLineOf(id) : (w.short ?? w.reason); };
function onStuck(id: string): void {
  // 要望の窓を先に開く (寄る方で結果の層が描き直される前に印を読む)。欄には何が起きたかを先に入れ、そのまま送れるように (S-72f)
  const w = props.result?.stuckWhy[id], n = props.result?.stuckAt[id] ?? 0, all = props.result?.n ?? 0;
  if (w?.bug) reportTreeBug(sd.doc.value, tr(`${all} 人回すと ${n} 人が止まった: ${noWay(id)}。止まり方: ${w.short ?? w.reason}`, `${n} of ${all} runs stopped: ${noWay(id)}. How: ${w.short ?? w.reason}`));
  else if (w && veilRedo(id)) reportTreeBug(sd.doc.value, tr(`${all} 人回すと ${n} 人が止まった: ${redoLineOf(id)}`, `${n} of ${all} runs stopped: ${redoLineOf(id)}`));
  emit("go", id);
}

/** 止まりの札をカードに被せない  */

interface Edge { id: string; stem: string; to: { id: string; d: string }[] }
const props = defineProps<{
  result: TreeRunResult | null; walk?: { box: string; ms: number; trail: ReadonlySet<string> } | null; k?: number; boxes: readonly TreeBox[]; posOf: (b: TreeBox) => { x: number; y: number };
  edges: readonly Edge[]; lines: readonly MergeLine[]; paths: ReadonlyMap<string, string>;
  /** 箱の本当の高さ (札・ボタンの行で BOX_H より高くなる。止まりの札を箱の下に置く) */
  heightOf?: (id: string) => number;
  /** 暗くする・光らせる箱の高さ (既定 BOX_H。スマホの全体図は見込みの EST_H で箱を置く) */
  boxH?: number;
  /** スマホの全体図 (S-94e): 線だけ倍率に関わらず画面の上で同じ太さ (lineK。全体図の倍率は PC の木より小さく、木の太さのままだと見えない)。ほかは PC と同じ */
  screenLines?: boolean;
}>();
const bh = computed(() => props.boxH ?? BOX_H);
const emit = defineEmits<{ go: [id: string] }>();

/** 数える物 (箱 = "b:<id>" の来た人数、線 = "e:<元>><先>" の回数、止まり = "s:<id>") */
const target = computed(() => {
  const r = props.result, t: Record<string, number> = {};
  if (!r) return t;
  for (const [id, b] of Object.entries(r.boxes)) if (b.reach) t[`b:${id}`] = b.reach;
  for (const [k, n] of Object.entries(r.edges)) t[`e:${k}`] = n;
  for (const [id, n] of Object.entries(r.stuckAt)) t[`s:${id}`] = n;
  return t;
});
// 数え上げ (前の値 → 今の値を 0.3 秒、ease-out)
const disp = ref<Record<string, number>>({});
let raf = 0;
watch(target, (to) => {
  cancelAnimationFrame(raf);
  const from = { ...disp.value }, t0 = performance.now(), MS = 300;
  const tick = (now: number): void => {
    // rAF の時刻は始めより前のことがある (負の割合で -17 万回と出た、10-22 金の指輪)
    const k = Math.max(0, Math.min(1, (now - t0) / MS)), e = 1 - (1 - k) ** 3, next: Record<string, number> = {};
    for (const key of Object.keys(to)) next[key] = (from[key] ?? 0) + (to[key]! - (from[key] ?? 0)) * e;
    disp.value = next;
    if (k < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}, { immediate: true });
onBeforeUnmount(() => cancelAnimationFrame(raf));
const v = (key: string): number => disp.value[key] ?? 0;
const int = (key: string): number => Math.round(v(key));

// 回数に比例 (平方根だと多くの線が 8px 近くに揃って差が見えなかった、10-22 開発版の靴)

/** 1 人目が今いる箱の位置 */
const lit = computed(() => { const b = props.walk ? props.boxes.find((x) => x.id === props.walk!.box) : null; return b ? props.posOf(b) : null; });
/** 1 人目がまだ通っていない箱 (暗くする。通った箱は明るく残る) */
const unwalked = computed(() => (props.walk ? props.boxes.filter((b) => !props.walk!.trail.has(b.id)).map((b) => ({ id: b.id, ...props.posOf(b) })) : []));
/** 光る枠の太さ・光は倍率に関わらず同じ見た目 (全体表示の 25% でも見える) */
const kk = computed(() => Math.max(1, props.k ?? 1));
/** 箱ごとの札 (来た人数・入ってきた回数・戻りの回数・止まり) */
const marks = computed(() => !props.result ? [] : props.boxes.map((b) => {
  const p = props.posOf(b), inKey = b.parent ? `e:${b.parent}>${b.id}` : null;
  const outBack = b.back ? Object.keys(target.value).filter((k) => k.startsWith(`e:${b.id}>`)).reduce((a, k) => a + int(k), 0) : 0;
  const st = props.result!.boxes[b.id];
  return { b, x: p.x, y: p.y, h: Math.max(BOX_H, props.heightOf?.(b.id) || 0), reach: int(`b:${b.id}`), inN: inKey ? int(inKey) : 0, outBack, stuck: int(`s:${b.id}`), moved: props.result!.moved[b.id] ?? 0, costIn: st?.costIn ?? 0, remain: st?.remain ?? 0, redo: redoLine(sd.doc.value, props.result!.swampRedo, b.id) };
}));
const div = (x: number): string => (x >= 100 ? x.toFixed(0) : x.toFixed(1));
</script>

<template>
  <!-- 通った線 (箱の後ろ、組む画面の線の上に重ねる) -->
  <!-- 1 人目が今いる箱 (光る枠。次の箱へ滑る) -->
  <div v-for="u in unwalked" :key="`uw-${u.id}`" data-tree-run-unwalked class="pointer-events-none absolute z-[8] rounded-xl bg-black/60" :style="{ left: `${u.x}px`, top: `${u.y}px`, width: `${BOX_W}px`, height: `${bh}px` }" />
  <div v-if="lit && walk" data-tree-run-walk :data-box-id="walk.box" class="pointer-events-none absolute z-[9] rounded-xl border-amber-300 bg-amber-300/25 transition-[left,top] ease-out"
    :style="{ transitionDuration: `${Math.round(walk.ms * 0.5)}ms`, borderWidth: `${3 * kk}px`, boxShadow: `0 0 ${18 * kk}px ${6 * kk}px rgba(243,194,107,0.8)`,
      left: `${lit.x - 4 * kk}px`, top: `${lit.y - 4 * kk}px`, width: `${BOX_W + 8 * kk}px`, height: `${bh + 8 * kk}px` }" />
  <template v-for="m in marks" :key="m.b.id">
    <!-- 誰も来ない箱は暗く -->
    <div v-if="!m.reach" data-tree-run-veil class="pointer-events-none absolute z-[8] rounded-xl bg-black/55" :style="{ left: `${m.x}px`, top: `${m.y}px`, width: `${BOX_W}px`, height: `${bh}px` }" />
    <span v-if="m.reach" data-tree-run-reach :data-box-id="m.b.id" class="pointer-events-auto absolute z-20 translate-x-[-100%] whitespace-nowrap rounded-full border border-amber-300/50 bg-[#1d160c]/95 px-2 text-[11px] tabular-nums text-amber-100 shadow-[0_2px_8px_rgba(0,0,0,0.6)] -translate-y-full"
      :style="{ left: `${m.x + BOX_W - 6}px`, top: `${m.y - 2}px` }"
      :title="tr(`来た人 ${m.reach} 人 · 着くまで平均 ${div(m.costIn)} 神 · ここから完成まで平均 ${div(m.remain)} 神`, `${m.reach} runs reached · avg ${div(m.costIn)} div to get here · avg ${div(m.remain)} div from here to done`)">{{ tr(`${m.reach} 人`, `${m.reach} runs`) }}</span>
    <!-- 札は箱の題・中の字に被せない (モンキー 11-01): 回数は箱の上の外、箱の下の札は本当の高さ m.h の下 -->
    <!-- 止まった人: 理由を箱の上に文で重ねる (前は赤い札の title だけ、10-26 失敗時の挙動の案 2)。押すとその箱へ寄る -->
    <!-- 止まりの札はカードに被せない (10-27 夜オーナー「カードに被ったまま消えない」= バグ): 箱のすぐ下に「止まり n 人」だけを常に出し、理由は乗せた時・押した時だけ広げる -->
    <button v-if="m.stuck" type="button" data-tree-run-stuck data-tree-run-stuck-pill :data-box-id="m.b.id" class="nodrag nopan group pointer-events-auto absolute z-20 whitespace-nowrap rounded-full border border-rose-400/70 bg-[#2a0d12]/95 px-2 text-left text-[11px] font-bold tabular-nums text-rose-50 shadow-[0_2px_8px_rgba(0,0,0,0.6)] hover:z-30 focus:z-30"
      :style="{ left: `${m.x + 6}px`, top: `${m.y + m.h + 4}px` }" @click="onStuck(m.b.id)">
      {{ tr(`止まり ${m.stuck} 人`, `${m.stuck} stuck`) }}
      <span data-tree-run-stuck-line :data-bug="result?.stuckWhy[m.b.id]?.bug ? '' : undefined" class="absolute left-0 top-full mt-1 hidden w-[260px] whitespace-normal break-words rounded-lg border border-rose-400/70 bg-[#2a0d12] px-2 py-1 font-normal leading-snug group-hover:block group-focus:block">{{ oneLine(m.b.id) }}</span>
    </button>
    <button v-else-if="m.stuck" type="button" data-tree-run-stuck :data-box-id="m.b.id" class="nodrag nopan pointer-events-auto absolute z-20 flex flex-col overflow-y-auto rounded-lg border border-rose-400/70 bg-[#2a0d12]/95 px-2 py-1 text-left text-[11px] leading-snug text-rose-50 shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
      :style="{ left: `${m.x + 4}px`, top: `${m.y + 26}px`, width: `${BOX_W - 8}px`, height: `${BOX_H - 30}px` }" :title="oneLine(m.b.id)" @click="onStuck(m.b.id)">
      <b class="tabular-nums">{{ tr(`止まり ${m.stuck} 人`, `${m.stuck} stuck`) }}</b><span class="break-words">{{ oneLine(m.b.id) }}</span>
    </button>
    <!-- 着いてから形の合う別の箱へ移った人 (tree-run の settle。矢印の先と実際に進む箱が違う時) -->
    <span v-if="m.moved" data-tree-run-moved class="pointer-events-auto absolute z-20 -translate-y-1/2 whitespace-nowrap rounded-full border border-cyan-300/50 bg-[#0d1a1c]/95 px-2 text-[11px] tabular-nums text-cyan-100"
      :style="{ left: `${m.x + 6}px`, top: `${m.y + m.h + 13 + (m.stuck ? 22 : 0)}px` }" :title="tr('着いた後、狙いの組と外れの有無が合う別の箱へ移った人の数 (矢印の先と違う箱へ進んだ)', 'Runs that arrived here and then moved on to another box with the same targets and misses (not the arrow’s box)')">{{ tr(`↪ ${m.moved} 人は別の箱へ`, `↪ ${m.moved} moved on`) }}</span>
    <!-- 沼った人が戻された先で打ち直した箱 (S-72、沼った場所 = 戻される元とは分けて出す): 戻される元の段と、沼った人 1 人あたりの打ち直しの手の数・約何回に 1 回当たるか -->
    <span v-if="m.redo" data-tree-run-redo :data-box-id="m.b.id" class="pointer-events-auto absolute z-20 -translate-y-1/2 whitespace-nowrap rounded-full border border-sky-400/60 bg-[#0c1622]/95 px-2 text-[11px] tabular-nums text-sky-100"
      :style="{ left: `${m.x + 6}px`, top: `${m.y + m.h + 13 + (m.stuck ? 22 : 0) + (m.moved ? 22 : 0)}px` }" :title="tr(`沼った人は ${m.redo.step} 段目の外れで前の段へ戻され、ここで 1 人あたり約 ${m.redo.per.toLocaleString('en-US')} 回打ち直した${m.redo.oneIn ? ` (当たりになるのは約 ${m.redo.oneIn.toLocaleString('en-US')} 回に 1 回)` : ''}。沼った場所は ${m.redo.step} 段目の青枠の箱`, `Swamped runs were sent back by misses at step ${m.redo.step} and redid this box about ${m.redo.per.toLocaleString('en-US')} times each${m.redo.oneIn ? ` (it hits about 1 in ${m.redo.oneIn.toLocaleString('en-US')})` : ''}. The swamp is the blue box at step ${m.redo.step}`)">{{ tr(`↩ ${m.redo.step} 段目から戻され 約 ${m.redo.per.toLocaleString('en-US')} 回${m.redo.oneIn ? ` (約 ${m.redo.oneIn.toLocaleString('en-US')} 回に 1 回当たり)` : ''}`, `↩ from step ${m.redo.step}, ×~${m.redo.per.toLocaleString('en-US')}${m.redo.oneIn ? ` (1 in ~${m.redo.oneIn.toLocaleString('en-US')})` : ''}`) }}</span>
  </template>
</template>
