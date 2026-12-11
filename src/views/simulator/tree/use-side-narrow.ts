/**
 * (S-94hx2) 狭い窓の右の列: 木の板 (.g-panel) の幅が「右の列 + 木の最低の幅」に足りない間は、右の列を閉じた形から始め、
 * 「◂ 完成形」で開いた時は木の上に浮かぶ引き出しにする (木の枠は狭めない)。広い時の開け閉め (覚えた sideClosed) には触らない。
 * 前は 390 幅で右の列が 277px を取り、木の枠が 13px に潰れて完成形が木の上に乗っていた (11-26 sim-fluxbtn4 の気づき)。
 */
import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import { flag } from "../../../web/release-flags";

/** 狭い間に開いた右の列 (木の上に浮かぶ引き出し) の見た目。位置は side-top.css (デザインの持ち場) のまま */
export const NARROW_SIDE = "z-30 rounded-lg bg-[#0c0a08]/95 p-2 shadow-[0_10px_30px_rgba(0,0,0,0.7)]";
/**
 * side-top.css は右の列が出ている間、板の中の物を「--st-w + 8px」だけ右を空ける (view A1) (390 では木の枠が 13px に潰れた)。
 * 引き出しの間は板の --st-w を -8px にして空けを 0 にし、列そのものは 298px に戻す (列の幅も --st-w を読むので)
 */
export const NARROW_PANEL = { "--st-w": "-8px" } as Record<string, string>;
export const NARROW_SIDE_W = { "--st-w": "298px" } as Record<string, string>;

/** 右の列の幅 (298px) + 間 (8px) + 木の枠の最低の幅 (360px) */
export const SIDE_NARROW_PX = 298 + 8 + 360;

/** (U-54c、スイッチ sideGrid) 右の区画の幅 (板の --side-like-w、無ければ 298) */
const sideColW = (panel: HTMLElement) => parseFloat(getComputedStyle(panel).getPropertyValue("--side-like-w")) || 298;
/** (U-54c) 頭の段 (タブ・コピー・1〜4 の手順) を 1 行に並べるのに要る幅。中身の幅の足し算なので、右の列を畳んでも開いても同じ値 (形が行き来しない) */
function headNeed(panel: HTMLElement): number {
  const tabs = panel.querySelector<HTMLElement>("[data-tree-tabs]");
  if (!tabs) return 0;
  const cs = getComputedStyle(tabs), kids = [...tabs.children] as HTMLElement[];
  const gap = parseFloat(cs.columnGap) || 0;
  // 手順の段 (data-tree-flow) の左の余白は auto (右へ寄せるだけ) なので数えない。他の物の余白は数える
  return kids.reduce((a, k) => { const m = getComputedStyle(k); return a + Math.max(k.scrollWidth, k.getBoundingClientRect().width) + (k.hasAttribute("data-tree-flow") ? 0 : parseFloat(m.marginLeft) || 0) + (parseFloat(m.marginRight) || 0); }, 0)
    + gap * Math.max(0, kids.length - 1) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
}
const px = (v: string): number => parseFloat(v) || 0;
/** 横並びの箱 (flex の行) を 1 行に並べた時の幅 = 子の幅と間と余白の足し算。今の並び (折り返し・送り) に左右されない。
 * 降りるのは帯そのもの (top) と折り返す箱だけ。ほかの箱 (ボタンなど) は箱の幅 (はみ出しも入れる) で数える (中の字だけ足すとボタンの最低の幅が抜ける)。
 * 横に送る所と道具の置き場は display: contents なので中へ降りる。浮かせた物 (absolute = 足りない所の一覧の窓)・隠した物は数えない */
