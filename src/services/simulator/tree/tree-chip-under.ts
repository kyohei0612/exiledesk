/**
 * tree-chip-under.ts — 手の札の下の枠に出す札の種類を 1 か所で決める (S-142s2、スイッチ backUnder)。
 * 11-26 オーナー「札は全部下ruleで統一させてくれ散らばってたら１管理にまとめて」。
 * 画面の文は views の tree-chip-tags (この種類に文を付けるだけ)。段の間の広げ (tree-row-tops の rowLayout) もここを見る。
 * 乗せた時だけ札の上に出る説明 (行き先は同じ枠へ・↩ 前の段へ戻る) は札に数えない (オーナー「その際は外しておk」)。
 */
import type { Hand, TreeBox, TreeDoc } from "./tree-model";
import { holdsAt } from "./tree-foresee";
import { isRevealHand, veilKeep, veilPick } from "./tree-veil";
import { CATALYSING, isCatalyst } from "./tree-hands";
import { parseRuneKey } from "../../craft-stage/engine";
import { isWhittleHand, lvPart, type LvClass } from "./tree-whittle";
import { backTargets } from "./tree-strip-fold";
import { flag, type Flag } from "../../../web/release-flags";

/** 並び: ▼ 低い / ＝ 同じ / ▲ 高い → 持つ → 狙い無し → ルーン → ↩ n 段目へ */
export type UnderKind = "lane" | "hold" | "free" | "rune" | "note" | "back";
/**
 * (スイッチ boxHandOff、開発版だけ) 箱の一番下の「→ 次の手」の行を出さない (オーナー 11-29「枠には何も表示しなくて良さそうだね」)。
 * その行にしか出ていなかった手の付け足しは手の札の下の札 note に寄せる (noteParts)
 */
export const boxHandOff = (): boolean => flag("boxHandOff" as Flag);
/** 箱の下の行にしか出ていなかった手の付け足し (tree-names の handTail・handLines と同じ見分け): 触媒のお告げの前のカタリスト・残す MOD・品質を最大まで・骨の発現・打たない */
export type NotePart = "cat" | "keep" | "max" | "reveal" | "skip";
export const noteParts = (h: Hand | null): NotePart[] => {
  if (!h || !boxHandOff()) return [];
  const out: NotePart[] = [];
  if (h.noUse) out.push("skip");
  if (h.catalyst && h.omens.includes(CATALYSING)) out.push("cat");
  if (h.keep) out.push("keep");
  if (isCatalyst(h.currency)) out.push("max");
  if (veilPick(h) && !isRevealHand(h.currency) && !h.free && !veilKeep(h)) out.push("reveal");
  return out;
};
/** 下の枠の背 (札の倍率 CHIP_K を掛ける前の CSS の px: 字の行 16 + 札との間 4) */
export const TAG_ROW = 20;

/**
 * 削減の手 (削減のお告げ付き) で ☑ が無い = 当たりの箱が無い時も「狙い無し」(S-23。11-11 オーナー「狙い無しなら削減のカレンシーの枝の途中の枠に狙い無しってかかれるはず」)。
 * 削減の手は狙い無しの印 free を持たない作り (付く MOD を選べない手の表 FREE_EFFECTS の外) なので、前から札に出ていなかった
 */
export const whittleNoAim = (d: TreeDoc, id: string, h: Hand | null): boolean => {
  const b = d.boxes[id];
  return !!h && !h.free && isWhittleHand(h) && !!b?.outs.length && !b.outs.some((o) => d.boxes[o]?.out === "hit");
};

/** 下の枠に並べる札の種類 (lane = 削減の手前の枠の枝の組、backs = 札に畳んだ ↩ の戻り先の数) */
export const underKinds = (d: TreeDoc, id: string, h: Hand | null, o: { lane?: LvClass | null; backs?: number }): UnderKind[] => {
  const out: UnderKind[] = [];
  if (h) {
    if (o.lane) out.push("lane");
    if (holdsAt(d, id)) out.push("hold");
    if (h.free || veilKeep(h) || whittleNoAim(d, id, h)) out.push("free");
    if (parseRuneKey(h.currency)) out.push("rune");
    if (noteParts(h).length) out.push("note");
  }
  if (o.backs) out.push("back");
  return out;
};

/**
 * 段の間に足す高さ (スイッチ backUnder): 下の枠に札が出る手の札の段だけ、枠の背 + 札の行が 2 行以上の分 (手 + お告げの札は 1 行の見込みより背が高い)。
 * 3 行の札の下の枠が次の箱の上の札 (「打った後」など) に触れた (r/359LH0FP の 3 段目)。札の無い段は今のまま
 */
export const underGap = (d: TreeDoc, ids: readonly string[], chipK: number, chipY: number): number => {
  if (!flag("backUnder")) return 0;
  let backs: Map<string, string[]> | null = null;
  let gap = 0;
  for (const id of ids) {
    const b: TreeBox | undefined = d.boxes[id];
    if (!b?.hand) continue;
    backs ??= backTargets(d);
    const n = (backs.get(id) ?? []).filter((t) => d.boxes[t]).length;
    if (!underKinds(d, id, b.hand, { lane: lvPart(b.junkKey), backs: n }).length) continue;
    const rows = 1 + b.hand.omens.length, tall = rows > 1 ? Math.max(0, (6 + 18 * rows) * chipK - chipY) / 2 : 0; // 背の高い札は上下に半分ずつはみ出す
    gap = Math.max(gap, TAG_ROW * chipK + tall);
  }
  return Math.round(gap);
};
