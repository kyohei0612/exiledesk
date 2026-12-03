/**
 * tree-step-rows.ts — 段 = ツリーの左側の「n 段目」の数え (辞書 sim-dict の「段」・F-03、オーナー 12-03 決)。
 * 畳みの「同じ段 / 前の段 / 先」(sim-rules-view D13) も戻り方の文の「n 段目」(views の tree-fail の stepOf) もここを読む。
 * 画面の木は同じ流れの中で 1 回だけ数える (flowOnce、run F11)。返す物は呼ぶ側で書き換えない。
 * tree-row-tops (並べ方) と tree-strip-fold (畳み) の両方が使うので、import の輪を作らないよう別のファイルに置く
 */
import type { TreeBox, TreeDoc } from "./tree-model";
import { flowDepth, flowOnce } from "./tree-flow-once";

/**
 * 描かない箱 (ヒネコラのハズレの先頭へまとめた兄弟、tree-merge-open の mergedAway と同じ判定)。
 * 段の数えの元なので、ここだけは親の数 (flowDepth) で比べる (段で比べると数えが輪になる)
 */
export const awayBox = (d: TreeDoc, c: TreeBox | undefined): boolean =>
  !!c && !!c.merged && !!c.autoBack && !c.hand && !!c.back && !!d.boxes[c.back] && flowDepth(d, c.id) === flowDepth(d, c.back) && !!d.boxes[c.back]!.seen;

function rowsRaw(d: TreeDoc): Map<string, number> {
  const rows = new Map<string, number>();
  const down = (id: string, r: number): void => { if (rows.has(id) || !d.boxes[id] || awayBox(d, d.boxes[id])) return; rows.set(id, r); for (const k of d.boxes[id]!.outs) down(k, r + 1); };
  down("start", 0);
  return rows;
}
/** 箱ごとの行 (始まり = 0)。「n 段目」の数え (n = 行 + 1)。描かない箱は入らない */
export const depthRows = (d: TreeDoc): Map<string, number> => flowOnce("stepRows", d, null, () => rowsRaw(d));
/** 箱の段 (始まり = 0、「n 段目」の n − 1)。行に入らない箱 (描かない箱) は親の数 */
export const stepRow = (d: TreeDoc, id: string): number => depthRows(d).get(id) ?? flowDepth(d, id);
