/**
 * tree-last-one.ts — 消去の結果の箱の戻り方 (スイッチ annulBack、S-28n・S-51d)。
 * 前の「消去の一番下の段は自動で戻さない」(スイッチ lastOneHand、end D12 の前の形) は撤回して消した (11-28)。
 */
import { effectOf } from "./tree-hands";
import type { TreeDoc } from "./tree-model";

/**
 * (end D12・D4、S-51d の例外) 消去の結果の箱に人が置いた手か = 別の道でも手の違う幹へ畳まない (2 箱で残す)。
 * オーナー 11-28「C 戻るなら2箱やな最後の戻る手の札と枠が表示されてればそこ変えても崩れんからな他」。
 * (S-28n ④、0.1.845 で本番入り) どの手でも、↩ の箱に人が置き替えた手 (印 ownBack) も同じに残す
 */
export function ownAnnulOut(doc: TreeDoc, id: string): boolean {
  const b = doc.boxes[id], h = b?.parent ? doc.boxes[b.parent]?.hand : null;
  if (!b?.hand || b.autoAnnul) return false;
  return (!!h && effectOf(h.currency) === "remove") || !!b.ownBack;
}

/** (S-28n ④) 人が手を置く前に、その箱が ↩ の箱 (手が無く戻り先を持つ結果の箱) なら印 ownBack を付ける。手を置いた後の S-51d のまとめ (applyPick の foldAround) より前に要る */
export function markOwnBack(doc: TreeDoc, id: string): void {
  const b = doc.boxes[id];
  if (b && b.parent && !b.hand && b.back && b.back !== "match" && b.back !== "restart") b.ownBack = true;
}
