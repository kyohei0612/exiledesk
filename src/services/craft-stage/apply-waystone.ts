/**
 * apply-waystone.ts — ウェイストーン (段 1〜16) だけの決まり (2026-12-26 ジン、ブラック 274 の頼み・オーナー 12-26「ウェイストーン たてて」、E-18g〜E-18j)。
 *
 * データは htc/waystone-bases.json (scripts/build-waystone-bases.mjs ← poe2db 12-26 + CoE beta 12-24 の帯)。
 * - ご褒美 (品の上の 5 つの合計、E-18h): MOD ごとのご褒美 (rewards) を足し算 (CoE と同じ。ゲームの合算の式は poe2db に無い = 仮)
 * - カオスのお告げ 4 つ (E-18i) の「そのご褒美を持たない MOD」の判定 (部品 refill が読む)
 * - ヴァールオーブ (E-18j、ウェイストーンだけ。装備のヴァールは E-28 のまま無い): CoE の 4 通りを等しく (仮)
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import type { StageApply, StageItem, StageMod, StageSide } from "./types";
import { inGroup } from "../mods/item-classes";
import { htcBaseInfo } from "../htc/patch";
import { itemBaseFor } from "../htc/bridge";
import { addOne, allMods, candidates, listOf, makeStageMod, pickWeighted, SIDES, skip, withMod } from "./stage-core";
import { jaTypeName } from "../../i18n/item-names-ja";
import { tr } from "../../i18n/lang";
import waystoneData from "../htc/waystone-bases.json";

/** ご褒美 5 つ (CoE の品の上の数: MOREWAYSTONES・ITEMRARITYPOE2・PACKSIZEPOE2・MONSTERRARITY・MONSTEREFFECTIVENESS) */
export const WAYSTONE_REWARDS = ["waystone", "rarity", "packSize", "monsterRarity", "effectiveness"] as const; // E-18h
export type WaystoneReward = (typeof WAYSTONE_REWARDS)[number];
/** ご褒美の名前 (画面の言葉は画面の部が決める。これは説明文・お告げの文の言葉) */
export const WAYSTONE_REWARD_WORDS: Readonly<Record<WaystoneReward, { ja: string; en: string }>> = {
  waystone: { ja: "ウェイストーンの量", en: "Waystones found" },
  rarity: { ja: "アイテムレアリティ", en: "Item Rarity" },
  packSize: { ja: "パックサイズ", en: "Pack Size" },
  monsterRarity: { ja: "モンスターレアリティ", en: "Magic and Rare Monsters" },
  effectiveness: { ja: "モンスターエフェクティブ", en: "Monster Effectiveness" },
};
const REWARDS = (waystoneData as unknown as { rewards: Record<string, Partial<Record<WaystoneReward, number>>> }).rewards;

/** ウェイストーンか (部位 Waystones_*、クライアントの Map) */
export const isWaystone = (item: StageItem): boolean => inGroup(item.cls.category, "waystone");
/** その MOD のご褒美 (無ければ空) */
export const waystoneRewardOf = (modId: string): Partial<Record<WaystoneReward, number>> => REWARDS[modId] ?? {};
/** その MOD が指定のご褒美を持つか (カオスのお告げの「付与しないモッド」の裏、E-18i) */
export const grantsReward = (mod: Pick<Mod, "id">, kind: WaystoneReward): boolean => (REWARDS[mod.id]?.[kind] ?? 0) > 0;

/**
 * 品の上のご褒美 5 つの合計 (E-18h)。付いている MOD (未発現の枠は中身が決まっていないので数えない) のご褒美の足し算。
 * ウェイストーンでなければ null。ノーマル (MOD 0) は全部 0
 */
export function waystoneRewardsOf(item: StageItem): Record<WaystoneReward, number> | null {
  if (!isWaystone(item)) return null;
  const out = Object.fromEntries(WAYSTONE_REWARDS.map((k) => [k, 0])) as Record<WaystoneReward, number>;
  for (const m of allMods(item)) {
    if (m.unrevealed) continue;
    const r = REWARDS[m.modId];
    if (r) for (const k of WAYSTONE_REWARDS) out[k] += r[k] ?? 0;
  }
  return out;
}

/** ウェイストーンの段 (1〜16)。ウェイストーンでなければ null */
export function waystoneTierOf(item: StageItem): number | null {
  if (!isWaystone(item)) return null;
  const t = (htcBaseInfo()[item.base] as { waystoneTier?: number } | undefined)?.waystoneTier;
  return typeof t === "number" ? t : null;
}
/** 段 N のベース名 (1〜16 の外は null) */
export const waystoneBaseOfTier = (tier: number): string | null => (tier >= 1 && tier <= 16 ? `Waystone (Tier ${tier})` : null);

/** ヴァールの結果の 4 通り (CoE の CORRUPTED_WAYSTONE_OUTCOMES の並び)。等しく引く */
export const WAYSTONE_VAAL_OUTCOMES = ["no_change", "tier_change", "replace_suffixes", "add_up_to_8"] as const; // E-18j
export type WaystoneVaalOutcome = (typeof WAYSTONE_VAAL_OUTCOMES)[number];
/** 8 本まで足す時の側ごとの上限 (CoE の corrupted_reroll_up_to_8 の _customLimits) と、足す数の上限 (0〜4 本、randomNumber(0,5,true)) */
export const WAYSTONE_VAAL_SIDE_MAX = 4;
export const WAYSTONE_VAAL_ADD_MAX = 4;

