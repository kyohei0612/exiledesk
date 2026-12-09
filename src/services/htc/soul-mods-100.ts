/**
 * soul-mods-100.ts — 1.0.0 で値の変わった魂の MOD の段 (E-10a の rune の置き場、E-77 の 1.0 の行、ジン部長の手伝い 12-10)。
 *
 * 表は stage-runes-100.json の soulMods (ルーン系の 1.0 = runes100On() の間だけ。偽の間は空で何もしない)。
 * 「ルーン (置き場の鍵 rune) が同じ・段が 1 つ・段の stat が表の物・幅が from」の MOD だけ、幅と文の (from) を to にする。
 * patch.ts の applyPoe2dbFixes の中で、poe2db の直しの MOD (手の足しの胴の物も) を重ねた直後に当てる。当たらなければ fix-misses に残す
 */
import type { Mod } from "../../vendor/poe2htc/engine/types";
import { soulMods100 } from "../craft-stage/stage-runes-data";
import { noteFixMiss } from "./fix-misses";

type SoulTier = Mod["tiers"][number] & { stats?: readonly string[] };

/** mods (MOD の id → MOD) に 1.0 の魂の MOD の値を当てる (その場で書き換える) */
export function applySoulMods100(mods: Map<string, Mod>): void {
  for (const r of soulMods100()) {
    let hit = 0;
    for (const [id, m] of mods) {
      const t = m.tiers[0] as SoulTier | undefined;
      if ((m as { rune?: string }).rune !== r.rune || m.tiers.length !== 1 || !t) continue;
      if (!t.stats?.length || !t.stats.every((s) => r.stats.includes(s))) continue;
      if (t.ranges.length !== 1 || t.ranges[0]![0] !== r.from[0] || t.ranges[0]![1] !== r.from[1]) continue;
      const text = m.text?.replace(`(${r.from[0]}-${r.from[1]})`, `(${r.to[0]}-${r.to[1]})`);
      mods.set(id, { ...m, ...(text ? { text } : {}), tiers: [{ ...t, ranges: [[r.to[0], r.to[1]]] }] } as Mod);
      hit++;
    }
    if (!hit) noteFixMiss("soul-mods-100", `${r.rune} ${r.stats.join(",")}`);
  }
}
