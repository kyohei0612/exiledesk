/**
 * view-only.ts — 見るだけか (シミュの見るだけの木 S-94・木が無い時の案内 S-94f・レシピの一覧の見るだけ・デイリーの「挑戦は PC で」D-70)。
 * 幅では決めず、指の端末 (phoneDevice) でスマホの画面 (横持ちの PC の画面 U-53d でない間) の時だけ (U-53e)。PC のブラウザはどの幅でも組める。
 */
import { computed, type Ref } from "vue";
import { pcViewOn, phoneDevice } from "./phone-pc-view";

/** 今見るだけか (追わない 1 回の読み) */
export const isViewOnly = (): boolean => phoneDevice() && !pcViewOn.value;

/** 見るだけか (変わったら追う)。部品の中で呼ぶ */
export function useViewOnly(): Readonly<Ref<boolean>> {
  return computed(() => phoneDevice() && !pcViewOn.value);
}
