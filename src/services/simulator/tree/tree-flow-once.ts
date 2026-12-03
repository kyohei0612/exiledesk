/**
 * tree-flow-once.ts — (run F11、スイッチ drawOnce) 画面に出ている木の描く物 (畳み・隠す箱・箱の深さ・完成を押すまで隠す外れの箱) を、
 * 同じ流れ (同じマイクロタスクの間 = 画面の 1 回の描き) の中では 1 回だけ作る。箱ごとに描く子を求めるたびに木全体から作り直していた
 * (171 箱の木で手を置く時の描き直しが箱の数の 2 乗)。次の流れでは必ず作り直す。
 * 覚えるのは画面に出ている木だけ (組み替えの途中の写し = edit の中の木は書き換えながら引くので毎回作る)。frameSigOnce (run F11) と同じ考え
 */
import type { TreeDoc } from "./tree-model";

let shown: TreeDoc | null = null;
/** 画面に出ている木を知らせる (tree-frame の setSigShown から) */
export const setFlowShown = (d: TreeDoc): void => { if (d !== shown) gen++; shown = d; };

let memo = new Map<string, { d: TreeDoc; dep: unknown; v: unknown }>(), clearing = false, gen = 1;
/** 次の流れで覚えを捨てる (捨てるたびに流れの番号 gen を進める) */
const armClear = (): void => { if (!clearing) { clearing = true; queueMicrotask(() => { memo = new Map(); gen++; clearing = false; }); } };
/** d が画面の木なら今の流れの番号 (同じ番号の間は木が変わらない)、ほかは 0。木ごとの WeakMap で覚える所 (tree-veil の onceHeld) が描きの中でも 1 回にするのに使う */
export const flowNo = (d: TreeDoc): number => { if (d !== shown) return 0; armClear(); return gen; };
/**
 * name ごとに 1 つ覚える。d が画面の木で、dep (開いた続きの印など、木のほかに効く物) が同じなら前の答え。
 * 返す物は呼ぶ側で書き換えない (書き換える所は写してから)
 */
export function flowOnce<T>(name: string, d: TreeDoc, dep: unknown, make: () => T): T {
  if (d !== shown) return make();
  const had = memo.get(name);
  if (had && had.d === d && had.dep === dep) return had.v as T;
  const v = make();
  memo.set(name, { d, dep, v });
  armClear();
  return v;
}
/**
 * 組み替えの途中の木 d でも、fn の間は形 (親子・手・結果) を変えないと呼ぶ側が約束する時、その間だけ d を画面の木と同じに 1 回で覚える
 * (手を置くたびの並べ直し placeTree が箱ごとに畳み・隠す箱を木全体から作り直し、戦争屋の弓 175 箱で 1.1 秒。11-25 オーナー「全部ツリー挙動一瞬にしてくれ」)。
 * 入る時と出る時に覚えを捨てる (前の形の答えを持ち越さない)。fn の中で書き換えてよいのは箱の位置 (x・y) だけ
 */
export function flowScope<T>(d: TreeDoc, fn: () => T): T {
  if (d === shown) return fn();
  const was = shown;
  shown = d; memo = new Map(); gen++;
  try { return fn(); } finally { shown = was; memo = new Map(); gen++; }
}
/** 箱の深さ (始まりから何段) を同じ流れの中で覚える */
export function flowDepth(d: TreeDoc, id: string): number {
  const m = flowOnce("depth", d, null, () => new Map<string, number>());
  const had = m.get(id);
  if (had !== undefined) return had;
  let n = 0;
  for (let b = d.boxes[id]; b?.parent && n < 1000; b = d.boxes[b.parent]) n++;
  m.set(id, n);
  return n;
}
