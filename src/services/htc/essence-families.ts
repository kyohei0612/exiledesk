/**
 * essence-families.ts — エッセンス・パーフェクトエッセンス・合金の MOD の系統を、クライアントの Mods の Families に揃える (E-11a、2026-12-05)。
 *
 * 表 (essence-families.json) は scripts/build-essence-families-from-client.mjs がクライアントから作る (手で書かない)。
 * vendor の取り込みは系統を 1 つしか持たないので、2 つ以上持つ物 (迅速の合金の詠唱速度 / 攻撃速度・超越の合金の全能力値) に
 * families を載せるだけ。判定はエンジンの familiesOf / excluded (pool.ts) の 1 か所で、ここは何も決めない。patch.ts の最後で当てる
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import table from "./essence-families.json";
import { noteFixMiss } from "./fix-misses";

const FAMILIES = (table as { families: Record<string, string[]> }).families;

export function applyEssenceFamilies(data: PatchData): PatchData {
  const mods = new Map<string, Mod>(data.mods);
  for (const [id, families] of Object.entries(FAMILIES)) {
    const m = mods.get(id);
    // 表にあるのに MOD が無い (E-06)
    if (!m) { noteFixMiss("essence-families", `MOD が無い ${id}`); continue; }
    mods.set(id, { ...m, family: families[0], families });
  }
  return { ...data, mods };
}
