/**
 * use-tree-merge.ts — SimTreePage の戻りの見え方の動き (2026-10-22、SimTreePage が 500 行を超えるので分けた): 戻りの矢印だけの箱から行き先へ流れ込む線
 * (tree-merge.ts の mergeReqs → tree-lines の routeBacks、同じ行き先は束ねる)・&lines=a の「線を全部表示」・乗せている箱とホバーのカード
 */
import { onScopeDispose, ReactiveEffect, ref, shallowRef, watch, type Ref } from "vue";
import { BOX_H, BOX_W, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { CHIP_HALF, mirrorPath, mirrorPos, mirrorSeg, roundPath, routeBacks, type BackReq, type Seg } from "./tree-lines";
import { sideRoute } from "./tree-lines-grid";
import { joinPath, mergeReqs } from "./tree-merge";
import { mergedAway } from "../../../services/simulator/tree/tree-merge-open";
import { stripHidden } from "../../../services/simulator/tree/tree-strip-fold";
import { flag, type Flag } from "../../../web/release-flags";
import type { JoinJob } from "./tree-join-worker";

/** 引いた線 (線の一覧と線の id → 道) */
type Drawn = { lines: ReturnType<typeof mergeReqs>["lines"]; paths: Map<string, string> };
/** まだ 1 度も引いていない間に返す空の線 (毎回作ると線の層が描き直される) */
const NO_LINES: Drawn = { lines: [], paths: new Map<string, string>() };
/** 合流の線を引き直す前に、入力 (箱の位置・高さ) が変わらないのを待つ時間 */
const SETTLE_MS = 120;

/**
 * (スイッチ lineWorker) 統合の線の道 (joinPath) を引く裏の作業員 (1 つを使い回す)。返ってきたら頼んだ時の線の表へ書き、まだ画面の線ならもう 1 度出す。
 * 道の形は画面で引く時と同じ。引けるまでは前の道 (無ければその線は出さない)
 */
let joinWorker: Worker | null = null, joinNo = 0;
const joinWait = new Map<number, (out: Array<{ id: string; d: string; mark: { x: number; y: number } }>) => void>();
function askJoins(jobs: JoinJob[], done: (out: Array<{ id: string; d: string; mark: { x: number; y: number } }>) => void): void {
  if (!joinWorker) {
    joinWorker = new Worker(new URL("./tree-join-worker.ts", import.meta.url), { type: "module" });
    joinWorker.onmessage = (e: MessageEvent<{ no: number; out: Array<{ id: string; d: string; mark: { x: number; y: number } }> }>) => { const f = joinWait.get(e.data.no); joinWait.delete(e.data.no); f?.(e.data.out); };
  }
  const no = ++joinNo;
  joinWait.set(no, done);
  joinWorker.postMessage({ no, jobs });
}

/** 乗せた時だけ光る線の道: 初めて get された時にその 1 本だけ引いて覚える (引き直しで全部は引かない。S-145) */
class LazyPaths extends Map<string, string> {
  constructor(private readonly pending: Map<string, () => string | undefined>) { super(); }
  override get(id: string): string | undefined {
    const f = this.pending.get(id);
    if (f) { this.pending.delete(id); const p = f(); if (p) this.set(id, p); }
    return super.get(id);
  }
}

export function useTreeMerge(o: {
  doc: Ref<TreeDoc>; posOf: (b: TreeBox) => { x: number; y: number }; segs: () => Seg[];
  /** 箱の今の高さ (アイテムの枠で BOX_H より高い。測れなければ BOX_H。線がほかの箱を横切っていた、10-27 オーナーの絵) */ heightOf?: (id: string) => number;
  /** カードを出さない・消す時 (引っ張っている・画面が動いた・欄を開いた) */ busy: () => boolean; reset: () => unknown;
  /** 統合の線の横の区間を通す高さ (段の間、tree-row-tops の laneYs) */ lanes?: () => number[];
  /** 引っ張っている箱 (その間はその箱に触れる線だけ引き直す、離したら全部。run F11) */ moving?: () => string | null;
  /** 手の札の真ん中と札の最大の幅 w (統合の線が避ける。札を横切っていた、線の見張り L3) */ chips?: () => Array<{ x: number; y: number; w?: number }>;
  /** 線を引くのを待つ間 (箱が出そろって高さが測れる前・始まりの値段の計算中・倍率の後の押せる物の大きさが決まる前)。引っ張っている間は待たない */ wait?: () => boolean;
}) {
  let before: { paths: Map<string, string>; marks: Map<string, { x: number; y: number } | undefined> } | null = null;
  /** 線の入力 → 引いた線 (1 手で同じ線を何度も全部引き直し、1 つ戻すでも引いていた、run F11 ⑫) */
  const drawn = new Map<string, { lines: ReturnType<typeof mergeReqs>["lines"]; paths: Map<string, string> }>();
  /**
   * 引いた線。入力が変わったら次のコマで 1 回だけ引き直す (引っ張っている間はすぐ)。前は computed で、白紙の後の 1 つ戻すで 56 箱が戻ると
   * 箱の高さが測れて並べ直すたびに途中の形で 8 回引き直した (1 回 20〜30ms、11-05 オーナー「白紙ご1つ戻るボタンでぎゃっと固まる」)
   */
  const merged = shallowRef<ReturnType<typeof draw>>();
  let frame = 0, settle = 0;
  /** 待っている間に返す前の線 (merged を effect の中で読むと自分を呼び直すので、ただの変数に持つ)・待ち始めた時刻 */
  let lastOut: Drawn | undefined, waitAt = 0;
  /** 待つのはこの長さまで (箱が出ないまま等で待ち続けない) */
  const WAIT_MAX = 8000;
  const eff = new ReactiveEffect(() => draw());
  const later = (): void => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; merged.value = eff.run(); }); };
  /**
   * 1 手の後は箱の高さが測れて並べ直すたびに入力が変わる。落ち着くまで (SETTLE_MS 入力が変わらない) 待ってから 1 回だけ引く
   * (前は変わるたびに次のコマで引き直し、箱 70 の木で 1 回 0.5〜1 秒 × 数回止まった = 要望 88df3901、11-11 オーナー「めっちゃ途中重かったぞ」)
   */
  const settled = (): void => { clearTimeout(settle); settle = window.setTimeout(() => { settle = 0; later(); }, SETTLE_MS); };
  eff.scheduler = () => { if (o.moving?.()) { clearTimeout(settle); settle = 0; cancelAnimationFrame(frame); frame = 0; merged.value = eff.run(); } else settled(); };
  // 最初は次のコマで (呼ぶ側の段の決め rowL などはこの後に作られる)
  later();
  onScopeDispose(() => { clearTimeout(settle); cancelAnimationFrame(frame); eff.stop(); });
  function draw(): Drawn {
    const d = o.doc.value;
    const mv = o.moving?.() ?? null;
    // 箱が出そろって高さが測れ、始まりの値段の計算 (スタートの箱の背が変わる) と倍率の後の押せる物の大きさが決まるまで引かない (開く時に見込みの高さ・
    // 測った高さ・値段が出た後の高さで 3 回引き、540 箱の木で 1 回 3〜5 秒が 3 回 = 12 秒だった。12-03 r/uC0pZjCS)。待つ間は前の線のまま、0.5 秒ごとに見直す
    if (!mv && o.wait?.()) {
      if (!waitAt) waitAt = performance.now();
      if (performance.now() - waitAt < WAIT_MAX) { clearTimeout(settle); settle = window.setTimeout(() => { settle = 0; later(); }, 500); return lastOut ?? NO_LINES; }
    }
    waitAt = 0;
    return (lastOut = drawNow(d, mv));
  }
  function drawNow(d: TreeDoc, mv: string | null): Drawn {
    /** 引っ張っている間、この線は前の道のまま (引っ張っている箱に触れない・前の道がある) */
    const keepOf = (id: string, from: string, to: string): string | undefined => (mv && from !== mv && to !== mv ? before?.paths.get(id) : undefined);
    const pos = (id: string) => ({ ...o.posOf(d.boxes[id]!), w: BOX_W, h: o.heightOf?.(id) || BOX_H });
    const all = mergeReqs(d, pos);
    // (end A2、スイッチ hitsSide) 札も描かない畳みの箱からは引かない (位置が古いまま。線は use-tree-edges が手の札から行き先へ直に引く)
    const hid = stripHidden(d), off = (id: string): boolean => hid.has(id.split(">")[0]!);
    const reqs = hid.size ? all.reqs.filter((r) => !off(r.id)) : all.reqs, lines = hid.size ? all.lines.filter((l) => !hid.has(l.from) && !hid.has(l.to)) : all.lines;
    // 避ける箱 = 描く箱。11-11 からまとめた箱も各親の下に描く (S-66) ので、描かないのはヒネコラのハズレの先頭へまとめた箱 (mergedAway) と畳んで隠した箱 (stripHidden) だけ。
    // 前は merged を全部外し、戻りの線がまとめた箱の上を通った (オーナーの木 lfUrzYOg の b26→b7 と b19、線の見張り L3。S-145、スイッチ treeOwnHeight)。
    // 隠した箱は位置が古いまま残り、道探しの相手が倍になって 1 回 1.6 秒掛かった (d-a708822d94 の 隠し 204 箱、12-02。木の線 use-tree-edges の avoid と同じ形)
    const drawnBox = (id: string): boolean => !hid.has(id) && !mergedAway(d, d.boxes[id]!);
    // 統合の線 (当たり → 同じ状態の当たり) は向き合う辺どうしを、ほかの箱を避けて結ぶ (tree-merge の joinPath)
    const joinPaths = new Map<string, string>();
    // 手の札は幅が名前で変わるので広めに見る (札の幅の多くは 200 より狭い)。札は画面の大きさで一定 (倍率が低いと木の座標で広い) なので、
    // 札の最大の幅 (chipRoom、TreeHandChip の maxWidth) で見る (全体表示で合流の線が隣の札を横切った、okPcmPyY の b23→b5 と札 b12、線の見張り L3)
    const chipBoxes = (o.chips?.() ?? []).map((c) => { const w = c.w ? c.w : 200; return { x: c.x - w / 2, y: c.y - CHIP_HALF, w, h: CHIP_HALF * 2 }; });
    const treeSegs = o.segs();
    const inputKey = !mv ? JSON.stringify([reqs, lines, Object.keys(d.boxes).filter(drawnBox).map(pos), treeSegs, chipBoxes, o.lanes?.() ?? []]) : null;
    const memo = inputKey ? drawn.get(inputKey) : undefined;
    if (memo) { before = { paths: memo.paths, marks: new Map(memo.lines.map((l) => [l.id, l.mark])) }; return memo; }
    // 統合の線も横の辺の真ん中どうしを最短で (S-144・S-145)。同じ箱へ 2 本以上入る時は辺の真ん中から 8 ずつずらす。通れなければ前の道 (joinPath)
    // 描く箱だけ (まとめて描かない箱 = merged、S-66 案 A は位置が古いまま残るので、木の端・避ける箱に入れると木の外を回った。10-29 kamasan の b15→b2・b16→b3、S-145)
    const ids = Object.keys(d.boxes).filter(drawnBox);
    const allX = ids.map(pos);
    const X0 = Math.min(...allX.map((b) => b.x)), X1 = Math.max(...allX.map((b) => b.x + b.w));
    const joins = lines.filter((l) => l.kind === "join"), nth = new Map<string, number>();
    const useWorker = flag("lineWorker" as Flag), jobs: JoinJob[] = [];
    for (const l of joins) {
      const was = keepOf(l.id, l.from, l.to);
      if (was) { nth.set(l.to, (nth.get(l.to) ?? 0) + 1); joinPaths.set(l.id, was); l.mark = before!.marks.get(l.id); continue; }
      const others = [...ids.filter((x) => x !== l.from && x !== l.to).map(pos), ...chipBoxes];
      {
        const n = joins.filter((x) => x.to === l.to).length, i = nth.get(l.to) ?? 0;
        nth.set(l.to, i + 1);
        const side = sideRoute(pos(l.from), pos(l.to), others, X0, X1, { to: (i - (n - 1) / 2) * 8 });
        if (side) {
          joinPaths.set(l.id, roundPath(side));
          // 鎖の印は道の真ん中の区間の真ん中
          const a = side[Math.floor((side.length - 1) / 2)]!, z = side[Math.floor((side.length - 1) / 2) + 1] ?? a;
          l.mark = { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 };
          continue;
        }
      }
      if (useWorker) {
        // 裏で引く。それまでは前の道 (同じ線の前の形)
        jobs.push({ id: l.id, from: pos(l.from), to: pos(l.to), others, segs: treeSegs, lanes: o.lanes?.() ?? [] });
        const p0 = before?.paths.get(l.id);
        if (p0) { joinPaths.set(l.id, p0); l.mark = before!.marks.get(l.id); }
        continue;
      }
      const j = joinPath(pos(l.from), pos(l.to), others, treeSegs, o.lanes?.() ?? []);
      joinPaths.set(l.id, j.d); l.mark = j.mark;
    }
    // 行き先の箱の左の辺へ入る線はそのまま、右の辺へ入る線 (flip) は左右を裏返して同じ道の探し方で引き、描く時に戻す
    const bx = ids.map(pos), sg = o.segs();
    const flip = reqs.filter((r) => r.flip);
    const back = routeBacks(flip.map((r) => ({ ...r, from: mirrorPos(r.from), to: mirrorPos(r.to), end: { x: -r.end.x, y: r.end.y }, start: r.start && { x: -r.start.x, y: r.start.y } })), bx.map(mirrorPos), sg.map(mirrorSeg), { bundle: true });
    const bundled = routeBacks(reqs.filter((r) => !r.flip), bx, sg, { bundle: true });
    for (const [id, p] of back) bundled.set(id, mirrorPath(p));
    // 再挑戦の線は乗せた時に 1 本だけ光るので、ほかの線を避けず 1 本ずつ引く。今の向きで木の中に通り道が無ければ反対の辺から、
    // どちらも無い時だけ前の道 (束ねて引いた木の外の列)。全部を一緒に引くと先に引いた線に押されて外の列を回り、木を囲む四角になった (S-87c、10-28 深夜オーナー「P１は案①だな」)
    // 再挑戦 (back) も灰の ↩ (fwd) も乗せた時だけ出るので、引き直しでは引かず、乗せて読まれた時にその 1 本だけ引いて覚える (LazyPaths。覚えは箱の配置が変わると
    // 次の draw で捨てる。前は引き直しのたびに 34 本を 1 本 37ms で全部引き、1 回 1.2 秒掛かった。d-a708822d94、12-02。S-145)
    const pending = new Map<string, () => string | undefined>();
    const kinds = new Map(lines.map((l) => [l.id, l.kind])), lineOf = new Map(lines.map((l) => [l.id, l]));
    const mir = (r: BackReq): BackReq => ({ ...r, from: mirrorPos(r.from), to: mirrorPos(r.to), end: { x: -r.end.x, y: r.end.y }, start: r.start && { x: -r.start.x, y: r.start.y } });
    const other = (r: BackReq): BackReq => ({ ...r, flip: !r.flip, end: { x: r.flip ? r.to.x + 24 : r.to.x + r.to.w! - 24, y: r.end.y } });
    // 道は箱の上 24 の段の間で終わるので、そこから箱の上の縁まで下ろす (空中で止まって見えた、10-28 深夜オーナー「途中で終わってる奴もある」。線の見張り L1)
    const down = (p: string | undefined, r: BackReq, end = r.end): string | undefined => p && `${p} L ${end.x} ${r.to.y}`;
    // 引っ張っている間に読まれた線の前の道 (前の覚えの写し。前の LazyPaths を抱えると覚えが鎖につながって捨てられない)
    const prev = mv && before ? new Map(before.paths) : null;
    const paths = new LazyPaths(pending);
    for (const r of reqs) {
      if (kinds.get(r.id) === "join") { const p = down(bundled.get(r.id), r); if (p) paths.set(r.id, p); continue; }
      pending.set(r.id, () => {
        const line = lineOf.get(r.id), was = line && mv && line.from !== mv && line.to !== mv ? prev?.get(r.id) : undefined;
        if (was) return was;
        // まず横の辺の真ん中どうしを最短で (S-87c、10-28 深夜オーナー「枠の横枠空いてるから最短距離で…その枠の真ん中に付ける」)。箱の上の縁へ下ろす足し (backRoute) はしない
        const others = bx.filter((b) => !(b.x === r.from.x && b.y === r.from.y) && !(b.x === r.to.x && b.y === r.to.y));
        const side = sideRoute(r.from, r.to, [...others, ...chipBoxes], X0, X1);
        if (side) return roundPath(side);
        const one = (q: BackReq): string | undefined => q.flip ? (() => { const p = routeBacks([mir(q)], bx.map(mirrorPos), sg.map(mirrorSeg), { inside: true, avoid: chipBoxes.map(mirrorPos) }).get(q.id); return p && mirrorPath(p); })() : routeBacks([q], bx, sg, { inside: true, avoid: chipBoxes }).get(q.id);
        const o2 = other(r), p1 = one(r), p = p1 ?? one(o2);
        return p ? down(p, r, p1 ? r.end : o2.end) : down(bundled.get(r.id), r);
      });
    }
    for (const [id, p] of joinPaths) paths.set(id, p);
    before = { paths, marks: new Map(lines.map((l) => [l.id, l.mark])) };
    const out: Drawn = { lines, paths };
    if (inputKey) { if (drawn.size >= 8) drawn.delete(drawn.keys().next().value!); drawn.set(inputKey, out); }
    if (jobs.length) {
      askJoins(jobs, (res) => {
        // 頼んだ時の入力の答えなので、その時の線の表 (覚え drawn も同じ物) へ書く。今の画面の線なら出し直す
        const lineOf2 = new Map(lines.map((l) => [l.id, l]));
        for (const r of res) { paths.set(r.id, r.d); const l = lineOf2.get(r.id); if (l) l.mark = r.mark; before?.marks.set(r.id, r.mark); }
        if (lastOut === out || merged.value === out) { const next: Drawn = { lines: [...lines], paths }; lastOut = next; merged.value = next; if (inputKey) drawn.set(inputKey, next); }
      });
    }
    return out;
  }
  // スイッチ simNoLineMemo: 帯の「線」を出さないので、覚えた入は見ず全員「切」(統合の線は乗せた箱だけ) に固定。覚えた値は書き換えない
  const linesAll = ref(false);
  /** 乗せている箱 (線を濃く) と、少し待ってから出すホバーのカード (全部の箱・戻り先を選んでいる時の候補の箱も。オーナー 10-22「全てカードが出るように」) */
  const hoverBox = ref<string | null>(null);
  const cardBox = ref<string | null>(null);
  let t = 0;
  watch(hoverBox, (id) => { clearTimeout(t); cardBox.value = null; if (id) t = window.setTimeout(() => { if (hoverBox.value === id && !o.busy()) cardBox.value = id; }, 350); });
  watch(o.reset, () => { cardBox.value = null; });
  return { merged, linesAll, hoverBox, cardBox };
}
