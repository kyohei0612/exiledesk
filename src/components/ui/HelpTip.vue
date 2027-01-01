<!--
  HelpTip.vue — 小さな「?」で短い説明を出す (2026-10-09)

  オーナー「初見さんでも分かるような UI や ? マーク等のアドバイス」「文字は最低限 (説明は既定で閉じ、要る時に開く)」。
  押すと開く (PC は乗せても開く)。外を押す・Esc・もう一度押すで閉じる。説明は窓の中に収める (fit-card と同じ決まり)。
  使い方: <HelpTip text="狙う手は当たったものとして次へ進みます" /> / 見出しの横に <HelpTip title="打って作る">…</HelpTip>
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { isTouchOnly } from "../../utils/use-phone";
import { toCss } from "../../utils/zoom";
import { useDismiss } from "../../utils/use-dismiss";
import Icon from "./Icon.vue";

const props = withDefaults(defineProps<{
  /** 説明 (短く。長い物は slot で) */
  text?: string;
  /** 説明の見出し */
  title?: string;
  /** 丸の大きさ */
  size?: "sm" | "md";
  /** 説明の幅 (px) */
  width?: number;
}>(), { text: "", title: "", size: "sm", width: 260 });

const open = ref(false);
const pinned = ref(false);
const btn = ref<HTMLButtonElement | null>(null);
const pop = ref<HTMLDivElement | null>(null);
const pos = ref<{ left: number; top: number; above: boolean; w: number; maxH: number | null }>({ left: 0, top: 0, above: false, w: 260, maxH: null });
const touchOnly = isTouchOnly();

/**
 * 置き方: まず高さ 140 と見て上か下か (前からの形)。開いた後に本当の高さを測り、窓に収まる時はそのまま (1px も動かさない)。
 * はみ出す時だけ反対側へ、どちらにも収まらなければ広い側に置いて中で送る (2027-01-01 ブラック 274 の急がない残り 2。長い説明が窓の下で切れていた)。
 * 幅は窓の幅 - 24 まで
 */
function place(): void {
  const el = btn.value;
  if (!el) return;
  const r = el.getBoundingClientRect();
  const vw = toCss(window.innerWidth), vh = toCss(window.innerHeight);
  const L = toCss(r.left), T = toCss(r.top), B = toCss(r.bottom), W = toCss(r.width);
  const w = Math.min(props.width, vw - 24);
  const left = Math.max(12, Math.min(L + W / 2 - w / 2, vw - w - 12));
  const above = B + 140 > vh;
  pos.value = { left, top: above ? T - 8 : B + 8, above, w, maxH: null };
  void nextTick(() => {
    const h = pop.value ? toCss(pop.value.getBoundingClientRect().height) : 0;
    if (!h) return;
    const room = (a: boolean): number => (a ? T - 8 - 12 : vh - 12 - (B + 8));
    if (room(above) >= h) return;
    const side = room(!above) >= h ? !above : room(!above) > room(above) ? !above : above;
    pos.value = { left, top: side ? T - 8 : B + 8, above: side, w, maxH: room(side) >= h ? null : Math.max(80, room(side)) };
  });
}
function show(pin = false): void {
  open.value = true; // 先に開く (place の nextTick を描きの後に回し、本当の高さを測るため)
  place();
  if (pin) pinned.value = true;
}
function hide(): void {
  open.value = false;
  pinned.value = false;
}
function toggle(): void { if (open.value && pinned.value) hide(); else show(true); }
// 押して開いた説明: 外を押す・Esc で閉じ、その押下は下の物 (見出しの開け閉めなど) に届けない (2026-10-22 オーナー「キャンセルは枠の外をクリックで」)。
// 共通の useDismiss なので、窓の中でも Esc で説明だけ先に閉じる (2026-10-23)。乗せて開いただけの時は離れたら閉じる (Esc は下の物と一緒)
useDismiss(() => open.value && pinned.value, [btn], hide, { keep: "[data-helptip-pop]", always: true, swallow: undefined });
function onKey(e: KeyboardEvent): void { if (e.key === "Escape" && open.value && !pinned.value) hide(); }
document.addEventListener("keydown", onKey);
onBeforeUnmount(() => document.removeEventListener("keydown", onKey));
const style = computed(() => ({ left: `${pos.value.left}px`, top: `${pos.value.top}px`, width: `${pos.value.w}px`, transform: pos.value.above ? "translateY(-100%)" : undefined, ...(pos.value.maxH ? { maxHeight: `${pos.value.maxH}px`, overflowY: "auto" as const } : {}) }));
</script>

<template>
  <span class="inline-flex align-middle">
    <button
      ref="btn"
      type="button"
      data-ui=".help"
      class="tap helptip-btn grid shrink-0 place-items-center rounded-full leading-none transition"
      :class="[size === 'md' ? 'size-5' : 'size-4', open ? 'text-[var(--exile-color-accent-focus)]' : 'text-[var(--exile-color-text-tertiary)] hover:text-[var(--exile-color-text-secondary)]']"
      :aria-label="title || tr('ヘルプ', 'Help')"
      :aria-expanded="open"
      @click.stop="toggle"
      @mouseenter="!touchOnly && !open && show()"
      @mouseleave="!touchOnly && open && !pinned && hide()"
    ><Icon name="help" class="size-full" /></button>
    <Teleport to="body">
      <div v-if="open" ref="pop" data-helptip-pop role="tooltip" class="helptip-pop fixed z-[1400] rounded-md border border-[var(--exile-color-border-brass)] bg-[var(--exile-color-bg-elevated)] p-3 text-left text-[13px] leading-relaxed text-[var(--exile-color-text-primary)] shadow-[0_8px_24px_rgba(0,0,0,0.55)]" :style="style">
        <p v-if="title" class="mb-1 text-[12px] font-bold text-[var(--exile-color-accent-focus)]">{{ title }}</p>
        <slot>{{ text }}</slot>
      </div>
    </Teleport>
  </span>
</template>
