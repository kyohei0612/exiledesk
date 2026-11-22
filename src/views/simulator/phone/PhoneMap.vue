<!--
  PhoneMap.vue — スマホ版の下に常に出すツリーの全体図 (2026-10-26 オーナー「スマホ版が死ぬほど使いづらい」の ①・④)。
  箱の置き場は PC と同じ TreeBox の x・y を縮めて描くだけ (形は PC の木と同じ)。線は親 → 結果の箱 (手の矢印)。戻りの線は今の質問の分だけ水色で。
  今の質問の箱が光る (① = その箱、② = 手の箱と結果の箱)。押すと移らずに箱の重ね窓 (PhoneBoxSheet、10-26 オーナーの選んだ案 B「タップでワープじゃなくて展開して手を見せる」)。
  ④ 戻り先を選んでいる時 (mapPick): 戻れる箱だけ明るく、押すとその箱の重ね窓 (「ここへ戻す」で決める)。図は大きく開く。⤢ で大きさを切り替え。
  mini = 重ね窓の中の小さな図 (押せない、focus の箱が光る)。線は箱どうしのつながりだけ (オーナー 10-26「線かいてね つながりのみ」、2px の実線)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { BOX_H, BOX_W } from "../../../services/simulator/tree/tree-model";
import { treeBounds } from "../../../services/simulator/tree/tree-drawn-bounds";
import { backTargetsOf } from "../tree/tree-merge";
import { OUT_LOOK, outName } from "../tree/tree-names";
import { mapFolded } from "./map-fold";
import { mapPick, sheet, usePhoneQuiz } from "./use-phone-quiz";
import { tr } from "../../../i18n/lang"; import { isLowTierBox, LOW_SHORT } from "../../../services/simulator/tree/tree-low-tier";
import { handIcon as iconOf } from "../tree/tree-names";
import { hiddenCount, stripChains, stripFolds, stripHidden, stripOpen, toggleStripFold, stopToHead } from "../../../services/simulator/tree/tree-strip-fold";

const props = defineProps<{ /** 重ね窓の中の小さな図: その箱を光らせ、押せない (peek を聞く時だけ押すと peek) */ mini?: string; peek?: boolean }>();
/** 小さな図で押した箱 (10-27 昼オーナー「小さい箱を押したらモーダルでその箱のアイテム枠とカレンシー」) */
const emit = defineEmits<{ peek: [id: string] }>();
const q = usePhoneQuiz();
const wrap = ref<HTMLElement | null>(null);
const cw = ref(360);
/** 大きく開いている (⤢、戻り先を選ぶ間はいつも) */
const big = ref(false);
const tall = computed(() => !props.mini && (big.value || !!mapPick.value));
/** 畳んでいる (map-fold.ts、畳んだ時は図も頭の行も出さず、下の帯の「全体図」のボタンで開く)。戻り先を選んでいる間はいつも開く */
const shut = computed(() => !props.mini && mapFolded.value && !mapPick.value);
// 戻り先を選ぶ時は全体表示で大きく (完成形は隠して窓の高さいっぱい、10-26 夜オーナー)
const ch = computed(() => (props.mini ? 120 : mapPick.value ? Math.round(window.innerHeight * 0.68) : tall.value ? Math.round(Math.min(window.innerHeight * 0.45, 420)) : 112));
let ro: ResizeObserver | null = null;
onMounted(() => { if (wrap.value) { ro = new ResizeObserver(() => { cw.value = wrap.value?.clientWidth ?? 360; }); ro.observe(wrap.value); } });
onBeforeUnmount(() => ro?.disconnect());

