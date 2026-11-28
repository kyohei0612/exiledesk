/**
 * daily-tree-more.ts — 挑戦の木を ＋ で増やす・空いた木へ写す (D-40c ⑤⑥、スイッチ dailyTopB)。
 * オーナー 11-28「コピーは作っていいんじゃね他の余ってるツリーを選択してコピーできるようにしたらんで、上のツリーはプラスでふやせるようにしら」。
 * 増やす = 次の番号の始め方の前の木を足してその木へ (始め方の窓から、5 本まで)。写す = 今の木を始め方の前の木へ写してその木へ (写した元はそのまま)。
 * 控えは daily-api の addSlot・copySlot (開発の見本は写しの上で)、シミュのタブは木の番号と同じ並び (D-33b)
 */
import { useTree } from "../simulator/tree/use-tree";
import { toRecipeV1 } from "../../services/simulator/tree/tree-recipe-v1";
import { toEleSlots } from "../../services/simulator/tree/tree-ele-slot";
import { addSlot, copySlot, editSlots, getTry, slotsOf, swapSlot, type DailyTry } from "./daily-api";
import { loadSlot } from "./daily-trees";
import { liveAct, liveTree } from "./daily-live";

type More = {
  id: string; base: string; ilvl: number; dev: boolean;
  /** 今の挑戦 (DailyPlay の tryOf) と、書き替えた挑戦を画面へ */
  get: () => DailyTry | null | undefined; set: (x: DailyTry) => void;
  /** 替える前 (待っている木の書き込みを書き切る) と替えた後 (完成の知らせなどを消す) */
  before: () => void; after: () => void;
};

export function treeMore(o: More): { add: () => void; copy: (k: number) => void } {
  const t = useTree();
  /** f で控えを書き替えて今の木を f の返す k 本目へ。書けなければ -1 (動作の行の tr は替える前の木、to が替えた先) */
  const apply = (f: (y: DailyTry) => number): number => {
    const x = o.get();
    if (!x) return -1;
    o.before();
    let k = -1;
    if (o.dev) { const y = { ...x }; k = f(y); if (k >= 0) o.set(swapSlot(y, k)); return k; }
    editSlots(o.id, (y) => { k = f(y); if (k >= 0) swapSlot(y, k); });
    const y = getTry(o.id);
    if (k >= 0 && y) o.set({ ...y });
    return k;
  };
  function add(): void {
    const k = apply(addSlot);
    if (k < 0) return;
    t.addTab(); t.startTreeWith(o.base, o.ilvl); // 足した木は始め方の前 = お題のベースの空の木 (上に始め方の窓)
    o.after();
    if (!o.dev) { liveAct("tree-add", { to: k + 1 }); liveTree(k + 1); }
  }
  function copy(k: number): void {
    const text = JSON.stringify(toEleSlots(toRecipeV1(t.doc.value)));
    if (apply((y) => (copySlot(y, k, text) ? k : -1)) < 0) return;
    const x = o.get()!;
    t.switchTab(k); loadSlot(x, slotsOf(x)[k]!, o.base, o.ilvl);
    o.after();
    if (!o.dev) { liveAct("tree-copy", { to: k + 1 }); liveTree(k + 1); }
  }
  return { add, copy };
}
