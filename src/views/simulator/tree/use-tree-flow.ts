/**
 * use-tree-flow.ts — ツリーの見え方を Vue Flow の上で (2026-10-22 オーナー「Vue Flow を入れて、拡大縮小は中身を読んで合わせる」)。
 * 前の use-tree-view.ts (自前のスクロールと scale) と同じ形で外へ出す: 倍率 zoom・見るだけ viewOnly・全体 fit・等倍 resetZoom・
 * 寄る reveal・画面の点 → ツリーの座標 toWorld・全画面 full。
 *
 * 視点 (場所と大きさ) の作りは 3 つ (決まりは設計図 sim-tree.md の S-147a の表): ここ = 大きさの段・開く・全体・箱へ寄る・送れる端・枠の幅、
 * use-tree-cam-follow.ts = 木を変えた後 (手を決める・箱が増える / 減る・箱の背)、tree-cam-math.ts = 決まった値と式。
 * 視点を書くのは下の put・center・scale の 3 つだけ (ほかの所で f.setViewport などを直に呼ばない)。
 *
 * ページの CSS zoom (WebApp.vue の fitZoom、Z = 0.85〜1.6) との合わせ方: ツリーの枠だけ zoom 1/Z を掛けて打ち消す (SimTreePage の枠)。
 * 枠の中は実質 1 倍なので、Vue Flow の座標 (clientX − getBoundingClientRect、d3-zoom の transform) がマウスと揃う。
 * そのままだと箱が 1/Z に小さく見えるので、Vue Flow の倍率は Z 倍で持つ: 画面の「100%」= Vue Flow の zoom Z。
 * (Vue Flow 1.48.2 の pointer() と getEventPosition() を読んで確かめた: 枠の BCR とマウスの clientX はどちらも拡大後のピクセル)
 */
