/**
 * use-phone.ts — スマホの形の幅 (PHONE_MAX 1280 CSS px 未満、U-53。見るだけは幅でなく端末 = view-only.ts、U-53e) と指の端末 (hover の無い画面) の判定 (2026-10-22、4 か所の写しを 1 つに)
 */
import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

/** スマホの形の幅の上限 (これ未満がスマホ)。スイッチ twoShapes で 1280 の 1 本 (U-53、CSS の境は style.css の @custom-variant) */
export const PHONE_MAX = 1280;
/** 記事の紙面の狭い窓の上限 (これ未満で詰める。U-53e の例外 記事の画面、形に数えない。CSS は style.css の paper-narrow) */
export const PAPER_NARROW = 768;
/** 今の窓がスマホの形の幅か (追わない 1 回の読み) */
export const isPhoneWidth = (): boolean => typeof window !== "undefined" && window.innerWidth < PHONE_MAX;

/** 幅がスマホの形か (窓の大きさが変わったら追う)。部品の中で呼ぶ */
export function usePhone(): Ref<boolean> {
  const phone = ref(isPhoneWidth());
  const onResize = (): void => { phone.value = isPhoneWidth(); };
  onMounted(() => window.addEventListener("resize", onResize));
  onBeforeUnmount(() => window.removeEventListener("resize", onResize));
  return phone;
}

/** 指の端末 (hover の無い画面 = スマホ)。乗せて出すカードを出さない時に */
export const isTouchOnly = (): boolean => typeof matchMedia === "function" && matchMedia("(hover: none)").matches;
