/**
 * tree-last-one.ts — 消去の結果の箱の戻り方 (スイッチ annulBack、S-28n・S-51d)。
 * 前の「消去の一番下の段は自動で戻さない」(S-28m、スイッチ lastOneHand) は撤回して消した (11-28)。
 */
import { flag, type Flag } from "../../../web/release-flags";
import { effectOf } from "./tree-hands";
import type { TreeDoc } from "./tree-model";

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
