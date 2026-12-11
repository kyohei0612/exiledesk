<!--
  TreeCanvas.vue — 木の枠の中の描き面 (Vue Flow と箱・線・打つ手の札・合流の線・回した層・＋の線・段の札)。SimTreePage から切り出した (11-14、start A5)。
  面ごとの作り (視点・畳み・並べ・段ごとの出し・線・合流・帯・＋) は use-tree-surface.ts、手と窓は置き場 (SimTreePage) の物を page で受け取る。
  スイッチ tabKeep の中はタブごとに 1 枚 (置き場が v-show で並べる)、外は 1 枚
-->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { VueFlow } from "@vue-flow/core";
import Icon from "../../../components/ui/Icon.vue";
import TreeBox from "./TreeBox.vue";
import TreeStripFold from "./TreeStripFold.vue";
import TreeFoldStack from "./TreeFoldStack.vue";
import TreeHandChip from "./TreeHandChip.vue";
import TreeMergeLayer from "./TreeMergeLayer.vue";
import TreeRunLayer from "./TreeRunLayer.vue";
import TreeLaneTags from "./TreeLaneTags.vue"; import TreeColTags from "./TreeColTags.vue"; import { handFind, handFindLit } from "./tree-hand-find";
import TreeZoomHold from "./TreeZoomHold.vue";
import { usePaneSizes } from "./use-pane-sizes";
import { DEV_BUILD, flag } from "../../../web/release-flags";
import { LINE } from "./use-tree-edges";
import { laneBandW } from "./tree-lane-band";
import { BOX_H, BOX_W, type TreeBox as Box, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { tr } from "../../../i18n/lang";
import { useTreeSurface, type PageCtx } from "./use-tree-surface";
import { usePlusHit } from "./plus-tap";
import { SAME_TONES, spotArc, spotCss, type SpotArc } from "./tree-spot-arc";
import { COPY_GAP } from "../../../services/simulator/tree/tree-row-tops";
import { annulBackBox, backSpotOf, downStack, drawnBackOf, hiddenCount, linkCounts, stripFolds } from "../../../services/simulator/tree/tree-strip-fold";
import TreeBackCopy from "./TreeBackCopy.vue";
import { copyPickOf } from "./tree-one-mod-copy";
import { craftStage as cs } from "../../../state/craft-stage";
import { stepOf } from "./tree-fail";
import { confirmFocus, confirmOpening, drawnLook } from "./confirm-focus";
import { confirmSpot } from "./confirm-spot";
import { treeFx, useTreeFx } from "./use-tree-fx";

type Lane = { text: string };
type ChipEdge = { chip?: unknown };
const props = defineProps<{ tabKey: number; page: PageCtx }>();
/** (S-201g ⑥、スイッチ lapTwo。表 FLAGS の行はブラックが足すまで as Flag) 要確認の照らしの札を描く箱へ寄せる */
const root = ref<HTMLElement | null>(null);
/** (start A5) 倍率と移動が掛かる層 (Vue Flow の .vue-flow__transformationpane)。面の中身を Teleport でここへ出す (出来るまで待つ) */
const paneEl = ref<HTMLElement | null>(null);
onMounted(() => {
  let n = 0;
  const find = (): void => { paneEl.value = root.value?.querySelector<HTMLElement>(".vue-flow__transformationpane") ?? null; if (!paneEl.value && n++ < 60) requestAnimationFrame(find); };
  find();
});
// 置き場の手と窓 (全部の面で同じ物) と、この面の作り (テンプレートは切り出す前と同じ名前で使う。ref は上の段なので自動で外れる)
const { t, hand, panel, jt, glowOf, tr100, issueOf, startDrag, onAim, onDone, onFail, openIssues, goBack, startLink, goIssue, onPaneClick, onNodeClick } = props.page;
const { flowId, pageZ, grid, lanes, v, sf, doc, backLabel, viewOnly, zoom, zoomRest, inv, chipInv, bd, onPlus, hoverBox, shownEdges, edgeHot, rv, posOf, chipRoom, passes, merged, shown, slideCss } = useTreeSurface(props.tabKey, props.page, root);
/**
 * (sim-rules-layout I21 = layout I21、スイッチ treeLod) 全体が見える低い倍率では、箱を地の色 1 色と枠の色の四角で描き、中身と線の上の手の札は描かない (大きさは同じ =
 * 並べ方・線・高さの測りは変わらない)。木全体が入る 3% で 540 箱の木をドラッグすると 1 コマ 84 ms (12 fps) だった (GPU の描き、12-03 r/uC0pZjCS)。
 * 案 1 = 10% より下 (12-03 は 20% より下、オーナー 12-04「10％からでいい」)、案 2 (開発版の ?lod=2) = 33% 以下で題の札は残す。止まった倍率 zoomRest で切り替える (縮めている途中は切り替えない)
 */
const LOD_PLAN = DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).get("lod") === "2" ? 2 : 1;
const lod = computed(() => (LOD_PLAN === 2 ? (zoomRest.value <= 0.33 ? "2" : undefined) : zoomRest.value < 0.1 ? "1" : undefined));
/** (layout I19) 指の端末で ＋ の押せる所の幅 (倍率・箱の数が変わったら測り直す) */
const plusHit = usePlusHit(root, () => [zoom.value, viewOnly.value, Object.keys(doc.value.boxes).length]);
/** (S-28h ④) 開いた兄弟の「≈ 畳む」は一番右の枠の右上の角 (枠の上、右端に揃える) (11-20 オーナー「畳むは右枠に出して」)。ほかの畳みは今のまま開いた枝の左 */
const refoldAt = (f: { kind?: string; head: string; keep?: string; cols?: string[] }): { x: number; y: number; inv: number; right?: boolean } => {
  // (S-28i) 縦の重ねを開いた「≈ 畳む」は前の箱の右上の角 (兄弟と同じ置き方)
  if (f.keep && f.keep === f.head) { const q = posOf(doc.value.boxes[f.head]!); return { x: q.x + BOX_W, y: q.y, inv: inv.value, right: true }; }
  if (f.kind !== "same" || !f.cols?.length) return { ...posOf(doc.value.boxes[f.keep ?? f.head]!), inv: inv.value };
  const ps = [f.keep ?? f.head, ...f.cols].filter((id) => doc.value.boxes[id]).map((id) => posOf(doc.value.boxes[id]!));
  const r = ps.reduce((a, b) => (b.x > a.x ? b : a));
  return { x: r.x + BOX_W, y: r.y, inv: inv.value, right: true };
};
/** (S-146b、スイッチ hitsSide) 乗せている手の札 (その手の ↩ の畳みの戻り先へ青い線を出す) */
const hoverChip = ref<string | null>(null);
/** (S-146b ④) 乗せている戻り先の手の札 (その ↩ の箱の id)。戻り先の照らしはこの札だけ (箱に乗せた時は繋がる線の強調 = hoverBox、オーナー 11-30) */
const hoverCopy = ref<string | null>(null);
/** (layout D4) 描いている箱の上の辺 → その段で一番下の箱の下の端 */
const rowLow = computed(() => { const m = new Map<number, number>(); for (const b of shown.value as Box[]) { const p = posOf(b), y = p.y + bodyH(b.id); if (y > (m.get(p.y) ?? -Infinity)) m.set(p.y, y); } return m; });
/** (end A2 の但し書き ②、スイッチ annulBack) 枝の端の ↩ の箱の下に写す戻り先の次の手の札 (戻り先に手がまだ無い時は出さない = 戻る箱も未設定のまま、S-28n ④) */
const backCopies = computed(() => (rv.done.value ? shown.value : []).flatMap((b: Box) => {
  const to = annulBackBox(doc.value, b.id) ? drawnBackOf(doc.value, b.id) : null, tb = to ? doc.value.boxes[to] : undefined;
  if (!tb?.hand) return [];
  // ☑ の狙いの MOD は写さない (MOD の名前で札が横に伸びた。オーナー 11-28「MOD名のせいだからMODなしにしようかここ」)
  // (layout D4、スイッチ copyRowAlign) 写しの上は同じ描く段 (上の辺が同じ) で一番背の高い箱の下に揃える (中身の高さで写しがばらつかない。オーナー 12-04「ア」)
  const p = posOf(b), low = rowLow.value.get(p.y) ?? p.y + bodyH(b.id);
  return [{ id: b.id, to: tb.id, hand: tb.hand, step: stepOf(doc.value, tb.id), x: p.x + BOX_W / 2, y: low + COPY_GAP, top: p.y }];
}).map((c, _i, all) => {
  // (end A2 ② の幅) 戻り先の手の札の幅の上限 (ツリーの座標): 同じ段の隣の戻り先の手の札の真ん中まで − 12・同じ段の隣の箱の縁まで − 12。はみ出す名前は … で切る
  // (要望 36b235d4: 引いた倍率で戻り先の手の札が箱の 3 倍の幅に広がり、隣の箱の手の札と背の高い隣の箱に重なって上に乗り、隣の次の手を押せなかった)
  const row = (y: number): boolean => Math.abs(y - c.top) < 1;
  const copies = all.filter((o) => o !== c && row(o.top)).map((o) => Math.abs(o.x - c.x) - 12);
  const boxes = shown.value.filter((b: Box) => b.id !== c.id && row(posOf(b).y)).map((b: Box) => 2 * (Math.abs(posOf(b).x + BOX_W / 2 - c.x) - BOX_W / 2) - 12);
  return { ...c, room: Math.max(BOX_W, Math.min(COPY_MAX, ...copies, ...boxes)) };
}));
/** 戻り先の手の札の幅の上限 (隣が無い時、手の札の CHIP_MAX と同じ) */
const COPY_MAX = 340;
/** (S-51g) 手の札 → 行き先 → 線の本数 */
const linkN = computed(() => linkCounts(doc.value, sf.folds.value));
/** 手の札の「行き先は同じ枠へ (n)」の n = 線の本数 */
const linkSum = (id: string, n: number): number => { const m = linkN.value?.get(id); return m ? [...m.values()].reduce((a, b) => a + b, 0) : n; };
/**
 * (S-146b、スイッチ linkChipHover) 同じ枠へ・同じ中身の箱の続きへの緑の線と ↩ の青い線は描かず、手の札に乗せた時だけ、ほかを暗くして札から行き先の箱へ弧の矢印を流し、
 * 行き先の箱を照らす (緑 = 同じ枠・青 = ↩)。11-14 オーナー「これも青と同じくホバー時に出るよーにしようか」「弧を描いた矢印でアニメーションつけてここにいくよーみたいな感じで」
 */
