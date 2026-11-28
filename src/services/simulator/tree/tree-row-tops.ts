/**
 * tree-row-tops.ts — 箱の縦の置き場を、縦の線が全部同じ長さになるように決める (S-68)。
 * 10-28 夜オーナー「下に伸びる線とかれんしーから伸びる線同じでいいよ…なげーよ」「えだわかれするところもいっしょのながさに」
 * 「整列前からそもそもそういう普通に設定してくれ。カレンしー、枝、カレンシーから伸びる線全て同じ長さで今のカレンシーから次の枠までの長さに統一せよ」。
 * 前は行 = 深さ × 360 の決まった高さ (整列の時だけ詰めた) で、開いた木・背の低い箱の下の線が長かった。
 * 子の箱の上端 = 親の箱の本当の下端 + LINE_Y (箱 → 手の札) + 札 + LINE_Y (札 → 枝分かれ、枝分かれが無ければ札 → 箱) + (枝分かれがあれば) LINE_Y (枝分かれ → 箱)。
 * 札と枝分かれの高さは use-tree-edges が同じ式で引く。画面は木を開いた時・手を足した時・箱の高さが変わった時にいつも掛け直す (use-row-settle、1 つ戻すには入れない)
 */
import { BOX_W, type TreeBox, type TreeDoc } from "./tree-model";
import { annulBackBox, drawnBackOf, foldOuts, stopToHead, stripFolds, stripHidden } from "./tree-strip-fold";
import { flowDepth } from "./tree-flow-once";
import { underGap } from "./tree-chip-under";

/** 縦の線 1 本の長さ (箱 → 札・札 → 枝分かれ・枝分かれ → 箱、枝分かれの無い時は札 → 箱) */
/**
 * (S-31j、開発版だけ) カタリストの通り抜け (品質だけ上げた後、out = pass) の描き方。passBox = 「品質を上げた後」の箱を描く (11-21 オーナーの答えで (イ) を入れた。(ア) の passRow = 箱を描かず段の高さだけ取る形はやめた)。
 * 切ると今の形 (高さ 0、札が上に詰まる)
 */
export const passTallOn = (): boolean => true;
/** 通り抜けを箱の無い高さ 0 の点として扱うか (今の形) */
export const passFlat = (b: TreeBox): boolean => b.out === "pass" && !passTallOn();
export const LINE_Y = 48;
/** 手の札の大きさの倍率 (S-142m、スイッチ hitsSide。11-14 オーナー「こいつも大きさ大きくしたろかサイズ小さいし1.5倍くらいかな全体的にこいつ」) */
export const CHIP_K = 1.5;
/** 手の札の高さ (tree-lines の CHIP_HALF × 2) */
export const CHIP_Y = 40 * CHIP_K;
/** 整列の行の見込みの間 (整列の後に settleRows が親ごとに掛け直す) */
export const LINK_Y = LINE_Y * 3 + CHIP_Y;
/** 画面に描く前の箱の高さの見込み (カードに MOD が 2 行の結果の箱くらい) */
export const EST_H = 230;

/** 描かない箱 (ヒネコラのハズレの先頭へまとめた兄弟、tree-merge-open の mergedAway と同じ判定) */
const depthOf = (d: TreeDoc, id: string): number => flowDepth(d, id);
const away = (d: TreeDoc, c: TreeBox | undefined): boolean => !!c && !!c.merged && !!c.autoBack && !c.hand && !!c.back && !!d.boxes[c.back] && depthOf(d, c.id) === depthOf(d, c.back) && !!d.boxes[c.back]!.seen;
/** 描く子 (まとめた箱はまとめ先へ線が行くので数えない。畳んだ消去の続きは札から止まった箱へ、S-28g) */
export const drawnKids = (d: TreeDoc, b: TreeBox): string[] => foldOuts(d, b).filter((o) => d.boxes[o] && !away(d, d.boxes[o]));
/** 横の枝分かれを描くか (線の行き先が 2 つ以上、まとめ先への線を含む) */
export const branches = (d: TreeDoc, b: TreeBox): boolean => new Set(b.outs.map((o) => (away(d, d.boxes[o]) ? d.boxes[o]!.back! : o))).size > 1;
/** 親の下端から子の上端まで */
export const gapBelow = (d: TreeDoc, b: TreeBox): number => LINE_Y + CHIP_Y + LINE_Y + (branches(d, b) ? LINE_Y : 0);

