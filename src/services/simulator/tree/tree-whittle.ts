/**
 * tree-whittle.ts — 削減のお告げを含む手の枝を外れ MOD の MOD レベルで分ける (S-65b)。
 * 見本のアイテムの外れ MOD は 1 つの MOD レベルしか持たないので、そのまま打つと外れの MOD レベルの違いで枝が分かれない (前の作り)。
 * ランダムに付いた外れ MOD を、データ (その部位・アイテムレベル・側で付きうる MOD と重み) の MOD レベルの範囲ごとの代わりに差し替えて打ち直す (①):
 * 範囲 = 消せる欲しい MOD (フラクチャー以外の狙い) の MOD レベルのどれより低い / 同じ / 間 / どれより高い。割合はその範囲の重みの和 ÷ 付きうる外れ全部の重み。
 * 消える的は MOD レベルだけで決まる (エンジンの whittleTargets、✦ 以外は何でも。11-07 オーナー「削減はMODレベルだったらなんでも対象よ」)。
 * 差し替えるのは MOD レベルが乱数の外れ (一般・ルーンの池・狙い無しで発現した冒涜)。エッセンス (段が決まる)・置き石 (選んだ段、スイッチ whittleStone) と未発現 (MOD レベル 1、E-33) は見本のまま (③)。
 * 前は冒涜とルーンの池の外れも差し替えず、見本の 1 つの MOD レベルの枝しか出なかった。一番上で並ぶ物の無い MOD は消えないので、その枝はエンジンの枝に出ない (②)。
 * 結果の箱は、打つ前からあって残った外れの順位 (欲しい MOD に対して) を鍵に持つ (④、TreeBox.junkKey の `w:` の部分、側の鍵 `s:` とは `;` で並べる)。
 * 次の削減は鍵の順位に合う外れを差し替えない (見本の MOD レベルがその順位の代わり)
 */
import { candidates, makeStageMod, OMEN_KEY, omenSideOf, orbFloor, parseKey, planSpec, sideOfMod, whittleLevel, type PatchData, type StageItem, type StageMod, type StageSide } from "../../craft-stage/engine";
import { effectiveCls, without } from "../../craft-stage/stage-core";
import { engineOmens } from "./tree-hands";
import { isMissMod, missAims, modMarkOf, type MissAims } from "./tree-miss";
import type { Aim, TreeDoc } from "./tree-model";
import { markModId, markOf } from "./tree-ele-mark";
import { originOf } from "./tree-rolls";
import { flag, type Flag } from "../../../web/release-flags";
import { stoneAims } from "./tree-veil";

export const WHITTLE = OMEN_KEY.whittling;
/** (S-27e2・S-33、スイッチ revealKeep) 発現させた置き石を名前のある狙いと同じに扱う・削減で消えない狙いを外れ込みの一番低い MOD レベルで見る */
export const revealKeepOn = (): boolean => flag("revealKeep" as Flag);
/** 削減のお告げを含む手か ( が閉じていれば false = 今のまま見本の MOD レベルで決まる) */
export const isWhittleHand = (h: { omens: readonly string[] } | null | undefined): boolean => !!h && engineOmens(h).includes(WHITTLE);
/**
 * (S-65b ⑤、スイッチ whittleGoalJunk) 削減の外れの差し替えで代わりにしない札 = 完成形の狙い (doc.memoAims)。スイッチが閉じていれば undefined (前どおり ☑ の印の札だけで篩う)。
 * 要望 df65be50: 高貴 + 偉大で「冷気が付いた (外れも)」の箱の外れを、まだ付いていない雷耐性 T1 に差し替え、冷気と同じ MOD レベルで「狙いが消えた」の枝が出た
 */
const GOAL_CUT = new WeakMap<object, MissAims>(), STONE_CUT = new WeakMap<object, { of: MissAims; cut: WhittleGoal }>();
/**
 * 削減の篩い。stones = (スイッチ whittleStone、S-65b ③) 木の置き石 (tree-veil の stoneAims = 発現の窓で段を選んで置いた MOD)。置き石は外れとして比べるが、
 * MOD レベルは選んだ段で決まっているので差し替えない (エッセンスと同じ)。前は乱数の外れと同じく別の MOD に差し替え、置き石の消える起こらない枝ができた (フルチェックの候補 H)
 */
