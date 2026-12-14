/**
 * tree-pre10.ts — 1.0 より前のレシピ (recipe C12〜C16、スイッチ pre10View。オーナー 12-14「1.0以前のレシピは見るだけでいい」
 * 「編集しようとしたら新しいバージョンで組み直す… それクリックしたらやり直しさせたらええよ」)。
 * 見分けは tree-built の isPre10。印の木を触る口はどれも renewOld を通る (use-tree の edit・手 / 狙い / 分かれ目の窓 tree-old-recipe・100 人回す TreeRunBar) ので、
 * renewOld の頭で止めて案内の窓 (TreePre10Ask) を出す。窓の「新しい版で組み直す」と帯のボタンは、同じ品と狙いのまま木を初めから (freshOf)。1 つ戻すで見ていた木へ戻れる
 */
import { ref } from "vue";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { isPre10 } from "../../../services/simulator/tree/tree-built";
import { newTree } from "../../../services/simulator/tree/tree-model-start";
import { flag } from "../../../web/release-flags";
import type { TreeRecipe } from "../../../state/simulator/tree-recipes";

/** 案内の窓を出している */
export const pre10Ask = ref(false);
/** スイッチが入っていて 1.0 より前のレシピの木 */
export const pre10On = (d: TreeDoc): boolean => flag("pre10View") && isPre10(d);
/** (recipe C13) 1.0 より前のレシピなら組み直しの代わりに案内を出して true (呼んだ側は何もしない) */
export function stopPre10(d: TreeDoc): boolean {
  if (!pre10On(d)) return false;
  pre10Ask.value = true;
  return true;
}
/**
 * (recipe C14) 同じ品と狙いのまま初めからの木: 木の前提 (ベース・Lv・始まりの形・完成形の設定・狙い・エンジンの設定・メモ・タブの名前) は残し、
 * スタートの箱の手から下と、写し・古い印・デイリーの提出の数・打ち方の一覧は持ち越さない (白紙に戻す use-tree の reset と同じ残し方)
 */
export function freshOf(d0: TreeDoc): TreeDoc {
  const d = JSON.parse(JSON.stringify(d0)) as TreeDoc;
  const st = d.boxes.start ?? newTree(d.base, d.itemLevel).boxes.start!;
  delete d.built; delete d.oldBuilt; delete d.pre10; delete d.dailyPast; delete d.builtZ; delete d.picks; delete d.orphans; delete d.droppedOld; delete d.midDropped;
  st.hand = null; st.outs = []; st.back = null; st.done = null; delete st.split;
  d.boxes = { start: st };
  return d;
}
/** ゲーム 1.0 の出し (v1.0.0 の commit 4de2dbb61 = 2026-12-12 00:46 JST) */
const AT_10 = 1797003973000;
/**
 * (recipe C16) 写しの無い保存 (11-10 より前の保存・大きすぎる木) は組み方の版で見分けられないので、保存の時刻 (更新) が 1.0 の出しより前なら
 * 開いた木に印 pre10 を付ける (オーナー 12-14「どちらもおすすめで」)。開く木がそのレシピの保存そのものの時だけ (共有 URL・デイリー・下書きは付けない)
 */
export function pre10Mark(d: TreeDoc, rec: TreeRecipe | null, tree: TreeDoc): TreeDoc {
  if (flag("pre10View") && rec && rec.tree === tree && !tree.built && !tree.oldBuilt && !tree.dailyPast && rec.updatedAt < AT_10) d.pre10 = 1;
  return d;
}
