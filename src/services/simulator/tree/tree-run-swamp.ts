/**
 * tree-run-swamp.ts — 100 人回しの「沼った場所」の数え (S-72、11-23 オーナー「ここで沼ってるわけではなくてここに来る前の過程で沼ってるって話でしょこれ」→ 案 ア)。
 * 沼った場所 = 上限に届いた人を一番多く前の段へ戻した元の手の箱 (戻される元)。前の段へ戻されない人は最後の方で一番多く通った箱 (前の決め)。
 * 戻された先で一番多く打ち直した箱には、戻される元から戻された回数 (沼った人 1 人あたり) を分けて持つ (redo)
 */
import type { TreeDoc } from "./tree-model";
import { RESTART } from "./tree-shape";

/** 打ち直した箱 → 戻される元・その人数・戻された回数の合計 */
export type SwampRedo = Record<string, { from: string; n: number; times: number }>;
interface Walker { end: string; visits: readonly { box: string; pass?: true }[] }

/** 箱の段 (スタート = 1 段目、S-141) */
export const depthOf = (doc: TreeDoc, id: string): number => { let n = 0; for (let b = doc.boxes[id]; b?.parent; b = doc.boxes[b.parent]) n++; return n + 1; };

/**
 * ↩ の箱 z から戻り先 t へ戻った時の戻される元: z から木を親へたどり、t の段より深い所で一番前の段の「外れ」「狙いが消えた」の結果の箱の親 (その手の箱)。
 * 無ければ z の親。戻される元が t と同じ (同じ手の打ち直し)・t が戻される元より前の段でない時は戻りに数えないので null
 */
export function backOrigin(doc: TreeDoc, z: string, t: string): string | null {
  const dt = depthOf(doc, t);
  let from: string | null = doc.boxes[z]?.parent ?? null;
  for (let id: string | null | undefined = doc.boxes[z]?.parent; id && doc.boxes[id] && id !== t && depthOf(doc, id) > dt; id = doc.boxes[id]!.parent) {
    const b = doc.boxes[id]!;
    if ((b.out === "junk" || b.out === "lost") && b.parent) from = b.parent;
  }
  // 戻り先が戻される元より前の段の時だけ戻り (同じ段の隣の箱へ移る・先の段へ進むのは戻りでない)
  return from && from !== t && depthOf(doc, from) > dt ? from : null;
}

/** 上限に届いた人の沼った場所 (loopAt) と、打ち直した箱の戻された回数 (redo) */
export function swampOf(doc: TreeDoc, people: readonly Walker[]): { loopAt: Record<string, number>; redo: SwampRedo } {
  const loopAt: Record<string, number> = {}, redo: SwampRedo = {};
  const tops: Record<string, Record<string, { n: number; times: number }>> = {};
  for (const p of people) {
    if (p.end !== "capped") continue;
    // 最後の方で一番多く通った箱 (打ち直した箱)
    const tally = new Map<string, number>();
    for (const v of p.visits.slice(-200)) tally.set(v.box, (tally.get(v.box) ?? 0) + 1);
    const last = [...tally].sort((a, z) => z[1] - a[1])[0]?.[0];
    // 前の段へ戻された回数を戻される元ごとに (戻り先の段も持つ)
    const jumps = new Map<string, number[]>();
    for (let i = 0; i < p.visits.length - 1; i++) {
      const v = p.visits[i]!, b = doc.boxes[v.box];
      if (!b?.back || v.pass) continue;
      const t = b.back === RESTART ? "start" : doc.boxes[b.back] ? b.back : p.visits[i + 1]!.box;
      const o = backOrigin(doc, v.box, t);
      if (o) { const a = jumps.get(o) ?? []; a.push(depthOf(doc, t)); jumps.set(o, a); }
    }
    const top = [...jumps].sort((a, z) => z[1].length - a[1].length)[0];
    const at = top?.[0] ?? last;
    if (!at) continue;
    loopAt[at] = (loopAt[at] ?? 0) + 1;
    // 打ち直した箱は戻される元より前の段の時だけ (戻された先。深い箱で最後に回っていた人には付けない)
    if (top && last && last !== top[0] && depthOf(doc, last) < depthOf(doc, top[0])) {
      const dl = depthOf(doc, last), times = top[1].filter((d) => d <= dl).length;
      if (times) { const r = ((tops[last] ??= {})[top[0]] ??= { n: 0, times: 0 }); r.n++; r.times += times; }
    }
  }
  for (const [box, by] of Object.entries(tops)) { const best = Object.entries(by).sort((a, z) => z[1].n - a[1].n)[0]; if (best) redo[box] = { from: best[0], ...best[1] }; }
  return { loopAt, redo };
}

/** 打ち直した箱の札の数 (沼った人 1 人あたりの戻された回数) と戻される元の段 */
export function redoLine(doc: TreeDoc, redo: SwampRedo | undefined, box: string): { step: number; per: number } | null {
  const r = redo?.[box];
  return r && r.n ? { step: depthOf(doc, r.from), per: Math.max(1, Math.round(r.times / r.n)) } : null;
}
