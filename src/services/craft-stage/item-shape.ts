/**
 * item-shape.ts — 打たずに品の形を作る小さな口 (12-11 シミュ sim-sure-gone の頼み、完成形の品を組む・見せる所の自前を減らす)。
 * 打つ処理 (apply-*) ではないので決まりの検査はしない。画面が前に自前で書いていた式と同じ答え
 */
import type { StageItem, StageMod } from "./types";

/** MOD に立てる印 */
export type ModMark = { fractured?: true; desecrated?: true };
/** modId で当たりを見る物 (modIdSet の答え、または関数) */
type Holds = { holds(modId: string): boolean } | ((modId: string) => boolean);
const holdsOf = (h: Holds): ((modId: string) => boolean) => (typeof h === "function" ? h : (id) => h.holds(id));

/** MOD の並びのうち当たる modId の物に印を立てる (並びはそのまま、当たらない物は同じ物を返す) */
export function markModsIn<T extends { modId: string }>(ms: readonly T[], ids: Holds, mark: ModMark): T[] {
  const hit = holdsOf(ids);
  return ms.map((m) => (hit(m.modId) ? { ...m, ...mark } : m));
}
/** 品の両側の MOD のうち当たる modId の物に印を立てる */
export const markMods = (item: StageItem, ids: Holds, mark: ModMark): StageItem =>
  ({ ...item, prefixes: markModsIn(item.prefixes, ids, mark), suffixes: markModsIn(item.suffixes, ids, mark) });

/** 品の両側の MOD を 1 つずつ置き換える (側と並びはそのまま) */
export const mapMods = (item: StageItem, f: (m: StageMod) => StageMod): StageItem =>
  ({ ...item, prefixes: item.prefixes.map(f), suffixes: item.suffixes.map(f) });

/** 品の MOD のうち keep が真の物だけ残す (側と並びはそのまま) */
export const withoutMods = (item: StageItem, keep: (m: StageMod) => boolean): StageItem =>
  ({ ...item, prefixes: item.prefixes.filter(keep), suffixes: item.suffixes.filter(keep) });

/** MOD を側 (m.side) ごとに後ろへ足す */
export const withModsAdded = (item: StageItem, ms: readonly StageMod[]): StageItem =>
  ({ ...item, prefixes: [...item.prefixes, ...ms.filter((m) => m.side === "prefix")], suffixes: [...item.suffixes, ...ms.filter((m) => m.side === "suffix")] });

/** 品の MOD を並べ直す (両側をまとめた並びから側ごとに分ける) */
export const withModList = (item: StageItem, ms: readonly StageMod[]): StageItem =>
  ({ ...item, prefixes: ms.filter((m) => m.side === "prefix"), suffixes: ms.filter((m) => m.side === "suffix") });

/** ソケットの数を n に */
export const withSockets = (item: StageItem, n: number): StageItem => ({ ...item, sockets: n });

/** 品質を q に (tag を渡した時だけ品質の種類も替える) */
export const withQuality = (item: StageItem, q: number, tag?: string | null): StageItem =>
  ({ ...item, quality: q, ...(tag ? { qualityTag: tag } : {}) });
