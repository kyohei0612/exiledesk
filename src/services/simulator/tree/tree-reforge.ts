/**
 * tree-reforge.ts — 城塞の素材のリフォージの手 (hand I1〜I7、オーナー 12-17) の木の側の決め 1 か所。
 * 打てるか・付く MOD・割合はエンジン (applyCurrency の素材 + reforge、行き先はジン部長の markReforgeOutcomes、hand I0)。ここは
 * ① リフォージ先の持ち方 (外れは側ごと、ネームドは MOD = hand I3) と品の MOD への当て方、② フォージマークの狙いの候補 (hand I5)、
 * ③ 結果の分け (当たりの組 / 外れの数、hand I6)、④ 外れの箱の自動の失敗 (辞書の「自動の失敗」) だけ
 */
import { allMods, modIdSet, mulberry32, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { markRow, markTargets } from "../../craft-stage/apply-mark";
import { markReforgeOutcomes } from "../sim-engine";
import { heldOn, junkOf } from "./tree-aim";
import { missAims } from "./tree-miss";
import { isFortressHand, isUpgradeHand, mixKeysOf, splitMark } from "./tree-hands";
import { bothKeyOf, type Aim, type OutKind, type TreeDoc } from "./tree-model";
import { applyReforgeHand, reforgeOutcomesOf } from "./tree-hand-core";

/** 血の小瓶のリフォージの手がある木 (run D16c: 割合・費用の説明に「ブラッド MOD の重みは仮」を 1 行) */
export const hasBloodHand = (d: TreeDoc): boolean => Object.values(d.boxes).some((b) => !!b.hand && [b.hand.currency, ...mixKeysOf(b.hand)].some((k) => markRow(k)?.mark === "bloodmark"));
/** フォージマーク・血の小瓶 (付いた MOD で当たり / 外れに分かれるリフォージの手、hand I5・I6)。アップグレードは打った後 1 つ (hand I4) */
// 手の札ごとに覚える (結果 1 つごとに呼ばれ、素材の表を毎回引いていた。要望 538c296b 12-18 の固まり)
const FORGE_MEMO = new Map<string, boolean>();
export const isForgeHand = (key: string | null | undefined): boolean => {
  if (!key) return false;
  let v = FORGE_MEMO.get(key);
  if (v === undefined) FORGE_MEMO.set(key, (v = isFortressHand(key) && !isUpgradeHand(key)));
  return v;
};
/** 外れ MOD のリフォージ先の印 (側ごと、hand I3) */
const JUNK = "junk:";
/** 外れの箱の鍵 `rf:<外れの数>` (hand I6: 外れの数ごと、どの狙いが当たったかでは分けない) */
const MISS = "rf:";
/** 鍵の外れの数 (リフォージの外れの箱でなければ 0) */
export const reforgeMissOf = (k: string | undefined): number => Number(k?.split(";").find((p) => p.startsWith(MISS))?.slice(MISS.length) ?? 0) || 0;

const sameText = { sameText: true } as const;
/** 品の外れ MOD (aims = 木の狙い全部。途中のエッセンスなどネームドは外れでない) */
const junkSet = (data: PatchData, aims: readonly Aim[], item: StageItem): Set<StageMod> => { const j = junkOf(item, missAims(data, aims)); return new Set([...j.prefix, ...j.suffix]); };

/** 品の MOD m のリフォージ先の印: 外れなら側 (`junk:prefix`)、ネームドなら MOD の id (hand I3) */
export function reforgeMarkOf(data: PatchData, aims: readonly Aim[], item: StageItem, m: StageMod): string {
  return junkSet(data, aims, item).has(m) ? `${JUNK}${m.side}` : m.modId;
}
/** 品の MOD の id の並び (手の窓で ☑ した行) → 手のリフォージ先。byOf = 行の素材が手の素材と違う時のその素材 (混ぜた手、スイッチ fortressMix) */
export function reforgeMarksOf(data: PatchData, aims: readonly Aim[], item: StageItem, rowIds: readonly string[], byOf: (id: string) => string | null = () => null): string[] {
  const on = modIdSet(rowIds);
  return allMods(item).filter((m) => on.holds(m.modId)).map((m) => { const k = reforgeMarkOf(data, aims, item, m), by = byOf(m.modId); return by ? `${k}@${by}` : k; });
}
/**
 * 手のリフォージ先 → この品で印を付ける MOD の id (エンジンの hint.remove に渡す)。外れはその側の外れ MOD の並びの先頭から、ネームドは品の同じ MOD。
 * 当てられない物があれば null (その人は打てない = 止まり、hand I3)
 */
export function reforgeTargets(data: PatchData, aims: readonly Aim[], item: StageItem, marks: readonly string[]): string[] | null {
  const junk = junkSet(data, aims, item), used = new Set<StageMod>(), out: string[] = [];
  for (const mk of marks) {
    const [k, by] = splitMark(mk), side = k.startsWith(JUNK) ? k.slice(JUNK.length) : null, id = modIdSet([k]);
    const m = allMods(item).find((x) => !used.has(x) && !x.fractured && (side ? junk.has(x) && x.side === side : id.holds(x.modId)));
    if (!m) return null;
    used.add(m); out.push(by ? `${m.modId}@${by}` : m.modId); // 混ぜた手の素材は後ろにそのまま (tree-hand-core の applyReforgeHand が読む)
  }
  return out;
}
/** 回す・見本の手に渡すリフォージ先 (当てられなければ空 = エンジンが「印を付ける MOD を選ぶ」で断る) */
export const reforgeSpecOf = (data: PatchData, aims: readonly Aim[], item: StageItem, marks: readonly string[] | undefined): string[] | undefined => (marks ? (reforgeTargets(data, aims, item, marks) ?? []) : undefined);

/** 手の窓の ☑ を出す行 (hand I2: エンジンの markTargets のうち完成形の狙いに当たらない MOD。I2b: アップグレードは完成形の狙いだけ) */
export function reforgeRows(data: PatchData, goals: readonly Aim[], item: StageItem, key: string): StageMod[] {
  const miss = junkSet(data, goals, item);
  return markTargets(item, key).filter((m) => (isUpgradeHand(key) ? !miss.has(m) : miss.has(m)));
}
/** フォージマーク・血の小瓶で付きうる完成形の狙い (hand I5。リフォージ先 1 つずつのエンジンの行き先で付く物)。mix = 混ぜた手のほかの素材 (fortressMix、乱数の素材だけ足す) */
export function reforgeAims(data: PatchData, goals: readonly Aim[], item: StageItem, key: string, mix: readonly string[] = []): Aim[] {
  const added = [key, ...mix.filter((k) => k !== key && isForgeHand(k))].flatMap((key) => reforgeRows(data, goals, item, key).flatMap((m) => { const r = markReforgeOutcomes(data, item, key, [m.modId]); return Array.isArray(r) ? r.filter((o) => !o.void).flatMap((o) => o.added) : []; }));
  return goals.filter((a) => !a.fractured && added.some((m) => heldOn(data, [m], a, sameText)));
}

/** この手で新しく固定になった MOD (リフォージで付いた物) */
const WAS_FIXED = new WeakMap<StageItem, Set<StageMod>>(); // 打つ前の品の固定 (同じ品の組を何百と分けるので品ごとに 1 回、要望 538c296b 12-18)
const fixedNow = (before: StageItem, after: StageItem): StageMod[] => { let was = WAS_FIXED.get(before); if (!was) WAS_FIXED.set(before, (was = new Set(allMods(before).filter((m) => m.fractured)))); return allMods(after).filter((m) => m.fractured && !was.has(m) && !!m.mark); }; // 固定のある品には打てない (hand I0) ので、打った後の固定は全部この手の物。印の種類 (mark) の無い固定 = 混ぜた手のアップグレードで上げた狙い (確定、I4) は数えない
/**
 * 1 人の結果の分け (hand I6): 付いた MOD が全部 ☑ の狙い = 当たり (2 つ以上なら組の鍵 a:、hand C8 の形)。1 つでも外れ (☑ に無い完成形の狙いも) = 外れの数の鍵 rf:<n>
 */
export function reforgeOutcome(data: PatchData, own: readonly Aim[], before: StageItem, after: StageItem): { out: OutKind; hits: Aim[]; junkKey?: string } {
  const got = fixedNow(before, after);
  if (!got.length) return { out: "junk", hits: [], junkKey: `${MISS}0` };
  const hits = got.map((m) => own.find((a) => heldOn(data, [m], a, sameText)));
  const miss = hits.filter((a) => !a).length;
  if (miss) return { out: "junk", hits: [], junkKey: `${MISS}${miss}` };
  const hs = hits as Aim[], both = bothKeyOf(hs);
  return { out: "hit", hits: hs, ...(both ? { junkKey: both } : {}) };
}
/** 数え上げが多すぎる時 (リフォージ先 3 つ以上) に打って集める回数 */
const DRAWS = 400;
/** 手を置く時の結果の箱 (見本ごとにエンジンの行き先をたどって分ける、hand I6・I7)。打てる見本が無ければ null */
export function reforgeOuts(data: PatchData, aims: readonly Aim[], items: readonly StageItem[], key: string, marks: readonly string[], own: readonly Aim[]): Array<{ out: OutKind; aim: Aim | null; junkKey?: string }> | null {
  const found = new Map<string, { out: OutKind; aim: Aim | null; junkKey?: string }>(), pairs: Array<[StageItem, StageItem]> = [];
  for (const it of items) {
    const ts = reforgeTargets(data, aims, it, marks);
    if (!ts?.length) continue;
    const r = reforgeOutcomesOf(data, it, key, ts);
    const afters = r === "tooMany" ? Array.from({ length: DRAWS }, (_, i) => applyReforgeHand(data, it, key, mulberry32(i + 1), ts)).filter((x) => x.applied).map((x) => x.item) : (r ?? []).filter((o) => !o.void).map((o) => o.item);
    for (const a of afters) pairs.push([it, a]);
  }
  // (hand I6) 回す・見本の分け (tree-outcome の ownOf) は当たりの箱の札だけを ☑ と数える。当たりの箱にならない ☑ の狙い (付いても外れと一緒にしか付かない) は外れに数え直す
  // (前は手を置く時だけ ☑ を当たりに数え、「外れ 1 個」の箱に誰も着かず見本がリフォージ前の品のままだった、12-18)
  // 組ごとの分けは 1 回だけ (前は ☑ の狙いの数だけ組を全部分け直していた。置いた瞬間の固まり、要望 538c296b 12-18)
  const hitSet = new Set<Aim>(), first = pairs.map(([it, x]) => reforgeOutcome(data, own, it, x));
  for (const oc of first) if (oc.out === "hit") for (const a of oc.hits) hitSet.add(a);
  const hitAims = own.filter((a) => hitSet.has(a)), same = hitAims.length === own.length; // ☑ が全部当たりになる = 分け直しても同じ
  for (const [i, [it, a]] of pairs.entries()) {
    const oc = same ? first[i]! : reforgeOutcome(data, hitAims, it, a), e = { out: oc.out, aim: oc.hits[0] ?? null, ...(oc.junkKey ? { junkKey: oc.junkKey } : {}) };
    found.set(`${e.out}:${e.aim?.modId ?? ""}:${e.junkKey ?? ""}`, e);
  }
  return found.size ? [...found.values()].sort((x, y) => (x.out === y.out ? (x.junkKey ?? "").localeCompare(y.junkKey ?? "") : x.out === "hit" ? -1 : 1)) : null;
}
/** 外れの箱の自動の失敗 (hand I6、辞書の「自動の失敗」): リフォージの手の外れの箱で、手・戻り・印が無く人が外していない物に失敗の印。変えたら true */
export function autoFailReforge(d: TreeDoc): boolean {
  let n = 0;
  for (const b of Object.values(d.boxes)) {
    const p = b.parent ? d.boxes[b.parent] : null;
    if (b.out !== "junk" || !reforgeMissOf(b.junkKey) || !p?.hand || !isForgeHand(p.hand.currency) || b.hand || b.back || b.split || b.done || b.noAutoDone) continue;
    b.done = "fail"; b.autoDone = true; n++;
  }
  return n > 0;
}
/** 木を持つ入口 (回す tree-run・見本の枝 tree-frame) で、手のリフォージ先をこの品の MOD の id に直した手 (aims = 木の狙い全部、hand I3) */
export const reforgeHandOn = <H extends { marks?: string[] }>(aims: readonly Aim[], data: PatchData, item: StageItem, h: H): H => (h.marks ? { ...h, marks: reforgeTargets(data, aims, item, h.marks) ?? [] } : h);
