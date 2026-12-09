/**
 * sim-odds.ts — ③ の式 (keep-compare・sim-greater・self-craft-dist・use-sim-calc) が使う 1 手の確率を、エンジンの入口から取る (2026-10-20 手 4)。
 * 前は式の中で modTierWeight・CURRENCY_FLOOR・ルーンの置き場を自分で組み、フラクチャーは「3 つに 1 つ」の定数だった。
 * ここは「どの状態のアイテムに何を打つか」を作るだけで、付く確率・側の割合・フラクチャーの当たりは入口 (addOddsBySpec・hitShare・addHitOdds・fractureHit) の物。
 * 式の組み方 (マジックのループ・× 本数) はそれぞれのファイルに残す
 */
import { addHitOdds, addOddsBySpec, fractureHit, hitShare, sideOfMod, useReason, type OddsTarget, type PatchData, type StageItem, type StageMod, type StageSide } from "../craft-stage/engine";
import { runeEnForId } from "./pattern";
import { patch100On } from "../craft-stage/patch100";

/** 狙いのルーン (ルーンの MOD を狙う時) を差した、MOD の無いアイテム。アイテムレベルは ③ の入力の物 */
export function blankWith(data: PatchData, item: StageItem, itemLevel: number, rarity: StageItem["rarity"], targets: readonly OddsTarget[]): StageItem {
  const have = new Set((item.augments ?? []).map((a) => a.en));
  const runes = [...new Set(targets.map((t) => data.mods.get(t.modId)?.rune).filter((r): r is string => !!r))]
    .map((id) => runeEnForId(id)).filter((en): en is string => !!en && !have.has(en))
    .map((en) => ({ key: `rune:${en}`, en, ja: "", cat: "", textJa: "", textEn: "", stats: [] }));
  return { ...item, itemLevel, rarity, prefixes: [], suffixes: [], corrupted: false, augments: [...(item.augments ?? []), ...runes] };
}

/**
 * MOD の無いマジック (blank) に増強 (key) を 1 回打った時の候補から、側ごとの当たりの割合と、付く側の割合 (両側が空の時)。
 * hit(side, targets) = その側に付いた時に狙いのどれかが当たる割合 (その側の候補の重みの中で)
 */
export function magicAugOdds(data: PatchData, blank: StageItem, key: string): { hit: (side: StageSide, targets: readonly OddsTarget[]) => number; share: Record<StageSide, number> } {
  const cands = addOddsBySpec(data, blank, key, [])?.cands ?? [];
  const sum = (s: StageSide): number => cands.filter((c) => c.side === s).reduce((a, c) => a + c.w, 0);
  const pre = sum("prefix"), suf = sum("suffix");
  return {
    hit: (side, targets) => hitShare(cands.filter((c) => c.side === side), targets),
    share: pre + suf > 0 ? { prefix: pre / (pre + suf), suffix: suf / (pre + suf) } : { prefix: 0.5, suffix: 0.5 },
  };
}

/** 確率を数えるための MOD (modId と段だけ本物。値・文は見ない) */
function modFor(data: PatchData, modId: string, tierIndex: number, extra: Partial<StageMod> = {}): StageMod {
  const m = data.mods.get(modId);
  return { modId, family: m?.family ?? modId, side: sideOfMod(data, modId), tierIndex, tierName: "", affix: "", modLevel: 0, values: [], ranges: [], textJa: "", textEn: "", ...extra };
}

/**
 * 固定した MOD (fixed) + 外れ 1 つのレアにカオス (key) を 1 回打った時、付く物が狙いのどれかに当たる割合
 * (外れが消えて、固定した MOD の系統を除いた両側の候補から 1 つ)
 */
export function chaosAfterFix(data: PatchData, blank: StageItem, key: string, fixed: OddsTarget, targets: readonly OddsTarget[]): number {
  const fx = modFor(data, fixed.modId, fixed.minTierIndex, { fractured: true });
  const otherSide: StageSide = fx.side === "prefix" ? "suffix" : "prefix";
  const junk: StageMod = { ...modFor(data, "(外れ)", 0), side: otherSide, family: "(外れ)" };
  const item: StageItem = { ...blank, rarity: "rare", prefixes: [fx, junk].filter((m) => m.side === "prefix"), suffixes: [fx, junk].filter((m) => m.side === "suffix") };
  return addHitOdds(data, item, key, [], targets)?.p ?? 0;
}

