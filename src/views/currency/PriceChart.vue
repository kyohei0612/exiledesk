<!--
  PriceChart.vue — カレンシー相場の品の値段の推移の線 (poe.ninja の品の頁の形、2026-12-21 オーナー「クリックで忍者よろしく値段の推移見ようか」)
  点は古い → 新しい (日ごと、48 時間は毎時、A-17b)。縦は値段 (表示通貨)、横は日付 (毎時の時は時刻も)。点にカーソルでその時の値段。アプリと Web (embedded) で共有。
  縦の目盛りと左上に通貨 (神 / カオス / 高貴、英語は div / c / ex。表示通貨を替えると一緒に替わる、オーナー 12-21「この推移ってカオス？神？」→「出して」)。
  下の日付の札は多くても 8 つ (毎時は 5 つで時刻だけ、日が替わる所と最初は日付も) に間引く。点の丸は 31 点までだけ描く (多い時はカーソルの所だけ)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { fmt } from "./format";
import { tr } from "../../i18n/lang";

const props = withDefaults(defineProps<{ points: Array<{ t: number; v: number }>; unit: string; height?: number; hourly?: boolean }>(), { height: 180 });

const W = 600;
const PAD = { l: 84, r: 10, t: 10, b: 22 };
const hover = ref<number | null>(null);

const geo = computed(() => {
  const pts = props.points;
  const H = props.height;
  if (pts.length < 2) return null;
  const vs = pts.map((p) => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (hi - lo < hi * 0.02) { lo = lo * 0.99; hi = hi * 1.01; } // 平らな線でも上下に余白
  const x = (i: number) => PAD.l + (i / (pts.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - PAD.b} L${x(0).toFixed(1)},${H - PAD.b} Z`;
  const ticks = [0, 0.5, 1].map((k) => ({ y: y(lo + (hi - lo) * k), label: `${fmt(lo + (hi - lo) * k)} ${props.unit}` }));
  const fmtT = (t: number) => (props.hourly ? new Date(t).toLocaleString(undefined, { month: "numeric", day: "numeric", hour: "numeric" }) : new Date(t).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }));
  const days = pts.map((p, i) => ({ x: x(i), label: fmtT(p.t) }));
  // 下の札: 毎時は 5 つまでにして時刻だけ (日が替わる所と最初だけ日付も)。「月/日 時」を 8 つ並べると狭い右の欄でくっついた (要望 a2f0b28e)
  const every = Math.max(1, Math.ceil(pts.length / (props.hourly ? 5 : 8)));
  const idx = pts.map((_, i) => i).filter((i) => (pts.length - 1 - i) % every === 0);
  const dayOf = (t: number) => new Date(t).toDateString();
  const hourOnly = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric" });
  const marks = idx.map((i, k) => ({
    x: days[i]!.x,
    label: !props.hourly || k === 0 || dayOf(pts[i]!.t) !== dayOf(pts[idx[k - 1]!]!.t) ? days[i]!.label : hourOnly(pts[i]!.t),
  }));
  const up = pts[pts.length - 1]!.v >= pts[0]!.v;
  return { H, x, y, line, area, ticks, days, marks, dots: pts.length <= 31, up };
});
</script>

<template>
  <div v-if="geo" class="relative w-full">
    <p class="mb-1 text-[11px] text-[var(--exile-color-text-secondary)]">{{ tr("値段", "Price") }} ({{ unit }})</p>
    <div class="relative">
    <svg :viewBox="`0 0 ${W} ${geo.H}`" class="w-full" :style="{ height: `${height}px` }" preserveAspectRatio="none" @mouseleave="hover = null">
      <line v-for="(k, i) in geo.ticks" :key="'g' + i" :x1="PAD.l" :x2="W - PAD.r" :y1="k.y" :y2="k.y" stroke="rgba(255,255,255,0.08)" />
      <path :d="geo.area" :fill="geo.up ? 'rgba(74,222,128,0.10)' : 'rgba(248,113,113,0.10)'" />
      <path :d="geo.line" fill="none" :stroke="geo.up ? '#4ade80' : '#f87171'" stroke-width="2" vector-effect="non-scaling-stroke" />
      <g v-for="(d, i) in geo.days" :key="'d' + i">
        <!-- 当たり判定は図の中 (0〜W) に収める (両端の点の半分が外へ出て、細い幅で画面の幅を越えていた。開発版の overflow-guard の赤い枠、U-80) -->
        <rect :x="Math.max(0, d.x - W / points.length / 2)" :y="0" :width="Math.min(W, d.x + W / points.length / 2) - Math.max(0, d.x - W / points.length / 2)" :height="geo.H" fill="transparent" @mouseenter="hover = i" />
        <circle v-if="geo.dots || hover === i" :cx="d.x" :cy="geo.y(points[i]!.v)" :r="hover === i ? 4 : 2.5" :fill="geo.up ? '#4ade80' : '#f87171'" vector-effect="non-scaling-stroke" />
      </g>
    </svg>
    <!-- 目盛りの字は SVG の外 (縮めても字が潰れない) -->
    <span v-for="(k, i) in geo.ticks" :key="'t' + i" class="absolute left-0 -translate-y-1/2 text-[10px] tabular-nums text-[var(--exile-color-text-tertiary)]" :style="{ top: `${(k.y / geo.H) * 100}%` }">{{ k.label }}</span>
    </div>
    <div class="flex justify-between gap-2 text-[10px] text-[var(--exile-color-text-tertiary)]" :style="{ paddingLeft: `${(PAD.l / W) * 100}%` }">
      <span v-for="(d, i) in geo.marks" :key="'l' + i" class="whitespace-nowrap">{{ d.label }}</span>
    </div>
    <div v-if="hover !== null" class="pointer-events-none absolute top-1 right-2 rounded bg-black/70 px-2 py-1 text-[12px] tabular-nums">
      {{ geo.days[hover]!.label }} · {{ fmt(points[hover]!.v) }} {{ unit }}
    </div>
  </div>
  <p v-else class="text-[12px] text-[var(--exile-color-text-tertiary)]">{{ tr("推移のデータがありません", "No price history") }}</p>
</template>
