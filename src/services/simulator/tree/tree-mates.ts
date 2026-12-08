/**
 * tree-mates.ts — 兄弟の鍵 1 本 (スイッチ sibOne、開発版だけの試作。S-190d・S-28h ④ の兄弟の整理 ③、オーナー 11-25「ア」= 揃える前後の絵を見て決める)。
 * 手が写る兄弟 (tree-junk-same の frameMates) と重ねる兄弟 (tree-fold-frac-chaos の sameFolds) を同じ鍵で組む:
 *   親の手 (handKeyOf = カレンシー・お告げ・目標・残したい MOD・触媒・狙い無し・当たりの ☑ の狙い) + 結果の種類 (当たりも) + 当たりの狙い
 *   + 名前の組 (代表の品の印ありのネームド・✦ のネームド。ネームレスの ✦ は数だけ = S-33n9・S-11b・S-161) + 残っている MOD の数 + 「2 つとも」・いずれかの消えた本・理想手の道。
 * 入れない (null) = 始まり・素通り・削減の手前の枠・マジックの箱 (12-01)。重ねる側は段を足し、描かない箱を外す (向こうで)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { modKindOf } from "./tree-mod-kind";
import { isLowTierBox, lowTierHeldAim } from "./tree-low-tier";
import { bothOf, type TreeDoc } from "./tree-model";
import { markOf } from "./tree-ele-mark";
import { frameOfDoc } from "./tree-frame";
import { lvPart } from "./tree-whittle";
import { routeSet } from "./tree-ideal-first";
import { handKeyOf } from "./tree-fold-frac-chaos";
import { flag, type Flag } from "../../../web/release-flags";

/** 重ねる側 (services) へ品のデータを渡す (画面が setMateData で渡す。無ければ鍵を作らない) */
let dataOf: () => PatchData | null | undefined = () => null;
export const setMateData = (f: () => PatchData | null | undefined): void => { dataOf = f; };
export const mateData = (): PatchData | null | undefined => dataOf();

/**
 * 木の全部の箱の兄弟の鍵を 1 回で (箱 id → 鍵、入れない箱は null)。代表の品の枠 (frameOfDoc) と理想手の道 (routeSet) は 1 回だけ作る
 * (前は箱ごとに作り、木全体の印を毎回作り直して戦争屋の弓 184 箱で 1 手 8 秒、11-25 オーナー「前みたいに一瞬で」)。
 * 呼ぶ側は 1 回の描き・1 回の写しの中で使い回し、木を変えたら作り直す
 */
export function mateKeys(data: PatchData, d: TreeDoc): Map<string, string | null> {
  const frames = frameOfDoc(data, d).frames, route = routeSet(d), base = new Map<string, string | null>();
  for (const b of Object.values(d.boxes)) base.set(b.id, keyOf(data, d, b.id, frames.get(b.id), route));
  // 同じ鍵が上の道 (先祖) に何回出たか = 同じ手を続けて打った何回目かも鍵に入れる (要望 00c7aef2: ルーンの結果の箱に同じルーンを置くと、
  // 結果の箱が自分の先祖を兄弟と見てその手を写し、また同じ箱ができて 50 周まで写し続けた)。先祖・子孫は兄弟にならず、段の数は今までどおり問わない
  const out = new Map<string, string | null>();
  for (const [id, k] of base) {
    let n = 0;
    if (k !== null) for (let p = d.boxes[id]?.parent, i = 0; p && i < 400; p = d.boxes[p]?.parent, i++) if (base.get(p) === k) n++;
    out.set(id, k !== null && n ? `${k}#${n}` : k);
  }
  return out;
}
type Frame = { aimed: Iterable<string>; item: { rarity: string; prefixes: Array<{ modId: string; fractured?: boolean }>; suffixes: Array<{ modId: string; fractured?: boolean }> } };
function keyOf(data: PatchData, d: TreeDoc, id: string, f: Frame | undefined, route: ReadonlySet<string> | null): string | null {
  const b = d.boxes[id];
  if (!b || b.out === "pass" || b.out === "start" || lvPart(b.junkKey) || !f) return null;
  // マジックの箱は兄弟にしない = 手を写さない (写す先・写す元とも)・重ねない、人が箱ごとに決める。レアリティは代表の品 (S-200) から。レアは今のまま
  // (S-190d、オーナー 12-01「マジックは全パターン決めさせるか？２ＭＯＤしかないし」。重ねたままだと後ろの枠に手が写り、未設定の ＋ も見えない)
  if (f.item.rarity === "magic") return null;
  const hk = handKeyOf(d, d.boxes[b.parent ?? ""]);
  if (!hk) return null;
  const mods = [...f.item.prefixes, ...f.item.suffixes];
  // ✦ はネームドだけ名前で、ネームレスの ✦ は数だけ (外れの ✦ が何の MOD かで兄弟を分けない、S-33n9・S-161。洗いの K4)
  const fr = mods.filter((m) => m.fractured), frNamed = fr.filter((m) => modKindOf(data, d, m as StageMod, f.item as StageItem, id).kind === "named").map((m) => m.modId).sort();
  // (S-33g ⑨、スイッチ lowTierNet) 低ティアの道の低ティア MOD (ネームド) も名前の組に (低ティアの箱そのものは重ねたまま = G12b) = 持つ箱と消えた箱を兄弟にせず手を写さない。持たない木は鍵を変えない
  const lt = isLowTierBox(b) ? [] : mods.filter((m) => !m.fractured && !!lowTierHeldAim(data, d, m as StageMod, f.item as StageItem, id)).map((m) => m.modId).sort();
  const names = JSON.stringify([[...f.aimed].sort(), frNamed, fr.length - frNamed.length, ...(lt.length ? [lt] : [])]);
  const both = bothOf(b.junkKey).sort().join("+");
  const gone = (b.junkKey ?? "").split(";").find((p) => p.startsWith("d:ele")) ?? "";
  const on = route ? (route.has(b.id) ? "R" : "-") : "";
  // 残っている MOD の数は代表の品から (前は箱ごとに見本を作り直した)
  // (スイッチ sibVeil) 未発現 (冒涜) のある箱は外れの箱と兄弟にしない = 重ねない・手を写さない。冒涜の箱は光、外れの箱はアビス・フラクチャーと手が違う。
  // 側は入れない (P と S の外れの箱どうしは兄弟のまま)。オーナー 12-08「冒涜➕ネームド、冒涜プラスハズレMODとして兄弟から外そう」、要望 r/d-205a053a9b の 15 段目 E 列
  const veil = flag("sibVeil" as Flag) && mods.some((m) => (m as StageMod).unrevealed) ? ["u"] : [];
  return JSON.stringify([hk, b.out, b.aim ? markOf(d, b.aim) : null, names, mods.length, both, gone, on, ...veil]);
}