type LinkTo = { link?: boolean };
const hideLink = (o: LinkTo): boolean => !!o.link;
type SpotEdge = { id: string; jx: number; jy: number; to: Array<{ id: string; link?: boolean }>; backLines?: Array<{ id: string }> };
/** 箱の本体の高さ (下の削減の帯を入れない。弧は本体の下の辺へ着く = 帯の下で止まらない、11-16 B2) */
/** (S-28h ④) 左の枠の後ろへ重ねている兄弟の畳み (左の枠が描かれている物だけ) */
const stacks = computed(() => [...sf.folds.value.values()].filter((f) => f.stack && f.keep && doc.value.boxes[f.keep] && !sf.hidden.value.has(f.keep)));
/** (S-28i) 縦の重ねの前の箱の手の札 (後ろに同じ段々で札を重ねる)。大きさは描いた札から、無ければ見込み */
const chipOf = (id: string): { x: number; y: number; w: number; h: number; k: number } | null => {
  const e = (shownEdges.value as Array<{ id: string; jx: number; jy: number; chip?: unknown }>).find((x) => x.id === id && x.chip);
  if (!e) return null;
  // (start A5) 大きさは控えから (無ければ前と同じく描いた札から)
  const c = sizes.hand(id), el = c ? null : root.value?.querySelector<HTMLElement>(`[data-tree-hand][data-hand-of="${id}"]`);
  return { x: e.jx, y: e.jy, w: (c ? c.w : el?.offsetWidth) || 150, h: (c ? c.h : el?.offsetHeight) || 28, k: chipInv.value };
};
/** (start A5) 箱の本体・手の札の大きさの控え (描く時に DOM を読まない) */
/** (view G7・G8、スイッチ treeFx) 育つ・道をたどる (部品は web/tree-fx.ts) */
useTreeFx(root, paneEl, hoverBox, doc);
/** (run C14、スイッチ treeFx) 回した後の来た人の割合 (来た人 ÷ 回した人、1 で止める)。線の太さ・箱の帯の元 (見た目はデザインの CSS)。回す前は null */
const fxOn = !!treeFx();
const dv = (x: number): string => (x >= 100 ? x.toFixed(0) : x.toFixed(1));
const people = (id: string): { n: number; p: number; title: string } | null => { const r = fxOn ? tr100.result.value : null, st = r?.boxes[id], n = st?.reach; return r && st && n !== undefined ? { n, p: Math.min(1, n / Math.max(1, r.n)), title: tr(`来た人 ${n} 人 · 着くまで平均 ${dv(st.costIn)} 神 · ここから完成まで平均 ${dv(st.remain)} 神`, `${n} runs reached · avg ${dv(st.costIn)} div to get here · avg ${dv(st.remain)} div from here to done`) } : null; };
/** (view G9、案 3) ↩ の箱から戻り先への赤い点線の弧 (今の木は ↩ の線を手の札に乗せた時だけ出す。案 3 ではいつも)。見た目は tree-a3.css の path.a3-back */
const a3Backs = computed(() => { if (!fxOn || !rv.done.value) return []; const d = doc.value, f = stripFolds(d); return (shown.value as Box[]).filter((b) => b.back).flatMap((b) => { const to = backSpotOf(d, b.id, f); if (!to || to === b.id || !d.boxes[to]) return []; const p = posOf(b), q = posOf(d.boxes[to]!), up = q.y < p.y; return [{ id: b.id, to, d: spotArc(p.x + BOX_W / 2, up ? p.y - HEAD_TAG : p.y + bodyH(b.id), q, bodyH(to)) }]; }); });
const pVar = (id: string): Record<string, string> | undefined => { const q = people(id); return q ? { '--p': String(q.p) } : undefined; };
const sizes = usePaneSizes(root, [shown, shownEdges, stacks, () => rv.done.value, () => sf.folds.value]);
const bodyH = (id: string): number => (sizes.box(id)?.h ?? root.value?.querySelector<HTMLElement>(`[data-tree-box][data-box-id="${id}"]`)?.offsetHeight) || v.flow.findNode(id)?.dimensions.height || BOX_H;
/**
 * (linkChipHover) 戻り先の手の札 (↩ の箱の下) に乗せた時、その ↩ の箱と戻り先を照らし、弧で引っ張る
 * (11-16 オーナー「手の札と枠両方実装しないとダメじゃね」→ 11-30「手の札だけでいいこの表示は、枠の方ホバーは繋がり先が見たいから線の強調表示でいいよ」= 箱に乗せた時は出さない)
 */
