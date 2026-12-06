/**
 * 飾りを差し込む口 (案 ③ 操作盤の見た目)。見た目の案を替える時は theme.css とここだけを替える。
 *   backdrop … 一番奥の床の格子と、開く時の輪・縞 (pointer-events なし)。開く時の時計は stores/boot.ts
 *   edgeGlow … 窓の縁の光
 * 計器と真ん中をつなぐ線 (wires) は、入口とタブの形 (12-06) で計器が無くなったので外した。
 * prefers-reduced-motion の時は輪・縞を出さず 0.25 秒のふわっとだけ (boot.css)。
 */
import type { Component } from "vue";
import BootFx from "../components/console/BootFx.vue";

export interface Decor {
  backdrop: Component | null;
  edgeGlow: boolean;
}

export const decor: Decor = {
  backdrop: BootFx,
  edgeGlow: true,
};
