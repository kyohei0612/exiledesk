/**
 * 飾りを差し込む口 (見た目の案を選んだ後にここへ部品を入れる)。仮の案では全部空。
 *   backdrop … 画面の一番奥の背景 (全面、pointer-events なし)
 *   intro    … 開いた時の入りの演出。毎回同じ物を出す (1 回目と 2 回目を分けない決まり)。済んだら emit("done")
 *   edgeGlow … 選んだ行・窓の縁の光 (true で --ui-glow を当てる)
 * prefers-reduced-motion の時は intro を飛ばす (App.vue)。
 */
import type { Component } from "vue";

export interface Decor {
  backdrop: Component | null;
  intro: Component | null;
  edgeGlow: boolean;
}

export const decor: Decor = {
  backdrop: null,
  intro: null,
  edgeGlow: false,
};