const boxSpot = (): { key: string; arcs: SpotArc[]; css: string } | null => {
  const b = hoverCopy.value ? doc.value.boxes[hoverCopy.value] : undefined, to = b ? backSpotOf(doc.value, b.id) : null; // (layout E10) 重ねの中の戻り先は表の箱へ着ける
  if (!b || !to || to === b.id) return null;
  const p = posOf(b), q = posOf(doc.value.boxes[to]!), up = q.y < p.y, k = inv.value;
  // (end A2 の但し書き ②、sim-rules-end D15 ⚠7 勧) ↩ の弧はいつも青 (前は枝の端の ↩ の箱を同じ枠の扱いで緑にした)
  const arcs = [{ id: to, back: true, d: spotArc(p.x + BOX_W / 2, up ? p.y - HEAD_TAG : p.y + bodyH(b.id), q, bodyH(to)) }];
  const lit = [{ id: b.id, back: true }, { id: to, back: true }];
  return { key: b.id, arcs, css: spotCss(b.id, lit, [], k) };
};
/** (end A11 ③) 要確認のカードを開いている間は輪の箱と手の札だけ照らし、↩ を青い弧で引く (乗せた時の照らしが先) */
const drawnIds = computed(() => new Set(shown.value.map((b: Box) => b.id)));
/**
 * (S-201g ⑥、スイッチ lapTwo) 要確認を開いたら、札を付ける箱 (↩ の箱・↩ の先・止まる箱) を隠している重ね・消去の畳みを開く
 * (札を描く箱へ寄せない。前は重ねの左の枠 = 本線の箱に「2 周目はここから」が付いた = d-ff66)。開いた物は閉じない
 */