export type WhittleGoal = MissAims & { readonly stones?: MissAims };
export function goalCut(data: PatchData, doc: TreeDoc): WhittleGoal | undefined {
  const g = doc.memoAims ?? [];
  let m = GOAL_CUT.get(g);
  if (!m) GOAL_CUT.set(g, (m = missAims(data, g)));
  if (!flag("whittleStone")) return m;
  const st = stoneAims(data, doc);
  if (!st.length) return m;
  const had = STONE_CUT.get(st);
  if (had?.of === m) return had.cut;
  const cut: WhittleGoal = { ...m, stones: missAims(data, st) };
  STONE_CUT.set(st, { of: m, cut });
  return cut;
}
/** 品 it の MOD m が置き石か (WhittleGoal の stones に当たる。無ければ false) */
const isStone = (goal: WhittleGoal | undefined, it: StageItem) => (m: StageMod): boolean => !!goal?.stones && !isMissMod(m, goal.stones, it);
/** お告げで消える側が決まる時のその側 (左側の抹消 = プレフィックス・右側 = サフィックス)。決まらなければ null (エンジンの whittleTargets と同じ見方) */
export const whittleSide = (omens: readonly string[]): StageSide | null => omens.map((o) => omenSideOf(o).remove).find((s): s is StageSide => !!s) ?? null;
/** 削減の手の消える側 (削減でない手・側の決まらない手は null) */
export const handWhittleSide = (h: { omens: readonly string[] } | null | undefined): StageSide | null => (isWhittleHand(h) ? whittleSide(engineOmens(h!)) : null);
/**
 * 削減の比べで使う ☑ の印: 削減の手で残したい MOD を決めていれば (S-27b 11-10、枠に分かれる時の窓)、消える側の印のうち残したい MOD に無い物を外す
 * = ☑ を外した MOD は外れとして比べる (11-10 オーナー「狙いＭＯＤを名前ありＭＯＤなら残しＭＯＤとして選べるようにしてあげたら？」)。決めていない手はそのまま
 */
export function whittleAimed<T extends ReadonlySet<string> | null | undefined>(data: PatchData, doc: TreeDoc, h: { omens: readonly string[]; keep?: readonly Pick<Aim, "modId" | "anyEle" | "eleOne">[] } | null | undefined, aimed: T, item?: StageItem | null): T | Set<string> {
  if (!aimed || !h?.keep || !isWhittleHand(h)) return aimed;
  const side = handWhittleSide(h), keep = new Set(h.keep.map((a) => markOf(doc, a)));
  // この手で消えない狙い (S-27e) も残したい MOD: 削減は MOD レベルが一番低い MOD を消すので、ほかの名前ありの狙いより MOD レベルが高い狙いは消えない。
  // 窓は自動で ☑ と見せるのに保存の手 (Hand.keep) に入っていない木 (11-10 の前に置いた手) でも、品から同じ答えにする (要望 0b039a19、11-10 オーナー
  // 「別にハズレMODとして扱おうがさ名前ありMODなんだから一緒でしょうに」。前は外れに数え、外れが差し替えの上限を超えて枠が割れなかった)
  if (item) {
    // 品の MOD の印は本物の modId か、「いずれか」が取った元素耐性ならその本の印 (tree-miss の modMarked)
    const named = loose(item, side).flatMap((m) => { const k = modMarkOf(data, doc, item, m, aimed); return k ? [{ m, k }] : []; });
    // (S-27e2、スイッチ revealKeep) 一番低い MOD レベルは外れも入れて見る: 外れが一番低い品 (帯 lo) では削減は外れを消すので、名前ありの狙いは全部消えない。
    // 前は名前ありの中の一番低い物だけで見て、その狙い (発現させた置き石など) を消えうるに数え、☑ が無いと外れに落ちた (要望 497b2edc の木の 12 段目)
    const pool = revealKeepOn() ? loose(item, side) : named.map((x) => x.m);
    const low = pool.length ? Math.min(...pool.map(lv)) : Infinity;
    for (const x of named) if (lv(x.m) > low) keep.add(x.k);
  }
  return new Set([...aimed].filter((id) => { const sid = markModId(doc, id); return keep.has(id) || (!!side && !!sid && sideOfMod(data, sid) !== side); }));
}

/**
 * (S-27e2、スイッチ revealKeep) 外れの MOD レベルが「低い」の枠 (鍵 l:lo) の箱に置く削減の手で、消えない MOD か = 消える側の消せる MOD (✦ 以外) のうち
 * 一番低い MOD レベルより上の物。その枠の外れはもう一番低いと決まっているので、削減は外れを消す (残したい MOD の窓の候補から外す)。枠でない箱・削減でない手は false
 */
export function whittleSafeOf(item: StageItem, h: { omens: readonly string[] } | null | undefined, junkKey: string | undefined): (m: StageMod) => boolean {
  if (!revealKeepOn() || !isWhittleHand(h) || lvPart(junkKey) !== "lo") return () => false;
  const ls = loose(item, handWhittleSide(h));
  const low = ls.length ? Math.min(...ls.map(lv)) : Infinity;
  return (m) => !m.fractured && lv(m) > low;
}
/** 削減の MOD レベル (未発現は 1) はエンジンの whittleLevel (whittleTargets と同じ物) */
const lv = whittleLevel;
/** 削減で消えうる MOD (✦ 以外)。side = お告げで消える側が決まる時はその側だけ (11-10、左側の抹消でサフィの残したい MOD と比べて枠が割れなかった) */
const loose = (it: StageItem, side?: StageSide | null): StageMod[] => [...it.prefixes, ...it.suffixes].filter((m) => !m.fractured && (!side || m.side === side));
/** 差し替えの途中の品で同じ MOD を探す (当たりの判定ではない) */
const sameMod = (a: StageMod, b: StageMod): boolean => a.modId === b.modId && a.tierIndex === b.tierIndex && a.side === b.side;
type AimLike = Pick<Aim, "modId" | "tier">;
/**
 * 差し替え (rankVariants) で見る欲しい MOD = 見本の ☑ の印 (打つ前の aimed、tree-judge の sampleAimed) の付いた狙いだけ (S-65b)。
 * 印の無い完成形の MOD は外れ MOD (S-22・S-60) なので、付いていれば差し替える。付いていない完成形の狙いは外れの代わりにしない (S-65b ⑤、goalCut)。回す人の順位 (boxOutcomeOf の mineOf) と同じ見方。印が無ければ今のまま
 */
