/**
 * tree-same-mod-sync.ts — 「エッセンスと同じ MOD」の箱 (記録の紙の S-33e ①・⑥・⑦) を手の結果にそろえる・既定の統合 (tree-hand-plan.ts が 500 行を超えたので分けた、11-16 整理 ③)
 */
import { clearHand, drop, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { SAME_HI } from "../../../services/simulator/tree/tree-outcome";

/**
 * 「エッセンスと同じ MOD」の箱 (記録の紙の S-33e ①・⑦) は作らない (S-33e ⑧、前の手で同じ系統が付いた人はエッセンスの箱で止まり)。
 * 前の版の木に残った箱は、人の決め (手・人が付けた ↩・完成 / 失敗) が無ければ消す。足した箱の id は無いのでいつも null
 */
export function syncSameMod(d: TreeDoc, a: string | null): string | null {
  const p = a ? d.boxes[a] : undefined;
  if (!p?.hand) return null;
  for (const key of [undefined, SAME_HI]) dropStale(d, p, p.outs.find((id) => d.boxes[id]?.out === "blocked" && d.boxes[id]?.junkKey === key));
  return null;
}
/** エッセンス / 合金の手の箱 e の下の「エッセンスと同じ MOD (同格以上)」(記録の紙の S-33e ⑦): 作らない。前の版の木に残った物は人の決めが無ければ消す */
export function syncSameHiUnder(d: TreeDoc, e: string): void {
  const p = d.boxes[e];
  if (!p?.hand || effectOf(p.hand.currency) !== "essence") return;
  dropStale(d, p, p.outs.find((id) => d.boxes[id]?.out === "blocked" && d.boxes[id]?.junkKey === SAME_HI));
}
function dropStale(d: TreeDoc, p: TreeBox, has: string | undefined): void {
  const c = has ? d.boxes[has] : undefined;
  if (c && !c.hand && (!c.back || c.autoBack) && !c.done) { drop(d, [c.id]); p.outs = p.outs.filter((o) => o !== c.id); }
}
/**
 * 「エッセンスと同じ MOD (同格以上)」の箱 (記録の紙の S-33e ⑥) の既定 =エッセンスと同じ枠で扱う: 兄弟の箱のエッセンス / 合金の当たりの箱へ統合の ↩ (鎖の印)。
 * 人が「新しいツリーを作る」を押した箱 (ownTree) と手のある箱はつながない。自動の直し (打てない人の ↩ 外しなど) で立った noAutoBack では外さない
 * (11-08 夜オーナー「デフォでエッセンスと同じとして扱うにしてくれあとボタン押さんと扱わないからこれだと」= 手元の木で統合が外れて未設定に落ちていた)
 */
function linkSameHi(d: TreeDoc, id: string): void {
  const b = d.boxes[id], p = b ? d.boxes[b.parent ?? ""] : undefined;
  if (!b || !p || b.hand || b.ownTree || b.done || (b.back && !b.autoBack)) return;
  // 統合の先 = エッセンスの結果の当たり (完全なエッセンスは打った後の箱、同じ側 s:0|0 を先に)。箱がエッセンスの箱の下 (記録の紙の S-33e ⑦) なら親の結果から
  const res = (outs: readonly string[]): string | undefined => outs.find((o) => d.boxes[o]?.out === "hit") ?? outs.find((o) => d.boxes[o]?.out === "any" && (!d.boxes[o]?.junkKey || d.boxes[o]!.junkKey!.startsWith("s:0|0"))) ?? outs.find((o) => d.boxes[o]?.out === "any");
  const under = !!p.hand && effectOf(p.hand.currency) === "essence";
  const hit = under ? res(p.outs.filter((o) => o !== id)) : res(p.outs.flatMap((o) => { const c = d.boxes[o]; return c?.hand && effectOf(c.hand.currency) === "essence" ? c.outs : []; }));
  if (hit) { b.back = hit; b.autoBack = true; delete b.noAutoBack; }
}
/** 木の中の「エッセンスと同じ MOD (同格以上)」の箱を全部、既定の統合にそろえる (手を決めた後・開いた時の組み直しの後) */
export function linkAllSameHi(d: TreeDoc): void {
  for (const b of Object.values(d.boxes)) if (b.out === "blocked" && b.junkKey === SAME_HI) linkSameHi(d, b.id);
}
/** 「エッセンスと同じ MOD (同格以上)」の箱を 新しいツリーを作る (own = true、↩ を外して ＋ を出す) / エッセンスと同じ枠で扱う (false、既定へ戻す) (記録の紙の S-33e ⑥) */
export function setSameHiOwn(d: TreeDoc, id: string, own: boolean): void {
  const b = d.boxes[id];
  if (!b || b.out !== "blocked" || b.junkKey !== SAME_HI) return;
  if (own) { b.back = null; delete b.autoBack; b.noAutoBack = true; b.ownTree = true; return; }
  // 「新しいツリーを作る」の後に足した手は外して統合へ戻す (2 ボタンは手の後も出す、記録の紙の S-33e ⑥。1 つ戻すで戻せる)
  delete b.noAutoBack; delete b.ownTree;
  if (b.hand) clearHand(d, id);
  b.done = null; b.back = null; delete b.autoBack;
  linkSameHi(d, id);
}
