/**
 * tree-outs-kind.ts — 手を置いた時の結果の箱の数え (tree-outcome の possibleOutsIn) で、出うる結果を「箱の種類を決める物」でまとめ、まとまりごとに 1 本だけ仕分ける
 * (sim-rules-hand A9b、スイッチ outsByKind。オーナー 12-06 夜「箱作るだけやん下にゆーて何通りも何千通りも通る意味が分からない」)。
 * 偉大なる高貴なお告げは 2 つ付く組み合わせで 6,954 通り (ふつうの高貴は 107 通り) になり、1 通りずつ仕分けて 1.5 秒ほど固まっていた。
 *
 * まとめの鍵 (打った後の品の MOD の並び。打つ前からある MOD はその場所の番号、新しく付いた・変わった MOD は下の札):
 *   側・印 (クラフト・冒涜・フラクチャー)・狙いへの当たり方 (札ごとに当たる / 当たらない)・系統 (狙い・元素耐性・打つ前の品にある系統だけ。ほかの系統は「その他」) と modId。
 *   段 (ティア) と数値は鍵に入れない = 当たり方が同じなら段の違いで箱は変わらない。消えた MOD は打つ前の場所の番号。
 * まとめない (今までどおり 1 通りずつ): 結果が少ない・未発現が付く手 (骨)・削減の手や削減の枠のある木 (外れの MOD レベルで枠が分かれる)・
 *   塞ぐ MOD (hand G8) や低ティアの箱 (box A2) の下 (その MOD の残り方を見る)。確率はここでは数えない (箱の一覧だけ。割合は回す時に人を数える)
 */
import { ANY_ELE_FAMILIES, unrevealedOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import type { StepOutcome } from "../sim-engine/outcomes";
import { flag } from "../../../web/release-flags";
import { modHits } from "./tree-hit";
import { missAims } from "./tree-miss";
import type { Aim, Hand, TreeDoc } from "./tree-model";
import { isWhittleHand, lvPart } from "./tree-whittle";
import { clashStayKey } from "./tree-ess-clash";
import { lowTierStayKey } from "./tree-low-tier";
import { keptAimsOf } from "./tree-keep";

/** これより少ない結果はまとめない (1 通りずつでも軽い) */
const KIND_MIN = 64;
/** 前と後の突き合わせ (scripts の見張り) だけが止める */
let forcedOff = false;
export const setOutsByKindOff = (off: boolean): void => { forcedOff = off; };

/** まとめてよい木か (削減の手・削減の枠が無い) */
const noWhittle = (doc: TreeDoc): boolean => Object.values(doc.boxes).every((b) => !isWhittleHand(b.hand) && !lvPart(b.junkKey));

/**
 * 出うる結果 outs のうち、箱の種類を決める物が違う代表だけ (並びは元のまま)。まとめない時は null = 呼ぶ側が全部を仕分ける。
 * aims・extra = 呼ぶ側が当たりに数える札 (木の狙い・手の ☑)
 */
export function kindReps(data: PatchData, doc: TreeDoc, boxId: string, h: Hand, it: StageItem, outs: readonly StepOutcome[], aims: readonly Aim[], extra: readonly Aim[]): StepOutcome[] | null {
  if (forcedOff || !flag("outsByKind") || outs.length < KIND_MIN) return null;
  const b = doc.boxes[boxId];
  if (!b || isWhittleHand(h) || !noWhittle(doc)) return null;
  if (outs.some((o) => unrevealedOf(o.item))) return null;
  if (clashStayKey(data, doc, b, it, it) !== undefined || lowTierStayKey(data, doc, b, it, it) !== undefined) return null;
  const x = missAims(data, [...aims, ...extra, ...(doc.memoAims ?? []), ...(keptAimsOf(data, doc, h) ?? [])]);
  const before = [...it.prefixes, ...it.suffixes];
  const fams = new Set<string>([...ANY_ELE_FAMILIES, ...before.map((m) => m.family), ...x.targets.map((t) => data.mods.get(t.modId)?.family ?? "")]);
  // 打つ前からある MOD = 中身 (modId・段・側・印・数値) が同じ MOD (数え上げの控えは同じ中身の別の品から作った結果なので、物の同じかでは見ない)
  const marks = (m: StageMod): string => `${m.crafted ? 1 : 0}${m.desecrated ? 1 : 0}${m.fractured ? 1 : 0}${m.abyssMark ? 1 : 0}${m.rune ?? ""}${m.convertedBy ?? ""}${m.convertedFrom ? 1 : 0}${m.sanctify ? 1 : 0}`;
  const sigOf = (m: StageMod): string => `${m.modId}|${m.tierIndex}|${m.side}|${marks(m)}|${m.values.join("/")}`;
  const at = new Map<string, number>(before.map((m, i) => [sigOf(m), i]));
  const memo = new Map<StageMod, string>();
  const tagOf = (m: StageMod): string => {
    let s = memo.get(m);
    if (s !== undefined) return s;
    const i = at.get(sigOf(m));
    if (i !== undefined) s = `=${i}`;
    else {
      const hits = x.targets.map((t) => (modHits(m, t, x.opts) ? "1" : "0")).join("");
      s = `${m.side}|${marks(m)}|${fams.has(m.family) ? `${m.family}/${m.modId}` : "*"}|${hits}`;
    }
    memo.set(m, s);
    return s;
  };
  const seen = new Set<string>(), reps: StepOutcome[] = [];
  for (const o of outs) {
    const k = `${[...o.item.prefixes, ...o.item.suffixes].map(tagOf).join(",")}#${o.removed.map(tagOf).join(",")}`;
    if (seen.has(k)) continue;
    seen.add(k);
    reps.push(o);
  }
  return reps;
}
