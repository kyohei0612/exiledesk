/**
 * tree-no-sample.ts — 見本が無い時 (箱に着いた人がいない・数え上げられない) の手ごとの結果の箱の形 1 つ (sim-rules-hand B9・SG-04、sim-rules-hand-table A28、⚠5 決。印: hand B9・hand-table A28)。
 * ルーン・フラックス・ヒネコラの髪束・骨の ☑ なし (未発現のまま) = 打った後 1 つ、神 (目標の数値を決めた物) = 目標以上 (当たりの箱) / 目標未満 (外れの箱) の 2 枝。
 * ほかの手 (発現など) は null = 呼ぶ側の今の形のまま。起こりうる結果の数え (tree-outcome の possibleOutsIn) の出口と、手の窓の「結果の箱」の文 (TreeHandShelf の resultText) が呼ぶ
 */
import { isOneAfterHand } from "./tree-hands";
import { fluxOn } from "./tree-flux";
import { veilKeep } from "./tree-veil";
import { DIVINE_GE, DIVINE_LT, isDivineAim } from "./tree-divine";
import type { Aim, Hand, OutKind } from "./tree-model";

type Shape = "after" | "divine";
/** この手の見本が無い時の形 (決まりの無い手は null) */
export function noSampleShape(h: Hand | null | undefined): Shape | null {
  if (!h) return null;
  if (isDivineAim(h)) return "divine";
  return isOneAfterHand(h.currency) || fluxOn(h.currency) || h.currency === "hinekora" || veilKeep(h) ? "after" : null;
}
/** 見本が無い時の結果の箱 (決まりの無い手は null) */
export function noSampleOuts(h: Hand | null | undefined): Array<{ out: OutKind; aim: Aim | null; junkKey?: string }> | null {
  const s = noSampleShape(h);
  if (s === "after") return [{ out: "any", aim: null }];
  return s === "divine" ? [{ out: "hit", aim: null, junkKey: DIVINE_GE }, { out: "junk", aim: null, junkKey: DIVINE_LT }] : null;
}
/**
 * 手の窓の「結果の箱」の文 (決まりの無い手は null。神の枝の名前は tree-names の outNameOf と同じ字)。骨の ☑ なしは満杯の側で「狙いが消えた」も付くので今の文のまま (null)。
 * 神は見本がある時 (sampled) は null = 起こりうる結果の数え (届く枝の数だけ、片方しか届かなければ 1 つ) の文にする (12-03 朝 8 の 1。前は見本があっても 2 つと出た)
 */
export function noSampleText(h: Hand | null | undefined, sampled = false): [string, string] | null {
  const s = veilKeep(h) ? null : noSampleShape(h);
  if (s === "divine" && sampled) return null;
  if (s === "after") return ["打った後 1 つ", "One result box (After)"];
  return s === "divine" ? ["目標以上 + 目標未満", "Target met + Below target"] : null;
}
