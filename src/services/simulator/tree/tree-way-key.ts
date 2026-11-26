/**
 * tree-way-key.ts — 枝も外れの付き方で分ける鍵 `w:` (S-60e2、スイッチ wayBranch、11-25 オーナー「おｋ　エ＋アで作って」)。
 * 行き先の比べ (tree-judge の contentOf) が数える体 (bodyOf の側ごとの `普通.エッセンス / 合金.冒涜.未発現`) をそのまま使い、
 * 打つ前と後で側ごとのエッセンス / 合金・冒涜の外れの数の増減が 0 でなければ鍵にする。比べだけ付き方で分けて枝が 1 本だと、
 * 片方の付き方の人が行き先と中身が違って止まった (消去・カオス・削減・パーフェクトエッセンス・満杯の骨。手ごとに分けず枝を作る所 1 か所で)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { flag } from "../../../web/release-flags";
import { bodyOf } from "./tree-box-shape";
import { contentParts } from "./tree-judge";
import type { TreeDoc } from "./tree-model";

const W = "w:";
/** 体の側 `n.c.x.u` のエッセンス / 合金 (c)・冒涜 (x) の数 */
const cx = (side: string | undefined): [number, number] => { const [, c = 0, x = 0] = (side ?? "").split(".").map(Number); return [c, x]; };
/** aimed = その人の ☑ の札 (無ければ完成形の狙い全部で外れを数える = bodyOf の既定) */
const sidesOf = (data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string> | null | undefined): string[] => (aimed ? contentParts(data, doc, it, aimed).body : bodyOf(data, doc, it)).split("|");

/** 洗い出し・配置の分けの間 (木を書き換えない、holdWayBefore) だけ、打つ前の品の側を 1 回だけ作る (S-196l ③、スイッチ sideOnce)。結果ごとに同じ打つ前の品の体を作り直していた */
let wayHold = 0, wayLast: { k: readonly unknown[]; v: string[] } | null = null;
export function holdWayBefore<T>(fn: () => T): T {
  wayHold++;
  try { return fn(); } finally { if (!--wayHold) wayLast = null; }
}
function beforeSides(data: PatchData, doc: TreeDoc, before: StageItem, aimed: ReadonlySet<string> | null | undefined): string[] {
  if (!wayHold) return sidesOf(data, doc, before, aimed);
  const k = [data, doc, before, aimed];
  if (wayLast && wayLast.k.every((x, i) => x === k[i])) return wayLast.v;
  const v = sidesOf(data, doc, before, aimed);
  wayLast = { k, v };
  return v;
}

/** 打つ前 → 後の付き方の鍵 `w:<プレの c 増減>.<x 増減>|<サフィの c>.<x>` (増減が無ければ undefined) */
export function wayKeyOf(data: PatchData, doc: TreeDoc, before: StageItem, after: StageItem, aimed: ReadonlySet<string> | null | undefined): string | undefined {
  if (!flag("wayBranch")) return undefined;
  const b = beforeSides(data, doc, before, aimed), a = sidesOf(data, doc, after, aimed);
  const d = [0, 1].map((i) => { const [c0, x0] = cx(b[i]), [c1, x1] = cx(a[i]); return [c1 - c0, x1 - x0] as const; });
  return d.every(([c, x]) => c === 0 && x === 0) ? undefined : `${W}${d.map(([c, x]) => `${c}.${x}`).join("|")}`;
}

/** 鍵の付き方の言葉 (箱の題に添える。無ければ null)。例「外れ (エッセンス・合金) が消えた」「外れ (冒涜) が付いた」。題が「外れが消えた」ならそれと置き換える (重ねない、ブラック 172) */
export function wayLabelOf(k: string | undefined): [string, string] | null {
  const v = (k ?? "").split(";").find((s) => s.startsWith(W))?.slice(W.length);
  if (!v) return null;
  let c = 0, x = 0;
  for (const p of v.split("|")) { const [dc = 0, dx = 0] = p.split(".").map(Number); c += dc; x += dx; }
  const ja: string[] = [], en: string[] = [];
  const say = (n: number, kj: string, ke: string): void => { if (n < 0) { ja.push(`外れ (${kj}) が消えた`); en.push(`Miss (${ke}) removed`); } else if (n > 0) { ja.push(`外れ (${kj}) が付いた`); en.push(`Miss (${ke}) added`); } };
  say(c, "エッセンス・合金", "essence/alloy"); say(x, "冒涜", "desecrated");
  return ja.length ? [ja.join("・"), en.join(", ")] : null;
}
