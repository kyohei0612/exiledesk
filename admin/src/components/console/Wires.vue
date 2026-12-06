<script setup lang="ts">
/**
 * 計器と真ん中をつなぐ線 (案 ③ の C の光る線)。開く時は桃に光って描かれ、青緑の細線に落ち着く (boot.css)。
 * 今の計器の線は明るく、真ん中の中身が替わるたびに計器から真ん中へ光が 1 回走る。真ん中を広げる間は線も付いて動く。
 */
import { nextTick, onMounted, ref, watch } from "vue";
import { useEventListener, useResizeObserver } from "@vueuse/core";
import { con, liveGauge } from "../../stores/console";

interface Wire { pos: string; d: string; a: [number, number]; b: [number, number] }
const wires = ref<Wire[]>([]);
const MAP: Record<string, string> = { tl: "req", tr: "box", bl: "post", br: "log" };

function measure() {
  const core = document.querySelector<HTMLElement>("[data-core]");
  if (!core) return;
  const cr = core.getBoundingClientRect();
  wires.value = [...document.querySelectorAll<HTMLElement>("[data-gauge]")].map((g) => {
    const r = g.getBoundingClientRect();
    const left = r.right < cr.left + 1;
    const y = r.top + 46;
    const x0 = left ? r.right : r.left;
    const x1 = left ? cr.left : cr.right;
    const yc = cr.top + (y < cr.top + cr.height / 2 ? 90 : cr.height - 90);
    const mx = (x0 + x1) / 2;
    return { pos: g.dataset.gauge!, d: `M${x0} ${y} H${mx} V${yc} H${x1}`, a: [x0, y], b: [x1, yc] };
  });
}
/** 広げる・戻す間 (0.45 秒) は毎こま測る */
function follow(ms = 520) {
  const t0 = performance.now();
  const f = () => { measure(); if (performance.now() - t0 < ms) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
const coreEl = ref<HTMLElement | null>(null);
onMounted(() => { coreEl.value = document.querySelector<HTMLElement>("[data-core]"); void nextTick(measure); setTimeout(measure, 100); });
// 帯が出た・消えた時も真ん中の大きさが変わる
useResizeObserver(coreEl, () => measure());
useEventListener(window, "resize", measure);
watch(() => con.wide, () => follow());
</script>

<template>
  <svg class="wires" aria-hidden="true">
    <template v-for="w in wires" :key="w.pos">
      <path :d="w.d" pathLength="1" :class="{ on: MAP[w.pos] === liveGauge }" />
      <path v-if="MAP[w.pos] === liveGauge && con.pulse" :key="`p${con.pulse}`" :d="w.d" pathLength="1" class="pulse" />
      <rect :x="w.a[0] - 3" :y="w.a[1] - 3" width="6" height="6" />
      <rect :x="w.b[0] - 3" :y="w.b[1] - 3" width="6" height="6" />
    </template>
  </svg>
</template>