const PAD = 10;
/** 消去の続きを畳む (S-28i ①): 隠した箱は描かず、止まった箱の線は札 (根の最初の自動の消去の箱、点線) から。押すと開く */
const folds = computed(() => stripFolds(q.doc.value));
const hidden = computed(() => stripHidden(q.doc.value, folds.value));
const lastToHead = computed(() => stopToHead(folds.value));
const anyOpen = computed(() => [...stripChains(q.doc.value).keys()].some((k) => stripOpen.value.has(k)));
const refold = (): void => { for (const k of stripOpen.value) toggleStripFold(k); };
/** 箱の画面の位置 (中心と描く大きさ)。小さくなりすぎないよう描く大きさだけ下限を持つ */
const view = computed(() => {
  const d = q.doc.value, bs = Object.values(d.boxes).filter((b) => !hidden.value.has(b.id));
  if (!bs.length) return null;
  const bd = treeBounds(d); // スイッチ drawnBounds の間は描く箱だけ (S-147p)
  // 箱が少ない木で箱が枠いっぱいに膨らまないよう、描く大きさは幅 64px まで (10-26 夜オーナー「始めの箱がばかでかい」、1 つで 264×92 になっていた)
  const s = Math.min((cw.value - PAD * 2) / Math.max(1, bd.w), (ch.value - PAD * 2) / Math.max(1, bd.h), 64 / BOX_W);
  const ox = (cw.value - bd.w * s) / 2 - bd.x * s, oy = (ch.value - bd.h * s) / 2 - bd.y * s;
  const w = Math.max(10, BOX_W * s), h = Math.max(7, BOX_H * s);
  const at = new Map(bs.map((b) => [b.id, { x: b.x * s + ox + (BOX_W * s) / 2, y: b.y * s + oy + (BOX_H * s) / 2 }]));
  return { at, w, h, boxes: bs };
});
/** 今の質問の箱 (光る) と、その結果の箱 */
const cur = computed(() => props.mini ?? q.current.value?.id ?? null);
const curOuts = computed(() => (props.mini ? [] : q.current.value?.kind === "outs" ? q.outsOf(q.current.value.id) : []));
/** 今の質問の結果の箱の戻り先 (水色の線)。戻り先を選んでいる間は、その結果の箱の今の戻り先だけ */
const backs = computed(() => {
  const d = q.doc.value, from = props.mini ? [props.mini] : mapPick.value ? [mapPick.value.from] : curOuts.value;
  return from.flatMap((id) => (d.boxes[id]?.back ? backTargetsOf(d, id).slice(0, 1).map((to) => ({ from: id, to })) : []));
});
const pickable = computed(() => new Set(mapPick.value?.ids ?? []));
/** 箱の見た目 (光る・選べる・暗くする) */
function look(id: string): { fill: string; stroke: string; sw: number; op: number } {
  const b = q.doc.value.boxes[id]!, c = OUT_LOOK[b.out].c;
  if (mapPick.value && !props.mini) {
    const on = pickable.value.has(id), now = backs.value.some((x) => x.to === id);
    const from = id === mapPick.value.from;
    return { fill: `rgba(${c},${on || from ? 0.55 : 0.12})`, stroke: from ? "rgb(255,255,255)" : now ? "rgb(103,232,249)" : on ? "rgb(253,230,138)" : `rgba(${c},0.3)`, sw: from || now || on ? 2.5 : 1.5, op: on || now || from ? 1 : 0.45 };
  }
  const me = id === cur.value, out = curOuts.value.includes(id), back = backs.value.some((x) => x.to === id);
  return { fill: `rgba(${c},${me ? 0.85 : out ? 0.55 : 0.3})`, stroke: me ? "rgb(253,230,138)" : back ? "rgb(103,232,249)" : out ? `rgb(${c})` : `rgba(${c},0.55)`, sw: me || back || out ? 2.5 : 1.5, op: 1 };
}
/** 箱の短い名前 (図が大きく箱が 28px 以上の時だけ箱の中に出す) */
const SHORT: Record<string, [string, string]> = { start: ["始め", "Start"], hit: ["当たり", "Hit"], junk: ["外れ", "Miss"], junkGone: ["外れ消", "Gone"], lost: ["消えた", "Lost"], any: ["打後", "After"], pass: ["品質", "Qual"], branch: ["分岐", "Split"], blocked: ["同じ MOD", "Same mod"] };
const shortOf = (id: string): string => { const b = q.doc.value.boxes[id], s = isLowTierBox(b) ? LOW_SHORT : SHORT[b?.out ?? ""]; return s ? tr(s[0], s[1]) : ""; }; // 低ティアの箱 (S-33g) は「低ティア」
/**
 * 色の見方 (大きく開いた時だけ図の下に。木が横に広いと箱が 22px ほどで中の字が出せないので、木にある結果の種類を色と名前で並べる。10-26 夜オーナー OK の 7)
 */
