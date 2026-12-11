/**
 * mod-list-rows.ts — MOD の一覧の行 (ListRow) と段を読む小さな口 (12-11 デザイン design-renewal-b の頼み、画面の自前を減らす)。
 * 行を作る modListFor は mod-list.ts。ここは出来た行・品の MOD を読むだけで、答えは画面が前に自前で書いていた式と同じ。
 * 品の MOD の今の段・エッセンスで付く段もここ (craft-stage-help-mods.ts・mod-range.ts から移した)
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import type { StageItem, StageMod } from "./types";
import type { ListRow, ListTier } from "./mod-list";
import { sameModId } from "./mod-swap";
import { essenceLevelOf } from "../../vendor/poe2htc/optimizer/cost";
import { sharesFamily } from "../mods/mod-rules";

/** 段の MOD の id (束ねた行は段ごとに違う。段に無ければ行の id) */
const tierModId = (r: ListRow, t: ListTier): string => t.modId ?? r.id;

/** 行の MOD の id の組 (重ならない、並びは段の順)。2 つ以上 = 同じ系統を束ねた行 */
export const rowModIds = (r: ListRow): string[] => [...new Set(r.tiers.map((t) => tierModId(r, t)))];

/** 行にその MOD があるか (段の modId、段に無ければ行の id で見る。rowOfModId と違い行の id だけでは当たりにしない) */
export const rowHasModId = (r: ListRow, modId: string): boolean => r.tiers.some((t) => sameModId(tierModId(r, t), modId));

/** 行の一番上の段 (段は上から並ぶ) */
export const rowTopTier = (r: ListRow): ListTier | undefined => r.tiers[0];

/** このアイテムレベルで付く一番上の段 (どれも付かなければ一番下の段) */
export const rowTierAtIlvl = (r: ListRow, ilvl: number): ListTier | undefined =>
  [...r.tiers].reverse().find((x) => x.ilvl <= ilvl) ?? r.tiers[r.tiers.length - 1];

/** 行の段を MOD ごとに (段の順のまま。Map の並びは MOD が最初に出た順) */
export function rowTiersByMod(r: ListRow): Map<string, ListTier[]> {
  const by = new Map<string, ListTier[]>();
  for (const t of r.tiers) {
    const id = tierModId(r, t);
    const list = by.get(id);
    if (list) list.push(t);
    else by.set(id, [t]);
  }
  return by;
}

/** 品の MOD の今の段 (データの Mod.tiers の。無ければ undefined) */
export const stageTierOf = (data: PatchData, m: StageMod): Mod["tiers"][number] | undefined => data.mods.get(m.modId)?.tiers[m.tierIndex];

/** エッセンスで付く段 (完全は一番上、ほかはエッセンスの等級の段。無ければ一番上)。12-11 craft-stage-help-mods.ts から移した */
export const essenceTierOf = (t: { level: string; mod: Mod }): Mod["tiers"][number] | undefined =>
  t.level === "perfect" ? t.mod.tiers[0] : t.mod.tiers.find((x) => essenceLevelOf(String(x.name ?? "")) === t.level) ?? t.mod.tiers[0];

/**
 * エッセンスの値が一般 MOD (同じ系統・同じ側) のどのティアに当たるか。1 つ目の値の範囲が重なるティアを全部 (T1 が一番上 = best は小さい数)。
 * 一番目に見つかった同じ系統の一般 MOD で答える。重なりが無く T1 より上なら { above: true, of }、ほかは null。文は画面 (12-11 craft-stage-help-mods.ts から数えだけ移した)
 */
export type EssenceTierSpan = { best: number; worst: number; of: number } | { above: true; of: number };
export function essenceTierSpan(data: PatchData, item: StageItem, mod: Mod, range: readonly number[] | undefined): EssenceTierSpan | null {
  if (!range || range.length < 2) return null;
  const lo = Math.min(range[0]!, range[1]!), hi = Math.max(range[0]!, range[1]!);
  const pool = item.cls.pools.normal;
  const ids = mod.type === "prefix" ? pool.prefixes : pool.suffixes;
  for (const id of ids) {
    const m = data.mods.get(id);
    if (!m || !sharesFamily(m, mod) || !m.tiers.length) continue;
    const n = m.tiers.length;
    const hit: number[] = [];
    m.tiers.forEach((t, i) => {
      const r = t.ranges[0];
      if (!r || r.length < 2) return;
      const a = Math.min(r[0]!, r[1]!), b = Math.max(r[0]!, r[1]!);
      if (a <= hi && lo <= b) hit.push(n - i);
    });
    if (!hit.length) {
      const top = m.tiers[n - 1]!.ranges[0];
      return top && lo > Math.max(top[0]!, top[1]!) ? { above: true, of: n } : null;
    }
    return { best: Math.min(...hit), worst: Math.max(...hit), of: n };
  }
  return null;
}