export const aimedAims = <T extends AimLike & Pick<Aim, "anyEle" | "eleOne">>(doc: TreeDoc, aims: readonly T[], aimed: ReadonlySet<string> | null | undefined): readonly T[] => (aimed ? aims.filter((a) => aimed.has(markOf(doc, a))) : aims);
/** 欲しい MOD の MOD レベル (低い順)。欲しい MOD か = 外れの式 (tree-miss の isMissMod、当たり方はエンジンの aimHits の sameText) */
const wantedLevels = (it: StageItem, miss: MissAims, side?: StageSide | null): number[] => loose(it, side).filter((m) => !isMissMod(m, miss, it)).map(lv).sort((a, b) => a - b);
/** 順位 = 欲しい MOD のうち MOD レベルがそれより低い物の数。同じ MOD レベルの物があれば「=」(E-33 どおりどちらも等しく消える) */
export function rankCode(wanted: readonly number[], x: number): string {
  const below = wanted.filter((w) => w < x).length;
  return wanted.includes(x) ? `${below}=` : `${below}`;
}
/** 鍵の外れの順位の部分 (無ければ空)。順位の形 `w:0,1=` だけ読む: 付き方の鍵 `w:-1.0|0.0` (S-60e2、tree-way-key) も同じ頭の字で、順位と読むと題に「外れは下から 0 番目」が付いた */
const codesOf = (key: string | undefined): string[] => key?.split(";").find((s) => /^w:[\d=,]+$/.test(s))?.slice(2).split(",").filter(Boolean) ?? [];

/** 側の鍵と順位の鍵を 1 つに (どちらも無ければ undefined) */
export const joinKeys = (side: string | undefined, rank: string | undefined): string | undefined => [side, rank].filter(Boolean).join(";") || undefined;

/** 箱の題の付け足し (順位の鍵から、残った欲しい MOD と並べた MOD レベルの低い方からの位置)。例「外れは一番下」「外れは下から 2 番目」「外れは 1 番目と同じ」 */
export function rankLabel(key: string): [string, string] | null {
  const cs = codesOf(key);
  if (!cs.length) return null;
  const one = (c: string): [string, string] => {
    const n = Number.parseInt(c, 10);
    if (c.endsWith("=")) return [`${n + 1} 番目と同じ`, `ties #${n + 1}`];
    return n === 0 ? ["一番下", "lowest"] : [`下から ${n + 1} 番目`, `#${n + 1} from bottom`];
  };
  const l = cs.map(one);
  return [`外れは${l.map((x) => x[0]).join("・")}`, `miss ${l.map((x) => x[1]).join(", ")}`];
}

/** 差し替えて見る外れの数の上限 (掛け算で増えるので。超えたら見本のまま) */
const FREE_MAX = 2;
/**
 * 削減の手で見る見本の差し替え (割合 p 付き、p の和 1)。boxKey = 手の箱の junkKey (前の削減で順位の決まった外れは差し替えない)。
 * 欲しい MOD が無い・差し替える外れが無ければ見本 1 つ (p 1)
 */
