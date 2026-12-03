/**
 * use-tree-surface.ts — 木の描き面 1 枚分の作り (start A5、11-14)。前は SimTreePage に 1 つきりで、タブを替えるたびに同じ面へ別の木を描き直した
 * (オーナー 11-14「タブ化するってのは木を残しておくって意味」)。
 * スイッチ tabKeep の外: 面は 1 枚、木・開いた回数・畳み・並べの控えはページに 1 つの物 (前と同じ)。
 * スイッチ tabKeep の中: 一度開いたタブごとに面を 1 枚 (SimTreePage が v-show で並べる)。面ごとに作り直すのは
 * 視点 (Vue Flow の名前)・畳み (stripOpen の差し替え)・並べの控え (kept)・段ごとの出し (開いた回数) の 4 つ。隠れた面は中の部品ごと止め (pauseTree)、最後の木のまま残す
 */
import { computed, effectScope, getCurrentInstance, onBeforeUnmount, ref, shallowRef, triggerRef, watch, type Ref } from "vue";
import type { NodeMouseEvent } from "@vue-flow/core";
import { craftStage as s } from "../../../state/craft-stage";
import type { TreeBox as Box, TreeDoc } from "../../../services/simulator/tree/tree-model";
import { mergedAway } from "../../../services/simulator/tree/tree-merge-open";
import { bandAway } from "../../../services/simulator/tree/tree-band";
import { CHIP_K, laneMarks, laneYs, rowLayout } from "../../../services/simulator/tree/tree-row-tops";
import { placeTree } from "../../../services/simulator/tree/tree-place";
import type { KeptOrder } from "../../../services/simulator/tree/tree-place-order";
import { useStripOpen } from "../../../services/simulator/tree/tree-strip-fold";
import { setSigShown } from "../../../services/simulator/tree/tree-frame";
import { FLOW_ID, useTreeFlow } from "./use-tree-flow";
import { useStripFold } from "./use-strip-fold";
import { useFoldSlide } from "./use-fold-slide";
import { setStackOff } from "../../../services/simulator/tree/tree-fold-frac-chaos";
import { setMateData } from "../../../services/simulator/tree/tree-mates";
import { tutOn } from "../tutorial/use-sim-tutorial";
import { useTreeReveal } from "./use-tree-reveal";
import { boxHeightOf, placeKept, useRowSettle } from "./use-row-settle";
import { useTreeEdges } from "./use-tree-edges";
import { useTreeMerge } from "./use-tree-merge";
import { flag, type Flag } from "../../../web/release-flags";
import { useTreePlus } from "./use-tree-plus";
import { useTreeBands } from "./use-tree-bands";
import { backLabelOf } from "./tree-fail";
import { pauseTree, provideSurfaceDoc } from "./tree-surface";
import type { useTree } from "./use-tree";
import type { useJunkTidy } from "./use-junk-tidy";
import type { useTreeRun } from "./use-tree-run";

/** 右の欄 (箱を選んだ時だけ)。add = 横の ＋ で開いた選ぶ窓 */
export type Panel = { kind: "hand" | "aim" | "start" | "note" | "base" | "split"; id: string };
type Drag = { id: string; x: number; y: number };
/** 置き場 (SimTreePage) が全部の面へ同じ物を渡す (面ごとに替わらない。手はどれも今のタブの木へ) */
export type PageCtx = {
  keep: boolean; liveKey: Readonly<Ref<number>>; t: ReturnType<typeof useTree>;
  hand: Ref<boolean>; panel: Ref<Panel | null>; drag: Ref<Drag | null>;
  jt: ReturnType<typeof useJunkTidy>; tr100: ReturnType<typeof useTreeRun>;
  glowOf: (b: Box) => boolean; issueOf: (b: Box) => string | null; issueBoxes: () => readonly string[];
  startDrag: (b: Box, e: PointerEvent) => void; onAim: (b: Box) => void; removeHandOf: (id: string) => void; clearBack: (d: TreeDoc, id: string) => void;
  onDone: (b: Box) => void; onFail: (b: Box) => void; openIssues: () => void; goBack: (b: Box) => void; startLink: (b: Box) => void;
  goIssue: (id: string) => Promise<void>; onPaneClick: () => void; onNodeClick: (e: NodeMouseEvent) => void;
  /** 面ができた / 消えた (置き場は出ている面の物を使う。型は Surface) */
  register: (key: number, api: object | null) => void;
};