const done = (item: StageItem, added: StageMod[] = [], removed: StageMod[] = [], note?: string): StageApply => ({ applied: true, item, added, removed, ...(note ? { note } : {}) });

/** 側の上限 (lim) まで、その側の普通の MOD を 1 つ足す (枠の上限 E-11e を超えて足すヴァールの結果だけが使う。系統は普通どおり見る) */
function addOver(data: PatchData, item: StageItem, sides: readonly StageSide[], lim: Record<StageSide, number>, rng: () => number): { item: StageItem; mod: StageMod } | null {
  const open = sides.filter((s) => listOf(item, s).length < lim[s]);
  const c = pickWeighted(candidates(data, item, open, 0), rng);
  if (!c) return null;
  const t = pickWeighted(c.tiers, rng)!;
  const sm = makeStageMod(c.mod, c.side, t.index, rng);
  return { item: withMod(item, sm), mod: sm };
}

/**
 * ウェイストーンにヴァールオーブを 1 個打つ (E-18j、仮 = CoE だけ)。打った後はコラプト。
 *   no_change = 変わらない / tier_change = 段を半々で ±1 (段 1 の下・段 16 の上は変わらない) にして MOD を全部消し、同じ数を付け直す /
 *   replace_suffixes = 接尾を全部消し、消した数を接頭に付ける (接頭は枠を超えてよい) / add_up_to_8 = 接頭 4・接尾 4 まで 0〜4 本足す。
 * 手順の再生では hint.outcome で結果を決められる (古代のインフューザーと同じ)
 */
export function applyWaystoneVaal(data: PatchData, item: StageItem, rng: () => number, outcome?: string): StageApply {
  if (!isWaystone(item)) return skip(item, tr("このアイテムはまだ使えない (vaal)", "Not supported yet (vaal)"));
  if (item.corrupted) return skip(item, tr("コラプトしたアイテムには使えない", "Can't modify a Corrupted item"));
  const forced = (WAYSTONE_VAAL_OUTCOMES as readonly string[]).includes(outcome ?? "") ? (outcome as WaystoneVaalOutcome) : null;
  const pick = forced ?? WAYSTONE_VAAL_OUTCOMES[Math.floor(rng() * WAYSTONE_VAAL_OUTCOMES.length)]!;
  const corrupt = (it: StageItem): StageItem => ({ ...it, corrupted: true });
  switch (pick) {
    case "no_change":
      return done(corrupt(item), [], [], tr("ヴァール: 変化なし", "Vaal: no change"));
    case "tier_change": {
      const up = rng() < 0.5;
      const tier = waystoneTierOf(item) ?? 1;
      const base = waystoneBaseOfTier(tier + (up ? 1 : -1)) ?? item.base;
      const cls = itemBaseFor(data, base) ?? item.cls;
      const removed = allMods(item);
      let cur: StageItem = { ...item, base, baseJa: htcBaseInfo()[base]?.ja ?? jaTypeName(base), cls, prefixes: [], suffixes: [] };
      const added: StageMod[] = [];
      for (let i = 0; i < removed.length; i++) {
        const r = addOne(data, cur, 0, rng);
        if (!r) break;
        cur = r.item;
        added.push(r.mod);
      }
      return done(corrupt(cur), added, removed, tr(`ヴァール: 段 ${tier} → ${waystoneTierOf(cur) ?? tier}`, `Vaal: Tier ${tier} → ${waystoneTierOf(cur) ?? tier}`));
    }
    case "replace_suffixes": {
      const removed = [...item.suffixes];
      let cur: StageItem = { ...item, suffixes: [] };
      const lim = { prefix: item.prefixes.length + removed.length, suffix: 0 };
      const added: StageMod[] = [];
      for (let i = 0; i < removed.length; i++) {
        const r = addOver(data, cur, ["prefix"], lim, rng);
        if (!r) break;
        cur = r.item;
        added.push(r.mod);
      }
      return done(corrupt(cur), added, removed, tr("ヴァール: 接尾を接頭に置き換えた", "Vaal: replaced suffixes with prefixes"));
    }
    case "add_up_to_8": {
      const want = Math.floor(rng() * (WAYSTONE_VAAL_ADD_MAX + 1));
      const lim = { prefix: WAYSTONE_VAAL_SIDE_MAX, suffix: WAYSTONE_VAAL_SIDE_MAX };
      const n = Math.min(want, 2 * WAYSTONE_VAAL_SIDE_MAX - allMods(item).length);
      let cur = item;
      const added: StageMod[] = [];
      for (let i = 0; i < n; i++) {
        const r = addOver(data, cur, SIDES, lim, rng);
        if (!r) break;
        cur = r.item;
        added.push(r.mod);
      }
      return done(corrupt(cur), added, [], tr(`ヴァール: MOD を ${added.length} 本足した`, `Vaal: added ${added.length} mod${added.length === 1 ? "" : "s"}`));
    }
  }
}