/**
 * フラクチャーの道の品 (狙い + ほかの MOD + 骨の壁 / 壁無し) と、そこでの当たり。打てるか・固定されうる MOD の数はエンジン 1 か所
 * (useReason の E-40・E-42 の数え、fractureHit の pool = fractureCandidates) だけで決め、ここでは数えない (オーナー 12-09「フラクチャーが出来るMOD4種って条件で作成すると管理楽かな」)。
 * 道は「ほか」を 1 つずつ足し、エンジンが打てると言った一番少ない品。壁 (未発現の冒涜 1 つ) は、壁を置くと本物の MOD が少なくて済む時だけ置く
 * (今の決まり = 冒涜も 4 つに数える: 3 MOD + 壁。1.0 = patch100a: 冒涜は数えないので壁は役に立たず本物 4 つ、4 つ目は高貴。hand H10a・H10b)
 */
const PATH_CAP = 6; // ほかの MOD を足す見張り (枠の上限。打てない部位でここまで来たら最後の形のまま)
function fracPath(data: PatchData, blank: StageItem, t: OddsTarget, wall: boolean): { item: StageItem; others: number } {
  const hit = modFor(data, t.modId, t.minTierIndex);
  const wallMod: StageMod = { ...modFor(data, "(壁)", 0), family: "(壁)", side: hit.side === "prefix" ? "suffix" : "prefix", desecrated: true, unrevealed: { floor: 0, altered: false, faction: null } };
  let item = blank, others = 0;
  for (; others <= PATH_CAP; others++) {
    const filler = Array.from({ length: others }, (_, i) => ({ ...modFor(data, `(ほか ${i + 1})`, 0), family: `(ほか ${i + 1})`, side: (i % 2 ? hit.side : hit.side === "prefix" ? "suffix" : "prefix") as StageSide }));
    const all = wall ? [hit, ...filler, wallMod] : [hit, ...filler];
    item = { ...blank, rarity: "rare", prefixes: all.filter((m) => m.side === "prefix"), suffixes: all.filter((m) => m.side === "suffix") };
    if (!useReason(data, item, "fracture")) break;
  }
  return { item, others };
}
/** 壁 (骨で付ける冒涜 1 つ) を置く道か: 置くと本物のほかの MOD が少なくて済む時だけ (エンジンの数えで決まる。1.0 は置かない = hand H10b) */
export function fractureWallFor(data: PatchData, blank: StageItem, t: OddsTarget): boolean {
  return fracPath(data, blank, t, true).others < fracPath(data, blank, t, false).others;
}
/** 道の品の固定されうる MOD の数 (エンジンの fractureHit の pool)。4 MOD を買う道の × n・確定フラクチャーの札の n (今は 3、1.0 は 4) */
export function fracturePathPool(data: PatchData, blank: StageItem, t: OddsTarget): number {
  return fractureHit(data, fracPath(data, blank, t, fractureWallFor(data, blank, t)).item, []).pool;
}
/** 今の決まり (スイッチ patch100a が閉じている間) の確定フラクチャーの倍: 品によらず 3 (hand H7・E-104 の今の行) */
const LEGACY_POOL = 3;
/**
 * フラクチャーを打つ品での確定フラクチャーの倍 (当たり 1/n・費用 × n)。1.0 (patch100a) はその品で固定されうる MOD の数 = エンジンの fractureHit の pool
 * (冒涜・未発現・固定済みは入らない。4 つなら × 4、5 つなら × 5)。閉じている間は今のまま 3 (hand H10a)
 */
export const fracturePoolOf = (data: PatchData, item: StageItem): number => (patch100On() ? fractureHit(data, item, []).pool : LEGACY_POOL);
/** 品の無い所 (始め方の窓の札) の倍: 閉じている間は 3、1.0 は品ごと (null = 「×n」と書く) */
export const fracturePoolText = (): number | null => (patch100On() ? null : LEGACY_POOL);
/** 道の品 (fracPath) にフラクチャーを 1 回打った時、狙いのどれかが固定される割合 */
export function fractureOdds(data: PatchData, blank: StageItem, targets: readonly OddsTarget[]): number {
  const t = targets[0];
  if (!t) return 0;
  return fractureHit(data, fracPath(data, blank, t, fractureWallFor(data, blank, t)).item, targets).p;
}
