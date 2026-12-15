/**
 * クラフトステージの MOD 群を取引所 (JP) で探す検索の組み立て (2026-10-07 オーナー「この MOD 群をそのまま検索にかけたい」
 * 「ステージでも同じエンジンで実装しておｋ」)。シミュレーションの「ここまでの MOD を取引所で検索」と、手で打つ画面の「今の MOD を取引所で検索」が使う。
 * 完成品の検索と同じくゆるく: どの MOD も 普通 / 固定済み / 冒涜 のどれでもいい (付け方で種類が変わるので)。
 * グループ (どれか N つ) は count、固有は入れない ([[trade-search-rules]])。素材は聖別を除く
 */
import { tradeFiltersFor } from "../htc/buy-or-craft";
import { buildSpecQuery, grantedSkillStatId } from "../trade2/query/spec";
import { hasStatKind, type StatKind } from "../trade2/stat-kinds";
import { openTradeQuery } from "../pob-check/trade-links";
import type { PatchData } from "../../vendor/poe2htc/engine/types";

interface ModPick { modId: string; minTierIndex: number }
/** 1 つの条件: 候補 (picks) のうち count 個 (既定 1) */
export interface ModGroup { picks: readonly ModPick[]; count?: number }

const KINDS: StatKind[] = ["explicit", "fractured", "desecrated"];

/**
 * その MOD の取引所の条件 (普通 / 固定済み / 冒涜 のどれでも)。値の下限は入れない: 組み合わせだけで探す
 * (2026-10-07 オーナー「組み合わせだけの検索でおｋだから一旦数値は抜き」)
 */
function statsOfMod(data: PatchData, t: ModPick, withMin = false): Array<{ id: string; min?: number }> {
  return statGroupsOfMod(data, t, withMin).flat();
}
/**
 * 値ごとの条件 (1 つの値 = 普通 / 固定済み / 冒涜 のどれか)。2 つの値を持つ MOD (光半径 / マナ自動回復など) は、両方の値がそれぞれ要る
 * (まとめて「どれか 1 つ」にすると片方だけの物も出ていた。2026-10-08 使い倒しテスト)
 */
function statGroupsOfMod(data: PatchData, t: ModPick, withMin = false): Array<Array<{ id: string; min?: number }>> {
  return tradeFiltersFor(data, [t]).filters.map((f) => {
    const min = withMin && f.min != null ? { min: f.min } : {};
    if (!/^explicit\./.test(f.id)) return [{ id: f.id, ...min }];
    const key = f.id.replace(/^explicit\./, "");
    return KINDS.filter((k) => hasStatKind(key, k)).map((k) => ({ id: `${k}.${key}`, ...min }));
  }).filter((g) => g.length);
}

/**
 * MOD のグループから取引所の検索を開く (開くだけ)。名前・ベース・種類・アイテムレベル・ソケットは入れない: MOD の組み合わせで種類も決まる
 * (2026-10-07 オーナー「検索する時は基本左側指定なしでおｋ、名前から何から」「MOD できてるから自動で指定しなくても入るでしょ」)
 */
export type ModGroupsSearchOpts = { groups: readonly ModGroup[]; exact?: { baseType: string; ilvlMin?: number; socketsMin: number }; minValues?: boolean; /** 付与スキル (英語の名前、U-12f。null = どれでも) */ grantedSkill?: string | null; /** 今の品のレアリティ (run D16・M-05、スイッチ tradeRarity。無ければユニーク以外) */ rarity?: "normal" | "magic" | "rare" };
/**
 * 検索の問い (開かない)。dropped = 取引所の stat に当たらず検索に入らなかった MOD の id (ブラッドの MOD など、M-05)、
 * empty = 絞りが何も無い (MOD・付与スキル・ベースのどれも入らない) 問い
 */
export function modGroupsQuery(data: PatchData, opts: ModGroupsSearchOpts): { query: ReturnType<typeof buildSpecQuery>; dropped: string[]; empty: boolean } {
  const stats: Array<{ id: string; min?: number }> = [];
  const anyOf: Array<{ filters: Array<{ id: string; min?: number }>; count?: number }> = [];
  const dropped: string[] = [];
  // 段の下限の値: 既定は exact の時だけ。手で打つ画面はベースを合わせない時も入れる (minValues、2026-10-14)
  const withMin = opts.minValues ?? !!opts.exact;
  for (const g of opts.groups) {
    const count = g.count ?? 1;
    // 1 つの MOD だけの条件は、値ごとに「どれかの種類」で (2 つの値の MOD は両方要る)
    if (g.picks.length === 1 && count <= 1) {
      const vgs = statGroupsOfMod(data, g.picks[0]!, withMin);
      if (!vgs.length) dropped.push(g.picks[0]!.modId);
      for (const vg of vgs) {
        if (vg.length === 1) stats.push(vg[0]!);
        else anyOf.push({ filters: vg });
      }
      continue;
    }
    const fs = g.picks.flatMap((p) => statsOfMod(data, p, withMin));
    if (!fs.length) dropped.push(...g.picks.map((p) => p.modId));
    if (fs.length === 1 && count <= 1) stats.push(fs[0]!);
    else if (fs.length) anyOf.push({ filters: fs, ...(count > 1 ? { count } : {}) });
  }
  const ex = opts.exact;
  const skill = opts.grantedSkill ? grantedSkillStatId(opts.grantedSkill) : null;
  const query = buildSpecQuery({ rarity: opts.rarity ?? "nonunique", stats, anyOf, ...(opts.grantedSkill ? { grantedSkill: opts.grantedSkill } : {}), ...(ex ? { baseType: ex.baseType, ...(ex.ilvlMin != null ? { ilvlMin: ex.ilvlMin } : {}), noSanctified: true, ...(ex.socketsMin > 0 ? { socketsMin: ex.socketsMin } : {}) } : {}) });
  return { query, dropped, empty: !stats.length && !anyOf.length && !skill && !ex };
}
/** 開く。skipEmpty = 絞りの無い問いは開かない (opened: false、スイッチ tradeDropNote の M-05) */
export async function searchModGroups(data: PatchData, opts: ModGroupsSearchOpts & { skipEmpty?: boolean }): Promise<{ dropped: string[]; opened: boolean }> {
  const { query, dropped, empty } = modGroupsQuery(data, opts);
  if (empty && opts.skipEmpty) return { dropped, opened: false };
  await openTradeQuery(query);
  return { dropped, opened: true };
}
