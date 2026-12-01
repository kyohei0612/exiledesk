/**
 * use-name-tip.ts — MOD の表の MOD 名に乗せた時の自前の吹き出し (U-12o の案、スイッチ modNameTip。2026-12-01 オーナー「案あるならスナップもらいたい」)。
 * スイッチが切れている時はブラウザの title のまま (ModTable が title を出す)。入っている時は title を空にして、この吹き出しだけを出す (二重にしない)。
 * マウスだけ (指の端末・スマホの形では出さない、U-50〜52)。画面が動いて下に来ただけでは開かない (pointer-moved)。位置はカードと同じ anchor-place (右上、入らなければ裏返す)。
 * 送る・押す・離れると閉じる。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { flag } from "../../../web/release-flags";
import { afterPointerMoves } from "../../../utils/pointer-moved";
import { isPhoneShape } from "../../../utils/phone-shape";
import { toCss } from "../../../utils/zoom";
import type { Box } from "../../../utils/anchor-place";

export interface NameTip { text: string; families: readonly string[]; box: Box }
/** 乗せてから出すまで (ブラウザの title より少し早く、なぞっただけでは出ない長さ) */
const DELAY = 250;

export function useNameTip() {
  const on = flag("modNameTip");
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
  function enter(e: PointerEvent, text: string, families: () => readonly string[]): void {
    if (!on || e.pointerType !== "mouse" || isPhoneShape()) return;
    const el = e.currentTarget as HTMLElement | null;
    leave();
    if (!el) return;
    cancel = afterPointerMoves(e, () => {
      timer = setTimeout(() => {
        const r = el.getBoundingClientRect();
        tip.value = { text, families: families(), box: { left: toCss(r.left), right: toCss(r.right), top: toCss(r.top), bottom: toCss(r.bottom) } };
      }, DELAY);
    });
  }
  onMounted(() => { if (on) window.addEventListener("scroll", leave, { capture: true, passive: true }); });
  onBeforeUnmount(() => { leave(); window.removeEventListener("scroll", leave, true); });
  return { on, tip, enter, leave };
}