const legend = computed(() => [...new Set(Object.values(q.doc.value.boxes).map((b) => b.out))].map((o) => ({ o, c: OUT_LOOK[o].c, name: outName(o) })));
/**
 * 手のある箱の次の手の絵 (カレンシーの絵が無ければ無し)。箱が狭い時 (幅 56px 未満) は出さない
 * (字の上に絵が乗って「当たり」が読めなかった、10-27 夕モンキー 12)
 */
const handIcon = (id: string): string | null => { const h = q.doc.value.boxes[id]?.hand; if ((view.value?.w ?? 0) < 56) return null; return h ? iconOf(h.currency) || null : null; };
/** 線 (親 → 結果の箱) */
const lines = computed(() => {
  const v = view.value;
  if (!v) return [];
  return v.boxes.flatMap((b) => { const p = lastToHead.value.get(b.id) ?? b.parent; return p && v.at.get(p) ? [{ id: b.id, a: v.at.get(p)!, b: v.at.get(b.id)! }] : []; });
});
/** 押した所に一番近い箱 (小さい箱でも指で押せるよう、28px まで) */
function tap(e: MouseEvent): void {
  const v = view.value, el = wrap.value;
  if (!v || !el || (props.mini && !props.peek)) return;
  const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const pool = mapPick.value && !props.mini ? v.boxes.filter((b) => pickable.value.has(b.id)) : v.boxes;
  let best: string | null = null, bd = Infinity;
  for (const b of pool) { const p = v.at.get(b.id)!; const dd = Math.hypot(Math.max(0, Math.abs(p.x - px) - v.w / 2), Math.max(0, Math.abs(p.y - py) - v.h / 2)); if (dd < bd) { bd = dd; best = b.id; } }
  if (!best || bd > 28) return;
  if (props.mini) { emit("peek", best); return; }
  if (folds.value.has(best) && !mapPick.value) { toggleStripFold(best); return; }
  // 移らずに重ね窓で中身を見せる (戻り先を選んでいる時は窓の「ここへ戻す」で決める)
  sheet.value = mapPick.value ? { id: best, pickFrom: mapPick.value.from } : { id: best };
}
// 木を開き直した・箱が消えた時は選ぶのをやめる
watch(() => q.doc.value, (d) => { const pk = mapPick.value; if (pk && !d.boxes[pk.from]) mapPick.value = null; });
</script>

