/**
 * tree-ess-clash-sync.ts — エッセンス / 合金を打つ箱の下の「<エッセンス> が打てない (同じ系統の MOD が付いている)」の枝 (S-33e2、鍵 ec:) をそろえる。
 * 整理 (end A11 ①) のたび・開いた時に、エッセンス / 合金の箱ごとに、同じ系統の MOD を持って打てない品が着きうれば (tree-ess-clash-arrive) 未設定の箱で足し、
 * 2 段以上前の手で付いたハズレ MOD が消えずに残って打てなくなる時は、そのハズレ MOD が付く手の箱に足す (tree-ess-clash-carry、S-33e2 ⑦、12-01)。
 * 要らない物は人の決め (手・人が付けた ↩・完成 / 失敗) が無ければ消す。どちらでもない手の下に残った物 (前の版) は決めがあっても消す。
 * オーナー 11-30「エッセンスをつける時にそのハズレMODを見て、枝を作る」「案 A」、12-01「13段目の枝として1枠作るべきよね」
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, subtree, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { frameOfDoc, type FrameTree } from "../../../services/simulator/tree/tree-frame";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { clashAtCauseOn, clashEssOf, clashKey, clashOn, isClashBox } from "../../../services/simulator/tree/tree-ess-clash";
import { clashArriveOf } from "../../../services/simulator/tree/tree-ess-clash-arrive";
import { clashAttachOf } from "../../../services/simulator/tree/tree-ess-clash-carry";

/**
 * エッセンス / 合金の箱 id に同じ系統の MOD を持って打てない品が着きうるか (tree-ess-clash-arrive)。代表の出せない箱は見ない。
 * 代表そのものが打てない箱 (上の箱の選び直しで置けなくなった手) は箱を出さず、ほかの打てない手と同じ印と最終チェックの知らせ (recipe E15、tree-frame-check の cantHandOf)
 */
function needed(data: PatchData, d: TreeDoc, id: string, fr: FrameTree): boolean {
  const f = fr.frames.get(id);
  if (!f || f.note || clashOn(data, f.item, d.boxes[id]!.hand!.currency)) return false;
  const pf = fr.frames.get(d.boxes[id]!.parent ?? "");
  return !!clashArriveOf(data, d, id, pf && !pf.note ? pf : undefined, f.alts ?? []);
}
/** 見る間は木を変えない。同じ木 (署名が同じ) なら覚えた答えを使う (見本・道の辿りは箱ごとに重い) */
const memo = new WeakMap<PatchData, Map<string, Map<string, Set<string>>>>();
/** 木を変えたら true */
export function syncEssClash(data: PatchData, d: TreeDoc): boolean {
  const m = memo.get(data) ?? memo.set(data, new Map()).get(data)!, sig = JSON.stringify(d);
  let want = m.get(sig);
  if (!want) {
    const fr = frameOfDoc(data, d), w = new Map<string, Set<string>>(), put = (id: string, k: string): void => { (w.get(id) ?? w.set(id, new Set()).get(id)!).add(k); };
    const frameOf = (x: string) => { const g = fr.frames.get(x); return g && !g.note ? g : undefined; };
    for (const b of Object.values(d.boxes)) {
      if (!b.hand || effectOf(b.hand.currency) !== "essence") continue;
      const ats = clashAttachOf(data, d, b.id, frameOf);
      // (スイッチ clashAtCause) すぐ前の手の箱 (親) に出す時は、エッセンス / 合金の箱の下には出さない (原因の手の枝から伸ばす、S-33e2 ①)
      if (!(clashAtCauseOn() && b.parent && ats.includes(b.parent)) && needed(data, d, b.id, fr)) put(b.id, clashKey(b.hand.currency));
      for (const at of ats) put(at, clashKey(b.hand.currency));
    }
    want = w;
    if (m.size >= 8) m.delete(m.keys().next().value!);
    m.set(sig, want);
  }
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    const ks = want.get(b.id);
    for (const o of [...b.outs]) {
      const c = d.boxes[o];
      if (!c || !isClashBox(c) || ks?.has(c.junkKey!)) continue;
      // 要らなくなった箱は、親の手のエッセンス / 合金の物で人の決めがあれば残す。ほか (前の手の横の物で今は要らない物) は人の決めがあっても下ごと消す
      // (オーナー 11-30「バグルールは削除」。開き直しでは作られず、置いた手は木の途中の余りとして外れる = recipe E13)
      if (clashEssOf(c.junkKey) === b.hand?.currency && (c.hand || (c.back && !c.autoBack) || c.done)) continue;
      drop(d, subtree(d, c.id)); b.outs = b.outs.filter((x) => x !== c.id); changed = true;
    }
    for (const o of b.outs) { const c = d.boxes[o]; if (c && isClashBox(c) && c.autoBack && !c.hand) { c.back = null; delete c.autoBack; delete c.merged; changed = true; } } // 自動の ↩ は付けない (人が手を置く未設定の箱)
    for (const k of ks ?? []) if (!b.outs.some((o) => d.boxes[o]?.junkKey === k && isClashBox(d.boxes[o]))) { addOut(d, b.id, "blocked", k); changed = true; } // 普通の未設定の箱 (人が手を置く、S-33e2 ③)
  }
  return changed;
}