/** lvSide = 枠の組で絞る時の比べる側 (帯の比べる手の側、S-65c7。undefined = side と同じ) */
export function rankVariants(data: PatchData, item: StageItem, aims: readonly AimLike[], boxKey?: string, lvMiss?: MissAims, side?: StageSide | null, lvSide?: StageSide | null, goal?: WhittleGoal): Array<{ p: number; item: StageItem }> {
  const all = rankVariantsAll(data, item, aims, boxKey, side, goal), want = lvPart(boxKey);
  if (!want || all.length < 2) return all;
  // 削減の手前の枠 (S-65c) の箱は、その枠の組の出方だけ (枠に着く人は外れの MOD レベルがその組)。組の合う出方が無ければ今のまま。
  // 組の比べの相手は lvMiss (外れの式 aimedMiss = 回す時・判定と同じ)、無ければ aims
  const miss = lvMiss ?? missAims(data, aims), fit = all.filter((v) => lvClassOf(v.item, miss, lvSide === undefined ? side : lvSide) === want), t = fit.reduce((n, v) => n + v.p, 0);
  return fit.length && t > 0 ? fit.map((v) => ({ p: v.p / t, item: v.item })) : all;
}
/** side = お告げで消える側 (handWhittleSide)。その側の残したい MOD とだけ比べ、その側の外れだけ差し替える (ほかの側は削減で消えない) */
function rankVariantsAll(data: PatchData, item: StageItem, aims: readonly AimLike[], boxKey?: string, side?: StageSide | null, goal?: WhittleGoal): Array<{ p: number; item: StageItem }> {
  const miss = missAims(data, aims);
  const w = wantedLevels(item, miss, side);
  // (S-65c10、スイッチ whittleJunkPair) 外れどうしも一番低い物を乱数で決める: 消せる MOD が外れだけでも、外れが 2 つ以上なら差し替えて枝を分ける
  if (!w.length) return junkPair() ? junkOnly(data, item, miss, side, goal) : [{ p: 1, item }];
  // 前の削減で順位の決まった箱 (④): 見本の一番低い外れの順位が鍵と同じなら、見本の MOD レベルがその順位の代わり (差し替えない)
  const junk = loose(item, side).filter((m) => isMissMod(m, miss, item));
  const code = codesOf(boxKey)[0];
  if (code !== undefined && junk.length && rankCode(w, Math.min(...junk.map(lv))) === code) return [{ p: 1, item }];
  // 置き石 (goal.stones) は MOD レベルが選んだ段で決まっているので差し替えない (スイッチ whittleStone)
  const stone = isStone(goal, item), free = junk.filter((m) => !m.crafted && !m.unrevealed && !stone(m));
  if (!free.length) return [{ p: 1, item }];
  // 狙いの MOD レベルも代表の品の段に頼らない (S-65c ②c): 完成形の段以上で付きうる段ごとに差し替える (MOD レベルの同じ段は 1 つ、代表の段を先に)
  const aimStates = aimVariants(data, item, miss, side);
  // 外れが上限を超える時は、外れごとに「一番低い外れの MOD レベル」と「その MOD レベルの外れ」だけを持ち回る (掛け算にしない、S-65c ②c)
  // (S-65c10、スイッチ whittleJunkPair) 種類の違う外れ (冒涜とほか・プレとサフィ) が 2 つ以上ある時も同じ道: 順位の掛け算 (codeStates) は外れどうしを比べず、見本の MOD レベルの順でいつも同じ外れが消えた
  if (free.length > FREE_MAX || aimStates.length > 1 || (junkPair() && kinds(junk) > 1)) return mergeBySignature(aimStates.flatMap((a, ai) => (free.length > FREE_MAX ? minJunkStates(data, a.item, free, miss, ai, floorsOf(item), goal) : codeStates(data, a.item, free, miss, side, floorsOf(item), goal)).map((s) => ({ ...s, p: s.p * a.p }))), miss, side);
  return codeStates(data, item, free, miss, side, floorsOf(item), goal);
}
/** (S-65c10) 外れどうしの差し替えのスイッチ */
const junkPair = (): boolean => flag("whittleJunkPair" as Flag);
/** 外れの種類 (削減で消えた時に枝の鍵が違う物 = 側・冒涜・エッセンス / 合金)。まとめ (mergeBySignature) の鍵と同じ見方 */
const kindOf = (m: StageMod): string => `${m.side}:x${m.desecrated ? "d" : m.crafted ? "c" : ""}`;
const kinds = (ms: readonly StageMod[]): number => new Set(ms.map(kindOf)).size;
/**
 * (S-65c10、スイッチ whittleJunkPair) 消せる MOD が外れだけの品 (狙いは ✦ だけ・狙いがまだ無いなど): 外れの MOD レベルは乱数なので、
 * どの外れが一番低いかの出方ごとに差し替える (持ち回りの下限・手の段の下限は junkSubs のとおり)。要望 044de09e: 完全高貴のマナ (Lv54) と
 * 骨で付いた冒涜の回避 (Lv70) の見本 1 つで比べ、削減でいつもマナが消えて「外れ (冒涜) が消えた」の枝が出なかった
 */
