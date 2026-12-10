/**
 * tree-frac-pick.ts — ✦ の印の無い木の乱数のフラクチャーの分け方 (10-27 夜オーナー「フラクチャーの場合、未設定なら外れなんて無いよな」「● MOD 名がフラクチャーの場合って記載しないとな」、スイッチ fracPick)。
 * ほかの手と同じく「狙う MOD」の ☑ と狙い無しを選べる:
 *   - 狙い無し (既定): 固定されうる完成の狙いは 1 つずつ「〇〇がフラクチャーされた場合」の当たりの箱
 *   - ☑ あり: ☑ の MOD が固定された = 当たりの箱
 *   外れ MOD が固定された結果は箱を作らず費用で数える (S-41b・sim-rules-hand H3、オーナー 12-03 決 hand SG-01。前は「外れ MOD がフラクチャーされた場合」の箱を側ごとに作った)。
 *   狙いの MOD が品に 1 つも無い時は置かせずポップ (H4、fracNoAim)。junkKeyOf (外れの枝の鍵) は回す時の分け・保存の古い木の外れの箱の見本の引き当てに残す
 */
import { tr } from "../../../i18n/lang";
import { aimHits, unfracturable, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { aimTargetOf } from "./tree-ele-any";
import { aimHeldOn } from "./tree-aim";
import { effectOf } from "./tree-hands";
import { stepOutcomes } from "../sim-engine";
import { fractureMarks, type Aim, type Hand, type TreeDoc } from "./tree-model";

/** 印の無い木の、狙い無しの乱数のフラクチャー (カードの行ごとに箱を分ける手) */
export const fracFree = (doc: TreeDoc, h: Pick<Hand, "currency" | "free"> | null | undefined): boolean => !!h && effectOf(h.currency) === "fracture" && !!h.free && !fractureMarks(doc).length;
/** 打った前後で新しく ✦ になった MOD (無ければ null) */
export function newlyFractured(before: StageItem, after: StageItem): StageMod | null {
  const had = new Set([...before.prefixes, ...before.suffixes].filter((m) => m.fractured).map((m) => m.modId));
  return [...after.prefixes, ...after.suffixes].find((m) => m.fractured && !had.has(m.modId)) ?? null;
}
/** 固定されうる MOD (✦ と、エンジンの unfracturable = 未発現・冒涜で付いた物は固定されない) */
const fixable = (data: PatchData, it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes].filter((m) => !m.fractured && !unfracturable(data, it, m));
/**
 * 外れ MOD の枝の鍵 = 側 (S-41。外れは種類を見ない = S-60、10-30 オーナー「プレ１とプレ２はどういつのハズレとして扱うから枝が減る」、スイッチ fracSide)。
 * 鍵の形は前と同じ `prefix|normal` (保存の札が合うように)。閉じている間は側と種類 (普通 / エッセンスのクラフト MOD) で分ける
 */
export const junkKeyOf = (_data: PatchData, m: StageMod): string => `${m.side}|normal`;
/** 固定された MOD が当たる枝の札 (無ければ外れ MOD の枝) */
export function fracFreeHit(data: PatchData, m: StageMod | null, own: readonly Aim[]): Aim | null {
  if (!m) return null;
  return own.find((a) => aimHits(m, aimTargetOf(data, a), { data, sameText: true })) ?? null;
}

/** フラクチャーで固定できる MOD の数 (エンジンの stepOutcomes の行き先の数。2 つ以上なら外れうる) */
export const fractureChoices = (data: PatchData, item: StageItem): number => (stepOutcomes(data, item, "fracture") ?? []).filter((o) => !o.void).length;
/**
 * 狙い無しの枝: 見本のどれかで固定されうる完成の狙い (完成形の段、完成形の設定の順)。外れ MOD の枝は作らない (H3)。
 * 固定されうる完成の狙いが 1 つも無い品は 0 個 = 置かせず、手の窓でポップを出す (H4、オーナー 12-03 夕。前は外れ MOD の側の枝を描いた)
 */
export function fracFreeOuts(data: PatchData, doc: TreeDoc, items: readonly StageItem[]): Aim[] {
  const goals = doc.memoAims ?? [];
  return goals.filter((a) => items.some((it) => aimHeldOn(data, { ...it, prefixes: fixable(data, it).filter((m) => m.side === "prefix"), suffixes: fixable(data, it).filter((m) => m.side === "suffix") }, a, { sameText: true }))).map((a) => ({ modId: a.modId, tier: a.tier }));
}
/**
 * 狙い無しの乱数のフラクチャーで、打てる (MOD が 4 つ以上・固定されうる MOD がある = エンジンの stepOutcomes) のに狙いの MOD が品に 1 つも無い (全部外れ) か (H4)。
 * only = 起こりうる結果の一覧 (possibleOutsOf)。true なら置かずにポップ (fracNoAimText)
 */
export const fracNoAim = (data: PatchData, doc: TreeDoc, item: StageItem | null | undefined, h: Hand | null | undefined, only: readonly unknown[] | null | undefined): boolean =>
  !!item && fracFree(doc, h) && !only?.length && (stepOutcomes(data, item, h!.currency) ?? []).some((o) => !o.void);
/** H4 のポップの字 */
export const fracNoAimText = (): string => tr("狙いの MOD が無いため、ツリーを組み直してください", "No target mod to fracture. Rebuild the tree.");

