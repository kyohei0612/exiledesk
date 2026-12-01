<!--
  SimTreePage.vue — クラフトの道 (ツリー) のページ (?page=sim-tree、2026-10-22 オーナー OK「UI の表面だけ」、開発版だけ・PC だけ)。
  入口 (web-page.ts の treePage・web/page.ts・WebApp.vue) はジン部長、中身はシミュ部長。設計は docs/org/simulator/notes/2026-10-22-manual-sim-design.md の 11。
  木の一番上はスタートの箱。0 完成形の設定は木の箱にせず枠の左上の札 (TreeGoalCard、「ベース」「MOD」で開く、10-23)。箱を押すと重ね窓 (TreeOverlays)。下の＋で打つ手 (クラフト台の棚から) → 矢印の先に結果の箱。横の＋で当たりを足す、↩ で既にある箱へ戻す。
  ＋は長押しで引っ張り、箱の上で離すとその箱へつなぐ (何も無い所ならやめる)。箱はドラッグで動かす、1 つ戻す / Ctrl+Z。
  線は普通の木の図の直角の線。戻りの矢印だけの箱も普通の箱 (10-22 オーナーの選び)、戻りの線は乗せた箱の分だけ (帯の「線を全部表示」で全部、10-22 オーナーの案 A)。
  箱に乗せるとその時点のアイテムのカード。試し打ちの欄は 10-22 に消した (オーナー「試し打ちマジ意味わからんから消して」)。
  土台は Vue Flow (10-22 オーナー): 画面の送り・拡大縮小・箱のドラッグ・押した判定は Vue Flow、見え方の決まりは use-tree-flow.ts。
  線・打つ手の札・引っ張る線・合流の線は Vue Flow の zoom-pane (倍率と移動が掛かる層) に描く。100 人回す計算はまだ繋がない
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowReactive, watch } from "vue";
import type { NodeMouseEvent } from "@vue-flow/core";
import "@vue-flow/core/dist/style.css";
import Icon from "../../../components/ui/Icon.vue";
import TreeCanvasTools from "./TreeCanvasTools.vue"; import TreeTopTools from "./TreeTopTools.vue"; import TreeRunSum from "./TreeRunSum.vue"; import TreeUnsetBar from "./TreeUnsetBar.vue";
import ModeTabs from "../../../components/for-share/ModeTabs.vue";
import SiteSkinPicker from "../../../components/for-share/SiteSkinPicker.vue";
import TreeJewelNote from "./TreeJewelNote.vue"; import { SIM_FORGE_VARS, simForgeHere } from "./sim-forge"; import TreeLoadingCover from "./TreeLoadingCover.vue"; import TreeDailyPast from "./TreeDailyPast.vue"; import TreeOldRecipe from "./TreeOldRecipe.vue"; import { guardOldRecipe } from "./tree-old-recipe";
import { isViewOnly, useViewOnly } from "../../../utils/view-only"; import { guideOn } from "../../../utils/phone-pc-view";
import TreeBox from "./TreeBox.vue"; import { useTreeDraft } from "./use-tree-draft"; import { useActLog } from "./act-log";
import TreeOverlays from "./TreeOverlays.vue"; import SimTutorialGuide from "../tutorial/SimTutorialGuide.vue"; import TreeGoalCard from "./TreeGoalCard.vue"; import { simAct, simOp } from "../../../web/track";
import { tidyView } from "./use-row-settle";
/** 右の列の完成形の窓を 1.2 倍 (列も 298px) */
import TreeHandPage from "./TreeHandPage.vue"; import TreeBoxModBtn from "./TreeBoxModBtn.vue";
import { useTree } from "./use-tree";
import type { useTreeFlow } from "./use-tree-flow";
import { useTreePop } from "./use-tree-pop";
import { openTreeFirst } from "./tree-open-first";
import { craftStage as s } from "../../../state/craft-stage";
import { addHit, aimKey, BOX_W, moveBox, setAim, setBack, setDone, type Aim, type Hand, type HandKind, type TreeBox as Box, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { handUses } from "../../../services/simulator/tree/tree-memo";
import { handName, outName } from "./tree-names";
import { tr } from "../../../i18n/lang";
import { pageZoom } from "../../../utils/zoom";
import { fillHeldDefaults } from "./tree-held-use";
import TreeRecipeBar from "./TreeRecipeBar.vue";
import { setCurrentTreeRecipe } from "../../../state/simulator/tree-recipes"; import { quickSave, rememberResume, resumeTree, unsaved } from "./tree-save"; import { dropDraftOpens } from "./tree-draft-open"; import { useSimTabFresh } from "./use-sim-tab-fresh";
import { openTreePage, setLeaveGuard, treeStep } from "../../../web/page";
import { feedbackPage, recipesPage } from "../../../state/web-page";
import { gesture } from "./use-gesture";
import { useDismiss } from "../../../utils/use-dismiss";
import { useArmed } from "../../../utils/use-armed";
import { backLabelOf } from "./tree-fail";
import { useTreeCheck } from "./use-tree-check";
import { noteOpenHealth } from "../../../web/feedback-scene";
import TreeIssues from "./TreeIssues.vue";import TreeBugReport, { reportTreeBug } from "./TreeBugReport.vue"; import { issueGroups } from "./hole-check"; import { isUnset } from "../../../services/simulator/tree/tree-confirm";
import TreePanelPage from "./TreePanelPage.vue";
import BusyTag from "../../../components/ui/BusyTag.vue";
import { useTreeTune } from "./use-tree-tune";
import { ODDS_NOTE, runPrice, useTreeRun } from "./use-tree-run";
import TreeRunBar from "./TreeRunBar.vue";
import TreeFlowSteps from "./TreeFlowSteps.vue"; import DataNote from "../../../components/ui/DataNote.vue"; import { flag, type Flag } from "../../../web/release-flags"; import WebFooter from "../../../web/WebFooter.vue"; import { confirmFocus, confirmOpening } from "./confirm-focus";
/** (S-94k2、スイッチ barRight) 新規〜白紙は 1 行目の右端、押した後に出る物は 2 行目の右端 */
const barR = flag("barRight");
/** (S-94k3、スイッチ barOne) 2 行目は最終チェック〜白紙の 1 列の組、回している間・押した後に出る物は 1 行目の割合の札の右 (barR の 2 つの組の置き場を入れ替える) */
const barO = barR && flag("barOne");
/** (S-71b ㉕、スイッチ treeNoHas) 板とミニマップの欄に印を付け、side-top.css・side-like-daily.css の :has を印で見る (縮める 1 歩ごとに画面のほぼ全部の様式を計算し直していた)。mapOn = 右の列にミニマップが出ているか (TreeCanvasTools から) */
const noHas = flag("treeNoHas"); const mapOn = ref(false); const sideGrid = flag("sideGrid"); const Side = reuseTemplate(); const rowId = Math.random().toString(36).slice(2, 9); // (U-54 ①、スイッチ sideGrid) 板を「頭・帯・木」の列と右の列の 2 区画に並べる。右の列は 1 つの塊を前の置き場 (木の段) か区画のどちらかに描く
/** (S-94hx2 ③、スイッチ narrowTree) 1 行目の右端の道具は入らない幅だけ折り返す (前は 390 の窓で右端が切れた)。入る幅は前と同じ 1 行 */
const BAR_TOOLS_WRAP = flag("narrowTree") ? "min-w-0 max-w-full !shrink flex-wrap justify-end gap-y-1" : "";
import { drawnBelow, holdLinks, type OnlyOut } from "./tree-hand-plan"; import { setSameHiOwn } from "./tree-same-mod-sync"; import { useJunkTidy } from "./use-junk-tidy"; import { clearHandAt } from "./tree-clear-hand"; import { chaosSkip } from "./tree-chaos-skip"; import { askRunes, putRunes, runesBefore } from "./tree-rune-ask"; import { runeMisses } from "../../../services/simulator/tree/tree-rune-miss"; import { fillLaterSame, markRedo, pickFoldMirrors, pickSameJunk, putRedo, redoMatesOf, sameJunkOf } from "./tree-junk-same"; import { foldMirrors } from "../../../services/simulator/tree/tree-fold-frac-chaos"; import { foldCard, stackFoldOf, stripFolds } from "../../../services/simulator/tree/tree-strip-fold"; import { askLane } from "./tree-lane-ask"; import { pickQuit, takeQuitAll } from "./tree-whittle-quit";
import TreeTabs from "./TreeTabs.vue";
import TreeCanvas from "./TreeCanvas.vue"; import type { PageCtx, Panel, Surface } from "./use-tree-surface"; import { tabKeyAt } from "./tree-tab-keys";
import { backTargetsOf } from "./tree-merge";
import { phoneGoalSteps } from "../phone/phone-goal-steps"; import { useSideNarrow, NARROW_SIDE, NARROW_PANEL, NARROW_SIDE_W } from "./use-side-narrow"; import { reuseTemplate, Wrap } from "../../../utils/reuse-template";
const t = useTree();
const doc = t.doc;
/**
 * スマホの端末で PC の画面でない間 (view-only の useViewOnly)。木の段でこの時は何も描かない (見るだけの画面 S-94 は撤回して消した、11-29 オーナー)。
 * 着くのは要望の頁の裏 (木の頁は隠れて残り、PC の画面が切れる) と、端末を倒した直後に頁の幅を替えるまでの 2 コマ (S-196k) だけ。縦持ちは手前の noTreeUnderGuide
 */
const viewWidth = useViewOnly();
/** スマホの端末はベース選び・完成の MOD を組める (S-94l2、phoneGoalSteps)。見るだけはツリーの段だけ */
const PHONE_GOAL = phoneGoalSteps();
const viewPhone = computed(() => viewWidth.value && !(PHONE_GOAL && treeStep.value !== "tree"));
/** (U-53d2 ①、スイッチ guideNoTree) スマホの縦の案内の間は木の頁を何も描かない (案内の下に隠れる。前は案内の裏で見るだけの画面を描き、向きを替えるたびに木ごと作り直していた) */
const noTreeUnderGuide = computed(() => flag("guideNoTree") && guideOn());
// エンジンの設定 (触媒・聖別の倍率・MOD の重み) は開いている間この木の値 (use-tree-tune.ts)
useTreeTune(doc, t.edit);
/** 右の欄 (箱を選んだ時だけ) */
/** add = 横の ＋ で開いた選ぶ窓 (id は押した横の箱。選んで決めた時に初めて箱を足す、at = 引っ張って置いた所) */
const panel = ref<Panel | null>(null); guardOldRecipe(panel); // 古いレシピは窓を開く前に今の決まりで組み直す (S-104e)
/** メモの窓を開いているか (このブラウザに覚える。無くても使える) */
const MEMO_KEY = "exiledesk.tree.memo-open";
const memoOpen = ref((() => { try { return localStorage.getItem(MEMO_KEY) === "1"; } catch { return false; } })());
watch(memoOpen, (v) => { try { localStorage.setItem(MEMO_KEY, v ? "1" : "0"); } catch { /* 覚えられなくても使える */ } });
/** 右の列 (完成形・保存・ミニマップ・倍率) を閉じて木を右端まで広げる (S-94hx、このブラウザに覚える) */
/** ↩ の札の × (同格以上の箱は「新しいツリーを作る」と同じ = 押した印を残す、記録の紙の S-33e ⑥。ほかは ↩ を外すだけ) */
const clearBack = (d: TreeDoc, id: string): void => { const b = d.boxes[id]; if (b?.out === "blocked" && b.junkKey === "hi") setSameHiOwn(d, id, true); else setBack(d, id, null); };
const SIDE_KEY = "exiledesk.tree.side-closed";
const sideClosed = ref((() => { try { return localStorage.getItem(SIDE_KEY) === "1"; } catch { return false; } })());
/** 閉じる / 完成形の小さなボタン (上の帯の道具と同じ平たい形。border-white の枠はサイトの絵の枠が掛かるので ring) */
const SIDE_BTN = "flex h-6 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md bg-[#15110c]/95 px-1.5 text-[12px] text-sim-body ring-1 ring-white/10 hover:bg-white/10 hover:text-white";
watch(sideClosed, (v) => { try { localStorage.setItem(SIDE_KEY, v ? "1" : "0"); } catch { /* 覚えられなくても使える */ } });
/** メモの窓の札で選んだ札 (その札を使っている箱が光る) */
const glowAim = ref<string | null>(null);
/**
 * 描き面 (TreeCanvas、作りは use-tree-surface.ts)。スイッチ tabKeep の中は一度開いたタブごとに 1 枚、外は 1 枚 (S-09c)。
 * 置き場の手は出ている面 (cur) へ届ける: 視点 v・畳み・帯・＋・乗せた箱・整列
 */
const liveKey = computed(() => (t.tabDocs.value, tabKeyAt(t.active.value)));
const surfs = shallowReactive(new Map<number, Surface>());
const cur = computed(() => surfs.get(liveKey.value) ?? null);
const S = (): Surface => cur.value!;
/** 一度出したタブ (閉じたタブは外す) */
const seen = ref<number[]>([]);
watch(liveKey, (k) => { if (!seen.value.includes(k)) seen.value = [...seen.value, k]; }, { immediate: true });
const alive = computed(() => { const ks = new Set(t.tabDocs.value.map((_, i) => tabKeyAt(i))); return seen.value.filter((k) => ks.has(k)); });
const zoom = computed(() => cur.value?.v.zoom.value ?? 1), viewOnly = computed(() => cur.value?.v.viewOnly.value ?? false), pageZ = computed(() => cur.value?.v.pageZ.value ?? pageZoom());
type Flow = ReturnType<typeof useTreeFlow>;
/** 出ている面の視点。面がまだ無い間 (新しいタブの面ができる前) は倍率・見るだけ・ページの zoom を読めて、ほかの手 (寄る・覚える) は何もしない */
const idle = async (): Promise<void> => {};
const v = new Proxy({ zoom, viewOnly, pageZ } as unknown as Flow, { get: (o, k) => (k in o ? (o as Record<string | symbol, unknown>)[k] : cur.value ? (cur.value.v as unknown as Record<string | symbol, unknown>)[k] : idle) });
/** 全画面 (帯のボタン。スイッチ treeTrim で外した、前は視点の持ち物) */
const full = ref(false);
const toggleFull = (): void => { full.value = !full.value; };

// ドラッグ中は Vue Flow の箱だけが動き、離した時に 1 回だけ組み替える (1 つ戻すが 1 手で済む)。線は引っ張っている位置に合わせる
const drag = ref<{ id: string; x: number; y: number } | null>(null);
useTreeDraft(doc); // 要望に添える作りかけの木 (11-08 オーナー「1おけ」、web/feedback-tree.ts)
useActLog(doc, t.loading); // 置いた順の記録 (S-104c、スイッチ actLog)
watch(t.loading, (on) => { if (!on && cur.value) void v.openView(); });

/**
 * 画面の高さ (拡大前の CSS ピクセル)。html の zoom (WebApp.vue の fitZoom) が 1 より大きいと 100vh が画面より高くなり、
 * 1920 幅でツリーの枠がはみ出してページごと下へ送られた (10-22 開発版で見た)。WebApp.vue の後で読む
 */
const row = ref<HTMLElement | null>(null);
/** (S-94hx2、スイッチ narrowTree) 狭い窓は右の列を閉じた形から・開くと木の上の引き出し。sideOff = 右の列を出していない */
const { narrow: sideNarrow, peek: sidePeek } = useSideNarrow(row); const sideOff = computed(() => sideClosed.value || (sideNarrow.value && !sidePeek.value));
/** ツリーの段の高さ = 画面の下まで (段の上の位置を測って引く。決め打ちの 230px では 1920 幅で 24px はみ出した、10-22 開発版で測った) */
const rowH = ref(480);
/**
 * 段の下にある物 (.g-panel の下の余白 2 + 枠 18 + ページの下の余白の残り 2 (16 を枠の -mb-3.5 で詰める)) と余り 2。
 * 11-11 オーナー「枠下空きすぎ。もっとぎりぎり攻めておk」「外側のシミュの枠の話」で 54 → 24。
 * 前の余り 12px の訳: ページの拡大率 (html の zoom、WebApp の fitZoom) が 1 より少し小さい時に測ると、拡大率 1 では数 px 高すぎて縦のスクロールバーが出て、
 * 幅が縮む → 拡大率が下がる → スクロールバーが消える → 拡大率が戻る、をフレームごとにくり返し、CPU が回りっぱなしになった
 * (10-23 オーナー「シミュめっちゃ重くなった」)。今は余りを小さくし、測った次のコマでページがはみ出ていればその分を trim に足して縮める。
 * trim は増えるだけ (窓の高さが変わった時だけ 0 に戻す) なので、出る・消えるのくり返しにならない
 */
const ROW_BOTTOM = 24;
let trim = 0, trimH = 0;
function measureRow(): void {
  const el = row.value;
  // 木の欄が隠れている間 (ベース選び・完成形の設定の画面 = goalInline で .g-panel が display:none) は測らない。
  // 前はその間のページのはみ出し (長いベースの一覧) を trim に積み、木に移ると欄が 200px ほどに潰れたまま戻らなかった (11-11 オーナー、デイリーの挑戦中にシミュのタブへ移った時の絵)
  if (!el || !el.offsetParent) return;
  const z = pageZoom();
  // スマホの形 (1280 未満、U-53) はボタンが何段にも折り返して残りが 240px ほどになり、木がほとんど見えず道具の帯がスタートの箱に重なった (10-23 モンキー 5)。
  // 画面の高さの 7 割は取り、はみ出す分はページを縦に送る
  const phoneMin = isViewOnly() ? Math.round((innerHeight / z) * 0.72) : 200;
  if (trimH !== innerHeight) { trim = 0; trimH = innerHeight; }
  rowH.value = Math.max(phoneMin, Math.floor(innerHeight / z - (el.getBoundingClientRect().top + window.scrollY) / z - ROW_BOTTOM) - trim);
  if (isViewOnly()) return;
  requestAnimationFrame(() => {
    const h = document.documentElement, over = h.scrollHeight - h.clientHeight;
    if (over > 0 && rowH.value > phoneMin) { const d = Math.ceil(over / Math.min(1, pageZoom())) + 1; trim += d; rowH.value = Math.max(phoneMin, rowH.value - d); }
  });
}
const onResizeH = (): void => { requestAnimationFrame(measureRow); };
// 上の行 (流れの段と帯、11-11 から 1 行) の高さが変わったら測り直す (データが来て帯の中身が変わり 2 行 → 1 行になると、下に空きが残った)。上の行の高さは木の欄の高さに左右されない
let headRo: ResizeObserver | null = null;
onMounted(() => { window.addEventListener("resize", onResizeH); onResizeH(); const h = row.value?.previousElementSibling; if (h) { headRo = new ResizeObserver(onResizeH); headRo.observe(h); } });
onBeforeUnmount(() => { window.removeEventListener("resize", onResizeH); headRo?.disconnect(); });
/** 手 (見るだけ): どこを引いても画面が動き、箱は押せない (ComfyUI の手、見本の 6) */
const hand = ref(false);
/** 白紙に戻す = 2 回押し (本番の「白に戻す」と同じ use-armed、3 秒で戻る)。枠の外・Esc でも戻す (オーナー 10-22「白紙に戻すもあれやな、2 回だな」) */
const clearArm = useArmed();
const clearBtn = ref<HTMLElement | null>(null);
useDismiss(() => clearArm.is(), [clearBtn], clearArm.clear);
// 白紙に戻した後は開いた時と同じ寄せ (75%・スタートを横の真ん中の一番上) へカメラも戻す (10-26 夜オーナー「ツリーのどこにあるか分からんからな」)
function onClear(): void { const go = (): void => { simOp("clear"); t.reset(); setCurrentTreeRecipe(null); void nextTick(() => v.openView()); }; if (clearArm.arm()) go(); } // 2 回押し (1 つ戻すで戻せるので保存は聞かない、S-02b)
/** 戻り先へ寄る (編集のポップアップの札を押した時) */
async function goBack(b: Box): Promise<void> { const to = backTargetsOf(doc.value, b.id)[0]; if (!to) return; const st = stackFoldOf(S().sf.folds.value, to); if (st) { await S().sf.toggle(st.head); await nextTick(); } void v.reveal(to, true); } // (S-28h2) 戻り先が重ねた兄弟の枠の中なら、重ねを開いて (×n と同じ引き戸、滑り終えるまで待つ) から寄る

const backLabel = (b: Box): string => backLabelOf(doc.value, b); // 縮めた時のポップアップ (面の外、今のタブの木)

// 組み替え
/**
 * 手を決める。pre = 前に足す品質だけ上げる手のカタリスト (触媒のお告げ、10-22 オーナーの案 A)。完成の箱に手を付けたら同じ形の完成の箱もここへ (joinSameShape)。
 * 新しくできた結果の箱は、同じ形の箱があればそこへ自動でつなぐ (linkSameShape。手の種類が同じで箱を作り直さない時は人が選んだ戻り先のまま)
 */
function pickHand(h: Hand, kind: HandKind, aims: Aim[], pre: string | null = null, only: OnlyOut = null): void {
  const id = panel.value!.id, q = takeQuitAll(); // q = 確かめの窓で「削減を全部やめる」を選んだ (S-65c5)
  const same = sameJunkOf(doc.value, id); // 同じ外れのほかの決めていない箱にもいつも同じ手 (S-190d、スイッチ junkSameHand)
  const mirrors = foldMirrors(doc.value, id, stripFolds(doc.value)); // (S-28h ④) 畳んだ兄弟の同じ場所にも替えた手
  const first = !doc.value.boxes[id]?.hand && !doc.value.boxes[id]?.sameOff; // 初めて手を置く箱か。付け直し・替え (手があった・人が消した箱) でできた箱へは兄弟枠の手を写さない (S-190d ③、11-23)
  const redo = first ? [] : redoMatesOf(doc.value, id); // 決め直し = 替える前と同じ手の兄弟も替え直す (S-190d ④、スイッチ checkMissOpen)
  const stamp = Date.now(); // 手を替えた時刻 (この箱と替え直した兄弟の下に後からできた箱へ、前の兄弟の手を写さない)
  simAct("hand", kind);
  // 外れの箱で打つ前の箱・同じ形の箱と同じ手は applyPick (tree-shape の sameHandReturn) が戻す (S-51。前の sameHandRetry は本番の goalShape で使われなくなったので消した)
  let at = id;
  // 組み替えは tree-hand-plan の applyPick
  // 足した直後に重ならないよう整列まで (10-26 夜オーナー「横はそのままずらして、位置の整頓まで」。下の＋も同じ)
  // 視点は holdBox (S-147e)。削減の手を打ち直してほかの枠の手が消える時、手の窓の確かめ「この手以降は削除されます」(下の箱が消える時に出る) で伝えていなければ先に聞く (S-65c4)
  askLane(doc.value, id, (d) => { pickQuit(q, d, id, h, kind, aims, pre, only); }, () => { void v.holdBox(id, () => { t.edit((d) => { const before = new Set(Object.keys(d.boxes)); at = holdLinks(() => pickQuit(q, d, id, h, kind, aims, pre, only)); if (same.length && s.data.value) pickSameJunk(s.data.value, d, id, same, h, kind, aims, pre); if (mirrors.length && s.data.value) pickFoldMirrors(s.data.value, d, id, mirrors, h, kind, aims, pre); if (redo.length && s.data.value) putRedo(s.data.value, d, id, redo, h, kind, aims, pre); if (!first) markRedo(d, [id, ...redo], stamp); if (first && s.data.value) fillLaterSame(s.data.value, d, before); fillHeldDefaults(d, id); S().tidyOf(d); }); return at; });
    panel.value = null; }, q || drawnBelow(doc.value, id).length > 0);
}
/**
 * Vue Flow の出来事: 空き所を押す = 右の欄を閉じる (よくあるモーダルと同じ。オーナー 10-22。引っ張った時は Vue Flow が画面を動かすだけ)。
 * 箱を押す = 縮めて見ている時は編集のポップアップ / ふつうは開いている欄を閉じるだけ (人が戻り先を選ぶ形は 11-08 夜に無くした = 戻り先はいつも自動の 1 つ、S-52b)
 * (試し打ちの欄は 10-22 に消した、オーナー「試し打ちマジ意味わからんから消して」。箱の時点のアイテムは乗せた時のカード)。
 * 箱を引っ張る = 動かす (startDrag。Vue Flow の引っ張りは使わない)
 */
function onPaneClick(): void { if (panel.value) closeHand(); }
/** 引っ張り終えた直後の click (押した所と離した所が同じ箱だと出る) は押した事にしない */
let dragEndedAt = 0;
function onNodeClick(e: NodeMouseEvent): void {
  const b = doc.value.boxes[e.node.id];
  if (!b || hand.value || performance.now() - dragEndedAt < 300) return;
  if (foldCard(S().sf.folds.value, b.id)) { S().sf.toggle(b.id); return; } // (S-28i) 縦の重ねの前の箱は普通の箱 (×n で開く)
  // 縮めて見ている時は、その箱の編集を等倍のポップアップで (オーナー 10-22「75% 未満の見るだけをやめる」)
  if (viewOnly.value) { pop.value = b.id; return; }
  if (panel.value) closeHand();
}
/** 箱を引っ張る (use-gesture.ts: 遊び 5px を超えた後も押した所からの差をそのまま使う。差はツリーの倍率で割る) */
function startDrag(b: Box, e: PointerEvent): void {
  gesture(e, {
    onStart: () => { drag.value = { id: b.id, x: b.x, y: b.y }; },
    onMove: (p) => { if (drag.value) { drag.value.x = b.x + p.dx / zoom.value; drag.value.y = b.y + p.dy / zoom.value; } },
    onEnd: () => { const g = drag.value; drag.value = null; dragEndedAt = performance.now(); if (g) t.edit((d) => moveBox(d, g.id, g.x, g.y)); },
    onCancel: () => { drag.value = null; },
  });
}
function closeHand(): void { simOp("cancel", "hand-pick"); panel.value = null; }
/** カオススパムまでスキップ (S-22f): スタートから消去の結果の箱まで 1 つの組み替えで組む (1 つ戻すで丸ごと戻る) */
function skipChaos(): void { const id = panel.value!.id, data = s.data.value; if (!data) return; simOp("chaos-skip"); void v.holdBox(id, () => { t.edit((d) => { chaosSkip(data, d, id); S().tidyOf(d); }); return id; }); panel.value = null; }
/** 下の＋を押した = 打つ手の棚を開き、同時にツリーの箱をつなげる / つなげないで色分けする (箱を押せばそこへつなぐ、棚で選べば新しい箱) */
/** 箱の × = この箱を作った手 (親の手) を消す。結果の箱すべてとその下も消え、親は手を選び直せる形に (10-27 オーナー、TreeBox の rm) */
function removeHandOf(id: string): void { const p = doc.value.boxes[id]?.parent; if (!p) return; const ms = foldMirrors(doc.value, p, stripFolds(doc.value)); /* (S-28h ④) 畳んだ兄弟の同じ場所の手も消す */ askLane(doc.value, p, (d) => clearHandAt(d, p), () => { simOp("remove-hand"); t.edit((d) => { clearHandAt(d, p); for (const m of ms) if (d.boxes[m]?.hand) clearHandAt(d, m); }); }); }
function startLink(b: Box): void { simOp("plus"); panel.value = { kind: "hand", id: b.id }; } // 打つ手の重ね窓 (戻り先へは窓の「既にある箱へ戻す」か＋の引っ張り)
/** 縮めて見ている時に押した箱の編集のポップアップ (use-tree-pop.ts) */
const { pop, popEl, popStyle, popDo, popBoxH } = useTreePop(doc, v);
// シミュの操作の流れ (オーナー「シミュは全部監視」、web/sim-trail): 手の窓を開いた (下の ＋・打つ手の札のどちらからでも)
watch(() => panel.value?.kind, (k) => { if (k === "hand") simOp("hand-open"); });
/**
 * 箱の重ね窓 (打つ手・分かれ目・MOD を選ぶ・メモ) は、窓の外を押す / Esc で何も変えずに閉じる (オーナー 10-22「枠の外・Esc で選ぶ前に戻す」、共通の useDismiss)。
 * 押した物には届ける。ツリーの枠の中は数えない (空き所は押した時だけ閉じ、引っ張って画面を動かしても閉じない = onPaneClick、箱・札は開き直す)。メモの窓・窓から出した小窓も中に数える
 */
useDismiss(() => !!panel.value, [], closeHand, { swallow: false, keep: "[data-tree-canvas], [data-tree-mode-pill], [data-tree-memo-float], [role=dialog], [data-helptip-pop], [data-mod-list], [data-mod-add-menu]" });
function clearHandOf(): void { const id = panel.value!.id; askLane(doc.value, id, (d) => clearHandAt(d, id), () => { t.edit((d) => clearHandAt(d, id)); panel.value = null; }); }
function pickAim(a: Aim): void {
  const p = panel.value!;
  panel.value = null;
  if (p.add) { const at = p.add.at, b = doc.value.boxes[p.id]; if (b) addHitWith(b, a, at); return; }
  t.edit((d) => setAim(d, p.id, a));
}
/** 横の ＋ で選んで決めた狙いの当たりの箱を足す。押した側 (この箱のすぐ右) に置き、横の箱はずらして整列まで (10-26 夜オーナー「横の＋置いたら置いた側に即配置で、横はそのままずらして、位置の整頓まで」)。引っ張って置いた所に置く時はその所のまま */
function addHitWith(b: Box, a: Aim, at?: { x: number; y: number }): void {
  t.edit((d) => {
    const made = addHit(d, b.parent!, b.id);
    if (!made) return;
    setAim(d, made, a);
    if (at) moveBox(d, made, at.x - BOX_W / 2, at.y); else S().tidyOf(d);
  });
}
function onAim(b: Box): void { if (b.out === "start") t.startPage.value = true; else panel.value = { kind: "aim", id: b.id }; }
/**
 * 横の ＋: 選ぶ窓を開くだけ。選んで決めた時に初めて箱を足す (pickAim → addHitWith)。閉じる・Esc・枠の外では何も足さない
 * (10-26 夜オーナー: 押しただけで「＋ 付く MOD を選ぶ」の箱が足され、キャンセルしても残った)。
 * 引っ張って既にある箱へつないだ時は箱を足してつなぐだけで欄を出さない (オーナー 10-22「つなげた時も…表示される。意味が分からないので出さなくて OK」)
 */
function onAddHit(b: Box, at?: { x: number; y: number }, link?: string): void {
  simOp(link ? "set-back" : "side-plus");
  if (!link) { panel.value = { kind: "aim", id: b.id, add: at ? { at } : {} }; return; }
  t.edit((d) => { const made = addHit(d, b.parent!, b.id); if (made) { S().tidyOf(d); setBack(d, made, link); } });
}
function onDone(b: Box): void { const on = !b.done; t.edit((d) => setDone(d, b.id, b.done ? null : "main")); if (on && doc.value.boxes[b.id]?.done === "main") tidyNow(); } // 完成を押した時は見やすい木へ (S-142k)
/** 失敗 (ここで終わり) の印を付ける・外す  */
function onFail(b: Box): void { t.edit((d) => setDone(d, b.id, b.done === "fail" ? null : "fail")); } // 押した箱だけ (兄弟枠へは写さない、S-190d ②)
// ルート精査 (押した時に始める、use-tree-check.ts)
const { issues, issuesOpen, shown: issuesShown, issuesFold, checking, progress, passed, onCheck, issueOf, confirms, acked, confirmLeft, ack } = useTreeCheck(doc, () => !t.needBase.value && !t.goalInline.value && !viewPhone.value && !t.loading.value, () => ({ price: runPrice(t.treePrice), startCost: t.startPrice() }), handName);
// 穴の表示のオフは今のタブの間だけ (タブを替えると見せる、10-25)
watch(() => t.active.value, () => { issuesShown.value = true; });
/** 穴の一覧の窓を開く (箱の !・札の横の ▾。光が消えていれば一緒に点ける) */
/** 上の帯の赤い「未設定 n つ」: 一覧の開け閉め (スイッチ unsetTopJump の間は札を出さない = 下の「次へ」だけ、S-89b) */
function onTopUnset(): void {
  if (issuesOpen.value) issuesOpen.value = false; else openIssues();
}
function openIssues(): void { simOp("open-missing"); issuesShown.value = true; issuesOpen.value = true; issuesFold.value = false; }
/** 待たせている間の小さな札 (題の横。データの読み込み・箱を順に出している間、共通の BusyTag。精査の進みは精査の帯の上) */
// 100 人回す (結果は木の上に重ねる層だけ、use-tree-run.ts・TreeRunLayer.vue。値段 = 始め方のベースの値段 (結果のまとめで入れる、use-tree の startPrice) + 今の相場)
const jt = useJunkTidy(doc, t.edit, (id) => void goIssue(id), issues, passed);
/** 未設定の数 = 困り事の出た箱の数。左上の札・赤い札・一覧の見出し・下の帯で同じ (S-89b、11-08 オーナー「足りない所と下の未設定の数字が合わない」) */
const holeN = computed(() => issueGroups(jt.shownIssues.value?.filter(isUnset), doc.value).length); // 要確認 (S-201 ③) と合格を止めない知らせ (stopWin の間、案ア) は数えない
// 開いた時に黙って外した木の途中の余った印の数を要望に添える (画面には出さない、S-107d・U-05f。スイッチ actLog)
// 数は開き終えた後の組み直しで書かれ、#recipe からの開きでは loading が替わらない事もあるので、数そのものを見る (11-14 デザイン 8: ワンドで midDropped 2 なのに openIssues が null)
watch(() => doc.value.midDropped, (n) => { noteOpenHealth({ midUnset: n ?? 0 }); }, { immediate: true });
// 1 人目の歩き: 始めに描いている木が全部入る大きさへ、歩きの間は動かさない、回し終わったら押す前の視点へ (S-147o)
const tr100 = useTreeRun(doc, t.startPrice, t.treePrice, (id) => goIssue(id), (_id, i) => { if (!i) void v.walkFit(); });
watch(() => tr100.running.value, (on) => { if (!on) void v.walkBack(); });
/** 最終チェックのボタン: 人を回さず木の枠を辿る精査だけ (11-11 オーナー「何人か回してるよね。やめさせてくれ。普通に全枠2周して未設定やバグないかのチェックが最終チェックだ」、S-201 ②。前は精査の後に試しの 30 人を回していた) */
async function onTest(): Promise<void> {
  tidyNow(); // 最終チェックを押した時も見やすい木へ (S-142k)。整理で未設定が出たらそこで止め、全部決まったら押し直さずに続ける (S-190・S-190c)
  if (await jt.sort(() => void onTest())) return;
  await onCheck();
  // 刺し忘れのルーン (S-201d): 止まる手の前にルーンの手を自動で置いて (S-201d の自動) もう一度最終チェック。置けなかった所が残れば止まる前に入れるか聞く
  const data = s.data.value, misses = data && issues.value?.some((x) => x.kind === "runeMiss") ? runeMisses(data, doc.value) : [];
  if (data && misses.length) { let n = 0; t.edit((d) => { n = runesBefore(data, d, misses); if (n) S().tidyOf(d); }); if (n) { simOp("rune-before"); await onTest(); return; } }
  if (data && issues.value?.some((x) => x.kind === "runeMiss")) askRunes(data, doc.value, (list) => { simOp("rune-put"); t.edit((d) => { putRunes(data, d, list); S().tidyOf(d); }); void onTest(); });
}
// 流れの帯の 4 (結果) = 100 人回し終えた (止まって止めた時は開かない、帯の「結果のまとめ」と同じ)。帯を押すと 1・2 = 完成形の設定の窓、3 = ツリー、4 = 結果のまとめ
watch(() => !!tr100.result.value && !tr100.running.value && !tr100.halted.value, (on) => { t.runReady.value = on; if (!on) t.reportOpen.value = false; }, { immediate: true });
// 流れの帯の 1・2 はページ (?page=sim-base / sim-mods、10-24 夜オーナー「基本はページ全体、MOD も別ページ」)。木の中の札 (TreeGoalCard) は窓のまま
const onFlow = (n: 1 | 2 | 3 | 4): void => { if (n <= 2) openTreePage(n === 1 ? "base" : "mods"); else t.reportOpen.value = n === 4; };
// URL の段 → 完成形の設定 (ページ)。ページからツリーへ戻ったら閉じる (木の中から窓で開いた時は段が tree のまま)
watch(treeStep, (st, was) => {
  if (st === "base") t.goalPage.value = 1;
  else if (st === "mods") t.goalPage.value = 2;
  else if (was === "base" || was === "mods") t.goalPage.value = 0;
}, { immediate: true });
/**
 * 離れる時の確かめ (10-24 夜オーナー「誤作動もあるからページを離れる警告もセットで。ツリー作成中の場合、保存せずに終了するか聞く」)。
 * 作りかけ = 保存していない狙いか手がある (tree-save の unsaved、10-26)、聞く時は「保存して進む」(名前は聞かず自動の名前) も。シミュの中 (レシピ・sim-*) へ移る時は聞かない (木はこのブラウザに残る)
 */
onMounted(() => setLeaveGuard((to) => !viewPhone.value && !(to === "page=recipes" || to.startsWith("page=sim-")) && unsaved(doc.value), { save: () => void quickSave() })); useSimTabFresh(() => !viewPhone.value && unsaved(doc.value)); // 上のタブ「シミュレーター」で初めての形へ、作りかけなら同じ窓で聞く (U-27)
// シミュの外へ出たら木を白紙に戻す (次に入るとベース選びの空から。レシピのページへ移る時は残す、そこから戻って続ける)。保存したレシピを開いていたら戻った時・読み直した時に開き直す (tree-save の rememberResume)
onBeforeUnmount(() => { setLeaveGuard(null); window.removeEventListener("pagehide", rememberResume); if (!recipesPage.value) { rememberResume(); dropDraftOpens(); t.resetAll(); } }); // dropDraftOpens: 遅れて開く作りかけの木を共有の木へ入れない (48c1057b) onMounted(() => window.addEventListener("pagehide", rememberResume));
const busy = computed((): { text: string; n?: number; of?: number } | null => {
  if (!s.data.value || t.loading.value) return { text: tr("読み込み中", "Loading") };
  if (tr100.running.value) return { text: tr("回している", "Running"), n: tr100.result.value?.n ?? 0, of: tr100.planned.value };
  const r = cur.value?.rv.run.value;
  return r ? { text: tr("読み込み中", "Loading"), n: r.n, of: r.of } : t.baseCostBusy.value ? { text: tr("始まりの値段を計算中", "Pricing the start") } : null;
});
const checkBusy = computed((): { text: string; n?: number; of?: number } | null => {
  if (!checking.value) return null;
  const p = progress.value;
  return !p ? { text: tr("精査の準備中", "Preparing") } : p.phase === "walk" ? { text: tr("5 人を辿っている", "Walking runs"), n: p.n, of: p.of } : { text: tr("30 人を回している", "Running"), n: p.n, of: p.of };
});
async function goIssue(id: string): Promise<void> { if (!doc.value.boxes[id]) return; const at = S().sf.shownUp(id); await S().sf.openFor(at); const to = S().bd.drawnId(at); await v.reveal(to, true); if (flag("confirmTagIn") && confirmFocus.value) { await confirmOpening.p; void v.tagsInView(to); } } // (S-201 ④ ア) 要確認の照らしの札が右で切れたら左へ送る // (S-72h) 描かない箱は描く一番近い親へ // 箱の無い要確認 (S-89c ③) は寄らない
/** 整列して、全体に合わせる (1 つ戻すで元の並びへ)。出ている面の木・高さ・札の幅・並べの控えで */
function tidyNow(): void { const c = S(); tidyView(c.doc, c.measureBox, c.chipNatural, c.kept); }
watch(() => panel.value?.id, (id) => { if (id) { v.noteSpot(id); setTimeout(() => void v.revealSpot(id), 0); } });
// 手の窓を選ばずに閉じたら開く前の視点へ (S-147e)。手を決めた時は holdBox が先に場所を使い切る
watch(panel, (p, was) => { if (!p && was?.kind === "hand") void v.backSpot(); });

function onKey(e: KeyboardEvent): void {
  if (feedbackPage.value) return; // 要望のページの間は木が隠れているだけ (U-05c)。戻す・やり直しなどを効かせない
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  if ((e.ctrlKey || e.metaKey) && ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y")) { e.preventDefault(); t.redo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); t.undo(); return; }
  if (e.key === "1" && !e.ctrlKey && !e.metaKey && !e.altKey) { void v.fit(); return; }
  // 何も開いていない時の Esc は何もしない (前はページを閉じてクラフトステージへ出た。2 度押しで画面を出てしまう、10-23 モンキー 2。出るのは上の切り替えタブ)。
  // 乗せた時の印 (合流の線の光) は消す (10-27 オーナー「ホバーのカードも一旦出さなくていい」)
  if (e.key === "Escape" && !e.defaultPrevented && cur.value) { cur.value.cardBox.value = null; cur.value.hoverBox.value = null; }
}
// ＋の選び・戻り先選び・全画面の Esc は共通の useDismiss の積み (U-21: 一番後に開いた 1 つだけ。箱の重ね窓 panel は上の useDismiss。前はここで自前に順を決め、足りない所の一覧と一緒に 2 つ閉じていた)
const escOff = (f: () => void) => (): void => { if (cur.value) { cur.value.cardBox.value = null; cur.value.hoverBox.value = null; } f(); };
useDismiss(() => !!cur.value?.plus.value, [], escOff(() => { S().plus.value = null; }), { escOnly: true });
useDismiss(() => !!full.value, [], escOff(toggleFull), { escOnly: true });
onMounted(() => window.addEventListener("keydown", onKey));
onMounted(() => { if (viewWidth.value && !PHONE_GOAL) resumeTree(); else openTreeFirst(); }); // 白紙ならベース選びのページから (tree-open-first.ts)。見るだけの 1 画面は進まず案内 (S-94f)
onBeforeUnmount(() => { window.removeEventListener("keydown", onKey); });
// 完成形の設定をページで出していた間はツリーを隠していたので (大きさ 0)、戻ったら開いた時の見え方 (全体・上寄せ) に合わせ直す
// 要望のページの間は隠れて大きさ 0。開く前の見え方を覚えて戻す (U-05c)
watch(feedbackPage, (on) => { if (viewPhone.value) return; if (on) v.keepView(); else setTimeout(() => { measureRow(); void v.backView(); }, 0); });
watch(() => t.goalInline.value, (on) => { if (on) v.keepView(); else setTimeout(() => { measureRow(); void v.backView(); }, 0); });

const panelBox = computed(() => (panel.value ? doc.value.boxes[panel.value.id] ?? null : null));
/** 一覧に出す箱の名前 (種類 + 当たりの札) */
function boxName(id: string): string { const b = doc.value.boxes[id]; return !b ? id : b.out === "hit" && b.aim ? `${outName("hit")} ${t.boxAimLabel(b)}` : outName(b.out); }
/** 光る箱: MOD の札 = その札の当たりの箱、カレンシーの札 ("cur:" + キー) = その手を使っている箱 */
const glowOf = (b: Box): boolean => {
  const g = glowAim.value;
  if (!g) return false;
  if (g.startsWith("cur:")) return handUses(b, g.slice(4));
  return b.out === "hit" && !!b.aim && aimKey(b.aim) === g;
};
/** 描き面へ渡す物 (全部の面で同じ。use-tree-surface の PageCtx) */
const pageCtx: PageCtx = { keep: true, liveKey, t, hand, panel, drag, jt, tr100, glowOf, issueOf, issueBoxes: () => issues.value?.map((x) => x.boxId) ?? [], stuckAt: () => tr100.result.value?.stuckAt ?? null,
  startDrag, onAim, removeHandOf, clearBack, onDone, onFail, openIssues, goBack, startLink, goIssue, onPaneClick, onNodeClick, onAddHit,
  register: (k, api) => { if (api) surfs.set(k, api as Surface); else surfs.delete(k); } };
/**
 * タブを替えた・足した・閉じた後の視点。スイッチ tabKeep の中でただ替えただけ (開き直していない) の時は、その面の前の視点のまま (S-09c)。
 * 初めて出す面は面ができた時に開いた時の寄りへ (use-tree-flow の onPaneReady)
 */
let plainSwitch = false;
watch(() => t.active.value, () => { plainSwitch = true; }, { flush: "sync" });
watch(t.opened, () => { plainSwitch = false; }, { flush: "sync" });
function onSwitched(): void { const keepView = plainSwitch; plainSwitch = false; if (!keepView && cur.value) void v.openView(); }
/** 線を全部表示 (帯のボタン): どの面も同じにする */
const setLines = (on: boolean): void => { for (const c of surfs.values()) c.linesAll.value = on; };
</script>

<template>
  <!-- スマホは左右の余白を詰める (ページ 16 + 枠の絵 18 + 中 12 で木の枠が 375 中 281px しかなく、左右の箱が切れ上の帯が 6 段になった、10-24 モンキー初めての人の回 3) -->
  <section data-tree-page :data-sim-forge="simForgeHere ? '' : undefined" :style="simForgeHere ? SIM_FORGE_VARS : undefined" class="min-w-0 flex-1 p-4 vo:px-2">
    <!-- チュートリアルの札と光る枠 (PC もスマホも。札は body へ出す) -->
    <SimTutorialGuide v-if="!viewPhone && !PHONE_GOAL" />
    <TreeLoadingCover /><!-- 開いて組み直している間の「レシピ読み込み中…」(PC・スマホ共通、S-196。頁の外枠 WebApp にもある時はそちらだけ描く = S-196f2) -->
    <template v-if="noTreeUnderGuide" />
    <template v-else-if="viewPhone" /><!-- スマホで PC の画面でない間は木を作らない (上の viewPhone) -->
    <template v-else>
    <!-- 題の帯「クラフトの道 (ツリー)」はツリーのページでは出さない (10-26 夜オーナー「いらんわ」)。流れの帯は木の枠の中の一番上 -->
    <!-- ベース選びの段だけ、エミュのベース選び (StageBasePage) と同じ「ベースを選ぶ」の銘板の帯 (U-49。11-03 オーナー「ヘッダー表示してあげていいよシミュも」) -->
    <h1 v-if="t.goalInline.value && t.goalPage.value === 1" data-sim-base-band class="g-tabbar g-brush mb-3 flex min-w-0 items-center px-8 text-[22px] vo:!min-h-[40px] vo:px-6 vo:text-[17px] tracking-[0.18em] text-[var(--exile-color-text-title)] [text-shadow:0_2px_2px_#000,0_0_16px_rgba(255,200,110,0.3)]"><span class="g-plate">{{ tr("ベースを選ぶ", "Choose a base") }}</span></h1>
    <!-- エミュレーター / シミュレーター β の切り替え (エミュの画面の帯と同じ共通の部品、10-23 オーナー「帯を 1 つにして両方に」) -->
    <div class="mb-3 flex flex-wrap items-center gap-2"><ModeTabs /><SiteSkinPicker class="ml-auto" /></div><!-- 色はタブの行の右端 (U-49) -->
    <TreeJewelNote /><!-- ジュエルの木を開かなかった時の 1 行 (S-12f) -->
    <TreeOverlays /><TreeHandPage v-if="panel?.kind === 'hand' && panelBox" :key="`h-${panel.id}`" :box-id="panel.id" :current="panelBox.hand" @pick="pickHand" @skip="skipChaos" @clear="clearHandOf" @close="closeHand" @done="() => { const b = panelBox; panel = null; if (b) onDone(b); }" @aim="panel = { kind: 'aim', id: panel!.id }" />
    <TreePanelPage v-else-if="panel && panelBox" :key="`${panel.kind}-${panel.id}`" :kind="panel.kind === 'split' || panel.kind === 'note' ? panel.kind : 'aim'" :box-id="panel.id" :current="panel.add ? null : panelBox.aim" :adding="!!panel.add" @pick="pickAim" @close="simOp('cancel', panel?.add ? 'side-plus' : panel?.kind === 'aim' ? 'aim-pick' : panel?.kind ?? ''); panel = null" />
    <div v-show="!t.goalInline.value" :data-tree-panel="noHas && !sideGrid ? '' : undefined" :data-tree-side-open="!sideGrid && !t.needBase.value && !sideClosed ? '' : undefined" :data-tree-side-col="sideGrid ? '' : undefined" :inert="t.loading.value || undefined" :data-tree-loading="t.loading.value ? '' : undefined" class="g-panel flex gap-2 px-3 pb-0.5 pt-2 vo:px-0.5" :class="[full ? '!fixed inset-0 z-[60] !m-0 rounded-none' : '-mb-3.5', sideGrid ? '' : 'flex-col']" :style="sideNarrow ? NARROW_PANEL : undefined"><Wrap :on="sideGrid" data-tree-main class="flex min-h-0 min-w-0 flex-1 flex-col gap-2"><!-- (U-54 ①) 左の区画 = 頭・帯・木の段。スイッチの外は包まない (前の DOM のまま) -->
      <!-- 流れの 4 段の帯 (今どこにいるか、10-24 オーナー): 上のタブの下、木の枠の中の一番上に小さく (10-26 夜オーナー「普通出すのはタブの下」「ここは枠内でしょ」)。右上の「← 戻る」は置かない -->
      <!-- 11-11 オーナー「上も余りまくってるし」「1行でいいだろこんなん」: 手順の段と下の帯を 1 行に並べる。入りきらない幅だけ帯が次の行へ折り返す (帯の basis は道具が全部見える幅 950px、帯の中は今までどおり横に送る) -->
      <TreeDailyPast /><!-- デイリーの順位から開いた木の提出した時の数 (S-104d) --><TreeOldRecipe /><!-- 古いレシピ (S-104e) -->
      <div data-tree-head class="flex min-w-0 items-center gap-x-3 gap-y-1.5" :class="'flex-col !items-start'">
      <div class="flex shrink-0 flex-wrap items-center gap-2 [&_[data-tree-flow-step]]:!min-h-[26px] [&_[data-tree-flow-step]]:!text-[12px]" :class="barR ? 'w-full' : ''">
        <TreeFlowSteps v-if="!simForgeHere" :current="t.reportOpen.value ? 4 : 3" :no-base="t.needBase.value" @go="onFlow" /><BusyTag v-if="busy && !barO" :text="busy.text" :n="busy.n" :of="busy.of" />
        <!-- 箱の割合・100 人回しの費用はゲームが公表していない重みの目安 (U-46 の青の札、11-09 オーナー「全て洗って注意喚起」。箱ごとには付けず帯に 1 つ) -->
        <DataNote v-if="!t.needBase.value" small :text="tr('割合・費用は目安', 'Odds & costs are estimates')" :hint="ODDS_NOTE()" />
        <!-- (S-94k3、barOne) 「回している n/100」は割合の札の右 (オーナー 11-29「右に」) -->
        <BusyTag v-if="busy && barO" :text="busy.text" :n="busy.n" :of="busy.of" />
        <!-- (S-94k2・S-94k3、barRight・barOne) 新規・コピー・MOD 一覧・戻す・白紙は 1 行目の右端 (中身が変わらない行なので、回しの前後・タブの数で動かない。オーナー 11-26「割合費用目安の右がいいね」) -->
        <Teleport defer to="[data-tree-bar-tools-at]" :disabled="!barO"><!-- (S-94k3、barOne) 2 行目の組の右へ移す -->
        <span v-if="barR" data-tree-bar-tools :class="barO ? '' : BAR_TOOLS_WRAP" class="flex shrink-0 items-center gap-1.5 text-[12px] [&_button]:!h-[26px] [&_button]:!min-h-[26px] [&_button]:!py-0.5 [&_button]:!text-[12px] [&_[data-tree-top-tools]]:!p-0" :style="barO ? undefined : { marginLeft: 'auto' }"><!-- 背は 2 行目と同じ 26px -->
          <TreeTabs v-if="!simForgeHere && (!t.needBase.value || t.tabDocs.value.length > 1)" add-only @switched="onSwitched" /><TreeTabs mod-only />
          <span ref="clearBtn" class="shrink-0"><TreeTopTools :lines-all="cur?.linesAll.value ?? false" :memo-open="memoOpen" :full="full" :note="!!doc.note" :armed="clearArm.is()" @lines="setLines(!cur?.linesAll.value)" @memo="memoOpen = !memoOpen" @full="toggleFull" @clear="onClear" /></span>
        </span></Teleport>
        <!-- (S-94k3、barOne) 回している間・押した後に出る物は 1 行目の割合の札のすぐ右から左詰め (右端に寄せない = 「回している n/100」と同じ所、最終チェック5 #1)。合格の札の置き場 data-tree-bar-pass は TreeRunBar より先に描く (Teleport で移すと TreeRunBar が置き場を見つけられず更新が止まった) -->
        <span v-if="barO && !t.needBase.value" data-tree-bar-right class="flex min-w-0 flex-[1_1_0%] items-center justify-start gap-1.5 text-[12px] [&_button]:!h-[24px] [&_button]:!min-h-[24px] [&_button]:!py-0 [&_button]:!text-[12px]"><span data-tree-bar-pass class="flex shrink-0 items-center gap-1.5 empty:hidden" /><TreeRunSum fit hold class="min-w-0" v-model:report="t.reportOpen.value" :stopped="tr100.stopped.value" :result="tr100.result.value" :running="tr100.running.value" :stuck="tr100.stuckBoxes.value" :halted="tr100.halted.value" :walk="tr100.walk.value" :test="tr100.test.value" @go="goIssue" @skip="tr100.skipWalk" @stop="tr100.stop" /></span>
      </div>
      <!-- 帯は 1 行 (10-26 夜オーナー「1 行で表示させてくれ」「必要なのは下段」「テストで回すと 100 人で回すは上の枠内上部でおけ」): 穴チェック・足りない所・100 人回す・結果、タブ、道具。
           幅で形を変えない (字を短くしない・隠さない)。入らない幅は帯の中を横に送る (11-08 夜オーナー「pxみじけーやつは苦労させろ精神」、S-94g)。名前・保存・レシピは右の列の完成形の窓の下。ベースが無い空の形の間は「レシピ ▾」と「メモ」だけ (10-23 オーナー) -->
      <div class="relative flex min-w-0 items-center gap-1.5" :data-tree-bar-two="true" :class="'w-full flex-wrap gap-y-1 text-[12px] [&_button]:!text-[12px] [&_button]:!min-h-[26px] [&_button]:!py-0.5'">
        <!-- 足りない所の一覧 = 「足りない所 n ▾」を押した時だけ帯の下に落ちる窓 (枠の外・Esc で閉じる、10-26 夜オーナー) -->
        <TreeIssues v-if="jt.shownIssues.value?.length && issuesShown && issuesOpen" class="absolute left-0 top-full z-40 mt-1" :issues="jt.shownIssues.value" :doc="doc" :busy="checkBusy" :lower="false" :box-name="boxName" @go="goIssue" @close="issuesOpen = false" @report="reportTreeBug(doc)" /><TreeBugReport />
        <TreeRecipeBar v-if="t.needBase.value" data-tree-own @opened="v.openView()" />
        <!-- 横に送る所 (浮く窓 = 足りない所の一覧・レシピの窓は送りの外に置く。送りの中に置くと切れる) -->
        <div data-tree-bar-scroll class="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:thin]" :class="barR ? 'max-w-full shrink-0 !flex-wrap gap-y-1 !overflow-visible' : 'flex-[0_1_auto] !flex-wrap gap-y-1 !overflow-visible'">
        <template v-if="!t.needBase.value">
          <TreeRunBar :pass-to="barR ? '[data-tree-bar-pass]' : undefined" v-model:report="t.reportOpen.value" :result="tr100.result.value" :running="tr100.running.value" :ready="!!s.data.value && !checking" :test="{ busy: checking || jt.busy.value, passed, holes: holeN, shown: issuesOpen, confirm: confirmLeft }" :tidy="{ step: jt.step.value, unset: holeN, guide: jt.guide.value, busy: jt.busy.value, empty: jt.empty.value, finalLit: jt.finalLit.value }" @tidy="jt.press" @tidy-back="jt.back" :halted="tr100.halted.value" :drive="tr100.test.value" :stopped="tr100.stopped.value" :planned="tr100.planned.value" @test="onTest" @holes-on="openIssues" @list="onTopUnset" @run="(few) => tr100.run({ few })" @go="goIssue" />
          <TreeRunSum v-if="!barR" class="shrink-0" v-model:report="t.reportOpen.value" :stopped="tr100.stopped.value" :result="tr100.result.value" :running="tr100.running.value" :stuck="tr100.stuckBoxes.value" :halted="tr100.halted.value" :walk="tr100.walk.value" :test="tr100.test.value" @go="goIssue" @skip="tr100.skipWalk" @stop="tr100.stop" />
        </template>
        <!-- ベースが無い空の形でも、ほかの木があればタブを出す (前の木へ戻れない行き止まりだった、10-24 夜オーナー「一方通行が多い」) -->
        <TreeTabs v-if="!simForgeHere && (!t.needBase.value || t.tabDocs.value.length > 1)" compact no-mod :no-add="barR" :class="'shrink-0'" @switched="onSwitched" />
        </div><span v-show="barO" data-tree-bar-tools-at class="contents" />
        <!-- (S-94k2・S-94k3、barRight・barOne) 押した後に出る物 (合格の札・歩き / 結果の文・飛ばす・中止・結果のまとめ) は 2 行目の右端に寄せる。文は … で切り、ボタンは切らない -->
        <span v-if="barR && !barO && !t.needBase.value" data-tree-bar-right class="ml-auto flex min-w-[16rem] flex-[1_1_0%] items-center justify-end gap-1.5"><span data-tree-bar-pass class="flex shrink-0 items-center gap-1.5 empty:hidden" />
          <TreeRunSum fit class="min-w-0" v-model:report="t.reportOpen.value" :stopped="tr100.stopped.value" :result="tr100.result.value" :running="tr100.running.value" :stuck="tr100.stuckBoxes.value" :halted="tr100.halted.value" :walk="tr100.walk.value" :test="tr100.test.value" @go="goIssue" @skip="tr100.skipWalk" @stop="tr100.stop" /></span>
        <!-- 戻す・やり直し・白紙は送りの外 (いつも見える。1280 未満の窓で送りの後ろに隠れた、猿 21 11-16) -->
        <span v-if="!barR" class="flex shrink-0 items-center"><TreeTabs mod-only /></span>
        <span v-if="!barR" ref="clearBtn" class="shrink-0"><TreeTopTools :lines-all="cur?.linesAll.value ?? false" :memo-open="memoOpen" :full="full" :note="!!doc.note" :armed="clearArm.is()" @lines="setLines(!cur?.linesAll.value)" @memo="memoOpen = !memoOpen" @full="toggleFull" @clear="onClear" /></span>
      </div>
      <TreeTabs v-if="simForgeHere" forge @switched="onSwitched"><TreeFlowSteps data-sim-forge-flow :current="t.reportOpen.value ? 4 : 3" :no-base="t.needBase.value" @go="onFlow" /></TreeTabs></div><!-- (S-94n) 鍛冶場の火のタブの段と手順の 1〜4 -->
      <!-- PC の形 (1280 以上、U-53) だけ。1100px 未満で右の列を木の下へ回す分かれ道は消した -->
      <!-- relative は狭い窓の引き出しの間だけ (S-94hx2)。広い窓で付けると右の列の基準が板からこの段へ移り、「右の列を上まで通す形」(side-top.css) が崩れて列が帯の下へ下がった (0.1.831〜0.1.835) -->
      <div ref="row" :data-tree-row="rowId" class="flex min-h-0 gap-2 h-[var(--row-h)]" :class="[full ? 'flex-1' : '', sideNarrow ? 'relative' : '']" :style="full ? {} : { '--row-h': `${rowH}px` }">
        <!-- ツリー (暗い地 + ドットの格子、見本の 1)。枠の上・左に浮かぶ物は置かない (完成形の窓・道具・ミニマップは右の列、10-26 夜オーナー) -->
        <!-- overflow-clip: hidden だと枠の外の箱にフォーカス・寄せが来た時にブラウザが枠ごとスクロールし、枠が上へずれて下が描かれなかった (11-06、未設定の「次へ」の後) -->
        <!-- 段の札の列も木の枠と同じくページの zoom を打ち消す (送りと倍率は枠の中の座標。打ち消さないと札が zoom 倍に伸び、下の段ほどずれた、11-08 ayqOgcD9 オーナー「段がバグってる」) -->
        <div data-tree-frame class="relative min-w-0 flex-1 overflow-clip rounded-lg border border-white/[0.06] bg-[#0c0a08]">
        <!-- 段の札の列は木の面 (点々の地) の左端に重ねる (11-11 オーナー「完成形から左側は全部下も含めてツリーの中に収めてくれこの点線をツリー中として」「段目と未設定だけ外に分けてるでしょ今」。前は枠の外の左の列 = 11-08)。ページの zoom を打ち消すのは木の面と同じ -->
        <button v-if="!t.needBase.value && sideOff" type="button" data-tree-side-toggle aria-expanded="false" :class="[SIDE_BTN, 'absolute right-2 top-2 z-20']" :title="tr('右の列 (完成形・保存・ミニマップ) を出す', 'Show the side column (final item, save, minimap)')" @click="sideNarrow ? (sidePeek = true) : (sideClosed = false)"><Icon name="chevron-right" class="size-3.5 -scale-x-100" />{{ tr("完成形", "Final item") }}</button>
        <!-- ベースが無い時の空の形 (白紙の木でベースを選ばずに閉じた時): 木は出さず真ん中に「ベースを選ぶ」1 つ (10-23 オーナー、use-tree の needBase) -->
        <div v-if="t.needBase.value" data-tree-need-base class="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0a08]">
          <button type="button" data-tree-pick-base class="g-btn" @click="t.goalPage.value = 1">{{ tr("ベースを選ぶ", "Choose a base") }}</button>
        </div><TreeUnsetBar v-if="!t.needBase.value && issuesShown" :issues="jt.shownIssues.value" :n="holeN" :doc="doc" :confirms="confirms" :acked="acked" @go="goIssue" @hand="(id) => { void goIssue(id); panel = { kind: 'hand', id }; }" @ack="ack" />        <!-- 0 完成形の設定の札 (木の箱にせず、木を送っても見える左上。10-23 オーナー)。スイッチ goalCard で完成形のアイテム枠 (10-25 オーナー)。木は札 1 本分 (44px) 下から描く (畳んだ札が下の箱を隠した、10-26 ブラック 12 代目) -->
        <!-- ページの zoom を枠だけ打ち消す (中は実質 1 倍。Vue Flow の座標とマウスが揃う、use-tree-flow.ts)。格子は Vue Flow の送りと倍率に合わせる。ホイールは決まった段へ 1 段ずつ (use-tree-flow の onWheel) -->
        <!-- 描き面 (Vue Flow と箱・線・札・回した層・段の札、TreeCanvas.vue)。スイッチ tabKeep の中は一度開いたタブごとに 1 枚、隠れた面は止めて残す (S-09c)。v-show は外の枠に (部品に付けると替えるたびに面を描き直す) -->
        <div v-for="k in alive" :key="k" v-show="k === liveKey" class="contents" :data-tree-tab-key="k"><TreeCanvas :tab-key="k" :page="pageCtx" /></div>
        <!-- 今の状態の札 (左上に浮かべる。ツリーを押し下げない) -->
        <!-- 縮めて見ている間の案内 (「縮めて見ている間は箱を押すと…」) は出さない (10-26 夜オーナー「上の黒い表示欄…視認性が悪い」)。手の時だけ (戻り先を選ぶ形は 11-08 夜に無くした、S-52b) -->
        <p v-if="hand" data-tree-mode-pill class="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/10 bg-[#15110c]/95 px-3 py-1 text-[12px] text-[#d8ccb4] shadow-[0_4px_14px_rgba(0,0,0,0.6)]">
          {{ tr("手: 見るだけ (選択に戻すと組める)", "Hand: view only (switch to Select to edit)") }}
        </p>
        <!-- 縮めて見ている時の箱の編集 (等倍。枠の外・Esc で閉じる) -->
        <div v-if="pop && doc.boxes[pop]" ref="popEl" data-tree-pop class="absolute z-30 w-max rounded-2xl border border-white/10 bg-[#0c0a08]/95 p-3 pb-12 pr-7 shadow-[0_10px_30px_rgba(0,0,0,0.7)]" :style="popStyle">
          <div class="relative" :style="{ width: `${BOX_W}px`, height: `${popBoxH}px` }">
            <TreeBox :box="doc.boxes[pop]!" :x="0" :y="0" :removable="!!doc.boxes[pop]?.parent" :selected="true" :back-label="backLabel(doc.boxes[pop]!)" :issue="issueOf(doc.boxes[pop]!)" :bands="S().bd.bandsFor(pop)" @quit="popDo((x) => S().bd.onQuit(x))"
              @drag="() => {}" @band="(id) => popDo(() => (panel = { kind: 'hand', id }))" @aim="popDo((_, b) => onAim(b))" @plus="(k) => popDo((_, b) => (k === 'side' ? onAddHit(b) : startLink(b)))" @remove="popDo((id) => removeHandOf(id))"
              @clear-back="t.edit((d) => clearBack(d, pop!))" @done="popDo((_, b) => onDone(b))" @fail="popDo((_, b) => onFail(b))"
              @note="popDo((id) => (panel = { kind: 'note', id }))" @base="popDo(() => (t.goalPage.value = 1))" @issue="popDo(() => openIssues())" @back-go="popDo((_, b) => goBack(b))" />
          </div><TreeBoxModBtn :box-id="pop" class="absolute bottom-2 right-2" @opened="pop = null" />
        </div>
        <!-- 箱に乗せた時のアイテムのカードは出さない (TreeHoverCard は 11-02 に消した): 箱の中にアイテムの枠があるので意味が無く、浮いて箱を隠した (10-27 オーナー「ホバーのカードも一旦出さなくていい」、モンキー 9) -->
        </div>
        <!-- 木の枠の外の右の列: 上に足りない所の一覧、下にミニマップと倍率の道具 (10-26 夜オーナー「A でいい」。木の上に浮かせると引っ張った・寄った時に箱を隠した、モンキー 8 の 2・4) -->
        <!-- 列は上に 0 完成形の設定 (字を縮めずに入る幅 372px)、その下にミニマップ (残りいっぱい)、一番下に倍率の道具。足りない所は上の帯の落ちる窓 (10-26 夜オーナー「ここ使うなら」) -->
        <Side.Define><aside v-if="!t.needBase.value" v-show="!sideOff" data-tree-side :data-side-narrow="sideNarrow ? '' : undefined" :class="sideNarrow ? [NARROW_SIDE, sideGrid ? 'absolute inset-y-0 right-0' : ''] : (sideGrid ? 'h-full' : '')" :style="sideNarrow ? NARROW_SIDE_W : undefined" class="w-[298px] flex min-h-0 shrink-0 flex-col gap-2 overflow-y-auto overflow-x-hidden"><!-- 列が画面より高い時 (スマホの横持ち) は列の中だけ縦に送れる = 下の倍率の道具に届く (S-94l。前は overflow-hidden で道具が列の外に切れて押せなかった) -->
          <!-- 右の列を閉じる小さなボタン (列の上の左端 = 完成形の設定のカードの左の線に揃える、11-08 夜オーナー「とじるは左端に置こうか」。閉じると木の枠の右上に「◂ 完成形」、S-94hx。11-08 オーナー「とじるボタン上にちょびっと表示でいいんじゃね」) -->
          <button type="button" data-tree-side-toggle aria-expanded="true" :class="[SIDE_BTN, 'self-start']" :title="tr('右の列を閉じてツリーを広げる', 'Hide the side column to widen the tree')" @click="sideNarrow ? (sidePeek = false) : (sideClosed = true)"><Icon name="chevron-right" class="size-3.5" />{{ tr("閉じる", "Hide") }}</button>
          <div data-tree-goal-side class="min-h-0 shrink-0 overflow-y-auto max-h-[60%]"><TreeGoalCard /></div>
          <div class="flex min-h-0 min-w-0 flex-1 flex-col gap-2" :data-tree-map-on="noHas && cur && mapOn ? '' : undefined">
            <!-- 名前・保存・レシピ (帯の 1 段目の残り、10-26 夜オーナー「この 1 段目はアイテム欄の下でおけ」) -->
            <div data-tree-side-recipe data-tree-own class="flex min-w-0 shrink-0 flex-wrap items-center gap-2 text-[13px]">
              <TreeRecipeBar @opened="v.openView()" />
            </div>
            <TreeCanvasTools v-if="cur" :boxes="cur.rv.visible.value" :view="v.view.value" :zoom="zoom" @center="v.centerOn" @fit="v.fit" @zoom-in="v.zoomIn" @zoom-out="v.zoomOut" @reset="v.resetZoom" @map="mapOn = $event" />
          </div>
        </aside></Side.Define><Side.Use v-if="!sideGrid" /></div></Wrap><!-- (U-54 ①) 右の区画。中身の高さで板を伸ばさない (contain: size)。狭い窓の引き出しの間 (S-94hx2) は列を木の段へ移して木の枠の中に浮かべる --><div v-if="sideGrid && !t.needBase.value" v-show="!sideOff && !sideNarrow" data-tree-side-col class="flex min-h-0 w-[var(--side-like-w,298px)] shrink-0 [contain:size]"><Teleport defer :to="`[data-tree-row='${rowId}']`" :disabled="!sideNarrow"><Side.Use /></Teleport></div>
    </div>
    <!-- 欲しい MOD とメモの浮かぶ窓 (ページの中で一番上、ツリーを押しても閉じない) -->
    <!-- 一番下の決まり事はベース選びの段だけ (U-39、スイッチ pageFooter)。ツリー・完成形の MOD は作業の画面なので出さない -->
    <WebFooter v-if="flag('pageFooter' as Flag) && t.goalInline.value && t.goalPage.value === 1" class="mt-10" />
    </template>
  </section>
</template>
