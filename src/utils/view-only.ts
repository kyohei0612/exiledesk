/**
 * view-only.ts — 見るだけか (シミュの見るだけの木 S-94・木が無い時の案内 S-94f・レシピの一覧の見るだけ・デイリーの「挑戦は PC で」D-70)。
 * スイッチ twoOnly (U-53e): 幅では決めず、指の端末 (phoneDevice) でスマホの画面 (横持ちの PC の画面 U-53d でない間) の時だけ。PC のブラウザはどの幅でも組める。
 * 切れている間は前のまま (幅 768 未満 = use-phone の VIEW_ONLY_MAX・useViewOnlyWidth)
 */
import { computed, type Ref } from "vue";
import { flag } from "../web/release-flags";
import { VIEW_ONLY_MAX, useViewOnlyWidth } from "./use-phone";
import { pcViewOn, phoneDevice } from "./phone-pc-view";

const TWO_ONLY = flag("twoOnly");

/** 今見るだけか (追わない 1 回の読み) */
export const isViewOnly = (): boolean =>
  TWO_ONLY ? phoneDevice() && !pcViewOn.value : typeof window !== "undefined" && window.innerWidth < VIEW_ONLY_MAX;

/** 見るだけか (変わったら追う)。部品の中で呼ぶ */
export function useViewOnly(): Readonly<Ref<boolean>> {
  if (!TWO_ONLY) return useViewOnlyWidth();
  return computed(() => phoneDevice() && !pcViewOn.value);
}
