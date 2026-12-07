<!--
  TreeColTags.vue — 木の列の札 (横軸の座標、layout H4、スイッチ treeCols)。オーナー 12-06 夜「横軸の座標」→ 案 ア:
  木の面の上に横の帯を足し、列ごとに A・B・C… (英語も同じ)。左の「n 段目」(TreeLaneTags、H1) と合わせて箱を「7 段目 C 列」と言える。
  列 = 描いている箱の左の x (木の座標) が同じ箱の並び。帯は上に貼り付き (上下に送っても動かない)、左右は木と一緒。押せない層
  (layout H4b。12-07 オーナー「結局位置が分からんよね横軸ばぐってるから」: 前は箱の幅の半分より近い x を左端の箱へまとめ、親は子の間の真ん中に置くので
  段ごとに半分ずれた箱が左の列の札の下へ入って札が箱の真上に来ず、ほかの段の列の札が間に挟まった → 列は同じ x だけ、札は今見えている段の箱の列だけ出す)
-->
<script setup lang="ts">
import { computed } from "vue";
import { BOX_W } from "../../../services/simulator/tree/tree-model";
import { colLabel, laneSize } from "./tree-lane-band";

/** 描いている箱 (木の座標): 左の x・上の y・高さ */
export interface ColBox { x: number; y: number; h: number }
const props = defineProps<{ boxes: ColBox[]; /** 木の送り (横・縦) */ tx: number; ty: number; /** 倍率 */ k: number; /** 左の段の札の帯の幅 (この右から描く) */ left: number;
  /** 木の面の高さ (送りと同じ座標。0 = 分からない → 全部の列を候補に) */ h: number }>();

/**
 * 同じ列とみなす x の差 (木の座標、列の左端の箱から)。箱の幅の 1/8 = 札は箱の真ん中から 1/16 の内 (見た目は真上)。段ごとに半分ずれた箱 (子の間の真ん中の親、
 * 間は箱の幅の 3 割ほど) は別の列。前の決め (箱の幅の半分) は半分ずれた箱を 1 つの列にまとめ、札が左の箱の真ん中に来てずれた
 */
const SAME = BOX_W / 8;
/** 隣の札との間 (字の大きさを 1 として) */
const GAP_EM = 0.4;
const size = computed(() => laneSize(props.k));
const bandH = computed(() => Math.ceil(size.value * 1.5));
/** 列 (左から A・B・C…): 真ん中 (木の座標) と、その列の箱 */
const cols = computed((): { mid: number; boxes: ColBox[] }[] => {
  const out: { x: number; to: number; boxes: ColBox[] }[] = [];
  for (const b of [...props.boxes].sort((a, z) => a.x - z.x)) {
    const last = out[out.length - 1];
    if (last && b.x - last.x < SAME) { last.boxes.push(b); last.to = b.x; } else out.push({ x: b.x, to: b.x, boxes: [b] });
  }
  return out.map((c) => ({ mid: (c.x + c.to) / 2 + BOX_W / 2, boxes: c.boxes }));
});
/** 箱が今の面に見えているか (帯の下から面の下まで、縦だけ見る) */
const seen = (b: ColBox): boolean => !props.h || (props.ty + (b.y + b.h) * props.k > bandH.value && props.ty + b.y * props.k < props.h);
/** 出す札: 見えている段の箱がある列だけ、左から順に、前の札と重なる札は飛ばす (段の札の H2 と同じ)。字は列の通し番号のまま */
const shown = computed(() => {
  // 重なりは字の幅で見る (英字 1 字 ≒ 0.62 字分 + 間 0.4 字分。前は一律 1.6 字分で、縮めた時に半分ずれた隣の列の札まで飛ばした)
  const s = size.value, w = (t: string): number => t.length * 0.62 * s, out: { mid: number; text: string }[] = [];
  let last = -Infinity, lastW = 0;
  cols.value.forEach((c, i) => {
    if (!c.boxes.some(seen)) return;
    const x = c.mid * props.k, text = colLabel(i);
    if (x - last < (lastW + w(text)) / 2 + GAP_EM * s) return;
    out.push({ mid: c.mid, text }); last = x; lastW = w(text);
  });
  return out;
});
</script>

<template>
  <div data-tree-cols class="pointer-events-none absolute right-0 top-0 z-[15] overflow-hidden" :style="{ left: `${left}px`, height: `${bandH}px` }">
    <div data-tree-col-band class="absolute inset-0 border-b border-amber-200/15 bg-black/25" />
    <span v-for="c in shown" :key="c.text" data-tree-col :data-col-text="c.text"
      class="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center whitespace-nowrap font-bold leading-none tabular-nums text-amber-100/85 [text-shadow:0_1px_3px_#000]"
      :style="{ left: `${tx - left + c.mid * k}px`, fontSize: `${size}px` }">{{ c.text }}</span>
  </div>
</template>