export function useTreeSurface(key: number, p: PageCtx, root: Ref<HTMLElement | null>) {
  const t = p.t;
  const live = (): boolean => !p.keep || p.liveKey.value === key;
  // 面の木・開いた回数・並べの控え・畳みの印。スイッチの外はページに 1 つの物そのまま
  const doc = p.keep ? shallowRef(t.doc.value) : t.doc;
  const opened = p.keep ? ref(0) : t.opened;
  const kept: KeptOrder = p.keep ? new Map() : placeKept;
  const foldOpen = p.keep ? ref<ReadonlySet<string>>(new Set()) : null;
  if (p.keep) {
    const inst = getCurrentInstance()!;
    useStripOpen(foldOpen); // 面ができるのは出ている時
    // 面を止めても動く所: 出ている間は今のタブの木を写す (その場の書き換え triggerRef は両方へ)・開いた回数・止める / 動かす
    const ctl = effectScope(true);
    ctl.run(() => {
      let echo = false;
      const once = (f: () => void): void => { if (echo) return; echo = true; try { f(); } finally { echo = false; } };
      watch(t.doc, (d, old) => { if (live()) once(() => { if (d !== doc.value) doc.value = d; else if (d === old) triggerRef(doc); }); }, { flush: "sync" });
      watch(doc, (d) => { if (live() && d === t.doc.value) once(() => triggerRef(t.doc)); }, { flush: "sync" });
      watch(t.opened, () => { if (live()) opened.value++; }, { flush: "sync" });
      // 隠すのはタブを替えた瞬間 (木が替わる前)。出すのは替え終えた後 (今のタブの木がこの面の木に戻ってから)
      watch(live, (on) => { if (!on) pauseTree(inst, true); }, { flush: "sync" });
      watch(live, (on) => { if (on) { useStripOpen(foldOpen); setSigShown(doc.value); pauseTree(inst, false); } });
    });
    onBeforeUnmount(() => { ctl.stop(); if (live()) useStripOpen(null); }); // 出ている面が消えたら (ページを出た・タブを閉じた) ページに 1 つの印へ戻す
  }
  const flowId = p.keep ? `${FLOW_ID}-${key}` : FLOW_ID;
  const v = useTreeFlow(doc, flowId, () => root.value);
  onBeforeUnmount(v.dispose);
  const { zoom, viewOnly, pageZ } = v;
  /**
   * 縮めて組んでいる時 (75〜99%) の倍率の逆数: 押せる物だけ大きさを戻す。100% 以上でページの zoom が 1 未満 (1280 幅で 0.85) の時はその分も戻す
   * (箱の中の押せる物が 24px を切った、オーナー 10-22 OK。1920 以上は今のまま)。75% でまで戻すと 1.57 倍になり箱の中で重なった (zoom-steps 29 件) ので 75% は前のまま
   */
  const invNow = computed(() => (viewOnly.value ? 1 : zoom.value < 1 ? 1 / zoom.value : Math.max(1, 1 / (zoom.value * pageZ.value))));
  // 縮めている間 (ホイール・つまみ) は押せる物の倍率を変えず、倍率が 0.15 秒止まってから 1 回だけ変える (run F11 ㉔)。
  // 1 歩ごとに変えると箱と札を全部描き直し、箱の背が変わって置き直し・線の道探し・大きさの見張りが毎回走った (オーナーの木 tClXbHsJ で縮める 1 回 0.2 秒)
  // 一望 (75% 未満) の ＋ の大きさ・ループの印 (TreeCanvas の 1 / zoom) も同じ: 止まった倍率 zoomRest で描く
  const inv = ref(invNow.value), zoomRest = ref(zoom.value);
  let invT = 0, invF = 0;
  // 0.15 秒はその歩の描きが終わった次のコマから数える (遅い端末で 1 歩の描きが重いと、縮めている途中で止まったと見なして並べ直しが何度も走った、11-27)
  const settle = (): void => { clearTimeout(invT); cancelAnimationFrame(invF); invF = requestAnimationFrame(() => { invT = window.setTimeout(() => { inv.value = invNow.value; zoomRest.value = zoom.value; }, 150); }); };
  watch(invNow, (n) => { if (n === 1) inv.value = n; settle(); });
  watch(zoom, settle);
  onBeforeUnmount(() => { clearTimeout(invT); cancelAnimationFrame(invF); });
  /** 線の上の手の札の倍率の逆数。(スイッチ chipShrink) 札は戻さず木と一緒に小さく = 1 (11-16 オーナー「Aで」、S-142m。hitsSide の 1.5 倍 CHIP_K はそのまま) */
  const chipInv = computed(() => 1);
  // ドラッグ中は Vue Flow の箱だけが動き、離した時に 1 回だけ組み替える (置き場の startDrag)。線は引っ張っている位置に合わせる
  const posOf = (b: Box): { x: number; y: number } => (p.drag.value?.id === b.id ? { x: p.drag.value.x, y: p.drag.value.y } : { x: b.x, y: b.y });
  const boxes = computed(() => Object.values(doc.value.boxes));
  // 消去の続きを畳む (S-28i ①、use-strip-fold.ts): 隠した箱は描かず、人の消去の箱の手の札に ×n (重ね、TreeFoldStack)、止まった箱はその下
  // (S-28h ③) 同じ流れの列の札は引き戸で開け閉め (use-fold-slide)。ほかの札は今までどおり
  const slide = useFoldSlide(doc, () => root.value);
  setMateData(() => s.data.value); // (スイッチ sibOne) 重ねる兄弟も写す兄弟と同じ鍵 (品の名前の組・MOD の数) で組むため
  setStackOff(() => tutOn.value); // (S-28h ④) チュートリアルのコースの中は兄弟の枠を畳まない (目印 T-13 の箱が消えるため)
  const sf = { ...useStripFold(doc, opened, p.keep ? ref(key) : t.active, p.issueBoxes), toggle: (head: string): Promise<void> => slide.toggle(head) }; // 引き戸が終わるまで待てる (動いている間の次の押しは効かない)
  /** 描く箱 (品質だけ上げた後の通り抜け pass は箱を描かず、打つ手の札の下に次の札か＋、tree-model の OutKind) */
  const shown = computed(() => boxes.value.filter((b) => !mergedAway(doc.value, b) && !bandAway(doc.value, b) && !sf.hidden.value.has(b.id)));
  const passes = computed(() => [] as typeof boxes.value); // (hand E3 passBox) 箱を描く時は箱の＋
  /** 開いた時は箱を上の段から順に出す (データが来てから。use-tree-reveal.ts) */
  const rv = useTreeReveal(shown, () => !!s.data.value, opened, t.bigStepNow);
  /** 出ている箱どうしの線と札だけ描く (通り抜けは箱が無いので数えない) */
  const shownEdges = computed(() => edges.value.filter((e) => [e.id, ...e.to.map((o) => o.id)].every((id) => doc.value.boxes[id]?.out === "pass" || rv.isShown(bd.drawnId(id)))));
  const heightOf = (id: string): number => v.flow.findNode(id)?.dimensions.height ?? 0;
  const { edges, chipRoom } = useTreeEdges(doc, boxes, posOf, () => rowL.value, heightOf);
  const { merged, linesAll, hoverBox, cardBox } = useTreeMerge({ doc, posOf, heightOf, segs: () => edges.value.flatMap((e) => e.segs), moving: () => p.drag.value?.id ?? null, busy: () => !!p.drag.value, reset: () => [v.flow.viewport.value, p.panel.value, p.drag.value], lanes: () => (rowL.value ? laneYs(rowL.value) : []), chips: () => edges.value.filter((e) => e.hand && e.chip).map((e) => ({ x: e.jx, y: e.jy, w: chipRoom.value.get(e.id) ?? 340 })), wait: () => !rv.done.value || t.baseCostBusy.value || rv.visible.value.length < shown.value.length || rv.visible.value.some((b) => !heightOf(b.id)) || inv.value !== invNow.value || zoomRest.value !== zoom.value });
  // 札の幅は名前を切らない幅 (… で切れている分を足す) × 今の倍率で拡げる分 (全体表示で並んでも重ならない)。探すのはこの面の中だけ (隠れた面にも同じ id の札がある)
  const widthOf = (el: HTMLElement | null | undefined): number | undefined => {
    if (!el) return undefined;
    const name = el.querySelector<HTMLElement>(".truncate");
    return (el.offsetWidth + (name ? name.scrollWidth - name.clientWidth : 0)) * Math.max(1, chipInv.value) * CHIP_K; // 札の大きさの倍率 (スイッチ hitsSide)
  };
  const chipNatural = (id: string): number | undefined => widthOf((root.value ?? document).querySelector<HTMLElement>(`[data-hand-of="${id}"]`));
  /**
   * (スイッチ chipOnce) 並べ 1 回の間は札を 1 回の一覧から引く (同じ id は文書の順で最初の物 = querySelector と同じ札)。
   * 札ごとに面の全部を探し、555 箱の木で開く時に 0.65 秒、手を置くたびの並べでも走っていた (r/s0hIXAlm、12-04)
   */
  const chipsOnce = (): ((id: string) => number | undefined) => {
    if (!flag("chipOnce" as Flag)) return chipNatural;
    const m = new Map<string, HTMLElement>();
    for (const el of (root.value ?? document).querySelectorAll<HTMLElement>("[data-hand-of]")) { const k = el.dataset.handOf; if (k !== undefined && !m.has(k)) m.set(k, el); }
    return (id) => { const el = m.get(id); return el?.isConnected ? widthOf(el) : chipNatural(id); }; // 一覧に無い・外れた札は今までどおり探す
  };
  /**
   * (スイッチ chipOnce) 行の詰め (use-row-settle)・並べ直し (tidyNow) も札を 1 回の一覧から引く。一覧は同じ同期の間だけ使い、次の微小な間で捨てる
   * (画面の DOM は Vue の更新でしか変わらず、更新は同期の間には走らない = querySelector と同じ札)。札ごとの面の全部の探しが手を置くたびに 0.75 秒 (開発版、r/s0hIXAlm 12-04)
   */
  let chipTick: ((id: string) => number | undefined) | null = null;
  const chipLazy = (id: string): number | undefined => {
    if (!flag("chipOnce" as Flag)) return chipNatural(id);
    if (!chipTick) { chipTick = chipsOnce(); queueMicrotask(() => { chipTick = null; }); }
    return chipTick(id);
  };
  // 行の高さは箱の本当の高さで詰める (描く前は見込み、描いた後に use-row-settle が直す)
  const measureBox = (id: string): number | undefined => v.flow.findNode(id)?.dimensions.height || undefined;
  const tidyOf = (d: TreeDoc): void => void placeTree(d, boxHeightOf(measureBox), chipsOnce(), kept);
  useRowSettle(doc, measureBox, chipLazy, { opened, loading: t.loading }, kept);
  /** 乗せた箱につながる木の線 (parent = その箱の手から子へ、child = 親の手からその箱へ、S-85b) */
  const edgeHot = (e: { id: string; to: Array<{ id: string }> }): "parent" | "child" | null => (!hoverBox.value ? null : e.id === hoverBox.value ? "parent" : e.to.some((o) => o.id === hoverBox.value) ? "child" : null);
  const rowL = computed(() => rowLayout(doc.value, boxHeightOf(measureBox)));
  // 段の札は 11-11 から木の面の中に重ねる (枠の幅が変わらない) ので、帯の幅の変わりを木の送りで打ち消す laneShift は呼ばない
  const lanes = computed(() => laneMarks(doc.value, rowL.value));
  // 箱の下の ＋ (押すだけ = 次に打つ手の窓、use-tree-plus.ts)
  const { onPlus } = useTreePlus({ viewOnly, startLink: p.startLink });
  const bd = useTreeBands({ doc, selectedId: () => p.panel.value?.id ?? null, issueOf: p.issueOf, openHand: (id) => (p.panel.value = { kind: "hand", id }), onPlus: (b, e) => onPlus(b, "next", e), edit: t.edit }); // 削減の手前の枠の帯 (S-65c ⑫)
  /** Vue Flow に渡す箱 (位置は木の形のまま。動かせるのは組める時だけ = 手・一望・戻り先を選んでいる間は画面だけ動く) */
  const flowNodes = computed(() => [...rv.visible.value.map((b) => ({ id: b.id, type: "box", position: posOf(b), draggable: false, selectable: false, connectable: false }))]);
  // Vue Flow へは setNodes で直接入れる (:nodes で渡すと、Vue Flow が中の並びを書き戻している一瞬の変化を拾わず、
  // 見本を開いた時に始まりの箱しか出なかった。10-23 開発版で見た)
  // (スイッチ flowInPlace) 箱の顔ぶれと並びが前と同じなら setNodes で全部を作り直さず、位置の変わった箱だけ位置を書き換える
  // (setNodes は全部の箱を混ぜ直して並びを入れ替え、描き直しが全部の箱に及ぶ。r/s0hIXAlm で手を置くたびに 0.7 秒 + 描き直し、開発版 12-04)。
  // setNodes で変わるのは位置だけ (型・動かせるかは決まった値) なので、出る物は同じ
  let flowIds = "";
  watch(flowNodes, (n) => {
    const ids = n.map((x) => x.id).join(",");
    if (flag("flowInPlace" as Flag) && ids === flowIds && n.every((x) => v.flow.findNode(x.id))) { // Vue Flow の側で箱が欠けていたら今どおり作り直す
      for (const x of n) { const g = v.flow.findNode(x.id)!; if (g.position.x !== x.position.x || g.position.y !== x.position.y) g.position = { ...x.position }; }
      return;
    }
    flowIds = ids;
    v.flow.setNodes(n);
  }, { immediate: true });
  /** ドットの格子 (Vue Flow の送りと倍率に合わせて動く) */
  const grid = computed(() => {
    const { x, y, zoom: z } = v.flow.viewport.value;
    return { backgroundImage: "radial-gradient(rgba(214,180,120,0.16) 1.2px, transparent 1.7px)", backgroundSize: `${22 * z}px ${22 * z}px`, backgroundPosition: `${x}px ${y}px` };
  });
  const backLabel = (b: Box): string => backLabelOf(doc.value, b);
  provideSurfaceDoc({ doc, opened });
  /** 置き場が出ている面へ届ける物 (寄る・整列・畳み・帯・＋・乗せた箱) */
  const api = { key, doc, kept, v, sf, rv, bd, hoverBox, cardBox, linesAll, measureBox, chipNatural: chipLazy, tidyOf };
  p.register(key, api);
  onBeforeUnmount(() => p.register(key, null));
  return { ...api, slideCss: slide.css, flowId, pageZ, zoom, viewOnly, inv, zoomRest, chipInv, grid, lanes, posOf, shown, passes, shownEdges, edgeHot, chipRoom, merged, onPlus, backLabel };
}
export type Surface = ReturnType<typeof useTreeSurface>;
