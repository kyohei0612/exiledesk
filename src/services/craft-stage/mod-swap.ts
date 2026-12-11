/**
 * mod-swap.ts — 2 つの品の MOD の入れ替わりを読み、元へ戻す口 (E-113、2026-12-04 シミュ部長の頼み = 木の削減の箱の見本の戻し box G20)。
 * 同じ MOD = 側・modId・段 (tierIndex) が同じ。値・フラクチャーの印は比べない。
 * 組の作り方: 同じ側・同じ MOD の段の差し替えを先に、残りは同じ側の並び順で組む (1 つの MOD は 1 つの組にだけ入る)。
 */
import type { StageItem, StageMod } from "./types";

/** after で入った MOD (to) と、それに替わって消えた before の MOD (from) の組 */
/** 同じ MOD の id か (今は同じ文字。1.0 で id の付け替え・別名が出たらここと modIdSet だけ直す。系統違いの段まで同じと見るのは sameAimTarget) */
export const sameModId = (a: string, b: string): boolean => a === b;
/** modId の組 (sameModId と同じ見方の .has。たくさん回す所向けに Set で引く) */
export function modIdSet(ids: Iterable<string>): { holds(modId: string): boolean; ids(): string[] } {
  const s = new Set(ids);
  return { holds: (modId) => s.has(modId), ids: () => [...s] };
}
/** of の MOD のうち、from に同じ modId (sameModId。段・側・値・印は見ない、未発現どうしも同じ) が無い物 (並びは of のまま) */
export function modsMissing(of: readonly StageMod[], from: readonly StageMod[]): StageMod[] {
  const have = modIdSet(from.map((m) => m.modId));
  return of.filter((m) => !have.holds(m.modId));
}
export type ModSwap = { to: StageMod; from: StageMod };

/** 同じ MOD か (側・modId・段が同じ。値は比べない) */
export function sameStageMod(a: StageMod, b: StageMod): boolean {
  return a.side === b.side && a.modId === b.modId && a.tierIndex === b.tierIndex;
}

const modsOf = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes];

/**
 * before → after で入れ替わった MOD を読む。
 * added = after にあって before に無い MOD (組にならなかった物も入る)、removed = before にあって after に無い MOD、
 * swaps = added と removed の組 (同じ側・同じ modId を先に、残りは同じ側の並び順)。
 */
export function modSwapsOf(before: StageItem, after: StageItem): { added: StageMod[]; removed: StageMod[]; swaps: ModSwap[] } {
  const b = modsOf(before), a = modsOf(after);
  const added = a.filter((x) => !b.some((y) => sameStageMod(x, y)));
  const removed = b.filter((y) => !a.some((x) => sameStageMod(x, y)));
  const swaps: ModSwap[] = [], left = [...removed];
  for (const x of added) {
    const i = left.findIndex((y) => y.side === x.side && y.modId === x.modId);
    if (i >= 0) swaps.push({ to: x, from: left.splice(i, 1)[0]! });
  }
  for (const x of added) {
    if (swaps.some((q) => q.to === x)) continue;
    const i = left.findIndex((y) => y.side === x.side);
    if (i >= 0) swaps.push({ to: x, from: left.splice(i, 1)[0]! });
  }
  return { added, removed, swaps };
}

/**
 * item の中の swaps の to と同じ MOD を from へ戻した品を返す (並びの位置はそのまま、フラクチャーの印は item の MOD の物を残す)。
 * 戻す先の from と同じ MOD が item のほかの所にもう有る時は戻さない (同じ MOD が 2 つにならないように)。戻す物が無ければ item をそのまま返す。
 */
export function undoModSwaps(item: StageItem, swaps: readonly ModSwap[]): StageItem {
  if (!swaps.length) return item;
  const all = modsOf(item);
  const back = (x: StageMod): StageMod => {
    const q = swaps.find((y) => sameStageMod(y.to, x));
    return q && !all.some((z) => z !== x && sameStageMod(z, q.from)) ? { ...q.from, fractured: x.fractured } : x;
  };
  return { ...item, prefixes: item.prefixes.map(back), suffixes: item.suffixes.map(back) };
}
