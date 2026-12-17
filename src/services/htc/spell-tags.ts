/**
 * spell-tags.ts — MOD が品に足すタグで別の MOD が付かなくなる組を、エンジンの行に載せる (E-11i、2026-11-04 要望 9322033b)。
 *
 * 表 (spell-tags.json) は scripts/build-spell-tags-from-client.mjs がクライアントの Mods (adds_tags・spawn_weights) から作る。
 * 行の group (= クライアントの MOD の型) で引き、addsTags / blockedByTags を足すだけ。判定はエンジンの
 * occupiedFamiliesOf / excluded (pool.ts) の 1 か所で、ここは何も決めない。patch.ts の最後で当てる
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import table from "./spell-tags.json";
import table100 from "./spell-tags-100.json";
import { noteFixMiss } from "./fix-misses";

const TYPES = (table as { types: Record<string, { adds: string[]; blocked: string[] }> }).types;

export function applySpellTags(data: PatchData): PatchData {
  const mods = new Map<string, Mod>(data.mods);
  const used = new Set<string>();
  for (const [id, m] of data.mods) {
    const key = (m as Mod & { group?: string }).group ?? id.split("/")[1] ?? "";
    const t = TYPES[key];
    if (!t) continue;
    used.add(key);
    mods.set(id, { ...m, ...(t.adds.length ? { addsTags: t.adds } : {}), ...(t.blocked.length ? { blockedByTags: t.blocked } : {}) });
  }
  // 表にあるのに、その型の MOD が 1 つも無い物 (E-06)
  for (const key of Object.keys(TYPES)) if (!used.has(key)) noteFixMiss("spell-tags", `その型の MOD が無い ${key}`);
  return { ...data, mods };
}

/**
 * 1.0 の重ね (db-100) の MOD にも同じ札を載せる (監査 pre100 #7、12-17)。db-100 の group は型でないので MOD の id で引く。
 * 表 spell-tags-100.json は scripts/build-spell-tags-100.mjs がクライアント 1.0.0.1 の Mods から作る。client-100.ts が db-100 を重ねた後に呼ぶ
 */
export function applySpellTags100(mods: Map<string, Mod>): void {
  // 表は呼ぶ時に読む (client-100.ts → spell-tags.ts の読み込みの輪で、上で読むと束ねた時に先に評価される)
  const rows = (table100 as { mods: Record<string, { adds?: string[]; blocked?: string[] }> }).mods;
  for (const [id, t] of Object.entries(rows)) {
    const m = mods.get(id);
    if (!m) continue;
    mods.set(id, { ...m, ...(t.adds?.length ? { addsTags: t.adds } : {}), ...(t.blocked?.length ? { blockedByTags: t.blocked } : {}) });
  }
}