<template>
  <div v-show="!shut" data-phone-map :data-mini="mini ? 1 : undefined" class="flex min-w-0 flex-col gap-1">
    <div v-if="!mini && !shut" class="flex min-w-0 items-center gap-2 text-[11px]">
      <span v-if="mapPick" data-phone-map-pick class="min-w-0 flex-1 break-words font-bold text-amber-200">{{ tr("戻り先の箱を押す (明るい箱に戻れる。押すと中身を見てから決める)", "Tap the box to return to (bright boxes; check it before you choose)") }}</span>
      <span v-else class="min-w-0 flex-1 break-words text-sim-dim">{{ tr("全体図 · 箱を押すと中身", "Overview · tap a box to see it") }}</span>
      <button v-if="mapPick" type="button" data-phone-map-cancel class="g-btn sm !min-h-10 shrink-0" @click="mapPick = null">{{ tr("やめる", "Cancel") }}</button>
      <button v-if="anyOpen && !mapPick" type="button" data-phone-map-refold class="g-btn sm !min-h-10 shrink-0" @click="refold">≈ {{ tr("畳む", "Fold") }}</button>
      <button v-if="!mapPick" type="button" data-phone-map-size class="g-btn sm !min-h-10 min-w-11 shrink-0" :aria-pressed="big" :aria-label="tr('全体図の大きさ', 'Overview size')" @click="big = !big">{{ big ? "⤡" : "⤢" }}</button>
    </div>
    <div v-show="!shut" ref="wrap" data-phone-map-view class="relative w-full overflow-hidden rounded-lg border border-white/10 bg-[#080706]" :style="{ height: `${ch}px` }" @click="tap">
      <svg v-if="view" :width="cw" :height="ch" class="pointer-events-none absolute inset-0">
        <path v-for="l in lines" :key="`l-${l.id}`" :d="`M${l.a.x},${l.a.y + view.h / 2} V${(l.a.y + l.b.y) / 2} H${l.b.x} V${l.b.y - view.h / 2}`" fill="none" stroke="rgba(216,204,180,0.35)" stroke-width="2" />
        <path v-for="x in backs" :key="`b-${x.from}`" :d="`M${view.at.get(x.from)!.x},${view.at.get(x.from)!.y} L${view.at.get(x.to)!.x},${view.at.get(x.to)!.y}`" fill="none" stroke="rgba(103,232,249,0.8)" stroke-width="2" />
        <rect v-for="b in view.boxes" :key="b.id" :data-map-box="b.id" :x="view.at.get(b.id)!.x - view.w / 2" :y="view.at.get(b.id)!.y - view.h / 2" :width="view.w" :height="view.h" rx="3" v-bind="{ fill: look(b.id).fill, stroke: look(b.id).stroke, 'stroke-width': look(b.id).sw, opacity: look(b.id).op }" :class="b.id === cur && (!mapPick || mini) ? 'phone-map-now' : ''" :stroke-dasharray="folds.has(b.id) ? '4 3' : undefined" />
        <text v-for="b in view.boxes.filter((x) => folds.has(x.id))" :key="`f-${b.id}`" data-map-fold :x="view.at.get(b.id)!.x + view.w / 2 + 4" :y="view.at.get(b.id)!.y + 3.5" text-anchor="start" font-size="10" fill="rgb(125,211,252)">{{ folds.get(b.id)!.stack ? `×${folds.get(b.id)!.keep === b.id ? hiddenCount(folds.get(b.id)!) : folds.get(b.id)!.cols?.length ?? 1}` : `≈ ${tr(`消去 × ${folds.get(b.id)!.steps} 段`, `Annul × ${folds.get(b.id)!.steps}`)}` }}</text>
        <template v-if="view.w >= 28">
          <text v-for="b in view.boxes" :key="`t-${b.id}`" :x="view.at.get(b.id)!.x - (handIcon(b.id) ? 8 : 0)" :y="view.at.get(b.id)!.y + 3.5" text-anchor="middle" font-size="10" fill="rgba(255,255,255,0.9)" :opacity="look(b.id).op">{{ shortOf(b.id) }}</text>
          <!-- 手のある箱は次の手のカレンシーの絵 (「打後」が幾つも並んでも見分けられる、10-26 モンキー 7 の 26) -->
          <template v-for="b in view.boxes" :key="`i-${b.id}`"><image v-if="handIcon(b.id)" :href="handIcon(b.id)!" :x="view.at.get(b.id)!.x + view.w / 2 - 17" :y="view.at.get(b.id)!.y - 8" width="16" height="16" :opacity="look(b.id).op" /></template>
        </template>
      </svg>
    </div>
    <p v-if="tall && !mapPick && !shut" data-phone-map-legend class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sim-body">
      <span v-for="x in legend" :key="x.o" class="inline-flex items-center gap-1"><i class="inline-block h-2.5 w-4 rounded-sm" :style="{ background: `rgba(${x.c},0.6)`, border: `1.5px solid rgb(${x.c})` }" />{{ x.name }}</span>
      <span class="inline-flex items-center gap-1"><i class="inline-block h-2.5 w-4 rounded-sm border-2 border-[rgb(253,230,138)]" />{{ tr("今の質問", "Current") }}</span>
    </p>
  </div>
</template>

<style scoped>
/* 今の箱はゆっくり明るさが揺れる (チカチカさせない、2 秒) */
.phone-map-now { animation: phone-map-glow 2s ease-in-out infinite; }
@keyframes phone-map-glow { 50% { filter: drop-shadow(0 0 4px rgb(253 230 138)); } }
</style>