import { computed, ref, watch, type Ref, nextTick } from "vue";
import { useVueFlow } from "@vue-flow/core";
import { BOX_H, BOX_W, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { drawnBoxes, treeBounds } from "../../../services/simulator/tree/tree-drawn-bounds";
import { drawnKids } from "../../../services/simulator/tree/tree-row-tops";
import { pageZoom } from "../../../utils/zoom";
import { isViewOnly } from "../../../utils/view-only";
import { BAR_H, CALM_Z, FIT_MIN, LEFT_PAD, NEXT_H, OPEN_MIN, OPEN_QUIET, PAD_MIN, PHONE_MIN, VIEW_ONLY, WHEEL_RATE, WHEEL_STEP, ZOOM_LEVELS, ZOOM_MAX, ZOOM_MIN, edgeLimit, fitZoom, laneClear, levelsWith, openPlace, snapTo, zoomAt, type Area } from "./tree-cam-math";
import { useTreeCamFollow } from "./use-tree-cam-follow";
import { laneSize } from "./tree-lane-band";

export const FLOW_ID = "sim-tree";

/** id = Vue Flow の名前 (スイッチ tabKeep の間は描き面ごと)、root = 描き面の外枠 (段の札の帯を探す所。無ければ木の枠、S-09c) */
export function useTreeFlow(doc: Ref<TreeDoc>, id = FLOW_ID, root?: () => Element | null) {
  const f = useVueFlow(id);
  const inRoot = (sel: string): Element | null => (root?.() ?? document.querySelector("[data-tree-frame]"))?.querySelector(sel) ?? null;
  /** 視点を書く口: 置く・ツリーの座標の点を枠の真ん中へ・今見ている真ん中を軸に大きさだけ */
  const put = (x: number, y: number, zoom: number): Promise<unknown> => f.setViewport({ x, y, zoom });
  const center = (wx: number, wy: number, zoom: number): Promise<unknown> => f.setCenter(wx, wy, { zoom });
  const scale = (zoom: number): Promise<unknown> => f.zoomTo(zoom);
  /** ページの zoom (枠で打ち消す量)。画面の幅が変わると WebApp.vue が掛け直すので、その後で読み直す */
  const pageZ = ref(pageZoom());
  /** 画面の倍率 (前と同じ 100% = 箱が拡大前の CSS ピクセルどおり) */
  const zoom = computed(() => f.viewport.value.zoom / pageZ.value);
  const viewOnly = computed(() => zoom.value < VIEW_ONLY - 1e-6);
  const minZoom = computed(() => (levels()[0] ?? ZOOM_MIN) * pageZ.value);
  const maxZoom = computed(() => ZOOM_MAX * pageZ.value);
  const full = ref(false);
  const bounds = computed(() => treeBounds(doc.value)); // 描く箱だけ (S-147p)
  /** 始まりの箱の左の端 (無ければ null) */
  const startX = (): number | null => doc.value.boxes.start?.x ?? null;

  /** 木全体が入る倍率 (段に丸めない。枠が無い間は null) */
  function wholeZoom(): number | null {
    const w = f.dimensions.value.width, h = f.dimensions.value.height;
    if (!w || !h) return null;
    return fitZoom(bounds.value, startX(), w, h, topY(), treeBottom(), true) / pageZ.value;
  }
  /**
   * 今の木で使える段。20% でも全体が入らない PC の木だけ、全体が入る倍率まで下に足す (S-147d、10-26 夜の 10% の点は開いた時の話で、開いた時は 75% のまま)
   */
  const levels = (): readonly number[] => (isViewOnly() ? ZOOM_LEVELS : levelsWith(wholeZoom()));
  const snapZoom = (z: number): number => snapTo(levels(), z);

  /** 倍率を変える (段に吸い付く。at = 軸にする画面の点 (clientX / clientY)、無ければ画面の真ん中。clear = 段の札の帯にかぶる箱を寄せる (人が大きさを変えた時、S-147k)) */
  async function setZoom(z: number, at?: { x: number; y: number }, clear = true): Promise<void> {
    if (walkSet) walkTouched = true; // 歩きの間に人が大きさを変えた (S-147o: 回し終わりに戻さない)
    const to = snapZoom(z) * pageZ.value, vp = f.viewport.value;
    if (!at && !(clear && laneOn())) { await scale(to); return; }
    // 軸の点の下のツリーの座標が、倍率を変えた後も同じ画面の点に来るように (軸が無い時は枠の真ん中)
    const w = f.dimensions.value.width, h = f.dimensions.value.height;
    const n = zoomAt(vp, at ? f.screenToFlowCoordinate(at) : { x: (w / 2 - vp.x) / vp.zoom, y: (h / 2 - vp.y) / vp.zoom }, to);
    await (clear ? zoomPut(n.x, n.y, n.zoom) : put(n.x, n.y, n.zoom));
  }
  /** スイッチ treeZoomLane (S-147k): 大きさを変えた後に段の札の帯にかぶる箱を横だけ帯の外へ。PC の木だけ (スマホの形 U-53 は今のまま) */
  const laneOn = (): boolean => !isViewOnly();
  function zoomPut(x: number, y: number, zoom: number): Promise<unknown> {
    if (!laneOn()) return put(x, y, zoom);
    return put(laneX(x, y, zoom), y, zoom);
  }
  /** 視点 (x, y, zoom) で段の札の帯にかぶる箱を横だけ帯の外へ出す視点の x (S-147k の laneClear) */
  function laneX(x: number, y: number, zoom: number): number {
    const bs = f.getNodes.value.filter((n) => !n.hidden).map((n) => ({ x: n.position.x, y: n.position.y, h: n.dimensions.height || BOX_H }));
    return laneClear(bs, { x, y, zoom }, laneWAt(zoom), f.dimensions.value.height);
  }
  /** 今より 1 段上 / 下 (段の間にいる時は近い側の次) */
  const stepZoom = (dir: 1 | -1, at?: { x: number; y: number }): Promise<void> => {
    const ls = levels(), z = zoom.value, next = dir > 0 ? ls.find((l) => l > z + 1e-3) : [...ls].reverse().find((l) => l < z - 1e-3);
    return setZoom(next ?? (dir > 0 ? ZOOM_MAX : ls[0]!), at);
  };
  const zoomIn = (): Promise<void> => stepZoom(1);
  const zoomOut = (): Promise<void> => stepZoom(-1);
  /** ホイール (タッチパッドのピンチ = ctrl + ホイールも) はマウスの所を軸に 1 段ずつ。Vue Flow のホイールの拡大縮小は切ってある (SimTreePage) */
  let wheelAcc = 0, wheelT = 0;
  function onWheel(e: WheelEvent): void {
    e.preventDefault();
    if (walkSet) walkTouched = true; // 歩きの間のホイール (S-147o)
    clearTimeout(wheelT);
    wheelT = window.setTimeout(() => { wheelAcc = 0; }, 200);
    wheelAcc += e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
    if (Math.abs(wheelAcc) < WHEEL_STEP) return;
    const dir = wheelAcc < 0 ? 1 : -1;
    wheelAcc = 0;
    // スイッチ treeFineWheel (S-147i): 1 回で今の大きさの 1 割 (段に吸い付かない)。マウスの下の点を軸に、下限・上限で止める
    {
      const vp = f.viewport.value, to = Math.min(maxZoom.value, Math.max(minZoom.value, vp.zoom * (dir > 0 ? WHEEL_RATE : 1 / WHEEL_RATE)));
      const n = zoomAt(vp, f.screenToFlowCoordinate({ x: e.clientX, y: e.clientY }), to);
      if (to !== vp.zoom) void zoomPut(n.x, n.y, n.zoom);
      return;
    }
    void stepZoom(dir, { x: e.clientX, y: e.clientY });
  }
  /** 一番上の箱を置く高さ (0 完成形の設定は枠の左上の札、10-23。スマホは札 (高さ約 110px) の下へ) */
  const topY = (): number => (isViewOnly() ? 130 : 40);
  /**
   * 木の下の端 (ツリーの座標)。箱の高さは Vue Flow が測った物 (中のアイテムの枠で BOX_H より高い) + 下の＋の分
   * (前は BOX_H で数え、全体表示でも下の段の箱が枠の外に 124px 切れた、10-26 モンキー 8 の 1)
   */
  const treeBottom = (): number => Math.max(...drawnBoxes(doc.value).map((b) => b.y + (f.findNode(b.id)?.dimensions.height || BOX_H) + NEXT_H));
  /**
   * 木の面の左に重ねた段の札の帯の幅 (画面の px = 木の面の px、TreeLaneTags の inside)。開いた時の寄せはこの分を左に空けて、
   * 左端の箱が「n 段目」の下に入らないように (11-11 オーナー「この点線をツリー中として」で帯を木の面の中へ移した)
   */
  const laneW = (): number => { const e = inRoot("[data-tree-lane-band]"); return e ? e.getBoundingClientRect().width : 0; };
  /**
   * 倍率 z (Vue Flow の倍率) の時の帯の幅 (S-147k)。帯の幅は札の字の大きさ (laneSize) に比例するので、今描いている幅 × 字の大きさの比。
   * 今描いている字の大きさは札の style から読む (視点を書いた直後は描き直しの前で、帯はまだ前の倍率の幅)
   */
  function laneWAt(z: number): number {
    const w = laneW(), fs = parseFloat((inRoot("[data-tree-lane]") as HTMLElement | null)?.style.fontSize ?? "");
    return fs > 0 ? w * laneSize(z) / fs : w;
  }
  /**
   * 開いた時・全体表示の合わせに使う木の範囲 (S-142h、スイッチ treeOpenStartLeft): 描く箱だけで数え (畳んで描かない消去の続きの箱は古い位置のまま)、
   * 左の端は始まりの箱そのもの (木は始まりから右と下へだけ伸びる)。スイッチの外は全部の箱
   */
  function openBounds(): Area {
    const d = doc.value, st = d.boxes.start;
    if (!st) return bounds.value;
    const seen = new Set<string>();
    const go = (id: string): void => { const b = d.boxes[id]; if (!b || seen.has(id)) return; seen.add(id); for (const k of drawnKids(d, b)) go(k); };
    go("start");
    const bs = [...seen].map((id) => d.boxes[id]!), y0 = Math.min(...bs.map((b) => b.y));
    return { x: st.x, y: y0, w: Math.max(...bs.map((b) => b.x + BOX_W)) - st.x, h: Math.max(...bs.map((b) => b.y + BOX_H)) - y0 };
  }
  /** 始まりの箱を枠の横の真ん中に置いた時、木全体が収まる一番大きい段 (上は topY、下は余白だけ。100% まで。枠が無い間は null) */
  function fitLevel(): number | null {
    const b = openBounds(), w = f.dimensions.value.width - laneW(), h = f.dimensions.value.height;
    if (!w || !h) return null;
    const fz = fitZoom(b, startX(), w, h, topY(), treeBottom(), true) / pageZ.value;
    return [...levels()].reverse().find((l) => l <= Math.min(1, fz) + 1e-6) ?? levels()[0]!;
  }
  /** 開いた時の置き場を段 lv で (式は tree-cam-math の openPlace。完成形の窓は木の枠の外の右の列へ移したので、窓を避けて下げる処理は外した、10-26 夜) */
  function placeOf(lv: number, left = false): { x: number; y: number; z: number } {
    const lw = laneW();
    return openPlace(openBounds(), startX(), lw, f.dimensions.value.width - lw, lv * pageZ.value, topY(), true, left);
  }
  /**
   * fitAll = 下の段が枠の外に出るなら、収まるまで倍率を 1 段ずつ下げる (全体表示だけ。PC は木の全体が入る倍率まで S-147d、スマホは FIT_MIN まで)。
   * 開いた時・整列の後は下げるだけで縮めない (10-26 夜ブラック 13: 縮めて 10% になった)
   */
  async function startTop(lv: number, fitAll = false, left = false): Promise<void> {
    let p = placeOf(lv, left);
    const h = f.dimensions.value.height;
    const ls = levels(), low = isViewOnly() ? FIT_MIN : 0;
    for (let i = ls.indexOf(lv); fitAll && i > 0 && ls[i - 1]! >= low && treeBottom() * p.z + p.y > h - PAD_MIN; i--) p = placeOf(ls[i - 1]!);
    await put(p.x, p.y, p.z);
  }
  /** 全体に合わせる (「1」・右下の道具)。PC は木の全体が入る倍率まで (S-147d)。whole = スマホでも 50% の下限を使わず木の全体 (回すの 1 人目が歩く時。光る枠を画面の外へ出さない) */
  async function fit(whole = false): Promise<void> {
    const lv = fitLevel();
    if (lv == null) return;
    // スマホの形 (U-53) は 50% より小さくしない (20% で箱の字が読めなかった、10-22)
    if (!whole && (isViewOnly())) await startTop(Math.max(lv, PHONE_MIN));
    else await startTop(lv, true);
  }
  /** 100 人回しの歩きの前の視点 (戻す先) と、歩きの始めに置いた視点 (人が動かしたかを見る)。S-147o */
  let walkWas: { x: number; y: number; zoom: number } | null = null, walkSet: { x: number; y: number; zoom: number } | null = null, walkTouched = false;
  /** 歩きの始め (S-147o): 押す前の視点を覚え、今描いている箱が全部入る一番大きい大きさ (100% まで、下限なし) で、木の上を枠の上・木の真ん中を枠の真ん中へ */
  async function walkFit(): Promise<void> {
    const ns = f.getNodes.value.filter((n) => !n.hidden), w = f.dimensions.value.width - laneW(), h = f.dimensions.value.height;
    if (!ns.length || w <= 0 || !h) return;
    const l = Math.min(...ns.map((n) => n.position.x)), r = Math.max(...ns.map((n) => n.position.x + (n.dimensions.width || BOX_W)));
    const t0 = Math.min(...ns.map((n) => n.position.y)), b = Math.max(...ns.map((n) => n.position.y + (n.dimensions.height || BOX_H))) + NEXT_H;
    const top = topY(), z = Math.min(pageZ.value, (w - 2 * LEFT_PAD) / Math.max(1, r - l), (h - top - PAD_MIN) / Math.max(1, b - t0));
    if (!walkWas) walkWas = { ...f.viewport.value };
    walkSet = { x: laneW() + w / 2 - ((l + r) / 2) * z, y: top - t0 * z, zoom: z };
    await put(walkSet.x, walkSet.y, walkSet.zoom);
  }
  /** 回し終わり (S-147o): 歩きの間に人が視点を動かしていなければ (ホイール・ドラッグ・＋ / −)、押す前の視点へ戻す。木の側の小さな寄せ (数 px) では見分けない */
  async function walkBack(): Promise<void> {
    const was = walkWas, set = walkSet, touched = walkTouched;
    walkWas = walkSet = null; walkTouched = false;
    if (was && set && !touched) await put(was.x, was.y, was.zoom);
  }
  // 人の操作 (d3 の元の出来事があるドラッグ・ピンチ) は歩きの間なら印を付ける。視点を書く口 (put・center・scale) からの動きは元の出来事が無い
  f.onMoveStart((e) => { if (walkSet && (e.event as { sourceEvent?: unknown } | undefined)?.sourceEvent) walkTouched = true; });
  /** 開いた時の寄りを呼んだ回数 (S-147h: 木を変えた後の縮めが、木を開く・タブを替える時の寄りを上書きしないように見る) */
  let opens = 0;
  /**
   * 開いた時の寄せが一度でも済んだか。済む前の寄り (Vue Flow の既定 = 左上・100%) は keepView で覚えない: 木の頁が出た直後にベース選びへ移ると寄せの前の寄りを覚え、
   * 同じベース (最初の木 = 金の指輪) で戻った時にそこへ戻してスタートが左上で切れた (11-24、動画の撮り)
   */
  let placed = false;
  /** 最後に開いた時の寄りを掛けた時刻 (その直後の並べ直しでは視点を動かさない) */
  let openAt = -OPEN_QUIET;
  /**
   * 開いた時の見え方 (10-25 オーナー「任せる」、23 本目の決め): 木全体が収まる段 (100% まで)。
   * 75% (OPEN_MIN) 未満でしか収まらない時は 75% (前は 100% で始まりを上の真ん中にしていて、木の下が枠の外にあった)。
   * どちらも始まりの箱は横の真ん中・一番上 (10-26 オーナー)
   */
  async function openView(): Promise<void> {
    opens++;
    openAt = performance.now();
    // スイッチ treeOpenStartLeft (S-142h): 箱の並べ直し (use-row-settle、同じ番の後ろで動く) が済んでから置く。前は並べ直す前の位置 (枝が左へ伸びた形) で置き、始まりの箱が右端に出た。
    // 横に入らない木 (今までの開く大きさ = 75% 以上で横が枠に入らない) は 50% で始まりの箱を左上へ、入る木は今までどおり (その大きさで真ん中)
    const late = !isViewOnly(), mine = opens; // スマホの形 (U-53) は今のまま
    if (late) { await nextTick(); if (mine !== opens) return; }
    const lv = fitLevel();
    if (lv == null) { await goHome(); return; }
    /** 今までの開く大きさで横が枠に入らない木か (スイッチ treeOpenStartLeft の時だけ見る) */
    const wideAt = (z: number): boolean => late && openBounds().w * z * pageZ.value > f.dimensions.value.width - laneW() - 2 * LEFT_PAD;
    const wide = (l: number): boolean => wideAt(Math.max(l, OPEN_MIN));
    // スイッチ openHalf (S-147b2、決め 5 = イ): PC はいつも 50% で始める (横に入る木は真ん中、入らない木はスタートを左上へ)。手を決めた後の 50% (S-147h) と同じ大きさ
    const half = late;
    const place = (l: number): Promise<void> => (half ? startTop(CALM_Z, false, wideAt(CALM_Z)) : wide(l) ? startTop(CALM_Z, false, true) : startTop(Math.max(l, OPEN_MIN)));
    await place(lv);
    placed = true;
    openAt = performance.now();
    if (!late) return;
    // 箱の背が測れた後の並べ直しで木の幅が変わった時だけ、人が動かしていなければ置き直す
    const set = { ...f.viewport.value };
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const now = f.viewport.value;
    if (mine !== opens || now.x !== set.x || now.y !== set.y || now.zoom !== set.zoom) return;
    const lv2 = fitLevel();
    if (lv2 != null) await place(lv2);
    openAt = performance.now();
  }
  /** 完成形の設定などを見に行く前の寄りと位置 (戻ったらそのまま。10-26 モンキー 7 の 10、メモ feedback-basic-flow「閉じたら前の位置」) */
  let kept: { x: number; y: number; zoom: number; key: string } | null = null;
  /** 木の中身の目印 (ベースと箱の数。変わっていたら前の寄りは別の木の物) */
  const docKey = (): string => `${doc.value.base}|${Object.keys(doc.value.boxes).length}`;
  // 木の枠が隠れて幅 0 の間の寄りは覚えない (開いた時の寄せが効いていない寄りを、戻った時にそのまま戻してしまう。スイッチ viewFromZero)
  // 開いた時の寄せがまだ一度も済んでいない面の寄り (Vue Flow の既定 = 左上・100%) も覚えない (placed)
  const keepView = (): void => { if (!f.dimensions.value.width || !placed) { kept = null; return; } const v = f.getViewport(); kept = { x: v.x, y: v.y, zoom: v.zoom, key: docKey() }; };
  /**
   * 覚えた寄りへ戻す。覚えていない・木が変わった (新しいツリーでベースを選んだ等) 時は開いた時の寄り
   * (前は新しい木でも開く前の寄り (0, 0) へ戻し、スタートの箱が左上の完成形の窓の下に入った、10-26 夜オーナー「めっちゃかぶるやん」)
   */
  async function backView(): Promise<void> { const k = kept; kept = null; if (k && k.key === docKey()) await put(k.x, k.y, k.zoom); else await openView(); }
  /** 始まりの箱を上の真ん中へ、等倍で (一望から等倍に戻した時。真ん中を軸にすると枝の間の空き所に出た、10-22) */
  const goHome = (): Promise<void> => startTop(1);
  /** 等倍に戻す。一望 (VIEW_ONLY 未満) からは始まりへ、75% 以上の時は今見ている真ん中を軸に */
  async function resetZoom(): Promise<void> {
    if (viewOnly.value) await goHome(); else await setZoom(1);
  }
  /** 画面の点 (マウスの clientX / clientY) → ツリーの座標 (箱の x・y と同じ) */
  const toWorld = (clientX: number, clientY: number): { x: number; y: number } => f.screenToFlowCoordinate({ x: clientX, y: clientY });
  /** 箱を見える所へ (center = 真ん中へ。そうでなければ外れている時だけ) */
  async function reveal(id: string, mid = false): Promise<void> {
    const b = doc.value.boxes[id];
    if (!b) return;
    const { x, y, zoom: z } = f.viewport.value, w = f.dimensions.value.width, h = f.dimensions.value.height, m = 24;
    // スイッチ nextInView (S-147c): 箱の本当の高さ + 下の ＋ まで (帯「! 未設定」の下に ＋ を隠さない)
    const sx = b.x * z + x, sy = b.y * z + y, sw = BOX_W * z, sh = ((f.findNode(id)?.dimensions.height || BOX_H) + NEXT_H) * z;
    // 帯「! 未設定」は枠の下に重なるので、その分だけ見える高さが狭い。箱の真ん中でなく箱と ＋ の全体を見える所の真ん中へ (背の高い箱の ＋ が帯の裏へ落ちた、11-02 オーナーのレシピの b29)
    // 11-11 から札は木の面の上に浮くので (TreeUnsetBar)、札の帯の高さを見える高さから引く
    const bar = document.querySelector("[data-tree-unset-bar]") ? BAR_H * pageZ.value : 0;
    const out = sx < m || sy < m || sx + sw > w - m || sy + sh > h - bar - m;
    if (!(mid || out)) return;
    await center(b.x + BOX_W / 2, sh > h - bar - m * 2 ? b.y + (h / 2 - m) / z : b.y + sh / (2 * z) + bar / (2 * z), z);
    // 寄せた後も段の札の帯にかぶる箱を横だけ帯の外へ (S-147l、「未設定 → 次へ」の飛び先など。11-13 オーナー「被り直して」)。寄せた箱が枠から出る送りはしない
    if (!laneOn()) return;
    const v = f.viewport.value, nx = laneX(v.x, v.y, v.zoom), bx = b.x * v.zoom + nx;
    if (nx !== v.x && bx >= 0 && bx + BOX_W * v.zoom <= w) await put(nx, v.y, v.zoom);
  }
  /**
   * (S-201 ④ ア、スイッチ confirmTagIn) 要確認の照らしの札 (箱の右の外の ::before) が木の枠の右で切れる時、寄った箱 id を枠の左から出さない分だけ木を左へ送る
   * (オーナー 11-28「ア」。右端の箱の「2 周目はここから・↩ ここから戻る」が「2 周」で切れた)。札の幅は描いた ::before を測る (札の CSS が描かれる 2 こま後)
   */
  async function tagsInView(id: string): Promise<void> {
    const frames = (): Promise<unknown> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const m = 12;
    // 送るだけで入らない時は、頭の箱を左の端に留めたまま縮める (札の字は画面の大きさのまま描くので、縮めた後に測り直す。3 回まで)
    for (let i = 0; i < 3; i++) {
      await frames();
      const pane = inRoot(".vue-flow")?.getBoundingClientRect(), head = inRoot(`.vue-flow__node[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
      if (!pane || !head) return;
      const left = Math.max(pane.left, inRoot("[data-tree-lane-band]")?.getBoundingClientRect().right ?? pane.left) + m, edge = pane.right - m;
      let right = -Infinity;
      for (const n of (root?.() ?? document).querySelectorAll<HTMLElement>(".vue-flow__node")) {
        const r = n.getBoundingClientRect();
        if (r.right <= pane.left || r.left >= pane.right || r.bottom <= pane.top || r.top >= pane.bottom) continue; // 枠の外の箱の札は見ない (前は窓の外の箱まで数えて送りすぎた)
        const cs = getComputedStyle(n, "::before");
        if (!cs.content || cs.content === "none" || cs.content === "normal") continue;
        const k = n.offsetWidth ? r.width / n.offsetWidth : 1;
        right = Math.max(right, r.left + (parseFloat(cs.left) + parseFloat(cs.width) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * k);
      }
      const over = right - edge, room = head.left - left, v = f.viewport.value;
      if (!(over > 0.5)) return;
      if (over <= room) { await put(v.x - over, v.y, v.zoom); return; }
      const z = Math.max(minZoom.value, v.zoom * Math.max(0.5, (edge - left) / Math.max(1, right - head.left)));
      if (z >= v.zoom - 1e-4) { if (room > 0) await put(v.x - room, v.y, v.zoom); return; }
      const hx = (head.left - pane.left - v.x) / v.zoom, hy = (head.top - pane.top - v.y) / v.zoom;
      await put(left - pane.left - hx * z, head.top - pane.top - hy * z, z);
    }
  }
  // 木を変えた後の視点 (手を決める・箱が増える / 減る・箱の背、S-147c・S-147e・S-147h) は use-tree-cam-follow.ts
  const follow = useTreeCamFollow(doc, f, { pageZ, put, center, setZoom: (z: number) => setZoom(z, undefined, false), openView, reveal, opens: () => opens, openAt: () => openAt });
  /**
   * 木を送れる範囲の左と上の端 (S-142h、スイッチ treeOpenStartLeft): 木は始まりの箱から右と下へだけ伸びるので、始まりの箱が開いた時の位置 (横に入らない木 = 木の面の左上、
   * 入る木 = 木が真ん中に来る所) より右・下へは送れない = 左と上の空きを見せない。手で左へ引っ張った箱がある時はその箱まで。スマホの形 (U-53) は今のまま
   */
  // 手を置いて木の形 (箱の左・上の端) が変わった時も掛け直す (11-17、オーナー「Aでおｋ」。前は視点が動いた時だけで、置いた後の寄せの後に端より右に残り、掴んだ 1 歩目に左へ飛んだ)
  const shapeKey = (): string => { const ns = f.getNodes.value; let x = Infinity, y = Infinity; for (const n of ns) { if (n.position.x < x) x = n.position.x; if (n.position.y < y) y = n.position.y; } return `${ns.length}|${Math.round(x)}|${Math.round(y)}`; };
  // 動かす・拡大する 1 歩ごとに木を全部辿らない (S-71b ㉓): 木が変わらず (doc の知らせ・箱の並びが同じ) 視点だけ動いた間は前の範囲を使う
  let docTick = 0, edgeMemo: { tick: number; ns: unknown; sk: string; b: Area } | null = null;
  watch(doc, () => { docTick++; }, { flush: "sync" });
  watch(() => `${shapeKey()}|${f.viewport.value.x}|${f.viewport.value.y}|${f.viewport.value.zoom}`, (key) => {
    // スイッチ treeZoomLane (S-147k): ここは描き直しの前なので帯はまだ前の倍率の幅。倍率 z の幅で数える (古い幅で端を数えると、帯の右へ出した箱を帯の下へ押し戻した)
    const d = doc.value, { x, y, zoom: z } = f.viewport.value, lw = laneOn() ? laneWAt(z) : laneW(), w = f.dimensions.value.width - lw;
    if (isViewOnly() || !d.boxes.start || w <= 0) return;
    const ns = f.getNodes.value, sk = key.split("|", 3).join("|");
    if (!edgeMemo || edgeMemo.tick !== docTick || edgeMemo.ns !== ns || edgeMemo.sk !== sk) edgeMemo = { tick: docTick, ns, sk, b: openBounds() };
    const b = edgeMemo.b;
    const x0 = Math.min(b.x, ...ns.map((n) => n.position.x)), { mx, my } = edgeLimit(b, x0, Math.min(b.y, ...ns.map((n) => n.position.y)), lw, w, z, topY());
    if (x > mx + 0.5 || y > my + 0.5) void put(Math.min(x, mx), Math.min(y, my), z);
  }, { flush: "sync" });
  async function toggleFull(): Promise<void> { full.value = !full.value; }
  /** 箱の枠の上の位置 (ページの CSS ピクセル = 実ピクセル ÷ ページの zoom。ポップアップ・ホバーのカードの置き場)。W・H = 枠の大きさ */
  function rectOf(b: { x: number; y: number }, w = BOX_W, h = BOX_H): { left: number; top: number; right: number; bottom: number; W: number; H: number } {
    const { x, y, zoom: z } = f.viewport.value, Z = pageZ.value;
    return { left: (b.x * z + x) / Z, top: (b.y * z + y) / Z, right: ((b.x + w) * z + x) / Z, bottom: ((b.y + h) * z + y) / Z, W: f.dimensions.value.width / Z, H: f.dimensions.value.height / Z };
  }
  /** 今見ている所 (ツリーの座標。ミニマップの枠) */
  const view = computed(() => {
    const { x, y, zoom: z } = f.viewport.value;
    return { x: -x / z, y: -y / z, w: f.dimensions.value.width / z, h: f.dimensions.value.height / z };
  });
  /** ミニマップで押した所 (ツリーの座標) を真ん中へ */
  const centerOn = (wx: number, wy: number): Promise<void> => center(wx, wy, f.viewport.value.zoom).then(() => {});

  // 画面の幅が変わってページの zoom が変わったら、見た目の倍率をそのまま保つ
  const onResize = (): void => {
    requestAnimationFrame(() => {
      const z = pageZoom();
      if (Math.abs(z - pageZ.value) < 1e-4) return;
      const keep = zoom.value;
      pageZ.value = z;
      void scale(snapZoom(keep) * z);
    });
  };
  window.addEventListener("resize", onResize);
  // 窓の幅を変える前に見えていた木の左端が、変えた後に枠の左の外へ出たら左端が見える所まで寄せる (S-147b。真ん中を保つ送りと倍率の保ちが重なって、
  // r/VeImcb7b を 1920 で開いて 1280 へ縮めると左の箱が切れた)。縦と倍率はそのまま、揺れの終わりに 1 回
  let leftWas: boolean | null = null, leftT = 0;
  const leftEdge = (): number | null => (doc.value.boxes.start ? Math.min(openBounds().x, ...f.getNodes.value.map((n) => n.position.x)) : null);
  const leftAt = (z: number): number => (laneOn() ? laneWAt(z) : laneW()) + LEFT_PAD;
  const leftSeen = (): boolean => { const x0 = leftEdge(), { x, zoom: z } = f.viewport.value; return x0 != null && x0 * z + x >= leftAt(z) - 1; };
  const onResizeLeft = (): void => {
    if (isViewOnly()) return;
    leftWas ??= leftSeen();
    clearTimeout(leftT);
    leftT = window.setTimeout(() => {
      const was = leftWas, x0 = leftEdge(), { x, y, zoom: z } = f.viewport.value;
      leftWas = null;
      if (was && x0 != null && x0 * z + x < leftAt(z) - 1) void put(leftAt(z) - x0 * z, y, z);
    }, 300);
  };
  window.addEventListener("resize", onResizeLeft);
  f.onPaneReady(() => { void openView(); });
  /** 段の札の帯 (枠の外の左の列、S-147f) の幅の増えた分。枠の左の端がその分右へ動くので、次の幅の変わりで箱が画面の同じ所に残るように送る */
  let laneD = 0;
  const laneShift = (d: number): void => { laneD += d; };
  // 右の欄を開いた時など、枠の幅が変わっても見ている真ん中は動かさない (Vue Flow は左上を軸にするので、何もしなければ左上が残る)
  watch(() => f.dimensions.value.width, (w, old) => {
    // 幅 0 (木の枠が隠れていた) から幅が出た = 開いた時の寄せをやり直す。隠れたまま組まれると寄せが効かず、スタートが枠の左上に出た
    // (10-27 夜オーナー r/C6YHoWk2、本番 v0.1.634。エミュの「シミュレーターへ」→ 完成形のページ → 決めた で同じ形を作れた。スイッチ viewFromZero)
    if (!old && w) { void nextTick(() => openView()); return; }
    if (!old || !w) { laneD = 0; return; }
    const vp = f.viewport.value, d = laneD;
    laneD = 0;
    void put(vp.x + (w - old) / 2 - d / 2, vp.y, vp.zoom);
  });

  return { put, flow: f, pageZ, zoom, viewOnly, minZoom, maxZoom, full, bounds, view, setZoom, zoomIn, zoomOut, onWheel, fit, walkFit, walkBack, openView, keepView, backView, goHome, resetZoom, toWorld, reveal, tagsInView, ...follow, toggleFull, centerOn, rectOf, laneShift, dispose: () => { window.removeEventListener("resize", onResize); window.removeEventListener("resize", onResizeLeft); clearTimeout(leftT); } };
}
