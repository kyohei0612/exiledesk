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
 * 品質系統に当たった時に 23% になる率 = 1 ÷ 品質の引き直しの数 (既定 1〜23% の 23 通り、A-32 12-27)。
 * 幅は実物 (オーナー「1％まであるよ」「20% から打った」)、均等は推定。前の ±3 の 7 段 (1/7) は置き換え
 */
export function qualityTopShare(p: CorruptParams): number {
  return 1 / Math.max(2, Math.round(p.qualityRolls));
}

/**
 * 品質 23% に結晶を打って残った時に、レベルが動く割合 (残りはソケットが動く)。品質は動かない (12-27 オーナー:
 * 品質が変わった物に打つと「必ず変化するから品質は動かない」、23% に打ってソケットの数が変わった事が「ある」)。
 * レベルかソケットかは実物、半々なのは推定。ここ 1 か所の数で替えられる
 */
export const CRYSTAL_LEVEL_SHARE = 0.5;
/**
 * コラプトの結晶を品質 23% の物に打った時の当たり (レベル +1) の率 = 残る率 × レベルが動く割合 × +1 (±1 の半々)。
 * 既定 50% × 1/2 × 1/2 = 12.5% (12-27。前は 25% = ソケットは動かない前提)。外れはレベル −1 とソケット増減 (売らない前提)
 */
export function crystalHitLevel(p: CorruptParams): number {
  return (1 - clamp01(p.crystalDestroy)) * CRYSTAL_LEVEL_SHARE / 2;
}
