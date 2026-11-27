/**
 * tree-run-cost.ts — 100 人回しの結果を、回した時と違うベースの値段で足し直す (回し直さない、10-25 オーナー)。tree-run.ts から分けた (500 行の上限、S-71i)
 */
import type { TreeRunResult } from "./tree-run";

type BoxStat = TreeRunResult["boxes"][string];
export function withStartCost(r: TreeRunResult, startCost: number): TreeRunResult {
  const d = startCost - r.startCost;
  if (!d || !r.persons) return r;
  const persons = r.persons.map((p) => ({ ...p, cost: p.cost + d * (1 + p.restarts + (p.redo ?? 0)) }));
  const total = persons.reduce((a, p) => a + p.cost, 0);
  const costs = persons.filter((p) => p.done).map((p) => p.cost).sort((a, b) => a - b);
  const q = (p: number): number => (costs.length ? costs[Math.min(costs.length - 1, Math.floor(p * costs.length))]! : NaN);
  const boxes: Record<string, BoxStat> = {};
  for (const [id, b] of Object.entries(r.boxes)) boxes[id] = { ...b, costIn: b.visits ? b.costIn + d : b.costIn, ...(b.redoItems ? { spend: b.spend + d * b.redoItems, redo: (b.redo ?? 0) + d * b.redoItems } : {}) };
  return {
    ...r, startCost, persons, boxes,
    perItem: r.finished ? total / r.finished : NaN,
    meanFinished: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : NaN,
    median: q(0.5), p90: q(0.9), p10: q(0.1),
  };
}