watch(() => confirmFocus.value?.key, (k) => { confirmOpening.p = openTagged(k); });
/** 開き終わるまで (寄った後の札を枠に収める送り = goIssue の tagsInView はこれを待つ。前は開く前に測り、開いた後の右端の札が枠で切れた) */
async function openTagged(k: string | undefined): Promise<void> {
  const f = confirmFocus.value;
  if (!k || !f?.look) return;
  for (const id of Object.keys(f.look)) {
    // (S-201g ⑧、スイッチ annulBack) 札の無い道の箱 (↩ の先の 11 段目のカオスなど、橙) も重ねを開く = 照らしと ↩ の弧が重ねの裏に隠れない (d-c89742ab5f)
    if (!f.look[id]?.role && !(f.look[id]?.tone === "lap2")) continue;
    if (!sf.hidden.value.has(id)) continue;
    // 兄弟の重ね (S-28h ④) の後ろの枠: 閉じている重ね (頭が隠れている) だけ頭を開く (×n を押したのと同じ。開いている重ねを押し直すと閉じる)
    const sts = [...sf.folds.value.values()].filter((x) => x.stack && sf.hidden.value.has(x.head));
    const st = sts.find((x) => x.head === id || x.cols?.includes(id)) ?? sts.find((x) => x.mids.includes(id));
    if (st) { await sf.toggle(st.head); await nextTick(); } // 引き戸が終わるまで待つ (動いている間の次の押しは効かない。前は 0.45 秒の待ちで、大きな重ね b10 の並べ直しが長いと次の重ね b39 が開かなかった = d-ff66)
    if (!sf.hidden.value.has(id)) continue;
    await sf.openFor(id);
    if (sf.hidden.value.has(id)) await sf.openFor(sf.shownUp(id));
  }
}
const loopSpot = (): { key: string; arcs: SpotArc[]; css: string } | null => {
  const f = confirmFocus.value;
  if (!f) return null;
  const pos = (id: string): { x: number; y: number } | null => (drawnIds.value.has(id) && doc.value.boxes[id] ? posOf(doc.value.boxes[id]!) : null);
  // (スイッチ lapTwo) 描かない箱 (重ねた先の枠など) の照らしと札は描く箱へ寄せる (↩ 先の 11 段目のカオスの「2 周目はここから」、S-201g ⑥)
  const g = drawnLook(f.boxes, f.look, (id) => !!pos(id), (id) => sf.shownUp(id));
  return confirmSpot(doc.value, g.boxes, shownEdges.value as SpotEdge[], { posOf: pos, bodyH, drawnBack: (id) => (pos(id) ? drawnBackOf(doc.value, id) : null), chipK: chipInv.value, k: inv.value, lk: 1 / Math.max(0.1, zoom.value * pageZ.value), ...(g.look ? { look: g.look } : {}) });
};
/** ツリー内の検索 (view B11、スイッチ handFind): 押したカレンシーの手の札と打つ前・打った後の箱を照らす */
const findSpot = (): { key: string; arcs: SpotArc[]; css: string } | null => {
  const k = flag("handFind") ? handFind.value : null, f = k ? handFindLit(doc.value, k, (id) => drawnIds.value.has(id)) : null;
  return k && f?.chips.length ? { key: `find:${k}`, arcs: [], css: spotCss(`find:${k}`, f.boxes.map((id) => ({ id, back: false })), f.chips.map((id) => ({ id, back: false })), chipInv.value) } : null;
};
const spot = computed((): { key: string; arcs: SpotArc[]; css: string } | null => {
  const id = hoverChip.value, e = id ? (shownEdges.value as SpotEdge[]).find((x) => x.id === id) : null;
  if (!e) return !hoverChip.value ? boxSpot() ?? findSpot() ?? loopSpot() : null;
  // (S-51g、スイッチ sameOnce) 重ねた兄弟の表と裏を指す時は同じ枠へ線を本数分 (1 本目 水色・2 本目 緑)
  const n = (to: string): number => (linkN.value?.get(e.id)?.get(to) ?? 1);
  const ts: Array<{ id: string; back: boolean; nth?: number; tone?: string }> = [...e.to.filter((o) => o.link).flatMap((o) => Array.from({ length: n(o.id) }, (_, j) => (n(o.id) > 1 ? { id: o.id, back: false, nth: j, tone: SAME_TONES[j % SAME_TONES.length] } : { id: o.id, back: false }))), ...(e.backLines ?? []).map((l) => ({ id: l.id, back: true }))].filter((x) => doc.value.boxes[x.id]);
  if (!ts.length) return null;
  // 出口は札の上の辺 (行き先が札より下なら下の辺) に、行き先の左右の順に等間隔 (札の幅 200 を本数 + 1 で割る。弧の決まり 1、交わらない)。札は倍率の逆数で描くので幅と高さも inv 倍
  const order = ts.map((x) => posOf(doc.value.boxes[x.id]!).x).map((x, i) => [x, i] as const).sort((a, z) => a[0] - z[0]).map(([, i]) => i);
  const k = chipInv.value, step = (200 * k) / (ts.length + 1);
  // 同じ枠への 2 本目からは着く所を右へ箱の幅の 3 割ずつずらす (重ねた後ろの枠の側。木の座標なので倍率は掛けない)
  const arcs = ts.map((x, i) => { const q = posOf(doc.value.boxes[x.id]!), sh = (x.nth ?? 0) * BOX_W * 0.3; return { ...x, d: spotArc(e.jx + (order.indexOf(i) - (ts.length - 1) / 2) * step, e.jy + (q.y > e.jy ? 14 : -14) * k, { x: q.x + sh, y: q.y }, bodyH(x.id)) }; });
  // 関わる物を全部照らす: 乗せた札とその元の箱・行き先の箱・同じ行き先を指すほかの手の札とその元の箱 (11-14 オーナー「その範囲で全部ライトアップして」)
  const want = new Set(ts.map((x) => x.id)), mine = ts.every((x) => x.back);
  const peers = (shownEdges.value as SpotEdge[]).filter((o) => o.id !== e.id).flatMap((o) => {
    const hit = [...o.to.filter((x) => x.link && want.has(x.id)).map(() => false), ...(o.backLines ?? []).filter((l) => want.has(l.id)).map(() => true)];
    return hit.length ? [{ id: o.id, back: hit.every(Boolean) }] : [];
  });
  const chips = [{ id: e.id, back: mine }, ...peers];
  return { key: e.id, arcs, css: spotCss(e.id, [...ts, ...chips], chips, k) };
});
/** 箱の上の辺から上に出る頭の札の高さ (箱の px。札 18 の半分強 + 縁、TreeBox の -top-[10px]・head-a) */
const HEAD_TAG = 14;
</script>

