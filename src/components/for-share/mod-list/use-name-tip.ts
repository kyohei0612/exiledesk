/**
 * use-name-tip.ts — MOD の表の MOD 名に乗せた時の自前の吹き出し (U-12o。2026-12-01 オーナー「ファミリーの出し方神」で案を採った)。
 * ブラウザの title は使わない (ModTable が名前の所の title を空にして二重にしない)。
 * マウスだけ (指の端末・スマホの形では出さない、U-50〜52)。画面が動いて下に来ただけでは開かない (pointer-moved)。位置はカードと同じ anchor-place (右上、入らなければ裏返す)。
 * 送る・押す・離れると閉じる。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { afterPointerMoves } from "../../../utils/pointer-moved";
import { isPhoneShape } from "../../../utils/phone-shape";
import { toCss } from "../../../utils/zoom";
import type { Box } from "../../../utils/anchor-place";
import type { SameRow } from "./family-names";
import { flag } from "../../../web/release-flags";

export interface NameTip { text: string; families: readonly string[]; /** 同一ファミリー (modSameFamily)。null = 今までの出し方。SameRow = 1 MOD 1 行と出どころ (modJumpHint2) */ same: readonly (string | SameRow)[] | null; box: Box }
/** 乗せてから出すまで (ブラウザの title より少し早く、なぞっただけでは出ない長さ) */
const DELAY = 250;
/** スイッチ modWordFast (U-12u、オーナー 12-15「1」): 文の言葉の破線 (U-12u) の上では吹き出しを出さない (破線の説明だけをすぐ出す) */
const onWord = (t: EventTarget | null): boolean => flag("modWordFast") && !!(t as Element | null)?.closest?.("[data-mod-list] .g-dash-word");

export function useNameTip() {
  const tip = ref<NameTip | null>(null);
  let cancel: () => void = () => undefined;
  let timer: ReturnType<typeof setTimeout> | null = null;
  function leave(): void {
    cancel();
    cancel = () => undefined;
    if (timer) clearTimeout(timer);
    timer = null;
    tip.value = null;
  }
  function enter(e: PointerEvent, text: string, families: () => readonly string[], same?: () => readonly (string | SameRow)[] | null): void {
    if (e.pointerType !== "mouse" || isPhoneShape()) return;
    if (onWord(e.target)) { leave(); return; }
    const el = e.currentTarget as HTMLElement | null;
    leave();
    if (!el) return;
    cancel = afterPointerMoves(e, () => {
      timer = setTimeout(() => {
        const r = el.getBoundingClientRect();
        tip.value = { text, families: families(), same: same?.() ?? null, box: { left: toCss(r.left), right: toCss(r.right), top: toCss(r.top), bottom: toCss(r.bottom) } };
      }, DELAY);
    });
  }
  /** 吹き出しが出ている (待っている) 間に破線へ乗った時も閉じる */
  const over = (e: PointerEvent): void => { if ((tip.value || timer) && onWord(e.target)) leave(); };
  onMounted(() => { window.addEventListener("scroll", leave, { capture: true, passive: true }); window.addEventListener("pointerover", over, { capture: true, passive: true }); });
  onBeforeUnmount(() => { leave(); window.removeEventListener("scroll", leave, true); window.removeEventListener("pointerover", over, true); });
  return { tip, enter, leave };
}
