/**
 * tree-merge.ts — 戻りの矢印だけの箱 (↩ 行き先の箱の名前・↩ 始めに戻る) から行き先へ流れ込む線 (2026-10-22 オーナー「やってる事が同じ枠ってあるじゃん、
 * 統合できないの? 枠も線も減るでしょ」)。中のデータ (木の形・精査・100 人回し・消した時に下が消える動き) は変えず、見え方だけ。
 *
 * 戻りの矢印だけの箱 = 次の手が無く、戻りの矢印だけの箱。その先は「今のアイテムの形と同じ箱」= もうある箱なので、箱の下の真ん中から
 * 行き先の箱の打つ手の札へ線を流し込む。行き先が同じ線は途中で 1 本に束ねる (tree-lines の bundle)。
 * 行き先の判定は回す時と同じ「箱どうし」の判定 (tree-judge の fitsBox、同じ形の決まりは docs/spec/sim-tree.md の S-60〜S-64)。
 * 戻りの線は既定で出さず、乗せた箱の線だけ (帯の「線を全部表示」で全部)。オーナー 10-22 に案 A を選んだ (いつも淡く出す案 B は消した)。
 * 結果の見せ方は 10-22 オーナーが「全部普通の箱」を選んだ (前は箱を描かず小さな札にしていた。「何で表示が違うんですか」で札を消した)
 */
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { mergedAway, mergedSameRow } from "../../../services/simulator/tree/tree-merge-open";
import { MATCH, RESTART } from "../../../services/simulator/tree/tree-shape";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { judgeOf } from "./tree-hand-plan";
import type { BackReq, Pos, Seg } from "./tree-lines";

/** 戻りの行き先の箱 (決めた箱 1 つ。前の版の形の合う箱へ = 行きうる形の箱を全部、作り直しは無し) */
export function backTargetsOf(doc: TreeDoc, id: string): string[] {
  const b = doc.boxes[id];
  if (!b?.back || b.back === RESTART) return [];
  // 前の版の「形の合う箱へ」の行き先は、中身の同じ手のある箱 (箱どうしの判定。データを読み込む前は判定が無いので行き先なし)
  const j = b.back === MATCH ? judgeOf(doc) : null;
  const to = b.back === MATCH ? (j ? Object.values(doc.boxes).filter((t) => !!t.hand && j.fitsBox(id, t.id)).map((t) => t.id) : []) : [b.back];
  return [...new Set(to)].filter((x) => !!doc.boxes[x]);
}

/**
 * 完成の箱に次の手を付けた時、同じ形 (付いている狙いの組。tree-shape の heldSets が 1 通りに決まる物、S-60) の完成の箱はその箱へ戻す (完成の印は外す)。
 * 10-22 オーナー「サフィに 3 MOD 付いた時点で、そこから先は全て同じルート…どれか 1 つから伸ばす時に自動でつながるように」。
 * 見本の 3 つの完成の枝は、300 人で完成の時点のプレフィックス・空きが全員同じ (scripts/_tree-done-shape-probe)
 */
export function joinSameShape(doc: TreeDoc, id: string): void {
  const b = doc.boxes[id];
  // 完成だった当たりの箱から伸ばした時だけ (前はどの箱に手を付けても動き、消去を付けた外れの箱へ完成の箱が黙ってつながった、10-22 靴・手袋を白紙から組んで見つけた)
  if (!b?.hand || !b.done || b.out !== "hit") return;
  // 完成の印を外すだけ。同じ形の完成の箱をここへつなぐのはやめた (当たりの箱には自動の矢印を引かない、10-26 オーナー「狙いがついたら再挑戦おかしくね、狙いついたらシンプルにプラスボタンじゃない？」)
  b.done = null;
}