<template>
  <!-- 面の外枠 (段の札と描き面。置き場の v-show はこの外の枠に掛ける)。段の札の列は木の面 (点々の地) の左端に重ねる (11-11 オーナー、前は置き場) -->
  <div ref="root" data-tree-surface :data-tree-lod="lod" class="contents">
  <TreeLaneTags v-if="!t.needBase.value" inside :style="{ zoom: 1 / pageZ }" :lanes="lanes" :ty="v.flow.viewport.value.y" :k="v.flow.viewport.value.zoom" />
  <TreeColTags v-if="!t.needBase.value && flag('treeCols')" :style="{ zoom: 1 / pageZ }" :boxes="(shown as Box[]).map((b) => ({ ...posOf(b), h: bodyH(b.id) }))" :tx="v.flow.viewport.value.x" :ty="v.flow.viewport.value.y" :h="v.flow.dimensions.value.height" :k="v.flow.viewport.value.zoom" :left="laneBandW(lanes.map((l: Lane) => l.text), v.flow.viewport.value.zoom)" /><!-- 列の札 (横軸の座標、layout H4) -->
  <component :is="'style'" v-if="spot">{{ spot.css }}</component>
  <!-- (S-28h ③) 引き戸で滑っている間だけ隠す箱・線・手の札 -->
  <component :is="'style'" v-if="slideCss">{{ slideCss }}</component>
  <div data-tree-canvas data-overflow-ok :data-spot="spot?.key" class="absolute inset-0 touch-none" :class="hand ? 'cursor-grab' : ''" :style="{ zoom: 1 / pageZ, ...grid, ...(!t.needBase.value ? { clipPath: `inset(0 0 0 ${laneBandW(lanes.map((l: Lane) => l.text), v.flow.viewport.value.zoom)}px)` } : {}) }" @wheel="v.onWheel">
    <VueFlow :id="flowId" :default-viewport="{ x: 0, y: 0, zoom: pageZ }" :min-zoom="v.minZoom.value" :max-zoom="v.maxZoom.value"
      :nodes-draggable="false" :nodes-connectable="false" :elements-selectable="false"
      :pan-on-drag="true" :pan-on-scroll="false" :zoom-on-scroll="false" :zoom-activation-key-code="null" :zoom-on-double-click="false" :zoom-on-pinch="false"
      :delete-key-code="null" :selection-key-code="null" :multi-selection-key-code="null" :auto-pan-on-node-drag="true"
      @pane-click="onPaneClick" @node-click="onNodeClick">
      <template #node-box="{ id }">
        <TreeBox v-if="doc.boxes[id]" :box="doc.boxes[id]!" :people="people(id)"                 :selected="panel?.id === id" :back-label="backLabel(doc.boxes[id]!)" :view-only="viewOnly || hand || jt.dimOf(doc.boxes[id]!)" :gray="jt.dimOf(doc.boxes[id]!)" :guide="jt.targetOf(doc.boxes[id]!)" :settled="jt.settledOf(doc.boxes[id]!)" :glow="glowOf(doc.boxes[id]!)" :plus-far="viewOnly && !hand && !jt.dimOf(doc.boxes[id]!) ? 1 / zoomRest : undefined" :swamp="tr100.result.value?.loopAt?.[id] ? Math.max(1, 1 / zoomRest) : 0" :issue="issueOf(doc.boxes[id]!)" :inv="inv" :plus-hit="plusHit" :bands="bd.bandsFor(id)" @quit="bd.onQuit(id)" :band-on="viewOnly && !hand && !jt.dimOf(doc.boxes[id]!)" @band="(x, e) => (viewOnly ? (panel = { kind: 'hand', id: x }) : bd.onBand(x, e))"                @drag="startDrag(doc.boxes[id]!, $event)" @aim="onAim(doc.boxes[id]!)" @plus="(e) => onPlus(doc.boxes[id]!, 'next', e)"
          @done="onDone(doc.boxes[id]!)" @fail="onFail(doc.boxes[id]!)"
          @note="panel = { kind: 'note', id }" @base="t.goalPage.value = 1" @issue="openIssues" @back-go="goBack(doc.boxes[id]!)" @checked="t.edit((d: TreeDoc) => { delete d.boxes[id]!.check; })" @hover="(on) => (hoverBox = on ? id : hoverBox === id ? null : hoverBox)" />
      </template>
    </VueFlow>
  </div>
      <!-- Vue Flow の倍率と移動が掛かる層 (.vue-flow__transformationpane) の一番後ろへ出す: 線は箱の後ろ (z-index -1)、打つ手の札・引っ張る線・戻りの弧は箱の前。
           (start A5) Vue Flow の #zoom-pane に置くと、Vue Flow が木を動かすたびに中身をまるごと描き直させる (渡すだけの差し込み口なので値が同じでも替える) ため、
           この面の描き方の中に置いて Teleport で層へ出す。中身は包みの部品の中で描き、使う値が替わった時だけ描き直す -->
      <Teleport v-if="paneEl" :to="paneEl">
        <TreeZoomHold>
        <svg data-tree-lines class="pointer-events-none absolute left-0 top-0 overflow-visible" :class="fxOn ? 'a3-lines' : ''" width="1" height="1" style="z-index: -1">
          <!-- 札 → 下の箱は矢印なしで箱の上の縁までまっすぐ (箱 → 札の線と同じ形、10-25 オーナー「ここと同じにしようか」) -->
          <g v-for="e in shownEdges" :key="e.id" data-tree-edge :data-edge-id="e.id" :style="pVar(e.id)" :data-hot="edgeHot(e) || undefined" :opacity="hoverBox && !edgeHot(e) ? 0.3 : 1" :filter="edgeHot(e) ? 'drop-shadow(0 0 4px rgba(243,194,107,0.9))' : undefined">
            <path :d="e.stem" :stroke="e.stemColor" :stroke-width="edgeHot(e) ? 3.5 : 2" fill="none" />
            <path v-for="o in e.to.filter((x: LinkTo) => !hideLink(x))" :key="o.id" :data-tree-link-line="o.link || undefined" :data-edge-to="o.id" :style="pVar(o.id)" :d="o.d" :stroke="o.color" :stroke-width="edgeHot(e) && (edgeHot(e) === 'parent' || o.id === hoverBox) ? 3.5 : o.w ?? 2" stroke-linejoin="round" fill="none" />
          </g>
          <path v-for="a in a3Backs" :key="`a3-back-${a.id}`" class="a3-back" data-tree-a3-back :data-back-from="a.id" :data-back-to="a.to" :d="a.d" fill="none" />
          <!-- ↩ の畳みの戻り先への青い線は、手の札に乗せた時だけ (S-146b、11-14 オーナー「戻る時は手の札からカーソルホバーで青で表示したら？」) -->
        </svg>
        <!-- (スイッチ linkChipHover) 乗せた手の札から行き先の箱への弧の矢印 (流れる点線。札の後ろ・箱の前) -->
        <svg v-if="spot" data-tree-spot class="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" style="z-index: 4">
          <defs>
            <marker id="tree-spot-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#6fd08c" /></marker>
            <marker id="tree-spot-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" :fill="LINE.back" /></marker>
          </defs>
          <marker v-for="(c, i) in SAME_TONES" :id="`tree-spot-tone${i}`" :key="c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" :fill="c" /></marker>
          <path v-for="a in spot.arcs" :key="`${a.id}-${a.nth ?? 0}`" data-tree-spot-arc :data-spot-to="a.id" :data-spot-back="a.back || undefined" :data-spot-nth="a.nth" class="tree-spot-flow" :d="a.d" :stroke="a.back ? LINE.back : a.tone ?? '#6fd08c'" stroke-width="4" stroke-linecap="round" fill="none"
            :marker-end="a.back ? 'url(#tree-spot-blue)' : a.tone ? `url(#tree-spot-tone${a.nth! % SAME_TONES.length})` : 'url(#tree-spot-green)'" :style="{ filter: a.back ? 'drop-shadow(0 0 6px rgba(95,208,224,0.9))' : `drop-shadow(0 0 6px ${a.tone ?? 'rgba(111,208,140,0.9)'})` }" />
        </svg>
        <!-- 矢印の上の札 = 打つ手 (押すと替える・消す)。戻りの矢印だけの箱から流れ込む線 -->
        <!-- 段の目印 (木の左の外、当たりの箱の揃った狙いの数) -->
        <TreeStripFold v-for="f in rv.done.value ? sf.opens.value : []" :key="`refold-${f.head}`" :head="f.head" :kind="f.kind" :fold="refoldAt(f)" @toggle="sf.toggle(f.head)" />
        <!-- (S-28h ④) 兄弟の枠を左の枠の後ろへ重ねた形と角の ×n -->
        <TreeFoldStack v-for="f in rv.done.value ? stacks : []" :key="`stack-${f.head}`" :head="f.head" :keep="f.keep!" v-bind="posOf(doc.boxes[f.keep!]!)" :h="bodyH(f.keep!)" :n="downStack(f) ? hiddenCount(f) : f.cols?.length ?? 1" :issues="sf.countsOf(f.head).issues" :inv="inv" :chip="downStack(f) ? chipOf(f.head) : null" :down="downStack(f)" @toggle="sf.toggle(f.head)" />
        <TreeHandChip v-for="e in shownEdges.filter((x: ChipEdge) => x.chip)" :key="`hand-${e.id}`" :id="e.id" :hand="e.hand" :split="e.split" :x="e.jx" :y="e.jy" :inv="chipInv" :off="hand" :room="chipRoom.get(e.id) ?? 340" :lane="e.lane" :links="hoverChip === e.id ? linkSum(e.id, e.links) : 0" :backs="hoverChip === e.id ? e.backs : 0" :back-only="e.backOnly ? e.backs : 0" :back-steps="e.backSteps" @mouseenter="hoverChip = e.id" @mouseleave="hoverChip = hoverChip === e.id ? null : hoverChip" @open="panel = { kind: e.hand ? 'hand' : 'split', id: e.id }" />
        <!-- (end A2 の但し書き ②) 枝の端の ↩ の箱の下に戻り先 (同じ枠) の次の手を見せる戻り先の手の札。押すとその ↩ の箱だけの手、1 MOD に戻る箱は戻り先の手を替える (S-28n ④ の例外、オーナー 12-01) -->
        <TreeBackCopy v-for="c in backCopies" :key="`copy-${c.id}`" v-bind="c" :gap="COPY_GAP" :inv="chipInv" :off="hand" :to-origin="copyPickOf(cs.data.value, doc, c.id, c.to) === c.to" @open="panel = { kind: 'hand', id: copyPickOf(cs.data.value, doc, c.id, c.to) }" @go="goBack(doc.boxes[c.id]!)" @hover="(on: boolean) => (hoverCopy = on ? c.id : hoverCopy === c.id ? null : hoverCopy)" />
        <!-- 品質だけ上げた後 (箱無し) で次の手がまだ無い所の＋ (押すと次の手の棚) -->
        <button v-for="b in rv.done.value ? passes.filter((x: Box) => !x.hand && !x.back) : []" :key="`pass-${b.id}`" type="button" data-tree-pass-next :data-box-id="b.id" class="nodrag nopan pointer-events-auto absolute z-[5] flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-400/70 bg-[#1d1812] text-amber-200 hover:bg-amber-500/30"
          :class="viewOnly || hand ? '!pointer-events-none opacity-60' : ''" :style="{ left: `${posOf(b).x + BOX_W / 2}px`, top: `${posOf(b).y}px`, scale: String(inv) }" :title="tr('次に打つ手を足す', 'Add the next craft')" @click="startLink(b)"><Icon name="plus" class="size-4" /></button>
        <TreeMergeLayer v-if="merged && rv.done.value" :lines="merged.lines" :paths="merged.paths" :hover="spot && spot.key === hoverBox ? null : hoverBox" :sel="panel?.id ?? null" @hover="(id) => (hoverBox = id)" />
        <TreeRunLayer v-if="tr100.result.value && rv.done.value" :result="tr100.result.value" :boxes="shown" :pos-of="posOf" :edges="shownEdges" :lines="merged?.lines ?? []" :paths="merged?.paths ?? new Map()" :height-of="(id: string) => v.flow.findNode(id)?.dimensions.height ?? 0" @go="goIssue" />
        </TreeZoomHold>
      </Teleport>
  </div>
</template>

<style scoped>
/* (I21、スイッチ treeLod) 低い倍率の簡単な四角: 箱の地は 1 色・影なし、中身と手の札は描かない (visibility なので大きさと並べは同じ)。案 2 は題の札を残す */
[data-tree-lod] :deep([data-tree-box]) { background: #4a3d28 !important; box-shadow: none !important; filter: none !important; }
[data-tree-lod] :deep([data-tree-box] *), [data-tree-lod] :deep([data-hand-of]), [data-tree-lod] :deep([data-hand-of] *) { visibility: hidden !important; }
[data-tree-lod="2"] :deep([data-tree-box] [data-tree-legend]), [data-tree-lod="2"] :deep([data-tree-box] [data-tree-legend] *) { visibility: visible !important; }
/* (スイッチ linkChipHover) 弧の矢印は札から行き先へ点線が流れる。動きを減らす設定では止める */
.tree-spot-flow { stroke-dasharray: 14 10; animation: tree-spot-flow 0.9s linear infinite; }
@keyframes tree-spot-flow { to { stroke-dashoffset: -24; } }
@media (prefers-reduced-motion: reduce) { .tree-spot-flow { animation: none; } }
</style>
