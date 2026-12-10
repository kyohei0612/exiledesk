/**
 * tier-rank.ts — 段の数え方の換算 (2026-10-22 シミュの自前の式を入口へ、sim-own-logic.md の B1)。
 * 段の番号 (tierIndex、0 = 一番下) と段の名前の T (T1 = 一番上 = tiers.length − tierIndex、stage-core の makeStageMod と同じ) を行き来する。
 * エッセンスの MOD の段の名前は、ふつうの MOD の段に合わせてある (apply-essence の normalTierOf) ので、T で比べると別の modId どうしでも揃う
 */
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import type { StageMod } from "./types";
import { tr } from "../../i18n/lang";
import { CRAFTED_SOURCES } from "../../vendor/poe2htc/engine/pool";

/** クラフト MOD (エッセンス・完全エッセンス・合金) で付く MOD の出どころか (E-20a。判定はここ 1 か所で、計算機の CRAFTED_SOURCES と同じ集まり。11-07 jin-base) */
export const isCraftedSource = (s: unknown): boolean => CRAFTED_SOURCES.has(s as never);

/** 段の名前の T (T1 = 一番上) → 段の番号。MOD が無ければ 1 段として数える (シミュの ixOf と同じ) */
export const tierIndexOf = (data: PatchData, modId: string, rank: number): number => (data.mods.get(modId)?.tiers.length ?? 1) - rank;
/** 段の番号 → 段の名前の T。MOD が無ければ 0 */
export const tierRankOf = (data: PatchData, modId: string, index: number): number => (data.mods.get(modId)?.tiers.length ?? index) - index;
/** 付いている MOD の段の名前の T (名前に数字が無ければ 99 = 一番下より下) */
export const tierNoOf = (m: Pick<StageMod, "tierName">): number => Number(/\d+/.exec(m.tierName)?.[0] ?? 99);
/** 異界の置き場を持つ部位 (item.cls・data の部位の束がそのまま入る形) */
export type OtherworldlyCls = { pools: { otherworldly?: { prefixes: readonly string[]; suffixes: readonly string[] } } };
const otherworldlyIds = new WeakMap<object, ReadonlySet<string>>();
/**
 * アイテムレベルを見ない冒涜専用の MOD か (E-11b の例外・E-62・E-63): 出どころ desecrated か、cls を渡せばその部位の異界の置き場 (pools.otherworldly) に在る物。
 * 判定はここ 1 か所 (発現の候補 parts-unrevealed の exclusiveTest・シミュの適正のアイテムレベル minIlvlFor が同じ物を見る。オーナー 12-10「ゲームに合わせてくれ」)
 */
export function isAnyLevelMod(mod: { id: string; source?: string }, cls?: OtherworldlyCls): boolean {
  if (isDesecratedSource(mod.source)) return true;
  const ow = cls?.pools.otherworldly;
  if (!ow) return false;
  let ids = otherworldlyIds.get(ow);
  if (!ids) otherworldlyIds.set(ow, (ids = new Set([...ow.prefixes, ...ow.suffixes])));
  return ids.has(mod.id);
}
/**
 * 狙い (modId と段の T) が全部付く一番低いアイテムレベル = その段の MOD レベルの一番高い物。分かる狙いが無ければ null。
 * エッセンスの MOD は数えない (アイテムレベルの制限は無い、essence-specs の owner。段の T も普通の MOD の段で数えた名前で、エッセンスの 3 段では読めない。10-24 シミュ部長)
 * 冒涜専用 MOD (isAnyLevelMod、cls を渡すと異界の MOD も) も数えない (E-11b の例外、段は全部 65 でもアイテムレベルを見ない。オーナー 12-10「ゲームに合わせてくれ」)。
 * 噛み切られた骨で付けた物はアイテムレベルを見るが、噛み切られた骨はアイテムレベル 64 以下にしか打てず段 65 の冒涜専用 MOD は付かない (E-63) ので、骨の別はここに入れない
 */
export function minIlvlFor(data: PatchData, aims: ReadonlyArray<{ modId: string; tier: number }>, cls?: OtherworldlyCls): number | null {
  const lv = aims.map((a) => {
    const m = data.mods.get(a.modId);
    if (!m || isCraftedSource(m.source) || isAnyLevelMod(m, cls)) return 0;
    return m.tiers[m.tiers.length - a.tier]?.ilvl ?? 0;
  }).filter((x) => x > 0);
  return lv.length ? Math.max(...lv) : null;
}
/** 段の札の文字: T1 はそのまま、ほかは「T2 以上」(atLeast = false で「T2」) */
export const tierRankLabel = (rank: number, atLeast = true): string => (!atLeast || rank === 1 ? `T${rank}` : tr(`T${rank} 以上`, `T${rank}+`));
/**
 * アイテムのカードの段の札 (トレードのサイトと同じ形、2026-10-24 オーナー「一般 MOD の火耐性 T3 とグレーターで付けた時の T3 が分けられたら何でもいい」):
 * エッセンス・完全エッセンス・合金で付いた MOD は "T0"、ほかは段の名前 (tierName) のまま。普通の MOD に合わせた段の名前は m.tierName に残る
 */
export function cardTierName(data: PatchData, m: Pick<StageMod, "modId" | "tierName">): string {
  const src = data.mods.get(m.modId)?.source;
  return isCraftedSource(src) ? "T0" : m.tierName;
}
/**
 * カードの札の種類 (2026-10-24 デザイン部長 4 本目): エッセンス・完全エッセンスで付いた MOD は "essence"、合金で付いた MOD は "alloy"、ほかは null。
 * 判定は cardTierName と同じ source (essence / perfect_essence)。合金は完全エッセンスの MOD のうち、段の名前 (付けるアイテム) が「… Alloy」の物
 */
export function craftedKindOf(data: PatchData, m: Pick<StageMod, "modId">): "essence" | "alloy" | null {
  const mod = data.mods.get(m.modId);
  if (mod?.source === "essence") return "essence";
  if (mod?.source !== "perfect_essence") return null;
  return mod.tiers.some((t) => isAlloyName(String(t.name ?? ""))) ? "alloy" : "essence";
}
/** 合金の名前か (クライアントの名前の終わりが「Alloy」)。MOD の段の名前 (craftedKindOf) と鍵の英名 (essence-specs の isAlloyKey) が同じ物を見る */
export const isAlloyName = (name: string): boolean => /\bAlloy$/.test(name);
/** 冒涜専用の MOD か (出どころ desecrated。骨の発現・冒涜専用の数え・フラクチャーできない、E-41・E-62) */
export const isDesecratedSource = (src: string | undefined | null): boolean => src === "desecrated";
/** 液化した感情 (デリリウム) で付いた MOD か (作った MOD の id がジュエルの Emotion_、E-73) */
export const isEmotionMod = (m: { modId: string; crafted?: boolean }): boolean => !!m.crafted && m.modId.includes("/Emotion_");