/** 戻りの矢印だけの箱 (始まりは除く)。合流の線の出元 */
function mergeIds(doc: TreeDoc): Set<string> {
  // 同じ段の同じ枠へまとめた箱 (S-66) からは引かない (描かない箱は親の線がまとめ先へ入り、描く箱は下の札「→ 同じ枠へ (n 段目)」で示す。11-11)
  // 描いているまとめた箱からも引く (乗せた時だけ緑で出す、S-145)
  return new Set(Object.values(doc.boxes).filter((b) => b.back && !b.hand && !b.outs.length && b.parent && (!mergedSameRow(doc, b) || !mergedAway(doc, b))).map((b) => b.id));
}

/**
 * 合流の線 1 本 (箱 → 行き先)。fwd = 同じ段のまとめ (→ 同じ枠へ、緑)、back = ↩ (当たり・打った後も、青。sim-rules-layout E9 ⚠7 勧)、
 * join = 当たりの箱を同じ状態の当たりの箱へまとめた「同じ MOD 群のため統合」(いつも実線・つながりの印、道は joinPath。10-27 オーナー)
 */
export interface MergeLine { id: string; from: string; to: string; parent: string; kind: "fwd" | "back" | "join"; /** join の印を置く所 */ mark?: { x: number; y: number }; /** 出元の親が全部消えてよい消去の手の箱 (消去の直線の途中。親に乗せても光らせない) */ viaStrip?: boolean }

/**
 * 合流の線の頼み (tree-lines の routeBacks へ)。戻りの矢印だけの箱の下の真ん中から出て、行き先の箱の枠 (横の辺の真ん中) へ入る。
 * 出元が行き先より右なら右の辺 (flip)、左なら左の辺。10-25 オーナー「枠に返すような線じゃなかったっけ」(前は行き先の打つ手の札の左の端へ入れ、札の高さまで上って箱を囲んで見えた)。
 * pos = 箱の位置と大きさ (引っ張り中はその位置)
 */
export function mergeReqs(doc: TreeDoc, pos: (id: string) => Required<Pos>): { reqs: BackReq[]; lines: MergeLine[] } {
  const reqs: BackReq[] = [], lines: MergeLine[] = [];
  for (const id of mergeIds(doc)) {
    const b = doc.boxes[id]!, p = pos(id);
    for (const t of backTargetsOf(doc, id)) {
      const to = pos(t);
      const lid = `${id}>${t}`;
      // 統合 (当たり → 当たり) は戻りの線の道でなく、向き合う辺どうしを箱を避けて結ぶ (joinPath を呼ぶ側で)
      if (b.out === "hit" && doc.boxes[t]?.out === "hit") { lines.push({ id: lid, from: id, to: t, parent: b.parent!, kind: "join" }); continue; }
      const flip = p.x + p.w / 2 > to.x + to.w / 2;
      // 行き先へは箱の上の、段の間の空いた高さ (箱の上 24) で入る。箱の上の端の高さは同じ段のほかの箱で塞がり、木の外を大回りした (10-28 夜オーナー「水色の…ふるい感じのきょどう」)。前は箱の横の辺の真ん中 = MOD の行に刺さった
      reqs.push({ id: lid, from: p, to, end: { x: flip ? to.x + to.w - 24 : to.x + 24, y: to.y - 24 }, start: { x: p.x + p.w / 2, y: p.y + p.h }, flip });
      const ph = doc.boxes[b.parent!]?.hand;
      lines.push({ id: lid, from: id, to: t, parent: b.parent!, kind: mergedSameRow(doc, b) ? "fwd" : "back", ...(ph && effectOf(ph.currency) === "remove" && ph.keep && !ph.keep.length ? { viaStrip: true } : {}) });
    }
  }
  return { reqs, lines };
}

type Box = Required<Pos>;
/** 箱の周りに空ける間 */
const M = 16;
/** 折れ目 1 つの重さ (px に直して。折れ目の少ない道を選ぶ) */
const BEND = 60;
/** 箱の上に出ている札 (「…が付いた」) の高さ。箱の一部として避ける */
const CHIP = 14;
/** 木の線 (進む線) の上を同じ向きに走る時の重さ (1 区間ごと。重なると統合の線と見分けられない) */
const ALONG = 600;
/** 統合の線の縦の区間の一番短い長さ (段の間の高さへ寄せる時、これより短くなるなら寄せない) */
const MIN_V = 16;
/**
 * 道探しの候補 (重さの軽い順、同じ重さは入れた順 = 前の「毎回 sort して先頭」と同じ順)。前は取り出すたびに全部を並べ直し、
 * 白紙の後の 1 つ戻すで 56 箱が一度に戻ると線の引き直しが 3 回 140〜190ms 固まった (11-05 オーナー「白紙ご1つ戻るボタンでぎゃっと固まる」)
 */
