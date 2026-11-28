/**
 * tree-way-key.ts — 枝も外れの付き方で分ける鍵 `w:` (S-60e2、11-25 オーナー「おｋ　エ＋アで作って」)。
 * 行き先の比べ (tree-judge の contentOf) が数える体 (bodyOf の側ごとの `普通.エッセンス / 合金.冒涜.未発現`) をそのまま使い、
 * 打つ前と後で側ごとのエッセンス / 合金・冒涜の外れの数の増減が 0 でなければ鍵にする。比べだけ付き方で分けて枝が 1 本だと、
 * 片方の付き方の人が行き先と中身が違って止まった (消去・カオス・削減・パーフェクトエッセンス・満杯の骨。手ごとに分けず枝を作る所 1 か所で)
 */
import { craftedKindOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { flag, type Flag } from "../../../web/release-flags";
import { bodyOf } from "./tree-box-shape";
import { aimedGoalsOf, contentMissOf, contentParts } from "./tree-judge";
import { aimedMiss, isMissMod, type MissAims } from "./tree-miss";
import type { Aim, TreeDoc } from "./tree-model";

const W = "w:";
/** 体の側 `n.c.x.u` のエッセンス / 合金 (c)・冒涜 (x) の数 */
const cx = (side: string | undefined): [number, number] => { const [, c = 0, x = 0] = (side ?? "").split(".").map(Number); return [c, x]; };
/** aimed = その人の ☑ の札 (無ければ完成形の狙い全部で外れを数える = bodyOf の既定) */
const sidesOf = (data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string> | null | undefined): string[] => (aimed ? contentParts(data, doc, it, aimed).body : bodyOf(data, doc, it)).split("|");

/** 洗い出し・配置の分けの間 (木を書き換えない、holdWayBefore) だけ、打つ前の品の側を 1 回だけ作る (S-196l ③、スイッチ sideOnce)。結果ごとに同じ打つ前の品の体を作り直していた */
let wayHold = 0, wayLast: { k: readonly unknown[]; v: string[] } | null = null;
export function holdWayBefore<T>(fn: () => T): T {
  wayHold++;
  try { return fn(); } finally { if (!--wayHold) { wayLast = null; wayBefore = null; goalsLast = null; } }
}
function beforeSides(data: PatchData, doc: TreeDoc, before: StageItem, aimed: ReadonlySet<string> | null | undefined): string[] {
  if (!wayHold) return sidesOf(data, doc, before, aimed);
  const k = [data, doc, before, aimed];
  if (wayLast && wayLast.k.every((x, i) => x === k[i])) return wayLast.v;
  const v = sidesOf(data, doc, before, aimed);
  wayLast = { k, v };
  return v;
}

/**
 * (S-196l ⑥、スイッチ wayFast) 側ごとの c (エッセンス / 合金)・x (冒涜) の外れの数だけを、体 (bodyOf) と同じ式で直に数える。
 * 前は結果 1 つごとに中身の鍵 (contentParts = 名前の印の組・✦・レアリティまで) を丸ごと作って文字から数を読んでいた。
 * 外れの式 (isMissMod) は c・x に入りうる MOD (✦・未発現でない冒涜・エッセンス / 合金) にだけ当て、札 (☑ の札・置き石) は要る時だけ作る
 */
type Way = readonly [readonly [number, number], readonly [number, number]];
let goalsLast: { k: readonly unknown[]; v: Aim[] } | null = null;
function wayCounts(data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string> | null | undefined, skip?: StageMod | null): Way {
  let miss: MissAims | null = null;
  const missOf = (): MissAims => {
    if (miss) return miss;
    if (!aimed) return (miss = aimedMiss(data, doc));
    const k = [data, doc, aimed];
    // 洗い出し・配置の分けの間 (木を書き換えない) は ☑ の札を 1 回だけ (結果ごとに同じ ☑)
    let goals = wayHold && goalsLast && goalsLast.k.every((x, i) => x === k[i]) ? goalsLast.v : null;
    if (!goals) { goals = aimedGoalsOf(data, doc, aimed); if (wayHold) goalsLast = { k, v: goals }; }
    return (miss = contentMissOf(data, doc, it, goals));
  };
  const side = (ms: readonly StageMod[]): [number, number] => {
    let c = 0, x = 0;
    for (const m of ms) {
      if (m.fractured || m.unrevealed || m === skip) continue;
      const des = !!m.desecrated;
      if (!des && !(m.crafted || craftedKindOf(data, m))) continue;
      if (!isMissMod(m, missOf(), it)) continue;
      if (des) x++; else c++;
    }
    return [c, x];
  };
  return [side(it.prefixes), side(it.suffixes)];
}
let wayBefore: { k: readonly unknown[]; v: Way } | null = null;
function beforeWay(data: PatchData, doc: TreeDoc, before: StageItem, aimed: ReadonlySet<string> | null | undefined): Way {
  if (!wayHold) return wayCounts(data, doc, before, aimed);
  const k = [data, doc, before, aimed];
  if (wayBefore && wayBefore.k.every((x, i) => x === k[i])) return wayBefore.v;
  const v = wayCounts(data, doc, before, aimed);
  wayBefore = { k, v };
  return v;
}

/**
 * 打つ前 → 後の付き方の鍵 `w:<プレの c 増減>.<x 増減>|<サフィの c>.<x>` (増減が無ければ undefined)。
 * skip = 数えない MOD (発現で選ぶ骨の手の中で発現した MOD。箱は発現の前の形で作るので。wayFast の道だけ)
 */
export function wayKeyOf(data: PatchData, doc: TreeDoc, before: StageItem, after: StageItem, aimed: ReadonlySet<string> | null | undefined, skip?: StageMod | null): string | undefined {
  if (flag("wayFast")) {
    const b = beforeWay(data, doc, before, aimed), a = wayCounts(data, doc, after, aimed, skip);
    const d = [0, 1].map((i) => [a[i]![0] - b[i]![0], a[i]![1] - b[i]![1]] as const);
    return d.every(([c, x]) => c === 0 && x === 0) ? undefined : `${W}${d.map(([c, x]) => `${c}.${x}`).join("|")}`;
  }
  const b = beforeSides(data, doc, before, aimed), a = sidesOf(data, doc, after, aimed);
  const d = [0, 1].map((i) => { const [c0, x0] = cx(b[i]), [c1, x1] = cx(a[i]); return [c1 - c0, x1 - x0] as const; });
  return d.every(([c, x]) => c === 0 && x === 0) ? undefined : `${W}${d.map(([c, x]) => `${c}.${x}`).join("|")}`;
}

/** 鍵の付き方の言葉 (箱の題に添える。無ければ null)。例「外れ (エッセンス・合金) が消えた」「外れ (冒涜) が付いた」。題が「外れが消えた」ならそれと置き換える (重ねない、ブラック 172) */
// named = この箱を作った手 (木の手のエッセンス / 合金) が付けた名前の印の MOD の数 (S-33c。外れの「付いた」の数から引く、スイッチ essKeep)
export function wayLabelOf(k: string | undefined, named = 0): [string, string] | null {
  const v = (k ?? "").split(";").find((s) => s.startsWith(W))?.slice(W.length);
  if (!v) return null;
  let c = -named, x = 0;
  for (const p of v.split("|")) { const [dc = 0, dx = 0] = p.split(".").map(Number); c += dc; x += dx; }
  const ja: string[] = [], en: string[] = [];
  const say = (n: number, kj: string, ke: string): void => { if (n < 0) { ja.push(`外れ (${kj}) が消えた`); en.push(`Miss (${ke}) removed`); } else if (n > 0) { ja.push(`外れ (${kj}) が付いた`); en.push(`Miss (${ke}) added`); } };
  say(c, "エッセンス・合金", "essence/alloy"); say(x, "冒涜", "desecrated");
  return ja.length ? [ja.join("・"), en.join(", ")] : null;
}

/**
 * (スイッチ hitWay、S-60e2 ②) 当たりの箱も付き方で分ける時の鍵の部品。付き方の鍵は `w:<c>.<x>|<c>.<x>` (削減の古い順位の鍵 `w:` は数字と `=`・`,` だけ = 別物)。
 * wayPart = 鍵の中の付き方の部品 (無ければ undefined)、withoutWay = 付き方の部品を外した鍵、hitWayOn = スイッチ
 */
const WAY_PART = /^w:-?\d+\.-?\d+\|-?\d+\.-?\d+$/;
export const wayPart = (k: string | undefined): string | undefined => k?.split(";").find((p) => WAY_PART.test(p));
export const withoutWay = (k: string | undefined): string | undefined => k?.split(";").filter((p) => !WAY_PART.test(p)).join(";") || undefined;
export const hitWayOn = (): boolean => flag("hitWay" as Flag);
