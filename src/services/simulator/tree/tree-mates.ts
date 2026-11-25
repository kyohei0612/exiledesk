/**
 * tree-mates.ts — 兄弟の鍵 1 本 (スイッチ sibOne、開発版だけの試作。S-190d・S-28h ④ の兄弟の整理 ③、オーナー 11-25「ア」= 揃える前後の絵を見て決める)。
 * 手が写る兄弟 (tree-junk-same の frameMates) と重ねる兄弟 (tree-fold-frac-chaos の sameFolds) を同じ鍵で組む:
 *   親の手 (handKeyOf = カレンシー・お告げ・目標・残したい MOD・触媒・狙い無し・当たりの ☑ の狙い) + 結果の種類 (当たりも) + 当たりの狙い
 *   + 名前の組 (代表の品の ☑ の狙い・✦ で固定された MOD) + 残っている MOD の数 + 「2 つとも」・いずれかの消えた本・理想手の道。
 * 入れない (null) = 始まり・素通り・削減の手前の枠。重ねる側は段を足し、描かない箱を外す (向こうで)
 */
import type { PatchData } from "../../craft-stage/engine";
import { bothOf, type TreeDoc } from "./tree-model";
import { markOf } from "./tree-ele-mark";
import { frameOfDoc } from "./tree-frame";
import { sampleOf } from "./tree-sample";
import { lvPart } from "./tree-whittle";
import { routeSet } from "./tree-ideal-first";
import { handKeyOf } from "./tree-fold-frac-chaos";

/** 重ねる側 (services) へ品のデータを渡す (画面が setMateData で渡す。無ければ鍵を作らない) */
let dataOf: () => PatchData | null | undefined = () => null;
export const setMateData = (f: () => PatchData | null | undefined): void => { dataOf = f; };
export const mateData = (): PatchData | null | undefined => dataOf();

/** 箱 id の兄弟の鍵。同じ鍵の箱どうしが兄弟 (段は問わない) */
export function mateKey(data: PatchData, d: TreeDoc, id: string): string | null {
  const b = d.boxes[id];
  if (!b || b.out === "pass" || b.out === "start" || lvPart(b.junkKey)) return null;
  const hk = handKeyOf(d, d.boxes[b.parent ?? ""]);
  if (!hk) return null;
  const f = frameOfDoc(data, d).frames.get(id);
  if (!f) return null;
  const names = JSON.stringify([[...f.aimed].sort(), [...f.item.prefixes, ...f.item.suffixes].filter((m) => m.fractured).map((m) => m.modId).sort()]);
  let n = -1;
  try { const it = sampleOf(data, d, id, 1)?.item; if (it) n = it.prefixes.length + it.suffixes.length; } catch { /* 見本が作れない = -1 */ }
  const both = bothOf(b.junkKey).sort().join("+");
  const gone = (b.junkKey ?? "").split(";").find((p) => p.startsWith("d:ele")) ?? "";
  const route = routeSet(d), on = route ? (route.has(b.id) ? "R" : "-") : "";
  return JSON.stringify([hk, b.out, b.aim ? markOf(d, b.aim) : null, names, n, both, gone, on]);
}
