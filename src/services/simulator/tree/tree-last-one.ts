/**
 * tree-last-one.ts — 消去の一番下の段 = 消せる MOD が最後の 1 つになった結果の箱 (S-28m、スイッチ lastOneHand)。
 * オーナー 11-28「消去のオーブの一番↓の段はルールに則り自動で戻らず必ず手の札を自分で決める」「フラクチャー消去だけやないけどね…普通にフラクチャーなしでもよ、最後の1枠は自動で戻らないようにする」。
 * この箱は自動の ↩ (S-50e・S-28g ①・手の無い箱へのまとめ idealJoin) の行き先を探さず、人が次の手を置く (未設定に数える)。
 * 置いた手が同じ枠の同じ手の箱と重なれば、今までどおり手の札だけ出して同じ枠へ戻る (S-51 の同じ手なら戻る・S-51d)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { flag, type Flag } from "../../../web/release-flags";
import { effectOf } from "./tree-hands";
import { sameAimMod } from "./tree-hand-core";
import type { TreeDoc } from "./tree-model";

/** (スイッチ lastOneHand。表 FLAGS の行はデザインの持ち場なので足すまで as Flag で読む) */
export const lastOneOn = (): boolean => flag("lastOneHand" as Flag) && !annulBackOn();

/**
 * (スイッチ annulBack、S-28m の撤回・S-51d) 消去の一番下の段も前のように自動の ↩ で戻す (オーナー 11-28「消去は前の仕様に戻して欲しいかも。自動で最後の一手までも戻すやり方」)。
 * 人が置いた手は残す (「1アやな、他も変えるとループするし変えたら」)
 */
export const annulBackOn = (): boolean => flag("annulBack" as Flag);

/**
 * (スイッチ annulBack、S-51d の例外) 消去の結果の箱に人が置いた手か = 別の道でも手の違う幹へ畳まない (2 箱で残す)。
 * オーナー 11-28「C 戻るなら2箱やな最後の戻る手の札と枠が表示されてればそこ変えても崩れんからな他」
 */
export function ownAnnulOut(doc: TreeDoc, id: string): boolean {
  const b = doc.boxes[id], h = b?.parent ? doc.boxes[b.parent]?.hand : null;
  return !!b?.hand && !b.autoAnnul && !!h && effectOf(h.currency) === "remove";
}

/**
 * 箱 id が消去の手の結果で、見本の品の消せる MOD (✦ と、その消去の残したい MOD を引く) が 1 つ以下か。
 * 数え方は消去の続きの止まり (S-28g ①、tree-annul-chain) と同じ
 */
export function isLastOne(data: PatchData, doc: TreeDoc, id: string, item: StageItem | null | undefined): boolean {
  if (!item || !lastOneOn()) return false;
  const b = doc.boxes[id], h = b?.parent ? doc.boxes[b.parent]?.hand : null;
  if (!h || effectOf(h.currency) !== "remove") return false;
  const kept = (modId: string): boolean => (h.keep ?? []).some((a) => sameAimMod(data, a, { modId, tier: 1 }));
  return [...item.prefixes, ...item.suffixes].filter((m) => !m.fractured && !kept(m.modId)).length <= 1;
}
