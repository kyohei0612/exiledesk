/**
 * tree-ess-clash-arrive.ts — エッセンス / 合金の箱に「同じ系統の MOD を持って着いて打てない品」が着きうるか (S-33e2)。
 * 着きうる品 = この箱へ着くほかの形 (代表と alts) と、親の手をその代表に当てたエンジンの枝のうちこの箱へ行く物 (回す・配置と同じ行き先 boxOutcomeOf → outBoxOf)。
 * 打てないかは tree-ess-clash の clashOn (エンジンの E-56) 1 つ = 箱を出す決めと送り先が同じ。実際に着きうる品だけで見るので誰も来ない箱は出さない。
 * 重い順の一番上を返す (「打てない」の箱の見本 = tree-frame・要るかの決め = tree-ess-clash-sync)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import type { TreeDoc } from "./tree-model";
import { boxOutcomeOf } from "./tree-outcome";
import { outBoxOf } from "./tree-shape";
import { stepOutsShared } from "./tree-step-memo";
import { engineOmens } from "./tree-hands";
import { aimsOf } from "./tree-sample";
import { clashOn } from "./tree-ess-clash";
import { carryEleNos } from "./tree-miss";

/** エッセンス / 合金の箱 id に打てない品が着きうれば、その品 (無ければ null)。parent = 親の箱の代表 (品と ☑ の印)、items = この箱の代表とほかの形 */
export function clashArriveOf(data: PatchData, doc: TreeDoc, id: string, parent: { item: StageItem; aimed: ReadonlySet<string> } | undefined, items: readonly StageItem[]): StageItem | null {
  const b = doc.boxes[id], ess = b?.hand?.currency;
  if (!b || !ess) return null;
  const own = items.find((it) => clashOn(data, it, ess));
  if (own) return own;
  const p = b.parent ? doc.boxes[b.parent] : undefined;
  if (!p?.hand || !parent) return null;
  const r = stepOutsShared(data, parent.item, p.hand.currency, engineOmens(p.hand));
  if (!Array.isArray(r)) return null;
  const aims = aimsOf(data, doc);
  for (const o of [...r].sort((x, y) => y.p - x.p)) {
    if (o.void || !clashOn(data, o.item, ess)) continue;
    carryEleNos(data, doc, parent.item, o.item); // 「いずれか」の番号の印を写してから分ける (配置・回すと同じ、S-10h2 ⑥)
    if (outBoxOf(data, doc, p, boxOutcomeOf(data, doc, p, parent.item, o.item, aims, parent.aimed), o.item) === id) return o.item;
  }
  return null;
}