function rowWidth(el: Element, top = false): number {
  const m = getComputedStyle(el);
  if (!m.display.endsWith("flex") || m.flexDirection.startsWith("column") || (!top && m.flexWrap === "nowrap")) return Math.max(el.getBoundingClientRect().width, el.scrollWidth);
  const kids: Element[] = [];
  const walk = (p: Element): void => { for (const k of p.children) { const km = getComputedStyle(k); if (km.display === "contents") walk(k); else if (km.display !== "none" && km.position !== "absolute") kids.push(k); } };
  walk(el);
  // 余白の auto (右へ寄せるだけ) は parseFloat で 0 になる
  return kids.reduce((a, k) => { const km = getComputedStyle(k); return a + rowWidth(k) + px(km.marginLeft) + px(km.marginRight); }, 0)
    + px(m.columnGap) * Math.max(0, kids.length - 1) + px(m.paddingLeft) + px(m.paddingRight) + px(m.borderLeftWidth) + px(m.borderRightWidth);
}
/** (U-54c) 帯の 2 行目 (data-tree-bar-two、1 行で折らない = view B1) を並べるのに要る幅。1 行に並べた時の幅の足し算なので、右の列を畳んでも開いても同じ値。
 * デイリーの挑戦の木は頭の段が幅 0 なので、帯の分を見ないと帯が入らないのに畳まなかった (844 幅、daily-drawer-844)。
 * 前は今の並びの右の端を測っていたので、右の列が開いて道具の組が折り返した形で測ると小さく出て、開いたまま止まった (844、12-12 の組み合わせ) */
function barNeed(panel: HTMLElement): number {
  const bar = panel.querySelector<HTMLElement>("[data-tree-bar-two]");
  return bar ? rowWidth(bar, true) : 0;
}

export function useSideNarrow(row: Ref<HTMLElement | null>) {
  /** 木の列が狭い (右の列を並べると木が潰れる) */
  const narrow = ref(false);
  /** 狭い間に引き出しで開いている (覚えない) */
  const peek = ref(false);
  let ro: ResizeObserver | null = null;
  let mo: MutationObserver | null = null;
  watch(row, (el) => {
    ro?.disconnect(); ro = null; mo?.disconnect(); mo = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    // 測るのは板 (.g-panel、左右の余白 px-3 = 24px を引く)。木の列は右の列を出すと side-top.css で狭まるので、列で測ると形が行き来する
    const panel = el.closest<HTMLElement>(".g-panel") ?? el;
    const measure = (): void => {
      const w = panel.getBoundingClientRect().width - (panel === el ? 0 : 24), grid = flag("sideGrid");
      // (U-54c) 頭の段の中身 (タブ名・手順の札) は後から入って幅が変わるので、その札も測る (同じ物を何度 observe しても 1 つ)
      if (grid) panel.querySelectorAll<HTMLElement>("[data-tree-tabs] > *, [data-tree-flow] > *, [data-tree-bar-two], [data-tree-bar-tools]").forEach((k) => ro?.observe(k));
      // 区画の作りでは板の縁 (border) と余白を正しく引く (中身の幅 = clientWidth − 左右の padding)
      const pc = getComputedStyle(panel), inner = panel.clientWidth - (parseFloat(pc.paddingLeft) || 0) - (parseFloat(pc.paddingRight) || 0);
      narrow.value = grid ? inner - sideColW(panel) - (parseFloat(pc.columnGap) || 0) < Math.max(360, headNeed(panel), barNeed(panel)) : w < SIDE_NARROW_PX;
    };
    ro = new ResizeObserver(measure);
    ro.observe(panel);
    // (U-54c) 帯の 2 行目と道具 (Teleport defer) は最初に測った後に入る事がある。入った物は上の observe に乗らず、板の幅が変わるまで測り直さなかったので、物が増えたら測り直す (次の絵の前に 1 回)
    if (flag("sideGrid") && typeof MutationObserver !== "undefined") {
      let queued = false;
      mo = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; measure(); }); });
      mo.observe(panel, { childList: true, subtree: true });
    }
  }, { immediate: true });
  watch(narrow, (v) => { if (!v) peek.value = false; });
  onBeforeUnmount(() => { ro?.disconnect(); mo?.disconnect(); });
  return { narrow, peek };
}
