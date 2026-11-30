/**
 * tree-ess-clash-sync.ts — エッセンス / 合金を打つ箱の下の「<エッセンス> が打てない (同じ系統の MOD が付いている)」の枝 (S-33e2、鍵 ec:) をそろえる。
 * 整理 (S-201 ①) のたび・開いた時に、エッセンス / 合金の箱ごとに、同じ系統の MOD を持って打てない品が着きうれば (tree-ess-clash-arrive) 未設定の箱で足し、
 * 要らない物は人の決め (手・人が付けた ↩・完成 / 失敗) が無ければ消す。エッセンス / 合金でない手の下に残った物 (前の版) は決めがあっても消す。
 * オーナー 11-30「エッセンスをつける時にそのハズレMODを見て、枝を作る」「案 A」
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { frameOfDoc, type FrameTree } from "../../../services/simulator/tree/tree-frame";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { clashEssOf, clashKey, clashOn, isClashBox } from "../../../services/simulator/tree/tree-ess-clash";
import { clashArriveOf } from "../../../services/simulator/tree/tree-ess-clash-arrive";

/**
 * エッセンス / 合金の箱 id に同じ系統の MOD を持って打てない品が着きうるか (tree-ess-clash-arrive)。代表の出せない箱は見ない。
 * 代表そのものが打てない箱 (上の箱の選び直しで置けなくなった手) は箱を出さず、ほかの打てない手と同じ印と最終チェックの知らせ (S-107c、tree-frame-check の cantHandOf)
 */
function needed(data: PatchData, d: TreeDoc, id: string, fr: FrameTree): boolean {
  const f = fr.frames.get(id);
  if (!f || f.note || clashOn(data, f.item, d.boxes[id]!.hand!.currency)) return false;
  const pf = fr.frames.get(d.boxes[id]!.parent ?? "");
  return !!clashArriveOf(data, d, id, pf && !pf.note ? pf : undefined, f.alts ?? []);
}
/** 見る間は木を変えない。同じ木 (署名が同じ) なら覚えた答えを使う (見本・道の辿りは箱ごとに重い) */
const memo = new WeakMap<PatchData, Map<string, Map<string, string>>>();
/** 木を変えたら true */
export function syncEssClash(data: PatchData, d: TreeDoc): boolean {
  const m = memo.get(data) ?? memo.set(data, new Map()).get(data)!, sig = JSON.stringify(d);
  let want = m.get(sig);
  if (!want) {
    const fr = frameOfDoc(data, d);
    want = new Map();
    for (const b of Object.values(d.boxes)) if (b.hand && effectOf(b.hand.currency) === "essence" && needed(data, d, b.id, fr)) want.set(b.id, clashKey(b.hand.currency));
    if (m.size >= 8) m.delete(m.keys().next().value!);
    m.set(sig, want);
  }
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    const k = want.get(b.id);
    for (const o of [...b.outs]) {
      const c = d.boxes[o];
      if (!c || !isClashBox(c) || c.junkKey === k) continue;
      // 親の手のエッセンス / 合金でない箱 (前の版で前の手の横に足した物) は人の決めがあっても下ごと消す (オーナー 11-30「バグルールは削除」。開き直しでは作られず、置いた手は木の途中の余りとして外れる = S-107d)
      if (clashEssOf(c.junkKey) === b.hand?.currency && (c.hand || (c.back && !c.autoBack) || c.done)) continue;
      drop(d, subtree(d, c.id)); b.outs = b.outs.filter((x) => x !== c.id); changed = true;
    }
    if (k && !b.outs.some((o) => d.boxes[o]?.junkKey === k && isClashBox(d.boxes[o]))) { addOut(d, b.id, "blocked", k); changed = true; } // 普通の未設定の箱 (100 人回しはここで止まる = tree-run)
  }
  return changed;
}
