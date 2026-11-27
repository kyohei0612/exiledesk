/**
 * (S-94hx2) 狭い窓の右の列: 木の板 (.g-panel) の幅が「右の列 + 木の最低の幅」に足りない間は、右の列を閉じた形から始め、
 * 「◂ 完成形」で開いた時は木の上に浮かぶ引き出しにする (木の枠は狭めない)。広い時の開け閉め (覚えた sideClosed) には触らない。
 * 前は 390 幅で右の列が 277px を取り、木の枠が 13px に潰れて完成形が木の上に乗っていた (11-26 sim-fluxbtn4 の気づき)。
 */
import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import { flag, type Flag } from "../../../web/release-flags"; // narrowTree の表の行はデザインの持ち場なので足すまで as Flag

/** 狭い間に開いた右の列 (木の上に浮かぶ引き出し) の見た目。位置は side-top.css (デザインの持ち場) のまま */
export const NARROW_SIDE = "z-30 rounded-lg bg-[#0c0a08]/95 p-2 shadow-[0_10px_30px_rgba(0,0,0,0.7)]";
/**
 * side-top.css は右の列が出ている間、板の中の物を「--st-w + 8px」だけ右を空ける (390 では木の枠が 13px に潰れた)。
 * 引き出しの間は板の --st-w を -8px にして空けを 0 にし、列そのものは 298px に戻す (列の幅も --st-w を読むので)
 */
export const NARROW_PANEL = { "--st-w": "-8px" } as Record<string, string>;
export const NARROW_SIDE_W = { "--st-w": "298px" } as Record<string, string>;

/** 右の列の幅 (298px) + 間 (8px) + 木の枠の最低の幅 (360px) */
export const SIDE_NARROW_PX = 298 + 8 + 360;

export function useSideNarrow(row: Ref<HTMLElement | null>) {
  /** 木の列が狭い (右の列を並べると木が潰れる) */
  const narrow = ref(false);
  /** 狭い間に引き出しで開いている (覚えない) */
  const peek = ref(false);
  let ro: ResizeObserver | null = null;
  watch(row, (el) => {
    ro?.disconnect(); ro = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    // 測るのは板 (.g-panel、左右の余白 px-3 = 24px を引く)。木の列は右の列を出すと side-top.css で狭まるので、列で測ると形が行き来する
    const panel = el.closest<HTMLElement>(".g-panel") ?? el;
    ro = new ResizeObserver(() => { narrow.value = flag("narrowTree" as Flag) && panel.getBoundingClientRect().width - (panel === el ? 0 : 24) < SIDE_NARROW_PX; });
    ro.observe(panel);
  }, { immediate: true });
  watch(narrow, (v) => { if (!v) peek.value = false; });
  onBeforeUnmount(() => ro?.disconnect());
  return { narrow, peek };
}
