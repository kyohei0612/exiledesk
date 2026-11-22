/**
 * tree-drawn-bounds.ts — 木の外枠を描く箱だけで数える (S-147p、スイッチ drawnBounds。オーナー 11-23 案イ)。
 * 描く箱 = スタートから描く子 (drawnKids = 畳んだ消去の続き・完成まで隠す外れ・まとめた箱を外す) でたどれる箱 = 並べ (placeTree) が置く箱。
 * 描かない箱は並べが置かないので位置は古いまま (継ぎはぎの位置か 0,0) で、数えると外枠が見えない所まで広がり、全体を入れる倍率が小さくなっていた。
 * スイッチの外は今までどおり全部の箱 (boundsOf)
 */
import { BOX_H, BOX_W, boundsOf, type TreeBox, type TreeDoc } from "./tree-model";
import { drawnBoundsOn } from "./tree-model-layout";
import { drawnKids } from "./tree-row-tops";

export { drawnBoundsOn };

/** スタートからたどれる描く箱 (スタートが無い木は全部の箱) */
export function drawnBoxes(d: TreeDoc): TreeBox[] {
  if (!d.boxes.start) return Object.values(d.boxes);
  const seen = new Set<string>();
  const go = (id: string): void => { const b = d.boxes[id]; if (!b || seen.has(id)) return; seen.add(id); for (const k of drawnKids(d, b)) go(k); };
  go("start");
  return [...seen].map((id) => d.boxes[id]!);
}

/** 画面の外枠 (PC の全体を入れる倍率・縮める段、スマホの全体図)。スイッチの外は全部の箱 */
export function treeBounds(d: TreeDoc): { x: number; y: number; w: number; h: number } {
  if (!drawnBoundsOn()) return boundsOf(d);
  const bs = drawnBoxes(d);
  if (!bs.length) return boundsOf(d);
  const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
  return { x: x0, y: y0, w: Math.max(...bs.map((b) => b.x + BOX_W)) - x0, h: Math.max(...bs.map((b) => b.y + BOX_H)) - y0 };
}
