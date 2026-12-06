/**
 * tree-run-swamp.ts — 100 人回しの「沼った場所」と「完成率が低い訳」の数え (S-72・S-72g)。
 * 沼った場所 = 上限に届いた人を前の段へ戻した元の手の箱 (戻される元) のうち、戻された後にその段より前で打ち直した手の数が一番多い物
 * (11-23 オーナー「アとウで分かりやすく書いてくれ完成率が低い理由というか」。前は戻された回数で選び、3 段目の安い戻りが 9 段目の重い戻りに勝った)。
 * 同じ段・同じ手の箱 (☑ の違う兄弟の箱など) は 1 つにまとめて数え、その中で一番多く通った箱を札の箱にする。
 * 戻された先で一番多く打ち直した箱 (まとめた物) には、その手の数 (沼った人 1 人あたり) と、その手で当たりの箱へ行った割合を持つ (redo)
 */
import type { TreeDoc } from "./tree-model";
import { RESTART } from "./tree-shape";
import { flag, type Flag } from "../../../web/release-flags";

/** 打ち直した箱 → 戻される元・その人数・打ち直した手の数の合計・その箱の手を打った回数と当たりの箱へ行った回数 (100 人全員) */
export type SwampRedo = Record<string, { from: string; n: number; hands: number; tries: number; hits: number }>;
/** 完成率が低い訳 (S-72g): 上限に届いた人の内訳と、その人たちの手の一番多い箱 (まとめた物) */
export interface LowWhy {
  /** 手の数の上限で止まった人・お金の上限で止まった人 */
  steps: number; money: number;
  /** 手の上限 (手) とお金の上限 (神)、手の上限で止まった人が使ったお金の平均 ÷ お金の上限 */
  capSteps: number; capDiv: number; moneyShare: number;
  /** 上限に届いた人の手の一番多い箱 (札の箱)・その手の割合 (0〜1)・その箱の手で当たりの箱へ行った回数と打った回数 (100 人全員) */
  top: { box: string; share: number; tries: number; hits: number } | null;
}
interface Walker { end: string; cost: number; visits: readonly { box: string; pass?: true }[] }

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

/** (run D5b) ↩ の箱 z が戻り先 t の下にあり、z から t までの一番前の「外れ」「狙いが消えた」の結果の箱の親が t (= t の手の打ち直し) か */
function selfRetry(doc: TreeDoc, z: string, t: string): boolean {
  let from: string | null = doc.boxes[z]?.parent ?? null, id: string | null | undefined = from;
  for (; id && doc.boxes[id] && id !== t; id = doc.boxes[id]!.parent) { const b = doc.boxes[id]!; if ((b.out === "junk" || b.out === "lost") && b.parent) from = b.parent; }
  return id === t && from === t;
}

/** まとめの鍵: 手のある箱は 段 + 手 (カレンシーとお告げ)、ほかは箱そのもの */
const groupOf = (doc: TreeDoc, id: string): string => { const h = doc.boxes[id]?.hand; return h ? `${depthOf(doc, id)}|${h.currency}|${[...(h.omens ?? [])].sort().join()}` : id; };
/** 手を打った来訪か (手のある箱に着いて、次の来訪がある = 打った。形合わせで通っただけの来訪は数えない) */
const castAt = (doc: TreeDoc, p: Walker, i: number): boolean => !p.visits[i]!.pass && !!doc.boxes[p.visits[i]!.box]?.hand && i < p.visits.length - 1;
const add = (m: Map<string, number>, k: string, n = 1): void => { m.set(k, (m.get(k) ?? 0) + n); };
const topOf = (m: Map<string, number>): string | undefined => [...m].sort((a, z) => z[1] - a[1])[0]?.[0];

