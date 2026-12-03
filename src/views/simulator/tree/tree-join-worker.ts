/**
 * tree-join-worker.ts — 統合の線の道 (joinPath) を裏で引く作業員 (スイッチ lineWorker、12-04 オーナー「おすすめ」= 線の直し方 イ → 形の変わる線が出たので A)。
 * 道の探し方は画面で引く時と同じ tree-join-path の joinPath (形は同じ)。受ける物: { no, jobs: [{ id, from, to, others, segs, lanes }] }、返す物: { no, out: [{ id, d, mark }] }。
 * 前は手を置くたびに画面の中で引き、r/s0hIXAlm (描く箱 436) で統合の線だけで 2 秒固まった
 */
import { joinPath } from "./tree-join-path";
import type { Pos, Seg } from "./tree-lines";

type Box = Required<Pos>;
export interface JoinJob { id: string; from: Box; to: Box; others: Box[]; segs: Seg[]; lanes: number[] }

self.onmessage = (e: MessageEvent<{ no: number; jobs: JoinJob[] }>) => {
  const { no, jobs } = e.data;
  const out = jobs.map((j) => ({ id: j.id, ...joinPath(j.from, j.to, j.others, j.segs, j.lanes) }));
  (self as unknown as Worker).postMessage({ no, out });
};