/** 箱ごとの行 (深さ)。「n 段目」の数え */
export function depthRows(d: TreeDoc): Map<string, number> {
  const rows = new Map<string, number>();
  const down = (id: string, r: number): void => { if (rows.has(id) || !d.boxes[id] || away(d, d.boxes[id])) return; rows.set(id, r); for (const k of d.boxes[id]!.outs) down(k, r + 1); };
  down("start", 0);
  return rows;
}
/** 描く段 (畳んだ消去の続きの隠した箱は段を取らず、止まった箱は札の次の段、S-28g)。畳んだ物が無ければ depthRows と同じ */
function drawRows(d: TreeDoc): Map<string, number> {
  const folds = stripFolds(d);
  if (!folds.size) return depthRows(d);
  const hidden = stripHidden(d, folds), rows = new Map<string, number>();
  const down = (id: string, r: number): void => { if (rows.has(id) || !d.boxes[id] || away(d, d.boxes[id])) return; rows.set(id, r); for (const k of foldOuts(d, d.boxes[id]!, folds, hidden)) down(k, r + 1); };
  down("start", 0);
  return rows;
}
/** 整列の行ごとの上端の見込み (始まりの箱の上端を 0)。本当の置き場は settleRows が親ごとに掛け直す */
export function rowTops(rows: ReadonlyMap<string, number>, heightOf: (id: string) => number): number[] {
  const tall: number[] = [];
  for (const [id, r] of rows) tall[r] = Math.max(tall[r] ?? 0, heightOf(id));
  const tops = [0];
  for (let r = 1; r < tall.length; r++) tops[r] = tops[r - 1]! + (tall[r - 1] ?? EST_H) + LINK_Y;
  return tops;
}
/** 前の作りの名残 (整列が呼ぶ。今は何もしない) */
export function noteLaid(_start: number, _tops: number[]): void { /* settleRows が親ごとに掛け直す */ }
/** 段ごとの決め: 上の枠の高さ・一番下の枠・枝分かれがあるか (同じ段の札も揃える) */
export interface RowLayout { rows: Map<string, number>; top: number[]; bottom: number[]; branch: boolean[]; /** 縦に積んだ箱の、段の上の枠からの下げ幅 (S-142j) */ off: Map<string, number> }
/** 縦に積む箱どうしの間 (S-142j) */
export const STACK_GAP = 28;
/**
 * (S-142j、スイッチ treeWideFit) 縦に積む子: 1 つの手の結果のうち ↩ で戻るだけの箱 (完成でない・下に何も無い) が 2 つ以上ある時のその箱たち (作った順)。
 * 並べ方では 1 つ目だけを数え、残りは同じ x で段の中に縦に積む (11-13 オーナー「スッカスカやん」、横幅を詰める)
 */