/** 上限に届いた人の沼った場所 (loopAt)・打ち直した箱 (redo)・完成率が低い訳 (lowWhy) */
export function swampOf(doc: TreeDoc, people: readonly Walker[], cap: { div: number; steps: number }): { loopAt: Record<string, number>; redo: SwampRedo; lowWhy: LowWhy | null } {
  const capped = people.filter((p) => p.end === "capped");
  const self = flag("swampSelf" as Flag); // (run D5b) 同じ箱への打ち直しも数える
  // 段とまとめの鍵は箱ごとに 1 回だけ (来訪は 1 人 2 万を超える)
  const gm = new Map<string, string>(), dm = new Map<string, number>();
  const grp = (id: string): string => gm.get(id) ?? (gm.set(id, groupOf(doc, id)), gm.get(id)!);
  const dep = (id: string): number => dm.get(id) ?? (dm.set(id, depthOf(doc, id)), dm.get(id)!);
  // まとめの札の箱 = まとめの中で上限に届いた人が一番多く手を打った箱
  const byBox = new Map<string, number>();
  for (const p of capped) for (let i = 0; i < p.visits.length; i++) if (castAt(doc, p, i)) add(byBox, p.visits[i]!.box);
  const headOf = new Map<string, string>();
  for (const [id] of [...byBox].sort((a, z) => z[1] - a[1])) if (!headOf.has(grp(id))) headOf.set(grp(id), id);
  const head = (g: string): string => headOf.get(g) ?? g;
  const loopAt: Record<string, number> = {};
  const tops = new Map<string, Map<string, { n: number; hands: number }>>();
  for (const p of capped) {
    // 戻される元 (まとめ) ごとに、戻された後その段より前で打ち直した手の数と、打ち直した箱 (まとめ) ごとの手の数
    const byFrom = new Map<string, number>(), redoBy = new Map<string, Map<string, number>>();
    for (let i = 0; i < p.visits.length - 1; i++) {
      const v = p.visits[i]!, b = doc.boxes[v.box];
      if (!b?.back || v.pass) continue;
      const t = b.back === RESTART ? "start" : doc.boxes[b.back] ? b.back : p.visits[i + 1]!.box;
      const o = backOrigin(doc, v.box, t);
      // (run D5b、スイッチ swampSelf) 外れて同じ手の箱へ ↩ = その箱の打ち直し 1 手 (前は戻りに数えず、何万回の打ち直しより 1 回の前の段への戻りが勝った)
      if (!o && self && doc.boxes[t]?.hand && selfRetry(doc, v.box, t)) {
        const g = grp(t); add(byFrom, g); add(redoBy.get(g) ?? redoBy.set(g, new Map()).get(g)!, g);
        continue;
      }
      if (!o) continue;
      const g = grp(o), d = dep(o);
      add(byFrom, g, 0);
      // 戻される元の段 (以上) の手の箱へ着くまで = 打ち直し (結果の箱・↩ の箱は手が無いので通るだけ)
      for (let k = i + 1; k < p.visits.length; k++) {
        if (!castAt(doc, p, k)) continue;
        if (dep(p.visits[k]!.box) >= d) break;
        add(byFrom, g); add(redoBy.get(g) ?? redoBy.set(g, new Map()).get(g)!, grp(p.visits[k]!.box));
      }
    }
    const from = topOf(byFrom);
    if (from === undefined) {
      // 前の段へ戻されない人: 最後の方で一番多く手を打った箱 (まとめ)
      const tally = new Map<string, number>();
      for (let i = Math.max(0, p.visits.length - 200); i < p.visits.length; i++) if (castAt(doc, p, i)) add(tally, grp(p.visits[i]!.box));
      const g = topOf(tally) ?? (p.visits.at(-1) ? grp(p.visits.at(-1)!.box) : undefined);
      if (g !== undefined) loopAt[head(g)] = (loopAt[head(g)] ?? 0) + 1;
      continue;
    }
    loopAt[head(from)] = (loopAt[head(from)] ?? 0) + 1;
    const rg = redoBy.get(from), r = rg && topOf(rg);
    if (r !== undefined) { const by = tops.get(head(r)) ?? tops.set(head(r), new Map()).get(head(r))!; const x = by.get(head(from)) ?? { n: 0, hands: 0 }; x.n++; x.hands += rg!.get(r)!; by.set(head(from), x); }
  }
  // 当たりの割合は 100 人全員で数える (そのまとめの箱の手を打った回数と、次に当たりの箱 (その箱の子) へ行った回数)
  const odds = (g: string): { tries: number; hits: number } => {
    let tries = 0, hits = 0;
    for (const p of people) for (let i = 0; i < p.visits.length - 1; i++) {
      const id = p.visits[i]!.box;
      if (!castAt(doc, p, i) || grp(id) !== g) continue;
      tries++;
      const nx = doc.boxes[p.visits[i + 1]!.box];
      if (nx?.parent === id && nx.out === "hit") hits++;
    }
    return { tries, hits };
  };
  const redo: SwampRedo = {};
  for (const [box, by] of tops) { const best = [...by].sort((a, z) => z[1].n - a[1].n)[0]; if (best) redo[box] = { from: best[0], ...best[1], ...odds(grp(box)) }; }
  return { loopAt, redo, lowWhy: capped.length ? lowWhyOf(doc, capped, cap, byBox, head, odds) : null };
}

function lowWhyOf(doc: TreeDoc, capped: readonly Walker[], cap: { div: number; steps: number }, byBox: Map<string, number>, head: (g: string) => string, odds: (g: string) => { tries: number; hits: number }): LowWhy {
  // 手の上限か / お金の上限か (回しの本体と同じ判定: お金が上限を超えた人はお金、ほかは手)
  const money = capped.filter((p) => p.cost > cap.div), stepsP = capped.filter((p) => p.cost <= cap.div);
  const byGroup = new Map<string, number>();
  for (const [id, n] of byBox) add(byGroup, groupOf(doc, id), n);
  const all = [...byGroup.values()].reduce((a, n) => a + n, 0), g = topOf(byGroup);
  return {
    steps: stepsP.length, money: money.length, capSteps: cap.steps, capDiv: cap.div,
    moneyShare: stepsP.length && cap.div > 0 ? stepsP.reduce((a, p) => a + p.cost, 0) / stepsP.length / cap.div : 0,
    top: g !== undefined && all ? { box: head(g), share: byGroup.get(g)! / all, ...odds(g) } : null,
  };
}

/** 打ち直した箱の札の数 (沼った人 1 人あたりの手の数・約何回に 1 回当たりの箱へ行ったか) と戻される元の段 */
export function redoLine(doc: TreeDoc, redo: SwampRedo | undefined, box: string): { step: number; per: number; oneIn: number | null } | null {
  const r = redo?.[box];
  return r && r.n ? { step: depthOf(doc, r.from), per: Math.max(1, Math.round(r.hands / r.n)), oneIn: r.hits ? Math.max(1, Math.round(r.tries / r.hits)) : null } : null;
}