function junkOnly(data: PatchData, item: StageItem, miss: MissAims, side?: StageSide | null, goal?: WhittleGoal): Array<{ p: number; item: StageItem }> {
  const junk = loose(item, side), stone = isStone(goal, item), free = junk.filter((m) => !m.crafted && !m.unrevealed && !stone(m));
  if (junk.length < 2 || !free.length || kinds(junk) < 2) return [{ p: 1, item }];
  return mergeBySignature(minJunkStates(data, item, free, miss, 0, floorsOf(item), goal), miss, side);
}
/** 差し替えた品と割合と下限 */
type VState = { p: number; item: StageItem; fl: Map<string, number> };
/** 外れの差し替えの候補 (その外れの池・側の段ごと、外れだけ・下限以上) を、by の鍵ごとに重みの和と代わり (一番重い段) にまとめる */
function junkSubs(data: PatchData, s: VState, j: StageMod, miss: MissAims, keyOf: (m: StageMod) => string, goal?: MissAims): { cur: StageMod; base: StageItem; floor: number; orb: number; ceil: number; total: number; by: Map<string, { w: number; top: number; mod: StageMod }> } | null {
  const cur = s.item.prefixes.concat(s.item.suffixes).find((m) => sameMod(m, j));
  if (!cur) return null;
  const floor = s.fl.get(fKey(j)) ?? 0, orb = s.fl.get(oKey(j)) ?? 0, ceil = s.fl.get(cKey(j)) ?? Infinity;
  const base = without(s.item, cur);
  const by = new Map<string, { w: number; top: number; mod: StageMod }>();
  let total = 0;
  // 冒涜の外れは発現で出うる池 (冒涜専用 + 一般、E-62 = run-plan の発現と同じ) から、冒涜の印のまま
  const k = j.side === "prefix" ? "prefixes" : "suffixes";
  const pool = j.desecrated ? { pools: () => [...(base.cls.pools.desecrated?.[k] ?? []), ...effectiveCls(base).pools.normal[k]] } : {};
  // 手の段の下限 (E-11d) はエンジンの candidates に渡す = 下限に届く段が無い系統は一番上の段が残る (S-65c6、11-18 完全高貴のアイテムレアリティ Lv40)。
  // 削減で消えた MOD から来る下限 (S-65b) は例外なく下限未満を捨てる (下の lv < floor)
  for (const c of candidates(data, base, [j.side], orb, pool)) {
    for (const t of c.tiers) {
      if (!(t.w > 0)) continue;
      const sm0 = makeStageMod(c.mod, c.side, t.index, () => 0.5);
      const sm = j.desecrated ? { ...sm0, desecrated: true } : sm0;
      // 代わりは外れだけ (狙いに当たる段は入れない)
      // (S-65b ⑤、スイッチ whittleGoalJunk) 完成形の狙いに段以上で当たる MOD も代わりにしない: 外れは付いた時に当たりにならなかった MOD なので、完成形の狙いの段には成れない
      // 外れかは差し替えた品で見る (「いずれか」の結び、tree-miss の eleClaimOf): 冷気の狙いがあると火・雷の同じ段も当たりと数え、
      // 冷気 T1 (82) と同じ MOD レベルの外れ (火・雷 T1) を候補から外していた (11-26 オーナー「やっぱ側のお告げ3パーンでないね」)
      const at = withSame(base, sm, cur);
      if (!isMissMod(sm, miss, at) || (goal && !isMissMod(sm, goal, at)) || lv(sm) < floor || lv(sm) > ceil) continue;
      const key = keyOf(sm), e = by.get(key);
      total += t.w;
      if (!e) by.set(key, { w: t.w, top: t.w, mod: sm });
      else { e.w += t.w; if (t.w > e.top) { e.top = t.w; e.mod = sm; } }
    }
  }
  return total > 0 ? { cur, base, floor, orb, ceil, total, by } : null;
}
/** 差し替えた外れの次の状態 (元の外れの下限・上限を引き継ぐ) */
function nextState(s: VState, sub: NonNullable<ReturnType<typeof junkSubs>>, e: { w: number; mod: StageMod }): VState {
  const fl = new Map(s.fl);
  fl.delete(fKey(sub.cur)); fl.delete(oKey(sub.cur)); fl.delete(cKey(sub.cur));
  if (sub.floor) fl.set(fKey(e.mod), sub.floor);
  if (sub.ceil !== Infinity) fl.set(cKey(e.mod), sub.ceil);
  if (sub.orb) fl.set(oKey(e.mod), sub.orb);
  return { p: (s.p * e.w) / sub.total, item: withSame(sub.base, e.mod, sub.cur), fl };
}
const finish = (states: readonly VState[], item: StageItem): Array<{ p: number; item: StageItem }> =>
  states.map((s) => { if (s.item !== item && s.fl.size) FLOORS.set(s.item, s.fl); return { p: s.p, item: s.item }; });