function minHeap(): { push: (c: number, k: number) => void; pop: () => [number, number]; size: () => number } {
  // 重さ・格子の番号・入れた順を別々の数の配列に持つ (前は [重さ, 番号, 順] の組の配列で、540 箱の木で出し入れだけで数秒。並ぶ順は同じ)
  let cap = 1024, n = 0, seq = 0;
  let C = new Float64Array(cap), K = new Float64Array(cap), S = new Float64Array(cap);
  const less = (a: number, b: number): boolean => C[a]! < C[b]! || (C[a]! === C[b]! && S[a]! < S[b]!);
  const swap = (a: number, b: number): void => { let t = C[a]!; C[a] = C[b]!; C[b] = t; t = K[a]!; K[a] = K[b]!; K[b] = t; t = S[a]!; S[a] = S[b]!; S[b] = t; };
  const grow = (): void => { cap *= 2; const c = new Float64Array(cap), k = new Float64Array(cap), q = new Float64Array(cap); c.set(C); k.set(K); q.set(S); C = c; K = k; S = q; };
  return {
    size: () => n,
    push: (c, k) => { if (n === cap) grow(); C[n] = c; K[n] = k; S[n] = seq++; for (let i = n++; i > 0 && less(i, (i - 1) >> 1); i = (i - 1) >> 1) swap(i, (i - 1) >> 1); },
    pop: () => {
      const top: [number, number] = [C[0]!, K[0]!];
      n--;
      if (n) {
        C[0] = C[n]!; K[0] = K[n]!; S[0] = S[n]!;
        for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < n && less(l, m)) m = l; if (r < n && less(r, m)) m = r; if (m === i) break; swap(i, m); i = m; }
      }
      return top;
    },
  };
}
/** 距離・来た所の表 (線ごとに作り直さず使い回す。stamp が今の線の番号の所だけ有効 = 答えは同じ) */
let bufN = 0, distBuf = new Float64Array(0), prevBuf = new Int32Array(0), stampBuf = new Int32Array(0), stampNo = 0;
function searchBufs(size: number): { dist: (k: number) => number; set: (k: number, c: number, from: number) => void; prev: (k: number) => number } {
  if (size > bufN) { bufN = Math.max(size, bufN * 2); distBuf = new Float64Array(bufN); prevBuf = new Int32Array(bufN); stampBuf = new Int32Array(bufN); stampNo = 0; }
  if (++stampNo > 2e9) { stampBuf.fill(0); stampNo = 1; }
  const no = stampNo, d = distBuf, p = prevBuf, st = stampBuf;
  return {
    dist: (k) => (st[k] === no ? d[k]! : Infinity),
    set: (k, c, from) => { if (st[k] !== no) { st[k] = no; p[k] = -1; } d[k] = c; if (from !== -1) p[k] = from; },
    prev: (k) => (st[k] === no ? p[k]! : -1),
  };
}
/** 並んだ数 a (小さい順) で v より大きい最初の番号 (無ければ a.length) */
function gtIdx(a: readonly number[], v: number): number { let l = 0, h = a.length; while (l < h) { const m = (l + h) >> 1; if (a[m]! > v) h = m; else l = m + 1; } return l; }
/** 線の 1 本 (縦か横) がほかの箱 (周りを M - 2 空ける) を通るか */
function hits(ax: number, ay: number, bx: number, by: number, boxes: readonly Box[]): boolean {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), m = M - 2;
  return boxes.some((r) => x0 < r.x + r.w + m && x1 > r.x - m && y0 < r.y + r.h + m && y1 > r.y - m);
}
/**
 * 統合の線の道 (10-27 オーナー「最短でつなげる感じだけど枠を貫通しないでくれ。最短でつながる枠の所から出して」): 2 つの箱の 4 つの辺の真ん中のどれかから出て、
 * どれかへ入る、縦と横だけの道のうち、ほかの箱を通らずに一番短い物 (折れ目 1 つを BEND px と数える)。通り道は箱の辺から M 離した縦横の線の格子。
 * mark = つながりの印を置く所 (一番長い区間の真ん中)。どうしても無ければ真っすぐ (null にはしない)
 */
