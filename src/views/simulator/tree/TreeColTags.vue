<!--
  TreeColTags.vue — 木の列の札 (横軸の座標、layout H4、スイッチ treeCols)。オーナー 12-06 夜「横軸の座標」→ 案 ア:
  木の面の上に横の帯を足し、列ごとに A・B・C… (英語も同じ)。左の「n 段目」(TreeLaneTags、H1) と合わせて箱を「7 段目 C 列」と言える。
  列 = 描いている箱の左の x (木の座標) の並び。箱の幅の半分より近い x は同じ列。帯は上に貼り付き (上下に送っても動かない)、左右は木と一緒。押せない層
-->
<script setup lang="ts">
import { computed } from "vue";
import { BOX_W } from "../../../services/simulator/tree/tree-model";
import { colLabel, laneSize } from "./tree-lane-band";

const props = defineProps<{ /** 描いている箱の左の x (木の座標) */ xs: number[]; /** 木の送り (横) */ tx: number; /** 倍率 */ k: number; /** 左の段の札の帯の幅 (この右から描く) */ left: number }>();

const size = computed(() => laneSize(props.k));
/** 列の真ん中 (木の座標) の並び。左から A・B・C… */
const cols = computed((): number[] => {
  const out: number[] = [];
  for (const x of [...props.xs].sort((a, z) => a - z)) if (!out.length || x - out[out.length - 1]! >= BOX_W / 2) out.push(x);
  return out.map((x) => x + BOX_W / 2);
});
/** 出す札: 左から順に、前の札と重なる札は飛ばす (段の札の H2 と同じ) */
const shown = computed(() => {
  const gap = size.value * 1.6, out: { mid: number; text: string }[] = [];
  let last = -Infinity;
  cols.value.forEach((mid, i) => { const x = mid * props.k; if (x - last < gap) return; out.push({ mid, text: colLabel(i) }); last = x; });
  return out;
});
const bandH = computed(() => Math.ceil(size.value * 1.5));
</script>

<template>
  <div data-tree-cols class="pointer-events-none absolute right-0 top-0 z-[15] overflow-hidden" :style="{ left: `${left}px`, height: `${bandH}px` }">
    <div data-tree-col-band class="absolute inset-0 border-b border-amber-200/15 bg-black/25" />
    <span v-for="c in shown" :key="c.text" data-tree-col :data-col-text="c.text"
      class="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center whitespace-nowrap font-bold leading-none tabular-nums text-amber-100/85 [text-shadow:0_1px_3px_#000]"
      :style="{ left: `${tx - left + c.mid * k}px`, fontSize: `${size}px` }">{{ c.text }}</span>
  </div>
</template>