/** 外れが上限まで: 外れごとに欲しい MOD との順位 (rankCode) の出方の掛け算 (前からの作り) */
function codeStates(data: PatchData, item: StageItem, free: readonly StageMod[], miss: MissAims, side?: StageSide | null, fl0: ReadonlyMap<string, number> | undefined = floorsOf(item), goal?: MissAims): Array<{ p: number; item: StageItem }> {
  const w = wantedLevels(item, miss, side);
  let states: VState[] = [{ p: 1, item, fl: new Map(fl0 ?? []) }];
  for (const j of free) {
    const next: VState[] = [];
    for (const s of states) {
      const sub = junkSubs(data, s, j, miss, (m) => rankCode(w, lv(m)), goal);
      if (!sub) { next.push(s); continue; }
      for (const e of sub.by.values()) next.push(nextState(s, sub, e));
    }
    states = next;
  }
  return finish(states, item);
}
/** 外れが上限を超える: 外れの MOD レベルごとに差し替え、一番低い MOD レベルとその外れの組が同じ状態を 1 つにまとめながら進める (ai = 狙いの差し替えの番号) */
function minJunkStates(data: PatchData, item: StageItem, free: readonly StageMod[], miss: MissAims, ai: number, fl0: ReadonlyMap<string, number> | undefined = floorsOf(item), goal?: MissAims): Array<{ p: number; item: StageItem }> {
  type MS = VState & { lo: number; at: string };
  let states: MS[] = [{ p: 1, item, fl: new Map(fl0 ?? []), lo: Infinity, at: "" }];
  free.forEach((j, ji) => {
    const next = new Map<string, MS>();
    for (const s of states) {
      const sub = junkSubs(data, s, j, miss, (m) => String(lv(m)), goal);
      const opts = sub ? [...sub.by.values()].map((e) => ({ st: nextState(s, sub, e), l: lv(e.mod) })) : [{ st: s as VState, l: lv(j) }];
      for (const { st, l } of opts) {
        const lo = Math.min(s.lo, l), at = l < s.lo ? `${ji}` : l === s.lo ? `${s.at},${ji}` : s.at, key = `${ai}|${lo}|${at}`, e = next.get(key);
        if (!e) next.set(key, { ...st, lo, at });
        else { const top = st.p > e.p; const p = e.p + st.p; if (top) next.set(key, { ...st, p, lo, at }); else e.p = p; }
      }
    }
    states = [...next.values()];
  });
  return finish(states, item);
}
/** 狙いの MOD (✦・エッセンス・未発現以外) を、完成形の段以上で付きうる段に差し替えた品 (MOD レベルの組ごとに 1 つ、割合 = 重み)。差し替えが無ければ品のまま 1 つ */
function aimVariants(data: PatchData, item: StageItem, miss: MissAims, side?: StageSide | null): Array<{ p: number; item: StageItem }> {
  const aimsOn = loose(item, side).filter((m) => !isMissMod(m, miss, item) && !m.crafted && !m.unrevealed && !m.desecrated);
  let states: Array<{ p: number; item: StageItem }> = [{ p: 1, item }];
  const fl0 = floorsOf(item);
  for (const a of aimsOn) {
    const next: typeof states = [];
    for (const s of states) {
      const cur = s.item.prefixes.concat(s.item.suffixes).find((m) => sameMod(m, a));
      if (!cur) { next.push(s); continue; }
      const base = without(s.item, cur), by = new Map<number, { w: number; top: number; mod: StageMod }>();
      let total = 0;
      // 狙いを付けた手の段の下限 (oKey) もエンジンの candidates に渡す (S-65c6。上級高貴で付いた狙いに Lv33 の段を混ぜない、レビュワー 1 の ④)
      for (const c of candidates(data, base, [a.side], fl0?.get(oKey(cur)) ?? 0)) {
        if (c.mod.id !== a.modId) continue;
        for (const t of c.tiers) {
          if (!(t.w > 0)) continue;
          const sm = makeStageMod(c.mod, c.side, t.index, () => 0.5);
          if (isMissMod(sm, miss)) continue;
          const l = lv(sm), e = by.get(l), own = sm.tierIndex === cur.tierIndex;
          total += t.w;
          // 代表の段はその MOD レベルの代わりに残す (同じ品のまま = 前と同じ答え)
          if (!e) by.set(l, { w: t.w, top: own ? Infinity : t.w, mod: own ? cur : sm });
          else { e.w += t.w; if (own || t.w > e.top) { e.top = own ? Infinity : t.w; e.mod = own ? cur : sm; } }
        }
      }
      if (!(total > 0) || by.size < 2) { next.push(s); continue; }
      for (const e of by.values()) next.push({ p: (s.p * e.w) / total, item: e.mod === cur ? s.item : withSame(base, e.mod, cur) });
    }
    states = next;
  }
  return states;
}
/** 1 回の削減の答えは「一番低い MOD レベルの MOD の組」だけで決まるので、組と枠 (低い・同じ・高い) が同じ品を 1 つに (割合は足す、代わりは一番多い物) */
function mergeBySignature(vs: ReadonlyArray<{ p: number; item: StageItem }>, miss: MissAims, side?: StageSide | null): Array<{ p: number; item: StageItem }> {
  const out = new Map<string, { p: number; item: StageItem; top: number }>();
  for (const v of vs) {
    const l = loose(v.item, side), lo = Math.min(...l.map(lv));
    const key = `${lvClassOf(v.item, miss, side) ?? "-"}|${l.filter((m) => lv(m) === lo).map((m) => (isMissMod(m, miss, v.item) ? (junkPair() ? kindOf(m) : `${m.side}:x`) : `${m.side}:${m.modId}`)).sort().join(",")}`, e = out.get(key);
    if (!e) out.set(key, { p: v.p, item: v.item, top: v.p });
    else { e.p += v.p; if (v.p > e.top) { e.top = v.p; e.item = v.item; } }
  }
  return [...out.values()].map(({ p, item }) => ({ p, item }));
}

/**
 * 削減で残った外れの MOD レベルの下限 (案の ③、11-07 オーナー「ハズレMOD次第で削減の標的が変わるから、そこ深掘りした方がええな」)。
 * 残った外れは消えた MOD より MOD レベルが低くなかった (同じなら E-33 で等しく消える) ので、下限 = 消えた MOD の MOD レベル。
 * 品ごとに MOD の鍵 → 下限を持ち (エンジンの StageMod は触らない)、次の削減の差し替え (rankVariants) で候補をその下限以上に絞る。
 * 下限はほかの手を打った後も残った MOD に持ち回る (carryFloors。配置の代表 = tree-frame、見本 = tree-sample)
 */
const FLOORS = new WeakMap<object, ReadonlyMap<string, number>>();
const fKey = (m: StageMod): string => `${m.side}|${m.modId}|${m.tierIndex}`;
/** 手の段の下限 (E-11d) の鍵。削減から来る下限 (fKey) と分けて持つ: こちらはエンジンの candidates に渡し「下限に届く段が無い系統は一番上の段」の決まりに任せる (S-65c6) */
const oKey = (m: StageMod): string => `o|${fKey(m)}`;
/** 削減の手前の枠 (S-65c) の組から来る外れの MOD レベルの上限の鍵 (「低い」= 比べる相手未満、「同じ」= 比べる相手ちょうど。S-65c ②b) */
const cKey = (m: StageMod): string => `c|${fKey(m)}`;
/**
 * (S-65c ②b) 枠の組の決まった箱の品に、その組の外れの MOD レベルの幅を持たせる: 消える側の乱数の外れが 1 つなら、
 * 「低い」= 上限 (比べる相手 − 1)・「同じ」= 下限 = 上限 = 比べる相手・「高い」= 下限 (比べる相手 + 1)。幅は MOD を変える手 (高貴・フラクチャーなど) の後も
 * 残った外れに持ち回る (carryFloors) ので、次の削減の差し替え (rankVariants) が着かない組の外れを作らない。外れが 2 つ以上の組はどれが比べの外れか決まらないので付けない
 */
