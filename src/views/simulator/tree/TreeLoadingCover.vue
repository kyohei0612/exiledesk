<!--
  TreeLoadingCover.vue — 木を開いて組み直している間の「レシピ読み込み中…」(S-196、PC・スマホ共通。11-10 オーナー「ツリー組みなおしてるならレシピ読み込み中を画面に出して全ての動作できなくさせないとダメだな」)。
  画面全体を覆い、押す・指・ホイール・キーを全部止める (ヘッダーも含む)。組み終わったら外す。中身は use-tree-open の treeLoading。
  地は透けない (run F3、11-15 オーナー「きんの指輪がでてたね」: 前は 85% の黒で、下の白紙の木と「未設定 1 つ」が透けて見えた)
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../../i18n/lang";
import { claimCover, treeLoading, treeRenewing, treeWaitTurn } from "./tree-loading";
import { guideOn } from "../../../utils/phone-pc-view";

const KINDS = ["keydown", "keyup", "keypress", "wheel", "touchstart", "touchmove", "pointerdown", "mousedown", "click", "dblclick", "contextmenu"] as const;
/** 読み込み中は操作を窓の手前で止める (覆いの外のキー・ホイールも) */
/** (スイッチ sharedOpenCover、run F6) 組み終えた後も木の箱が描かれるまで (3 秒まで) 覆ったまま。前は外れてから木が出るまで 0.5 秒ほどヘッダーだけの頁が押せた */
const held = ref(false);
watch(treeLoading, (v, was) => {
  held.value = false;
  if (v || !was) return;
  held.value = true;
  const t0 = performance.now(), look = (): void => {
    if (!held.value) return;
    if (!(document.querySelector("[data-tree-box]") || performance.now() - t0 > 3000)) { requestAnimationFrame(look); return; }
    calm(t0);
  };
  // (run F4) 縦の案内の間は木の箱を描かないので待たない
  if (guideOn()) calm(t0); else requestAnimationFrame(look);
});
/**
 * (run F4) 木の箱が出た後も、画面の固まりが収まるまで覆ったまま (前は箱が出た所で外し、その後の描き込みで数秒押せない間が見えた)。
 * コマの間が CALM_GAP 未満のコマが CALM_N 続いたら外す。開いてから CALM_MAX で必ず外す
 */
const CALM_GAP = 80, CALM_N = 5, CALM_MAX = 10_000;
function calm(t0: number): void {
  let last = performance.now(), n = 0;
  const tick = (now: number): void => {
    if (!held.value) return;
    n = now - last < CALM_GAP ? n + 1 : 0;
    last = now;
    if (n >= CALM_N || now - t0 > CALM_MAX) held.value = false; else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
/** (U-53d2b) 縦の案内の間に組むのを待っている時は覆わず止めない (案内の「横に向ける」・ヘッダーを押せる。木は描いていない) */
const busy = computed(() => (treeLoading.value || held.value) && !treeWaitTurn.value);
const stop = (e: Event): void => { if (!busy.value) return; e.preventDefault(); e.stopImmediatePropagation(); };
const on = (): void => { for (const k of KINDS) window.addEventListener(k, stop, { capture: true, passive: false }); };
const off = (): void => { for (const k of KINDS) window.removeEventListener(k, stop, { capture: true }); };
watch(busy, (v) => { off(); if (v) on(); }, { immediate: true });
const cover = claimCover(); // 頁の外枠と木の頁の両方に置いた時は先に置いた 1 つだけ描く (run F6)
const shown = computed(() => busy.value && cover.first());
onBeforeUnmount(() => { off(); cover.drop(); });
</script>

<template>
  <Teleport to="body">
    <div
      v-if="shown"
      data-tree-loading-cover
      role="status"
      aria-live="polite"
      class="fixed inset-0 z-[400] grid cursor-wait place-items-center bg-[var(--exile-color-bg-canvas)] px-4"
    >
      <div class="g-panel flex items-center gap-3 px-6 py-4 text-[15px] tracking-[0.08em] text-[var(--exile-color-text-title)]">
        <span class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" aria-hidden="true" />
        <span v-if="treeRenewing" data-tree-renewing class="flex flex-col gap-1">{{ tr("新しい版で組み直し中…", "Rebuilding with the current rules…") }}<span class="text-[12px] tracking-normal text-[var(--exile-color-text-secondary)]">{{ tr("前の版で保存したツリーを今の決まりで組み直しています。大きなツリーは 30 秒ほどかかります", "This tree was saved with older rules. Large trees take about 30 seconds") }}</span></span>
        <template v-else>{{ tr("レシピ読み込み中…", "Loading recipe…") }}</template>
      </div>
    </div>
  </Teleport>
</template>
