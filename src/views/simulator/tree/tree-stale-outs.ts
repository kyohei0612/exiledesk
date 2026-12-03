/**
 * tree-stale-outs.ts — 消去の手の「誰も来ない古い結果の箱」(end D12 ⑧、11-30 r/NKlPmvqo)。
 * 消去の結果の箱は手を置いた時の数え (possibleOutsOf) と、配置・↩ で着く人の洗い出し (fillMissOuts・addArrivedOuts) で足すが、足した後に木が変わって
 * その結果が起きなくなっても箱は残っていた (外す所が無かった)。作る人が順に組むと、組み直し (S-105) には無い箱 (例: 残したい MOD を決めた消去の
 * 「外れが消えた (プレフィックス側)」) が残り、その下に置いた手は開き直すと札の箱が無く外れた。
 * 古い結果の箱 = 人が置いた消去の手の結果の「外れが消えた / 狙いが消えた」で、① 配置でその箱へ行く枝が無い (代表も ↩ で着く人も来ない = nobranch)、
 * ② 今の数え (possibleOutsOf) にもその結果が無い物。整理 (end A11 ①) で、下に人の決めの無い物は消す。写しのまま開く時 (S-104b・S-104e) は、
 * 写しに古い結果の箱があれば写しを使わず今の決まりで組み直す (下の決めは recipe E10 の帯で数を出して外す)
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { frameOfDoc } from "../../../services/simulator/tree/tree-frame";
import { possibleOutsOf } from "../../../services/simulator/tree/tree-outcome";
import { holdDocSig } from "../../../services/simulator/tree/tree-sample";
import { lvPart } from "../../../services/simulator/tree/tree-whittle";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { humanBelow, isAnnulHand } from "./tree-annul-chain";

/** 古いかを見る結果の種類 (消去の結果。当たり・打った後は見ない) */
const GONE_OUTS: ReadonlySet<string> = new Set(["junkGone", "lost"]);
const keyOf = (out: string, junkKey: string | undefined): string => `${out}|${junkKey ?? ""}`;

/** 人が置いた消去の手の結果の箱のうち、誰も来ず今の数えにも無い物 (木の並びの順) */
export function staleAnnulOuts(data: PatchData, d: TreeDoc): string[] {
  const hands = Object.values(d.boxes).filter((b) => isAnnulHand(b.hand) && !b.autoAnnul && b.outs.some((o) => GONE_OUTS.has(d.boxes[o]?.out ?? "")));
  if (!hands.length) return [];
  const frames = frameOfDoc(data, d).frames;
  const out: string[] = [];
  for (const b of hands) {
    const own = frames.get(b.id);
    // 箱そのものに代表が無い (決まりで出せない・誰も来ない) 手は数えが当てにならないので見ない
    if (!own || own.note) continue;
    const cands = b.outs.filter((o) => { const c = d.boxes[o]; return !!c && GONE_OUTS.has(c.out) && !lvPart(c.junkKey) && frames.get(o)?.note === "nobranch"; });
    if (!cands.length) continue;
    const now = holdDocSig(d, () => possibleOutsOf(data, d, b.id, b.hand!), true);
    if (!now) continue;
    const have = new Set(now.map((e) => keyOf(e.out, e.junkKey)));
    for (const o of cands) if (!have.has(keyOf(d.boxes[o]!.out, d.boxes[o]!.junkKey))) out.push(o);
  }
  return out;
}

/** 整理 (end A11 ①): 下 (自分も) に人の決め (tree-annul-chain の humanBelow) の無い古い結果の箱を消す。消したら true */
export function dropStaleOuts(data: PatchData, d: TreeDoc): boolean {
  const ids = staleAnnulOuts(data, d).filter((id) => !humanBelow(d, id));
  for (const id of ids) {
    const p = d.boxes[id]?.parent ? d.boxes[d.boxes[id]!.parent!] : undefined;
    if (p) p.outs = p.outs.filter((o) => o !== id);
    drop(d, subtree(d, id));
  }
  return ids.length > 0;
}