/** lanes = 横の区間を通す高さ (段の間の決まった所、tree-row-tops の laneYs) */
export function joinPath(from: Box, to: Box, others0: readonly Box[], segs: readonly Seg[] = [], lanes: readonly number[] = []): { d: string; mark: Pos } {
  const others = others0.map((r) => ({ ...r, y: r.y - CHIP, h: r.h + CHIP }));
  /** この区間が木の線の上を同じ向きに走るか */
  const along = (ax: number, ay: number, bx: number, by: number): boolean => segs.some((g) => ay === by
    ? Math.abs(g.y0 - g.y1) < 1 && Math.abs(g.y0 - ay) < 6 && Math.min(g.x0, g.x1) < Math.max(ax, bx) && Math.max(g.x0, g.x1) > Math.min(ax, bx)
    : Math.abs(g.x0 - g.x1) < 1 && Math.abs(g.x0 - ax) < 6 && Math.min(g.y0, g.y1) < Math.max(ay, by) && Math.max(g.y0, g.y1) > Math.min(ay, by));
  // 2 つの箱が横に並ぶ (高さが重なる) 時は左右の辺を重なる高さの真ん中から、縦に並ぶ (幅が重なる) 時は上下の辺を重なる幅の真ん中から出す。
  // 間に箱が無ければ 1 本の直線になる (10-27 オーナー images 22「マークの所で線が段違い」。前は辺の真ん中どうしで、高さの違う箱だと段が付いた)
  const sy0 = Math.max(from.y, to.y), sy1 = Math.min(from.y + from.h, to.y + to.h), sx0 = Math.max(from.x, to.x), sx1 = Math.min(from.x + from.w, to.x + to.w);
  const shareY = sy1 - sy0 >= 8 ? (sy0 + sy1) / 2 : null, shareX = sx1 - sx0 >= 8 ? (sx0 + sx1) / 2 : null;
  const ports = (r: Box): Array<{ p: Pos; q: Pos }> => {
    const cx = shareX ?? r.x + r.w / 2, cy = shareY ?? r.y + r.h / 2;
    // p = 辺の真ん中、q = そこから外へ M 出た所 (格子に乗る所)
    // 上の辺は箱の上の縁から出す (札は箱の上 10px に乗るだけで、出口の真上に無い時は 14px の空中から出て見えた。線の見張り L1、10-28 深夜)
    return [{ p: { x: cx, y: r.y }, q: { x: cx, y: r.y - CHIP - M } }, { p: { x: cx, y: r.y + r.h }, q: { x: cx, y: r.y + r.h + M } }, { p: { x: r.x, y: cy }, q: { x: r.x - M, y: cy } }, { p: { x: r.x + r.w, y: cy }, q: { x: r.x + r.w + M, y: cy } }];
  };
  const A = ports(from), Z = ports(to);
  const block = [...others, { ...from, y: from.y - CHIP, h: from.h + CHIP }, { ...to, y: to.y - CHIP, h: to.h + CHIP }];
  const xs = new Set<number>(), ys = new Set<number>();
  for (const r of block) { xs.add(r.x - M); xs.add(r.x + r.w + M); ys.add(r.y - M); ys.add(r.y + r.h + M); ys.add(r.y - M - 18); ys.add(r.y + r.h + M + 18); }
  for (const e of [...A, ...Z]) { xs.add(e.q.x); ys.add(e.q.y); }
  const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
  const key = (i: number, j: number, d: number): number => (i * Y.length + j) * 3 + d; // d = 0 着いたばかり / 1 横に来た / 2 縦に来た
  const ix = new Map(X.map((x, i) => [x, i])), iy = new Map(Y.map((y, j) => [y, j]));
  // 格子の隣どうしの 1 区間が箱で塞がるか・木の線の上を走るかを、探す前に 1 回だけ表にする (hits・along と同じ答え。前は区間を見るたびに全部の箱・線を数え、
  // 箱 70 の木で線を引くのが 1 回 0.5 秒かかった = 要望 88df3901)。h* = 横の区間 (i → i+1、段 j)、v* = 縦の区間 (j → j+1、列 i)
  const NX = X.length, NY = Y.length, mm = M - 2;
  const hBlock = new Uint8Array(NX * NY), vBlock = new Uint8Array(NX * NY), hAlong = new Uint8Array(NX * NY), vAlong = new Uint8Array(NX * NY);
  // 回すのは箱・線に掛かりうる格子の範囲だけ (二分探しで元の条件を包む広さに 1 つずつ足す)。中の判定は元のまま = 答えは同じ。
  // 前は箱 1 つごとに格子の全部を回し、540 箱の木で開く時に線だけで 12 秒かかった (12-03 r/uC0pZjCS)
  const lo = (a: readonly number[], v: number): number => Math.max(0, gtIdx(a, v) - 1), hi = (a: readonly number[], v: number): number => Math.min(a.length, gtIdx(a, v) + 1);
  for (const r of block) {
    const rx0 = r.x - mm, rx1 = r.x + r.w + mm, ry0 = r.y - mm, ry1 = r.y + r.h + mm;
    const i0 = lo(X, rx0), i1 = hi(X, rx1);
    for (let j = lo(Y, ry0), j1 = hi(Y, ry1); j < j1; j++) {
      const y = Y[j]!;
      if (y > ry0 && y < ry1) for (let i = i0; i < i1 && i + 1 < NX; i++) if (X[i]! < rx1 && X[i + 1]! > rx0) hBlock[j * NX + i] = 1;
      if (j + 1 < NY && y < ry1 && Y[j + 1]! > ry0) for (let i = i0; i < i1; i++) if (X[i]! < rx1 && X[i]! > rx0) vBlock[i * NY + j] = 1;
    }
  }
  for (const g of segs) {
    if (Math.abs(g.y0 - g.y1) < 1) {
      const gx0 = Math.min(g.x0, g.x1), gx1 = Math.max(g.x0, g.x1), i0 = lo(X, gx0), i1 = hi(X, gx1);
      for (let j = lo(Y, g.y0 - 7), j1 = hi(Y, g.y0 + 7); j < j1; j++) if (Math.abs(g.y0 - Y[j]!) < 6) for (let i = i0; i < i1 && i + 1 < NX; i++) if (gx0 < X[i + 1]! && gx1 > X[i]!) hAlong[j * NX + i] = 1;
    } else if (Math.abs(g.x0 - g.x1) < 1) {
      const gy0 = Math.min(g.y0, g.y1), gy1 = Math.max(g.y0, g.y1), j0 = lo(Y, gy0), j1 = hi(Y, gy1);
      for (let i = lo(X, g.x0 - 7), i1 = hi(X, g.x0 + 7); i < i1; i++) if (Math.abs(g.x0 - X[i]!) < 6) for (let j = j0; j < j1 && j + 1 < NY; j++) if (gy0 < Y[j + 1]! && gy1 > Y[j]!) vAlong[i * NY + j] = 1;
    }
  }
  // 距離と来た所は格子の数の配列で (前は Map。答えは同じ、-1 = 来た所なし)
  const buf = searchBufs(NX * NY * 3);
  /** i,j → ni,nj (隣) の区間が塞がるか・木の線に沿うか */
  const edgeOf = (i: number, j: number, ni: number, nj: number): [boolean, boolean] => nj === j
    ? [hBlock[j * NX + Math.min(i, ni)] === 1, hAlong[j * NX + Math.min(i, ni)] === 1]
    : [vBlock[i * NY + Math.min(j, nj)] === 1, vAlong[i * NY + Math.min(j, nj)] === 1];
  void along;
  const open = minHeap();
  const push = (k: number, c: number, from?: number): void => { if (c < buf.dist(k)) { buf.set(k, c, from ?? -1); open.push(c, k); } };
  for (const e of A) { if (hits(e.p.x, e.p.y, e.q.x, e.q.y, others)) continue; push(key(ix.get(e.q.x)!, iy.get(e.q.y)!, 0), M); }
  const goal = new Map<number, Pos>();
  for (const e of Z) goal.set(ix.get(e.q.x)! * Y.length + iy.get(e.q.y)!, e.p);
  let end: number | null = null;
  while (open.size()) {
    const [c, k] = open.pop();
    if (c > buf.dist(k)) continue;
    const d = k % 3, cell = (k - d) / 3, i = Math.floor(cell / Y.length), j = cell % Y.length;
    if (goal.has(cell) && !hits(X[i]!, Y[j]!, goal.get(cell)!.x, goal.get(cell)!.y, others)) { end = k; break; }
    for (const [di, dj, nd] of [[1, 0, 1], [-1, 0, 1], [0, 1, 2], [0, -1, 2]] as const) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= X.length || nj >= Y.length) continue;
      const [blocked, onLine] = edgeOf(i, j, ni, nj);
      if (blocked) continue;
      push(key(ni, nj, nd), c + Math.abs(X[ni]! - X[i]!) + Math.abs(Y[nj]! - Y[j]!) + (d && d !== nd ? BEND : 0) + (onLine ? ALONG : 0), k);
    }
  }
  let pts: Pos[];
  if (end === null) pts = [A[0]!.p, Z[0]!.p];
  else {
    const cells: Pos[] = [];
    for (let k = end; k !== -1; k = buf.prev(k)) { const cell = (k - (k % 3)) / 3; cells.unshift({ x: X[Math.floor(cell / Y.length)]!, y: Y[cell % Y.length]! }); }
    const s0 = A.find((e) => e.q.x === cells[0]!.x && e.q.y === cells[0]!.y)!.p;
    const last = cells[cells.length - 1]!;
    pts = [s0, ...cells, goal.get(ix.get(last.x)! * Y.length + iy.get(last.y)!)!];
    // まっすぐ続く点を間引く
    pts = pts.filter((p, n) => n === 0 || n === pts.length - 1 || !((pts[n - 1]!.x === p.x && p.x === pts[n + 1]!.x) || (pts[n - 1]!.y === p.y && p.y === pts[n + 1]!.y)));
  }
  // 横の区間を段の間の決まった高さへ寄せる (横切る縦の線の上下を揃える、10-28 夜オーナー「線がぶつかる時の上と下の線の長さが違うじゃんね…〇px以下になる線があったら長くする」)。
  // 箱や札を横切る・縦の線が MIN_V より短くなる時は寄せない
  if (lanes.length) {
    for (let n = 1; n + 2 < pts.length; n++) {
      const a = pts[n]!, b = pts[n + 1]!;
      if (a.y !== b.y) continue;
      const lane = lanes.reduce((x, y) => (Math.abs(y - a.y) < Math.abs(x - a.y) ? y : x), lanes[0]!);
      if (lane === a.y) continue;
      const pa = pts[n - 1]!, nb = pts[n + 2]!;
      if (Math.abs(lane - pa.y) < MIN_V || Math.abs(nb.y - lane) < MIN_V) continue;
      if (hits(pa.x, pa.y, a.x, lane, others) || hits(a.x, lane, b.x, lane, others) || hits(b.x, lane, nb.x, nb.y, others)) continue;
      pts[n] = { x: a.x, y: lane }; pts[n + 1] = { x: b.x, y: lane };
    }
  }
  let best = 0, mark: Pos = pts[0]!;
  for (let n = 1; n < pts.length; n++) { const p = pts[n - 1]!, q = pts[n]!, L = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (L > best) { best = L; mark = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; } }
  return { d: "M " + pts.map((p) => `${p.x} ${p.y}`).join(" L "), mark };
}
