/**
 * tree-box-kind.ts — 箱がどの種類か (箱の種類 × 見せ方の表 tree-box-table の行を選ぶ 1 か所、段 3 12-03 夜)。
 * 順は表の BOX_PICK_ORDER と同じ (上から当てる)。題 (tree-names の headOf) と枠の色 (boxRgbOf) はここで選んだ行を読む
 */
import { BOX_LOOK, OUT_RGB, STATE_RGB, type BoxKind, type BoxOut } from "./tree-box-table";
import { clashEssOf } from "./tree-ess-clash";
import { lowTierModOf } from "./tree-low-tier";
import { isDivineAim } from "./tree-divine";
import { effectOf, isCatalyst } from "./tree-hands";
import { bothPartOf } from "./tree-ideal-first";
import { fractureMarks } from "./tree-model-start";
import { flag, type Flag } from "../../../web/release-flags";
import type { Hand, TreeBox, TreeDoc } from "./tree-model";

/** 型の写し (表は import しない) が TreeBox["out"] と同じか */
const sameOut: [BoxOut, TreeBox["out"]] extends [TreeBox["out"], BoxOut] ? true : never = true;
void sameOut;

type BoxLike = Pick<TreeBox, "out" | "aim" | "anyOf" | "mergedOuts"> & { parent?: string | null; junkKey?: string; id?: string };
/** 親の手が乱数で選ぶ手・フラクチャー (題は「〜が固定された」) / 狙い無しのフラクチャー (「〜がフラクチャーされた場合」) */
export const fixedHand = (ph: Hand | null | undefined): boolean => ph?.pick === "random" || (!!ph && effectOf(ph.currency) === "fracture");

/**
 * 題の種類 (打たない箱・帯の頭の前まで)。ph = 親の箱の手 (headOf は今のタブの木から引く)、half = 2 つ狙いの片方だけ当たりか (描いている木で見る)。
 * marked = 木に ✦ の印がある。スイッチ fracMarkTitle の下では ✦ の木の狙い無しのフラクチャーも「〜が固定された」(hand H6、fracFree と同じ見方。オーナー 12-03 夜「おすすめでおｋ」)
 */
export function titleKindOf(b: BoxLike, ph: Hand | null | undefined, half: () => boolean, marked = false): BoxKind {
  if (b.out === "blocked") return clashEssOf(b.junkKey) ? "clash" : lowTierModOf(b.junkKey) ? "lowTier" : "stop";
  if (isDivineAim(ph) && (b.out === "hit" || b.out === "junk")) return b.out === "hit" ? "divineHit" : "divineMiss";
  const fixed = fixedHand(ph), free = fixed && !!ph?.free && !(marked && flag("fracMarkTitle" as Flag));
  if (b.out === "hit") {
    if (!b.aim) return "hitBare";
    if (free) return "fracIfHit";
    if (fixed) return "fracHit";
    if (half()) return "halfHit";
    return b.anyOf?.length ? "anyOf" : "hit";
  }
  if (b.out === "junk" && free) return "fracIfMiss";
  if (b.out === "junk" && fixed) return "fracMiss";
  if (b.out === "any" && !b.mergedOuts?.length && ph && isCatalyst(ph.currency)) return "catalystAny";
  return b.out;
}

/** 箱の種類 (表の行)。seen = 打たない箱、bands = 帯で見せる枠の頭か (TreeBox の bands) */
export function boxKindOf(doc: TreeDoc, b: TreeBox, bands: boolean, drawn: TreeDoc = doc): BoxKind {
  if (b.seen) return "seen";
  if (bands) return "bandHead";
  return titleKindOf(b, b.parent ? doc.boxes[b.parent]?.hand : null, () => bothPartOf(drawn, b), fractureMarks(doc).length > 0);
}

/** 枠と題の札の色 (失敗・完成・予見の上塗りの前)。片方だけ当たりは題の種類 (打たない箱・帯の頭) より先に色だけ表の halfHit の color (外れの赤、view H2)、ほかは結果の種類の色 */
export function kindRgbOf(drawn: TreeDoc, b: TreeBox): string {
  const c = bothPartOf(drawn, b) ? BOX_LOOK.halfHit.color : undefined;
  return OUT_RGB[c ?? b.out];
}

/** 枠の色 (TreeBox の rgb): 失敗 > 完成 > 予見 > 種類の色 */
export function boxRgbOf(drawn: TreeDoc, b: TreeBox, st: { done: boolean; foresee: boolean }): string {
  return b.done === "fail" ? STATE_RGB.fail : st.done ? STATE_RGB.done : st.foresee ? STATE_RGB.foresee : kindRgbOf(drawn, b);
}
