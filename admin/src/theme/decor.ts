/**
 * 飾りを差し込む口 (案 ③ 操作盤)。見た目の案を替える時は theme.css とここだけを替える。
 *   backdrop … 一番奥の床の格子と、開く時の輪・縞 (pointer-events なし)。開く時の時計は stores/boot.ts
 *   wires    … 計器と真ん中をつなぐ線
 *   edgeGlow … 窓の縁の光
 * prefers-reduced-motion の時は輪・縞を出さず 0.25 秒のふわっとだけ (boot.css)。
 */
import type { Component } from "vue";
import BootFx from "../components/console/BootFx.vue";
import Wires from "../components/console/Wires.vue";

export interface Decor {
  backdrop: Component | null;
  wires: Component | null;
  edgeGlow: boolean;
}

export const decor: Decor = {
  backdrop: BootFx,
  wires: Wires,
  edgeGlow: true,
};
