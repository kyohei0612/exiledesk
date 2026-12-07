/**
 * tree-card-outs.ts — 配置の枝分け (tree-frame の splitRaw) で、エンジンの札まとめの数え上げ (stepOutcomesByCard) へ渡す札を決める
 * (スイッチ outsByCard + splitByKind、sim-rules-hand A9e・後でやる 22 の仕上げ。オーナー 12-07「木は狙い MOD の付き方と外れ MOD の枝の付き方だけで作る」)。
 * 前 (A9d) は 1 本ずつ数えた行き先 (偉大なる高貴で数千本) を木の側で札 (kindMerged) にまとめていた。今は数える時から札ごと = 行き先は札の数だけ。
 * 札は kindMerged と同じ (tree-outs-kind の kindCards) なので、行き先の箱と箱ごとの割合は変わらない (代表の品 = 箱の見本は替わることがある、オーナー OK)。
 * 札でまとめない手・箱 (発現・ルーン・打たないエッセンス・数値の神・カタリスト・削減・塞ぐ MOD・低ティア) は null = 今の道 (outsOfMemo + kindMerged)。
 * 数え上げと割合の割り直しは tree-frame の outsOf (今の道と同じ所) がする
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { boxAims, type Aim, type TreeBox, type TreeDoc } from "./tree-model";
import { kindCards } from "./tree-outs-kind";
import { isCatalyst } from "./tree-hands";
import { essenceHold } from "./tree-hit";
import { runeSkip } from "./tree-rune-held";
import { isRevealHand } from "./tree-veil";
import { isDivineAim } from "./tree-divine";
import { isWhittleHand } from "./tree-whittle";

/** 箱 b の手を品 item に当てる時の札 (null = 札でまとめない、呼ぶ側は今の道) */
export function cardsFor(data: PatchData, doc: TreeDoc, b: TreeBox, item: StageItem, aims: readonly Aim[]): { card: (m: StageMod) => string; sig: string } | null {
  const h = b.hand;
  if (!h) return null;
  const key = h.currency;
  if (isRevealHand(key) || runeSkip(data, item, key) || essenceHold(data, item, key) || isDivineAim(h) || isCatalyst(key) || isWhittleHand(h)) return null;
  // 当たりに数える札 = 木の狙い + 子の当たりの箱の札 (kindMerged と同じ)
  const extra = b.outs.flatMap((id) => { const c = doc.boxes[id]; return c?.out === "hit" ? boxAims(c) : []; });
  return kindCards(data, doc, b.id, h, item, aims, extra);
}
