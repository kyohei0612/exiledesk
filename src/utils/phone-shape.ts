/**
 * phone-shape.ts — 共有の部品が「スマホの形」で出すかの判定 (U-53e ④)。幅 1280 未満 (use-phone の PHONE_MAX) でも、
 * 木を組む画面 (シミュの木の段・デイリーの挑戦 = phone-pc-view の treeShown、html の data-tree-build) の中では PC の形。
 * CSS の vo: / pcv: (style.css) と同じ線。PC のブラウザの狭い窓の木の中だけスマホの形になる事故を防ぐ (11-29)
 */
import { computed, onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { isPhoneWidth } from "./use-phone";
import { treeShown } from "./phone-pc-view";

/** 今スマホの形か (追わない 1 回の読み) */
export const isPhoneShape = (): boolean => isPhoneWidth() && !treeShown.value;

/** スマホの形か (窓の大きさ・木を組む画面の出入りで追う)。部品の中で呼ぶ */
export function usePhoneShape(): Readonly<Ref<boolean>> {
  const narrow = ref(isPhoneWidth());
  const onResize = (): void => { narrow.value = isPhoneWidth(); };
  onMounted(() => window.addEventListener("resize", onResize));
  onBeforeUnmount(() => window.removeEventListener("resize", onResize));
  return computed(() => narrow.value && !treeShown.value);
}