export const stackEnds = (d: TreeDoc, b: TreeBox): string[] => {
  // (スイッチ hitsSide) 積むのは外れ側だけ。当たり・打った後 (→ 同じ中身の箱の続きへ など) は横に並べる (11-14 オーナー「当たりだけ横に出して他たためば？」)
  const side = (c: TreeBox): boolean => c.out === "junk" || c.out === "junkGone" || c.out === "lost";
  // (S-28n ③) 消去の戻る枝の箱 (下に写しの札を描く) は積まず、兄弟と同じ段に横に並べる (11-28 オーナー「被ってるから」「2段目に横並びで良くないか」)
  const ends = drawnKids(d, b).filter((k) => { const c = d.boxes[k]!; return !!c.back && !c.done && c.out !== "pass" && !drawnKids(d, c).length && side(c) && !annulBackBox(d, k); });
  // (スイッチ hitsSide) 畳んだ箱は描かない (札も無い、S-142j ③)
  return ends.length >= 2 ? ends : [];
};
/** 箱の下の縁から戻り先の次の手の写しの札 (TreeBackCopy) までの間 (S-142s の但し書き ②) */
export const COPY_GAP = 28;
/**
 * (S-28n ③・S-142s の但し書き ②) 消去の戻る枝の箱の下に描く写しの札の、箱の下の縁からの背 (間 + 札の見込み。無ければ 0)。
 * 段の一番下の枠に入れ、次の段の札・箱と被らない (11-28 オーナー「2段使っていい」)。札の見込み = 見出し 1 行 + 手とお告げの行 + ☑ の行、札の倍率 CHIP_K
 */
export function backCopyH(d: TreeDoc, id: string): number {
  if (!annulBackBox(d, id)) return 0;
  const to = drawnBackOf(d, id), tb = to ? d.boxes[to] : undefined;
  if (!tb?.hand) return 0;
  const aims = tb.outs.some((o) => d.boxes[o]?.out === "hit" && d.boxes[o]!.aim);
  return COPY_GAP + Math.ceil((12 + 18 + (1 + tb.hand.omens.length) * 22 + (aims ? 18 : 0)) * CHIP_K);
}
/**
 * 段を揃える (10-28 夜オーナー「段を合わせて欲しいな今横のラインが気持ちよくない…一番下枠が出ているものに合わせてそこを起点として次の段の位置を決める。
 * 決め方は枠の上枠で決めて線を調整・オーブの位置までそろえたい」): 同じ段 (深さ) の箱は上の枠を揃え、次の段の上の枠 = その段の一番下の枠 + 48 + 札 + 48
 * (+ その段に枝分かれがあれば 48)。札もその段の一番下の枠 + 48 に揃う (背の低い箱から札までは長くなってよい)
 */
export function rowLayout(d: TreeDoc, heightOf: (id: string) => number): RowLayout {
  const rows = drawRows(d), top: number[] = [], bottom: number[] = [], branch: boolean[] = [];
  const by: string[][] = [];
  for (const [id, r] of rows) (by[r] ??= []).push(id);
  top[0] = d.boxes.start?.y ?? 0;
  // 縦に積む箱の下げ幅 (S-142j)。段はその分だけ背が高くなる
  const off = new Map<string, number>();
  for (const id of rows.keys()) { let y = 0; for (const k of stackEnds(d, d.boxes[id]!)) { if (!rows.has(k)) continue; off.set(k, y); y += heightOf(k) + STACK_GAP; } }
  for (let r = 0; r < by.length; r++) {
    const ids = by[r] ?? [];
    bottom[r] = Math.max(top[r]!, ...ids.map((id) => top[r]! + (off.get(id) ?? 0) + (passFlat(d.boxes[id]!) ? 0 : heightOf(id) + backCopyH(d, id))));
    branch[r] = ids.some((id) => !passFlat(d.boxes[id]!) && branches(d, d.boxes[id]!));
    // (S-142s2、スイッチ backUnder) 下の枠に札がある手の札の段は、その枠の分だけ広げる
    top[r + 1] = Math.round(bottom[r]! + LINE_Y + CHIP_Y + LINE_Y + (branch[r] ? LINE_Y : 0) + underGap(d, ids, CHIP_K, CHIP_Y));
  }
  return { rows, top, bottom, branch, off };
}
/** 描く段の番号 (「n 段目」と同じ 深さ + 1。畳みで 1 つの段に違う深さが混ざる時は「小〜大」、S-147f) */
export function laneTexts(d: TreeDoc, drawRows: ReadonlyMap<string, number>): string[] {
  const depth = depthRows(d), lo: number[] = [], hi: number[] = [];
  for (const [id, r] of drawRows) { const n = (depth.get(id) ?? r) + 1; lo[r] = Math.min(lo[r] ?? n, n); hi[r] = Math.max(hi[r] ?? n, n); }
  return lo.map((a, r) => (a === hi[r] ? `${a}` : `${a}〜${hi[r]}`));
}
/** 段の番号の札 (S-147f): 段の上の枠と一番下の枠の真ん中 */
export const laneMarks = (d: TreeDoc, L: RowLayout): Array<{ mid: number; text: string }> => laneTexts(d, L.rows).flatMap((text, r) => (text && L.top[r] != null ? [{ mid: (L.top[r]! + L.bottom[r]!) / 2, text }] : []));
/** 統合の線の横の区間を通す高さ (段の一番下の枠と札の間の真ん中。どの段も同じ形なので、線を横切る縦の線の上下が揃う) */
export const laneYs = (L: RowLayout): number[] => L.bottom.map((b, r) => (L.top[r + 1] != null ? b + LINE_Y / 2 : NaN)).filter((y) => Number.isFinite(y));
/**
 * 箱の縦の置き場を掛け直す: 同じ段の上の枠を揃える (rowLayout、始まりの箱の y は動かさない、x は触らない)。動かしたら true
 */