export function boundToLv(item: StageItem, miss: MissAims, c: LvClass, side?: StageSide | null, goal?: WhittleGoal): StageItem {
  const stone = isStone(goal, item), w = wantedLevels(item, miss, side), free = loose(item, side).filter((m) => isMissMod(m, miss, item) && !m.crafted && !m.unrevealed && !stone(m));
  if (!w.length || free.length !== 1) return item;
  const j = free[0]!, k = w[0]!, fl = new Map(floorsOf(item) ?? []);
  if (c !== "hi") fl.set(cKey(j), Math.min(fl.get(cKey(j)) ?? Infinity, c === "lo" ? k - 1 : k));
  if (c !== "lo") fl.set(fKey(j), Math.max(fl.get(fKey(j)) ?? 0, c === "eq" ? k : k + 1));
  const out = { ...item };
  FLOORS.set(out, fl);
  return out;
}
const floorsOf = (it: StageItem): ReadonlyMap<string, number> | undefined => FLOORS.get(it) ?? FLOORS.get(originOf(it));
/** 持ち回っている下限の比べの文字 (品の JSON の外にあるので、品の答えを覚える鍵に足す。tree-frame の outsOf の覚え) */
export const floorKeyOf = (it: StageItem): string => { const f = floorsOf(it); return f?.size ? JSON.stringify([...f].sort()) : ""; };
/** 手の段の下限 (E-11d、エンジンの orbFloor。上級の王者・高貴・カオス 35 など)。オーブでない手・下限の無い手は 0 (S-65c6、スイッチ whittleFloor) */
const handFloorOf = (key: string | undefined): number => {
  if (!key) return 0;
  const k = parseKey(key);
  return k.type === "currency" ? orbFloor(k.kind, k.strength) : 0;
};
/**
 * (スイッチ whittleBoneFloor、S-65c6) 骨の段の下限 (古代の骨など、エンジンの手の計画 planSpec の addUnrevealed の floor)。骨でない手は 0。
 * 前は骨の下限を持ち回らず、発現した冒涜の外れを下限より低い段に差し替え、起こらない「同じ」の枠の枝ができた (フルチェックの候補 G)
 */
const boneFloorOf = (data: PatchData, item: StageItem, key: string | undefined): number => {
  if (!key || !flag("whittleBoneFloor")) return 0;
  const a = planSpec(data, item, key, [])?.actions.find((x) => "addUnrevealed" in x);
  return a && "addUnrevealed" in a ? a.addUnrevealed.floor : 0;
};
/**
 * before に手を打った after へ下限を持ち回る。wanted = 削減の手の欲しい MOD (削減でなければ null): 消えた MOD の MOD レベルを、残った外れの下限に足す。
 * key = 打った手の鍵: その手の段の下限 (E-11d) を、この手で付いた MOD の下限にする (S-65c6。外れの差し替えで下限より低い段を数えない)
 */
export function carryFloors(data: PatchData, before: StageItem, after: StageItem, wanted: readonly AimLike[] | null, key?: string): void {
  const was = floorsOf(before), bm = loose(before), am = loose(after), next = new Map<string, number>();
  const kept = am.filter((m) => bm.some((b) => fKey(b) === fKey(m)));
  for (const m of kept) for (const k of [fKey(m), cKey(m)]) { const f = was?.get(k); if (f !== undefined) next.set(k, f); }
  // 手の段の下限は「同じ側・同じ MOD が前から有ったか」で見る (段は見ない): 枠の見本・差し替えで段だけ替わった MOD を、この手で付いた MOD と取り違えない
  // (11-18 91: e0N7mhG3 の削減の枠の見本でフラットの段が替わり、上級高貴の下限 35 が付いて「低い」が 15% → 31% にずれた)
  const slotOf = (m: StageMod): string => `${m.side}|${m.modId}`;
  const had = am.filter((m) => bm.some((b) => slotOf(b) === slotOf(m)));
  for (const m of had) { const b = bm.find((x) => slotOf(x) === slotOf(m))!, f = was?.get(oKey(b)); if (f !== undefined) next.set(oKey(m), f); }
  const hf = Math.max(handFloorOf(key), boneFloorOf(data, before, key));
  if (hf > 0) for (const m of am) if (!had.includes(m)) next.set(oKey(m), Math.max(next.get(oKey(m)) ?? 0, hf));
  // 後から打つ発現 (S-32c) で出た MOD は、その側の未発現の冒涜が持っていた骨の段の下限 (エンジンの unrevealed.floor) を持つ (スイッチ whittleBoneFloor)
  if (flag("whittleBoneFloor")) for (const m of am) if (!had.includes(m) && m.desecrated && !m.unrevealed) { const u = bm.find((b) => b.unrevealed && b.side === m.side)?.unrevealed?.floor ?? 0; if (u > 0) next.set(oKey(m), Math.max(next.get(oKey(m)) ?? 0, u)); }
  const gone = wanted ? bm.filter((b) => !am.some((m) => fKey(m) === fKey(b))) : [];
  // 外れかは rankVariants と同じ isMissMod (sameText・段も見る)
  if (gone.length) { const low = Math.min(...gone.map(lv)), miss = missAims(data, wanted!); for (const m of kept) if (isMissMod(m, miss, after)) next.set(fKey(m), Math.max(next.get(fKey(m)) ?? 0, low)); }
  if (next.size) FLOORS.set(after, next);
}
/** 外れを差し替えたアイテム (元の外れと同じ並びの位置へ) */
function withSame(base: StageItem, m: StageMod, was: StageMod): StageItem {
  const key = was.side === "prefix" ? "prefixes" : "suffixes";
  return { ...base, [key]: [...base[key], m] };
}

