/**
 * _pre-deploy-design.ts — 出す前の見張りの前後の比べ (U-88) のデザインの 1 行: ベースの絵の引き当て (全ベースとルーンフォージ版、U-19b) と棚の札の表 (U-13d)。
 * 結果は「鍵 → 値」の平たい形。scripts/pre-deploy-guard.mjs が版ごとに控え、前の版と鍵ごとに比べる (本番の形で束ねる = スイッチは RELEASED の物だけ入る)
 */
import art from "../src/components/art/base-art.json";
import { baseArtFile } from "../src/components/art/base-art";
import { runeforgedOf } from "../src/services/craft-stage/engine";
import { TIER_BADGES } from "../src/state/for-share/tier-mark-table";

export function run(): Record<string, unknown> {
  const names = new Set(Object.keys(art as Record<string, string>));
  for (const b of [...names]) for (const v of runeforgedOf(b)) names.add(v.name);
  const out: Record<string, unknown> = {};
  for (const n of [...names].sort()) out[`art:${n}`] = baseArtFile(n);
  for (const [k, v] of Object.entries(TIER_BADGES)) out[`badge:${k}`] = v;
  return out;
}