export function settleRows(d: TreeDoc, heightOf: (id: string) => number): boolean {
  if (!d.boxes.start) return false;
  const L = rowLayout(d, heightOf);
  let moved = false;
  for (const [id, r] of L.rows) {
    if (id === "start") continue;
    const b = d.boxes[id]!, y = L.top[r]!;
    if (Math.abs(b.y - y) > 0.5) { b.y = y; moved = true; }
  }
  return moved;
}

/** 箱どうしの横の間 (重なりとみなす) */
const ROOM_X = 24;
/**
 * 合流した箱を合流した親たちの真ん中へ (10-28 夜オーナー「この場合真ん中が良いなスタートと同じ立てれるがいいその方が綺麗」、S-66)。
 * 親たち = 合流した箱の親とまとめた箱の親。その横の範囲の真ん中に置き、下の箱も一緒に動かす。
 * 真ん中に同じ段のほかの箱があってぶつかる時は動かさない (今の位置のまま)。動かしたら true
 */
export function centerMerged(d: TreeDoc): boolean {
  let moved = false;
  // 親は描く親 (畳んだ消去の続きの止まった箱は札、S-28g)。隠した箱は古い位置のままなので、真ん中に入れると札から離れた (11-06 MISV6HZL、オーナー「たたんだ状態でそれだすなよ」)
  const toHead = stopToHead(stripFolds(d));
  const drawnParent = (b: TreeBox): string | null => toHead.get(b.id) ?? b.parent;
  for (const t of Object.values(d.boxes)) {
    const into = Object.values(d.boxes).filter((b) => b.back === t.id && away(d, b));
    if (!into.length || !t.parent) continue;
    const ps = [...new Set([drawnParent(t), ...into.map(drawnParent)])].map((id) => (id ? d.boxes[id] : undefined)).filter((p): p is TreeBox => !!p);
    const cs = ps.map((p) => p.x + BOX_W / 2), x = Math.round((Math.min(...cs) + Math.max(...cs)) / 2 - BOX_W / 2), dx = x - t.x;
    if (Math.abs(dx) < 1) continue;
    const sub = new Set<string>();
    const down = (id: string): void => { if (sub.has(id)) return; sub.add(id); for (const k of drawnKids(d, d.boxes[id]!)) down(k); };
    down(t.id);
    const hit = Object.values(d.boxes).some((o) => !sub.has(o.id) && !away(d, o) && sub.has(o.id) === false && [...sub].some((id) => { const b = d.boxes[id]!; return Math.abs(o.y - b.y) < 2 && o.x < b.x + dx + BOX_W + ROOM_X && b.x + dx < o.x + BOX_W + ROOM_X; }));
    if (hit) continue;
    for (const id of sub) d.boxes[id]!.x += dx;
    moved = true;
  }
  return moved;
}