/**
 * 削減の手前の枠 (S-65c、11-10 オーナー「削減打つ前の枠を1つ増やす必要あると思う」「探してから判断してね乱数で決まるんやからな」):
 * ランダムに付いた外れ MOD のある箱に削減の手を置くと、1 つ前の手の結果を外れの MOD レベルで「低い・同じ・高い」の枠に分ける (鍵 `l:lo` / `l:eq` / `l:hi`、側の鍵とは `;` で並べる)。
 * 比べる相手 = 残したい MOD (外れ以外の消せる MOD) のうち一番低い物 = 削減で次に消える MOD。外れが 2 つ以上なら外れのうち一番低い物で比べる。
 * 枠はデータ (その部位・アイテムレベル・側で付きうる外れと重み = rankVariants の差し替え) で付きうる組だけ。MOD レベルが決まっている外れ (エッセンス・未発現) だけなら分けない
 */
export type LvClass = "lo" | "eq" | "hi";
export const LV_ORDER: readonly LvClass[] = ["lo", "eq", "hi"];
/** 鍵の枠の組 (無ければ null) */
export const lvPart = (k: string | undefined): LvClass | null => { const s = k?.split(";").find((x) => x.startsWith("l:"))?.slice(2); return s === "lo" || s === "eq" || s === "hi" ? s : null; };
/** 枠の組を外した鍵 */
export const stripLv = (k: string | undefined): string | undefined => k?.split(";").filter((x) => !x.startsWith("l:")).join(";") || undefined;
/** 枠の組を付けた鍵 */
export const withLv = (k: string | undefined, c: LvClass): string => joinKeys(stripLv(k), `l:${c}`)!;
/** 品の組: 外れのうち一番低い MOD レベルと、残したい MOD の一番低い MOD レベルの比べ (外れか残したい MOD が無ければ null) */
export function lvClassOf(item: StageItem, miss: MissAims, side?: StageSide | null): LvClass | null {
  const l = loose(item, side), j = l.filter((m) => isMissMod(m, miss, item)).map(lv), w = l.filter((m) => !isMissMod(m, miss, item)).map(lv);
  if (!j.length || !w.length) return null;
  const a = Math.min(...j), b = Math.min(...w);
  return a < b ? "lo" : a === b ? "eq" : "hi";
}
/** MOD レベルが乱数の外れがあるか (エッセンス・未発現だけなら MOD レベルは決まっている) */
const hasFreeJunk = (item: StageItem, miss: MissAims, side?: StageSide | null, goal?: WhittleGoal): boolean => { const stone = isStone(goal, item); return loose(item, side).some((m) => isMissMod(m, miss, item) && !m.crafted && !m.unrevealed && !stone(m)); };
/** データで付きうる組 (wanted = 残したい MOD の札、side = お告げで消える側)。乱数の外れが無い・残したい MOD が無ければ null (枠を分けない) */
export function lvClassesOf(data: PatchData, item: StageItem, wanted: readonly AimLike[], side?: StageSide | null, goal?: WhittleGoal): Set<LvClass> | null {
  const miss = missAims(data, wanted);
  if (!hasFreeJunk(item, miss, side, goal) || !wantedLevels(item, miss, side).length) return null;
  const out = new Set<LvClass>();
  for (const v of rankVariantsAll(data, item, wanted, undefined, side, goal)) { const c = lvClassOf(v.item, miss, side); if (c) out.add(c); }
  return out.size ? out : null;
}
/** 枠の題の付け足し */
export const lvLabel = (c: LvClass): [string, string] =>
  c === "lo" ? ["外れの MOD レベルが低い", "miss mod level lower"] : c === "eq" ? ["外れの MOD レベルが同じ", "miss mod level same"] : ["外れの MOD レベルが高い", "miss mod level higher"];
/** 枠の説明 (スマホの行の 2 行目・カードの説明) */
export const lvNote = (c: LvClass): [string, string] =>
  c === "lo" ? ["削減で外れが消える (外れの MOD レベルが残したい MOD より低い)", "Whittling removes the miss (its mod level is lower than the mods to keep)"]
  : c === "eq" ? ["削減で外れか残したい MOD が半々で消える (同じ MOD レベル)", "Whittling removes the miss or a mod to keep, half and half (same mod level)"]
  : ["削減で残したい MOD が消える (外れの MOD レベルが残したい MOD より高い)", "Whittling removes a mod to keep (the miss's mod level is higher)"];
