/**
 * tree-hit-join.ts — 同じ中身の完成の箱は木に 1 つ (S-51h、スイッチ hitJoin、開発版だけ)。
 * 手の無い当たりの箱 (完成の印のある物も) が、別の道 (親が違う) の当たりの箱と中身が同じなら、木の並びで後ろの方を前の方へ ↩ でまとめる
 * (完成の印は前の方へ移す = joinSameHit)。前は手を置いたその時に新しくできた当たりの箱だけを見たので、箱のできる順で付く / 付かないが変わり、
 * ブリーチの指輪 (オーナーの木 11-23) では別の道から来た同じ中身の完成の箱が 2 つ残り、開き直すと火ダメージの箱の ↩ が外れた。
 * オーナー (ブラック 196 経由)「２つできるのがおかしいのではと思うが」→ 案 S-51h に「ア」。
 */
import { flag, type Flag } from "../../../web/release-flags";
import { sameHitsByContent, shallow } from "./tree-judge-link";
import type { Judge } from "./tree-judge";
import type { TreeDoc } from "./tree-model";
import { joinSameHit } from "./tree-shape";
import { divineHitBox } from "./tree-divine";

/** (スイッチ hitJoin。表 FLAGS の行はデザインの持ち場なので足すまで as Flag で読む) */
export const hitJoinOn = (): boolean => flag("hitJoin" as Flag);

/**
 * 手の無い当たりの箱を、中身の同じ当たりの箱のうち木の並びで前の物へ ↩ でまとめる (後ろ → 前だけ = 輪にならない)。
 * 人の × (noAutoBack)・人が選んだ ↩ (back のある箱)・分かれ目・下に箱のある箱は動かさない。まとめた数を返す
 */
export function joinHitsByOrder(doc: TreeDoc, j: Judge): number {
  const cmp = shallow(doc);
  // 人が付けた失敗の箱はまとめない (まとめる側にもまとめ先にもしない。前は印の種類を見ずに移し、後ろの失敗が前の完成に消える・前の道の人まで失敗になった、F11 12-02)
  const ids = Object.values(doc.boxes).filter((b) => b.out === "hit" && !b.hand && !b.back && !b.split && !b.noAutoBack && !b.outs.length && b.done !== "fail" && !divineHitBox(b)).map((b) => b.id).sort(cmp).reverse(); // 神の目標以上の当たり (A27) はまとめない (数値は枠に入れないので神の前の当たりと同じ中身に見え、戻すと神の輪になる)
  let n = 0;
  for (const id of ids) {
    const b = doc.boxes[id];
    if (!b || b.back) continue;
    // 完成の箱は手のある箱へまとめない (完成の印が手のある箱に乗り、開き直すと印が落ちて完成の数が減った = d-135f405730 の 6 → 3)
    const to = sameHitsByContent(doc, id, j).find((t) => cmp(t, id) < 0 && !(b.done && doc.boxes[t]?.hand) && doc.boxes[t]?.done !== "fail" && !divineHitBox(doc.boxes[t]));
    if (!to) continue;
    joinSameHit(doc, to, [id], true);
    n++;
  }
  return n;
}
