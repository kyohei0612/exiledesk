/**
 * model-probs.ts — ヴァールオーブと結晶の当たり確率 (経路の組み立てから使う)
 *
 * 2026-09-21 に model.ts (601 行) から切り出した。中身は変えていない。
 * 外から使う時は今まで通り `./model` から読む (model.ts がまとめて出している)。
 */
import { type CorruptParams } from "./model-types";

export const clamp01 = (x: number): number => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);

export function normalizedVaal(p: CorruptParams): { none: number; level: number; quality: number; sockets: number } {
  const w = [p.vaalNone, p.vaalLevel, p.vaalQuality, p.vaalSockets].map((x) => (Number.isFinite(x) && x > 0 ? x : 0));
  const sum = w[0] + w[1] + w[2] + w[3];
  if (sum <= 0) return { none: 0.25, level: 0.25, quality: 0.25, sockets: 0.25 };
  return { none: w[0] / sum, level: w[1] / sum, quality: w[2] / sum, sockets: w[3] / sum };
}

/**
 * 品質系統に当たった時に 23% になる率 = 前提の quality23Share (0〜1 に収める。既定 40%、A-32 12-28)。
 * 既定はオーナー 12-28 の実物 (ヴァール 60 回で 23% が 7〜10 個 ≈ 10% = 25% × 40%)。
 * 前の 1〜23% の 23 通りの引き直し (1/23、23% = 1/92) は実物と合わず置き換え
 */
export function qualityTopShare(p: CorruptParams): number {
  return clamp01(p.quality23Share);
}

/**
 * コラプトの結晶を品質 23% の物に打った時の当たり (レベル +1) の率 = 残る率 × 1/2 (残ればレベル ±1 が半々。
 * ソケット・品質・変化なしは無し)。既定 50% × 1/2 = 25%。外れはレベル −1 (売らない前提)。
 * 実物はオーナー 12-27 の 26 個 (ソケットが変わった例なし・完成品 5 個以上)、半々なのは推定 (A-32)
 */
export function crystalHitLevel(p: CorruptParams): number {
  return (1 - clamp01(p.crystalDestroy)) / 2;
}
