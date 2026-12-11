<!--
  DailyBandTip.vue — 順位の 1 個あたりの数に付ける運の幅の吹き出し (D-50l)。数に破線の下線を付け、PC は乗せると、スマホは押すと開く。
  幅のある行 (D-56c) は「1 個あたりの運の幅 lo〜hi 神」と注、完成率 80% 未満の行は「完成が低いので幅は出しません」の 1 行だけ。
  数を押しても行の押し (レシピを開く・D-50c の窓) に伝えない。外を押す・同じ数をもう一度押すと閉じる (HelpTip と同じ作り)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import { isTouchOnly } from "../../utils/use-phone";
import { toCss } from "../../utils/zoom";
import { useDismiss } from "../../utils/use-dismiss";

defineProps<{ band?: readonly [number, number] | null; low?: boolean }>();
const WIDTH = 280;
const open = ref(false);
const pinned = ref(false);
const el = ref<HTMLElement | null>(null);
const pos = ref({ left: 0, top: 0 });
const touchOnly = isTouchOnly();
/** 開くと数の上に出す (読み違えないよう、数を隠さない) */
function show(pin = false): void {
  const r = el.value?.getBoundingClientRect();
  if (!r) return;
  const vw = toCss(window.innerWidth), L = toCss(r.left), T = toCss(r.top), W = toCss(r.width);
  pos.value = { left: Math.max(12, Math.min(L + W / 2 - WIDTH / 2, vw - WIDTH - 12)), top: T - 6 };
  open.value = true;
  if (pin) pinned.value = true;
}
function hide(): void { open.value = false; pinned.value = false; }
function toggle(): void { if (open.value && pinned.value) hide(); else show(true); }
useDismiss(() => open.value && pinned.value, [el], hide, { keep: "[data-daily-band-pop]", always: true });
const style = computed(() => ({ left: `${pos.value.left}px`, top: `${pos.value.top}px`, width: `${WIDTH}px`, transform: "translateY(-100%)" }));
</script>

<template>
  <span ref="el" class="daily-band-num" data-daily-band :data-daily-band-low="low ? '' : undefined" @click.stop.prevent="toggle" @mouseenter="!touchOnly && !open && show()" @mouseleave="!touchOnly && open && !pinned && hide()"><slot /></span>
  <Teleport to="body">
    <div v-if="open" data-daily-band-pop role="tooltip" class="fixed z-[320] rounded-md border border-[var(--exile-color-border-brass)] bg-[var(--exile-color-bg-elevated)] p-3 text-left text-[13px] leading-relaxed text-[var(--exile-color-text-primary)] shadow-[0_8px_24px_rgba(0,0,0,0.55)]" :style="style">
      <p v-if="low || !band">{{ tr("完成が低いので幅は出しません", "Completion rate too low to show a luck range.") }}</p>
      <template v-else>
        <p class="text-[12px] font-bold text-[var(--exile-color-accent-focus)]">{{ tr("1 個あたりの運の幅", "Luck range (cost per item)") }}</p>
        <p class="daily-band-range">{{ tr(`${band[0]}〜${band[1]} 神`, `${band[0]}–${band[1]} div`) }}</p>
        <p class="opacity-80">{{ tr("このツリーの本当の 1 個あたりは、たいていこの中。別の運で回せば、この幅くらいずれる。幅が重なっても同じ強さとは限らない。", "This tree's true cost per item is most likely in this range. With different luck, a run could land anywhere around here. Overlapping ranges don't mean equal strength.") }}</p>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.daily-band-num { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
.daily-band-range { font-size: 16px; font-weight: 700; white-space: nowrap; }
</style>
