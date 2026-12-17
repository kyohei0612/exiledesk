/**
 * use-tree.ts — ツリーのページの状態 (2026-10-22 表面だけ): 今のツリー・1 つ戻す (Ctrl+Z)・ブラウザに覚える・木のベースの MOD の一覧。
 * MOD の一覧はエンジンの入口の modListFor (クラフト台の MOD 一覧と同じ行。自前の表は作らない)。ベースとアイテムレベルは木の base・itemLevel (始まりの箱で選ぶ、10-22。前は金の指輪 ilvl 82 に固定)
 */
import { computed, ref, shallowRef, watch } from "vue";
import { craftStage as s } from "../../../state/craft-stage"; import { autoDone, clearAutoDone } from "./tree-hand-done"; import { jewelBlocked, jewelLockOf } from "./tree-jewel-lock";
import { priceOfKey } from "../../../state/for-share/craft-stage-shelf";
import { makeBaseCost } from "./use-tree-cost"; import { makeAimLabels } from "./use-tree-labels";
import { freshItem, modListFor, rowOfModId, sameModId, tiersOfMod } from "../../../services/craft-stage/engine";
import { minIlvlFor } from "../../../services/craft-stage/engine";
import { startItemOf } from "../../../services/simulator/tree/tree-sample";
import { carryAims, retext } from "../../../services/simulator/sim-engine";
import { goalRunesOf, placeWithSlots } from "./tree-slot-mods";
import type { StageItem } from "../../../services/craft-stage/engine";
import { fractureMarks, migrateStart, newTree, startOf, startRarity, type Aim, type StartFrom, type TreeDoc, type TreeRarity } from "../../../services/simulator/tree/tree-model";
import { sameAim } from "../../../services/simulator/tree/tree-hand-core";
import { openForm } from "./tree-open-core";
import { logTreeEdit, logTreeOpen } from "./tree-dev-log"; import { pre10Mark, stopPre10 } from "./tree-pre10"; import { openStepped, treeLoading as loading } from "./use-tree-open"; import { tidyJunk } from "./tree-hand-plan"; import { isOldRecipe, isOldSame } from "../../../services/simulator/tree/tree-built";
import { currentTreeRecipe, currentTreeRecipeId, setCurrentTreeRecipe } from "../../../state/simulator/tree-recipes"; import { clearTabRecipes, dropTabRecipe, openedHook, swapTabRecipe, tabOfRecipe } from "./tree-tab-recipe";
import { tr } from "../../../i18n/lang";
import { simOp } from "../../../web/track"; import { dropTouchedOrphans } from "./use-tree-check"; import { eleDailyText, tidyEleAny } from "../../../services/simulator/tree/tree-ele-any"; // デイリーのお題の木は印 eleAny を付けて開く = 読み替えない (S-10h ④、daily-open・daily-cost)。web/page は読まない (検算の束ねに入り history で落ちた、11-16)

export type ModRow = ReturnType<typeof modListFor>[number];

/** 初めて開いた時の木のベース (見本と同じ金の指輪 ilvl 82) */
const FIRST_BASE = "Gold Ring";
const FIRST_ILVL = 82;
const KEY = "exiledesk.tree.v0";
/** 全部のタブの木 (下の loadTabs) */
const TABS_KEY = "exiledesk.tree.v0.tabs";
const UNDO_MAX = 100;

/**
 * 作業中の木は持ち越さない (10-24 夜オーナー「開発版で触る時は初見がいい」「シミュレーターもエミュレーターみたいにベースから開始」「キャッシュとかなくていい、どうせ保存きかれる」)。
 * 開き直すといつも白紙 (ベース選びから)。残るのは人が保存したレシピ (tree-recipes) と共有 URL で開く物だけ (見本の ?sample= は 10-25 に消した)。守りは離れる時の「保存せずに終了しますか」
 */
const load = (): TreeDoc => newTree(FIRST_BASE, FIRST_ILVL);
/** 今のタブの木をタブの並びへ (このページを開いている間だけ。保存はしない) */
function save(d: TreeDoc): void {
  const list = [...tabDocs.value];
  list[active.value] = d;
  tabDocs.value = list;
}
/** 前の版の作業中の木の鍵 (今の木・タブ・見本の前の控え・前の白紙に戻しの印) は読まずに消す */
const BEFORE_SAMPLE_KEY = "exiledesk.tree.v0.before-sample";
try { for (const k of [KEY, TABS_KEY, BEFORE_SAMPLE_KEY, "exiledesk.tree.reset-2026-10-23", "exiledesk.tree.dev-build"]) localStorage.removeItem(k); } catch { /* 消せなくても読まない */ }
// 開いていたレシピの印も持ち越さない (木は白紙なので、残すと一覧で「開いている」と出て、空の木が未保存の扱いになり離れる時に聞いた)
setCurrentTreeRecipe(null);

/**
 * 新しい版を出した直後の自動の読み直し (web.html の __staleReload。読めない部品があると window.__staleGo を立ててから読み直す) の時だけ、
 * 作業中の木 (タブ全部・今のタブ・開いていたレシピの印) をこのタブの sessionStorage に取っておき、読み直した後にそのまま戻す
 * (10-26 オーナー「A で」。人の読み直し・離れる時は今までどおり持ち越さない)。取っておくのは 10 分まで、読んだら消す
 */
const STALE_KEY = "exiledesk.tree.stale-draft";
type StaleDraft = { tabs: TreeDoc[]; active: number; recipe: string | null; at: number };
function takeStaleDraft(): StaleDraft | null {
  try {
    const raw = sessionStorage.getItem(STALE_KEY);
    sessionStorage.removeItem(STALE_KEY);
    const v = raw ? (JSON.parse(raw) as StaleDraft) : null;
    return v && Array.isArray(v.tabs) && v.tabs.length && Date.now() - v.at < 10 * 60_000 ? v : null;
  } catch { return null; }
}
const stale = takeStaleDraft();
const doc = shallowRef<TreeDoc>(stale ? stale.tabs[Math.min(stale.active, stale.tabs.length - 1)]! : load());
/** 木のタブ (タブごとに別の木、10-24 オーナー)。今のタブの木は doc、全部のタブは tabDocs。このページを開いている間だけ (持ち越さない) */
const active = ref(stale ? Math.min(stale.active, stale.tabs.length - 1) : 0);
const tabDocs = shallowRef<TreeDoc[]>(stale ? stale.tabs : [doc.value]);
if (stale?.recipe) setCurrentTreeRecipe(stale.recipe);
try {
  addEventListener("pagehide", () => {
    if (!(window as unknown as { __staleGo?: unknown }).__staleGo) return;
    const tabs = [...tabDocs.value];
    tabs[active.value] = doc.value;
    try { sessionStorage.setItem(STALE_KEY, JSON.stringify({ tabs, active: active.value, recipe: currentTreeRecipeId.value, at: Date.now() } satisfies StaleDraft)); } catch { /* 取っておけなくても読み直す */ }
  });
} catch { /* 窓の無い所 (台本) では付けない */ }
/** 木を全部白紙に戻す (タブも 1 つ)。シミュの外へ出た時 (SimTreePage・レシピのページ)、次にシミュへ入るとベース選びの空から (10-24 夜オーナー) */
function resetAll(): void {
  const d = load();
  tabDocs.value = [d];
  histories.length = 0; clearTabRecipes();
  prevTab = null;
  setActive(0, d, null);
  needBase.value = false; goalPage.value = 0; startPage.value = false; reportOpen.value = false;
  setCurrentTreeRecipe(null);
}
/** タブの木を写す (タブごとに別の木。完成形の設定も写さない、10-24 オーナー「タブは人が押した時だけ、新しいツリーを最初から」) */
const cloneDoc = (d: TreeDoc): TreeDoc => JSON.parse(JSON.stringify(d)) as TreeDoc;
/** タブごとの 1 つ戻す・やり直しの控え (替えて戻っても続きから戻せる、10-24 モンキー初めての人の回 9。保存はしない、読み直したら空) */
const histories: Array<{ u: string[]; r: string[] }> = [];
/** from = 今の控えをしまうタブ (閉じたタブは null) */
function setActive(i: number, next: TreeDoc, from: number | null = active.value, keep = false): void { // keep = 替えただけ (開いた扱いにしない = 段ごとの出し直し・並べの控えの捨てをしない、start A5)
  if (from !== null) histories[from] = { u: [...undoStack], r: [...redoStack] }; swapTabRecipe(from, i); // 開いているレシピもタブごと (start A3 ②)
  const h = histories[i] ?? { u: [], r: [] };
  active.value = i;
  undoStack.splice(0, undoStack.length, ...h.u);
  redoStack.splice(0, redoStack.length, ...h.r);
  canUndo.value = undoStack.length > 0;
  canRedo.value = redoStack.length > 0;
  if (!keep) opened.value++;
  doc.value = next;
  save(next);
}
const focusRecipeTab = (id: string): boolean => { const i = tabOfRecipe(id, active.value); if (i < 0) return false; switchTab(i); return true; }; // このレシピをほかのタブで開いていればそのタブへ移る (読み込み直さない、start A3 ②)
/** タブを替える (1 つ戻すは替えたタブの分から) */
function switchTab(i: number): void {
  if (i === active.value || !tabDocs.value[i]) return;
  setActive(i, tabDocs.value[i]!, active.value, true); // tabKeep (start A5): 写さずタブの木そのもの (木は変えるたびに新しい物なので別のタブと混ざらない。面の木と同じ物なので面を描き直さない)
  showTab();
}
/** タブを替えた・閉じた後の画面: ベースを選ぶ前の白紙のタブはベース選びから、ほかは完成形の設定を閉じてその木へ (完成形の設定の窓の上のタブから替えた時、10-24 モンキー初めての人の回 8) */
function showTab(): void {
  const d = doc.value, blank = !d.baseChosen && isBlank(d) && !d.memoAims?.length;
  needBase.value = blank;
  goalPage.value = blank ? 1 : 0;
}
/** 新しいタブ = 全くの白紙の木 (完成形の設定の 1 = ベース選びから。選ばずに閉じたら空の形、needBase) を足して開く */
function addTab(): void {
  const cur = doc.value, no = freeTabNo();
  prevTab = active.value;
  tabDocs.value = [...tabDocs.value, cur];
  setActive(tabDocs.value.length - 1, { ...newTree(FIRST_BASE, FIRST_ILVL), tabNo: no });
  needBase.value = true;
  goalPage.value = 1;
}
/** タブを閉じる (最後の 1 つは閉じない) */
function closeTab(i: number): void {
  if (tabDocs.value.length <= 1) return;
  const list = tabDocs.value.filter((_, j) => j !== i);
  histories.splice(i, 1); dropTabRecipe(i);
  // 開いているタブを閉じたら隣のタブの木を、その木に合った画面で出す (前は新しいツリーのベース選びのまま残り、残ったツリー① も消えたように見えた、10-25 オーナー)
  if (i === active.value) { const k = Math.max(0, i - 1); tabDocs.value = list; setActive(k, cloneDoc(list[k]!), null); showTab(); return; }
  if (i < active.value) active.value--;
  tabDocs.value = list;
  save(doc.value);
}
/** タブの番号 (番号の無い前の木はタブの並び順) と、空いている一番小さい番号 */
const tabNoOf = (d: TreeDoc, i: number): number => d.tabNo ?? i + 1;
function freeTabNo(): number {
  const used = new Set(tabDocs.value.map((d0, i) => tabNoOf(i === active.value ? doc.value : d0, i)));
  let n = 1;
  while (used.has(n)) n++;
  return n;
}
const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";
/** タブの名前 (10-24 夜オーナー「名前は何選んでもツリー①とかでいい、ダブルクリックで名前変えれる」): 人が付けた名前、無ければ「ツリー①」/「Tree 1」 */
function tabLabel(i: number): string {
  const d = i === active.value ? doc.value : tabDocs.value[i];
  if (!d) return "";
  const n = tabNoOf(d, i);
  return d.tabName || tr(`ツリー${CIRCLED[n - 1] ?? `(${n})`}`, `Tree ${n}`);
}
/** 今のタブの名前を変える (空なら番号の名前へ戻す) */
function renameTab(name: string): void { const v = name.trim(); edit((d) => { if (v) d.tabName = v; else delete d.tabName; }); }
/** 新しいタブを足す前のタブ (新しいツリーをやめて戻る先、10-24 夜オーナー「新しいツリー開いてやっぱもどるとかができない」) */
let prevTab: number | null = null;
/** 今のタブの木を丸ごと写して新しいタブで開く (元は変えない。名前は「〜 のコピー」、10-24 夜オーナー) */
function copyTab(): void {
  const name = tabLabel(active.value), cp = cloneDoc(doc.value);
  cp.tabNo = freeTabNo();
  cp.tabName = tr(`${name} のコピー`, `Copy of ${name}`);
  prevTab = active.value;
  tabDocs.value = [...tabDocs.value, doc.value];
  setActive(tabDocs.value.length - 1, cp);
  needBase.value = false;
  goalPage.value = 0;
}
/** 新しいツリー (ベースを選ぶ前の白紙のタブ) をやめて前のタブへ戻る。戻れない (タブが 1 つ・白紙でない) 時は false */
function leaveNewTab(): boolean {
  const d = doc.value;
  if (tabDocs.value.length <= 1 || d.baseChosen || !isBlank(d) || d.memoAims?.length) return false;
  const back = prevTab != null && prevTab !== active.value ? prevTab : null;
  const was = active.value;
  closeTab(was);
  if (back != null) switchTab(back > was ? back - 1 : back);
  prevTab = null;
  needBase.value = false;
  goalPage.value = 0;
  return true;
}
const undoStack: string[] = [];
const canUndo = shallowRef(false);
/** やり直し (1 つ戻した物を戻す。新しく組み替えると消える、10-23 モンキー 1「戻した物がやり直しで戻らない」) */
const redoStack: string[] = [];
const canRedo = shallowRef(false);
/** レシピを開いた控えだけ = 開く前のレシピの id (無ければ空) + RS + 木の JSON。戻すと今のレシピ (名前・保存先) も開く前に戻る (run F8)。ほかの控えは木の JSON だけ (保存した後に戻してもつながりは外さない) */
const RS = "";
const withRec = (json: string, rec: string | null): string => `${rec ?? ""}${RS}${json}`;
const splitRec = (v: string): [string | null | undefined, string] => { const i = v.indexOf(RS); return i < 0 || v.startsWith("{") ? [undefined, v] : [v.slice(0, i) || null, v.slice(i + 1)]; };
/** 開く時だけ: 開く前のレシピ (開く側が先に今のレシピを替えるので、控えには替える前の物を入れる) */
let openFrom: string | null | undefined;
export function noteOpenFrom(id: string | null): void { openFrom = id; }
const STEP_MANY = 20; let bigDoc: TreeDoc | null = null; const bigStepNow = (): boolean => !!bigDoc && bigDoc === doc.value; // 1 つ戻す・やり直しで箱がこれ以上増えた木は箱を段ごとに順に出す (run F7)
/** 組み替えを 1 回 (写しを書き換えて差し替える。前の形は 1 つ戻す用に控える) */
function edit(fn: (d: TreeDoc) => void, open = false): void {
  if (loading.value) return; // 開いている間は木を変えない (S-196)
  const from = open ? openFrom : undefined; if (open) openFrom = undefined;
  if (!open && isOldRecipe(doc.value)) { void renewOld(); return; } // 古いレシピは触る前に今の決まりで組み直す (S-104e。この決めはもう一度押す)
  const before = JSON.stringify(doc.value);
  const d = JSON.parse(before) as TreeDoc;
  const same0 = !open && isOldSame(d) ? (delete d.oldBuilt, JSON.stringify(d)) : before; // 差の無い古いレシピ (S-104g ⑥) は触ったら古い写しを外す (保存の写しは今の版で作り直す)
  if (s.data.value && !open) tidyEleAny(s.data.value, d); // 変える前に印 (新しい木で元素を決めて選んだ狙いを読み替えない、S-10h ④)
  clearAutoDone(d); fn(d); if (!open) dropTouchedOrphans(doc.value, d); if (s.data.value) tidyEleAny(s.data.value, d); // 置き直した箱の要確認は外す (11-08)・いずれかの元素耐性を揃える / 前の木の読み替え (S-10h)
  fitLevelIn(d); // 適正のレベルは整理の前に合わせる (S-01c。後から合わせると整理が前のレベルの品で走り、T2→T1 で ↩ が外れた、要望 5dd0d833)
  // 整理は木を変えるたびにその場で (end A11 ①、ハズレ整理のボタンは無い)。同じ組み替えの中なので 1 つ戻すで一緒に戻る
  if (d.boxes.start) { tidyJunk(d, true); if (s.data.value) autoDone(s.data.value, d); } // 幅は見ない (run A11「同じ木は幅で変わらない」)。人の完成の後は完成形を満たす箱を自動で完成に (S-54 ③)
  const after = JSON.stringify(d);
  if (after === before || after === same0) return;
  undoStack.push(from !== undefined ? withRec(before, from) : before);
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  canUndo.value = true;
  redoStack.length = 0;
  canRedo.value = false; if (import.meta.env.DEV) { if (open) logTreeOpen(d); else logTreeEdit(JSON.parse(before) as TreeDoc, d); }
  doc.value = d;
  save(d);
}
/** 控えの形へ移る (今の形は反対側の控えへ)。ツリーのメモの文は動かさない (メモ欄の中の Ctrl+Z が受け持つ。ツリーの Ctrl+Z で書いた文がまとめて消えた、10-22) */
function step(from: string[], to: string[]): void {
  if (loading.value) return;
  const prev0 = from.pop();
  if (prev0) {
    const [rec, prev] = splitRec(prev0);
    const now = JSON.stringify(doc.value);
    to.push(rec !== undefined ? withRec(now, currentTreeRecipeId.value) : now);
    if (rec !== undefined && rec !== currentTreeRecipeId.value) setCurrentTreeRecipe(rec);
    const d = JSON.parse(prev) as TreeDoc;
    // 箱が一度に多く増える時 (白紙の後の 1 つ戻すなど) は箱を段ごとに順に出す (run F7、use-tree-reveal。木の中身は一度に置く)
    d.note = doc.value.note; if (Object.keys(d.boxes).length - Object.keys(doc.value.boxes).length >= STEP_MANY) bigDoc = d;
    doc.value = d; save(d);
  }
  canUndo.value = undoStack.length > 0;
  canRedo.value = redoStack.length > 0;
}
/** 1 つ戻す */
const undo = (): void => step(undoStack, redoStack);
/** やり直し (Ctrl+Shift+Z / Ctrl+Y) */
const redo = (): void => step(redoStack, undoStack);
/** ツリーのメモの文を書く (打つたびに覚える、1 つ戻すには入れない) */
function setTreeNote(text: string): void {
  if ((doc.value.note ?? "") === text) return;
  const d: TreeDoc = { ...doc.value, note: text };
  if (!text) delete d.note;
  doc.value = d;
  save(d);
}
/** 別の木を開いた回数 (開いた木の箱を上から順に出し直す、use-tree-reveal.ts) */
const opened = ref(0);
const putTree = (t: TreeDoc): void => { needBase.value = false; opened.value++; edit((d) => { for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k]; Object.assign(d, JSON.parse(JSON.stringify(t))); migrateStart(d); }, true); };
/** 別の木を開く (レシピ・共有の URL から。1 つ戻すで前の木へ戻せる) の下は打ち方から組み直す (S-105、データがまだ無ければ前提だけ開き、来たら組み直す)。stepped = 少しずつ描いて開く (S-196) */
function open(tree: TreeDoc, stepped = false): void {
  // (S-65e ⑥、スイッチ hitSide) 保存したレシピを開いて組み直しただけなら「保存していない」にしない (共有 URL と同じ markOpened。今の決まりで箱が分かれて打ち方の形がずれても、触るまでは作りかけでない)。
  // 開く木がそのレシピの保存そのものの時だけ (作りかけの下書き tree-draft-open は保存と違うので印を付けない)
  // (start C9) ジュエルの木は理由を出して開かない (木・レシピは消さない)。データがまだなら来てから見る (組む方は来てから open し直す)
  if (jewelLockOf(s.data.value, tree.base)) { jewelBlocked.value = tree.base; return; }
  const rec = currentTreeRecipe.value;
  if (stepped && rec && rec.tree === tree) openedHook.mark?.(rec.id); // tree-save が入れた口 (tree-tab-recipe の openedHook)。ツリーの画面は tree-save を読むので入っている
  if (stepped && s.data.value) { void openStepped(s.data.value, tree, doc, () => { needBase.value = false; opened.value++; }, (x) => putTree(pre10Mark(x, rec, tree))); return; }
  // (run F5、スイッチ sharedOpenWait) データがまだの時は読み込み中のまま待ち、来たら組む方で開く (前は待つ間に白紙の木が見えてベース選びへ移った)
  if (stepped) { loading.value = true; const stop = watch(() => s.data.value, (x) => { if (x) { stop(); open(tree, stepped); } }); return; }
  const f = openForm(tree, s.data.value);
  if (f.wait) { const stop = watch(() => s.data.value, (x) => { if (x) { stop(); open(tree, stepped); } }); }
  putTree(f.doc);
}
/** (run F2) 古いレシピ (S-104e) を写しを使わず打ち方から今の決まりで組み直す (開くのと同じ覆い。1 つ戻すで古い木へ戻れる)。組んだ木 (捨てた・データがまだの時は null) */
const renewOld = (): Promise<TreeDoc | null> => (stopPre10(doc.value) ? Promise.resolve(null) : s.data.value && !loading.value ? openStepped(s.data.value, doc.value, doc, () => { needBase.value = false; opened.value++; }, putTree, true) : Promise.resolve(null)); // 古いレシピを今の決まりで組み直す。保存したレシピの写しは書き直さない (S-100b ①)
/**
 * 白紙に戻す = 木を最初からやり直す: スタートの箱 (ベース・Lv・スタートの MOD) と完成形の設定は残し、スタートから下の箱・手だけを消す
 * (10-26 夜オーナー「スタート以外を消す意味。だけど MOD ごと消してるから直してくれ」。前は newTree で全部作り直し、狙いとスタートの MOD まで消えた)
 */
function reset(): void {
  edit((d) => {
    const st = d.boxes.start ?? newTree(d.base, d.itemLevel).boxes.start!;
    st.hand = null; st.outs = []; st.back = null; st.done = null;
    delete st.split;
    d.boxes = { start: st };
    // 前の木の打ち方・要確認の一覧は持ち越さない (残すと今の木に無い段の要確認で「100 人回す」が押せないまま、S-107・S-70)
    delete d.picks; delete d.orphans;
  });
}
/**
 * ベースを替える = そのベースの白紙から (手は前のベースの物なので残さない)。完成の狙い・始まりの MOD・完成形のレアリティは残し、MOD は新しいベースの同じ MOD へ読み替える
 * (エンジンの入口 carryAims: 部位で modId が別・段の数も違う。10-24 オーナー「MOD 決めたけどベース選び直そうって使い方は多い」)。付かない狙いは外して返す (画面が 1 行で知らせる)。
 * アイテムレベルだけなら木はそのまま。1 つ戻すで戻せる
 */
function setBase(base: string, itemLevel: number): Aim[] {
  simOp("pick-base", base);
  // まだベースを選んでいない白紙 (仮の金の指輪) から選んだ時は、ここを履歴の始まりにする (Ctrl+Z で選ぶ前の金の指輪に戻った、10-25 モンキー 6)
  const first = !doc.value.baseChosen && isBlank(doc.value);
  needBase.value = false;
  const data = s.data.value;
  const dropped: Aim[] = [];
  edit((d) => {
    if (d.base === base) { d.itemLevel = itemLevel; d.baseChosen = true; return; }
    const { memoAims = [], goal } = d, mods = startOf(d).mods, fit = d.ilvlFit;
    for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k];
    Object.assign(d, newTree(base, itemLevel), { baseChosen: true });
    // 手で入れたアイテムレベル (適正を外した) はベースを替えても外したまま (10-27 夕モンキー 6: スマホで 80 にしてからベースを選ぶと適正に戻り、狙いを足すと 75 になった)
    if (!fit) delete d.ilvlFit;
    if (!data) return;
    const aims = carryAims(data, base, itemLevel, memoAims);
    dropped.push(...aims.dropped);
    if (aims.kept.length) d.memoAims = aims.kept.map((k) => k.to);
    if (goal) d.goal = goal;
    d.start!.mods = carryAims(data, base, itemLevel, mods).kept.map((k) => k.to);
    migrateStart(d);
  });
  if (first) { undoStack.length = 0; redoStack.length = 0; canUndo.value = false; canRedo.value = false; }
  return dropped;
}
/**
 * 白紙の木を開いた時に、まず 0 完成形の設定の重ね窓 (TreeGoalPage) を出すか (10-22 オーナー「ツリー特化」)。
 * クラフト台の「このベースでクラフトの道へ」から来た時はベースが決まっているので出さない (1 回だけ)
 */
const askBase = ref(true);
/** 0 完成形の設定の重ね窓 (TreeGoalPage.vue): 0 = 閉じている、1 = ベース・レアリティ・アイテムレベル、2 = 完成の MOD (オーナー 10-22) */
const goalPage = ref<0 | 1 | 2>(0);
/**
 * ベースが無い (白紙の木でベースを選ばずに完成形の設定を閉じた) 時の空の形を出すか。木は出さず、真ん中に「ベースを選ぶ」1 つ
 * (10-23 オーナー「ベースが無いとツリーもくそもない」「× 押したらシミュレーターが消え失せる」= 既定の指輪で始めず、画面からも出さない)。ベースを選ぶと下ろす
 */
const needBase = ref(false);
/** 完成形の設定を窓でなくページで出している (初手のベース選び。ツリーは隠す、TreeGoalPage が立てる) */
const goalInline = ref(false);
/** 100 人回し終えて結果のまとめを開ける (SimTreePage が回す状態から立てる。流れの帯 TreeFlowSteps の 4) */
const runReady = ref(false);
/** 結果のまとめ (TreeRunReport) を開いている (帯の「結果のまとめ」・流れの帯の 4 で開く) */
const reportOpen = ref(false);
/** スタートの箱の重ね窓 (TreeStartPage.vue。始まりに付いている MOD・✦・乱数の数) */
const startPage = ref(false);
/** 完成の狙い (0 の箱で決める。前の「欲しい MOD のメモ」memoAims を使い回す。後の箱の当たりはこの一覧から選ぶ、オーナー 10-22) */
const goals = computed((): Aim[] => doc.value.memoAims ?? []);
const hasGoal = (modId: string, tier: number): boolean => goals.value.some((a) => sameModId(a.modId, modId) && a.tier === tier && !a.anyEle); // いずれかの元素耐性 (S-10h) は今の行の印にしない
/** 狙いにする / 外す (同じ MOD は段だけ替える。1 つ戻すで戻せる) */
function toggleGoal(modId: string, tier: number): void {
  simOp("pick-goal-mod");
  edit((d) => {
    const list = d.memoAims ?? [], same = list.find((a) => sameModId(a.modId, modId) && !a.anyEle), mine = (a: Aim): boolean => sameModId(a.modId, modId) && !a.anyEle;
    // 段を替えたら貼り付けの値は外す (その段の幅に入らない)
    const next = same?.tier === tier ? list.filter((a) => !mine(a)) : same ? list.map((a) => (mine(a) ? { modId, tier, ...(a.fractured ? { fractured: true as const } : {}) } : a)) : [...list, { modId, tier }];
    if (next.length) d.memoAims = next; else delete d.memoAims;
    migrateStart(d);
  });
}
/**
 * フラクチャーの印を付ける / 外す (10-23 オーナー: 「狙いにする」の横のボタン・完成形のカードの右クリック。複数可 = どれかが固定されればよい)。
 * 狙いに無い MOD は、その段で狙いに足して印を付ける (フラクチャーのボタンは「狙い」の右に初めから並ぶ、10-24 オーナー。前は狙いにした後だけ出していた)。
 * 印の MOD はスタートの＋の MOD から外す (✦ の候補と同じ MOD は足さない)。1 つ戻すで戻せる
 */
function toggleFracture(modId: string, tier: number): void {
  edit((d) => {
    const list = d.memoAims ?? [], g = list.find((a) => sameModId(a.modId, modId) && !a.anyEle);
    if (isBloodRow(modId) && !g?.fractured) return; // (hand I8) ブラッド MOD は ✦ にしない (付いている印を外すのはよい)
    // 印は 1 つだけ: 付けるとほかの印は外れる (10-26 夜オーナー「PC もスマホも 1 つだけ」。始め方はツリーへ行く時の窓 TreeStartAsk)
    // 複数付けられるので外さない (10-28 オーナー「✦ を複数設定してよい」)
    if (!g) list.push({ modId, tier, fractured: true });
    else if (g.fractured && g.tier === tier) delete g.fractured;
    else { if (g.tier !== tier) delete g.values; g.tier = tier; g.fractured = true; }
    d.memoAims = list;
    migrateStart(d);
    d.start!.mods = d.start!.mods.filter((m) => !list.some((a) => a.fractured && sameModId(a.modId, m.modId)));
    d.start!.rarity = startRarity(d);
  });
}
/** (start F1・S-202 ②) 完成形の値も木の箱と同じ段の下限 (11-26 オーナー「基本全てティア下限で、乱数のみもちろんランダムで」)。打った時の数値はエンジンの乱数のまま。外れの選び方は無い指名の手なので固定でも止まらない */
const goalRoll = (): (() => number) => () => 0;
/**
 * 完成形のアイテム (木のベースに狙いを付けられる所まで付けた物、エンジンの入口 placeMods)。狙いは MOD の枠を超えてよい (10-23 オーナー、止めない): 乗らない物は left。
 * 印の MOD を先に、数によらず ✦ で付ける (2 つ以上はカードの fractureGroup で「どれか 1 つ」の 1 行にまとめる = start F4)。ノーマル・マジックの完成形は前と同じ startItemOf
 */
const goalItem = computed((): { item: StageItem; note: string | null; left: Array<Aim & { reason: string }> } | null => {
  const data = s.data.value, d = doc.value;
  if (!data) return null;
  const plain = goals.value.map((a) => ({ modId: a.modId, tier: a.tier }));
  if (goalRarity.value !== "rare") return { ...startItemOf(data, { ...d, memoAims: plain, start: { rarity: goalRarity.value, mods: goalRarity.value === "normal" ? [] : plain } }, goalRoll()), left: [] };
  const marks = goals.value.filter((a) => a.fractured);
  const order = [...marks, ...goals.value.filter((a) => !a.fractured)].map((a) => ({ modId: a.modId, tier: a.tier, ...(a.fractured ? { fractured: true } : {}) }));
  // 枠を増やす MOD を先に付ける。枠の数はエンジンの limitOf (start E2)。前の「途中で消える」物 (S-30) は 11-07 に撤回したので狙いの外の物は無い
  const r = placeWithSlots(data, d.base, d.itemLevel, order, [], goalRoll(), goalRunesOf(d));
  // 貼り付けで取り込んだ狙いは貼った素の値で出す (段の中央でなく、10-25 オーナー「コピペした時数値の変更が若干ある」)
  // 文 (textJa / textEn) も値から作り直す (エンジンの retext。値だけ替えると文は段の中央のままだった)
  // 貼り付けの読みは「減少」を負の値で返し、エンジンの MOD の値は正の向きの物がある。符号が合わない時は差し替えない (文が崩れた、t1 の要求能力値)
  const pasted = (m: StageItem["prefixes"][number]): typeof m => {
    const v = goals.value.find((a) => sameModId(a.modId, m.modId) && a.values?.length === m.values.length)?.values;
    return v && v.every((x, i) => Math.sign(x) === Math.sign(m.values[i]!) || x === 0) ? { ...m, values: [...v], ...retext(m, v, data) } : m;
  };
  const item0 = goals.value.some((a) => a.values) ? { ...r.item, prefixes: r.item.prefixes.map(pasted), suffixes: r.item.suffixes.map(pasted) } : r.item;
  // エミュから来た木は暗黙もエミュの値のまま (振りの種を写す、10-26 夜オーナー)
  const gi = d.goalImplicit?.base === d.base ? d.goalImplicit : null;
  const item = gi ? { ...item0, rollSeed: gi.rollSeed, implicitRoll: gi.implicitRoll, implicitFixed: gi.implicitFixed } : item0;
  return { item, note: null, left: r.left.map((x) => ({ modId: x.modId, tier: x.tier, ...(marks.some((a) => sameModId(a.modId, x.modId)) ? { fractured: true as const } : {}), reason: x.reason })) };
});
/** 完成形のレアリティ (0 の箱、TreeDoc.goal。無ければレア。1 つ戻すで戻せる) */
const goalRarity = computed((): TreeRarity => doc.value.goal?.rarity ?? "rare");
function setRarity(r: TreeRarity): void { edit((d) => { if (r === "rare") delete d.goal; else d.goal = { rarity: r }; migrateStart(d); }); }
/** 始め方のベースの値段 (神、start.price。無ければ前の版の始め方の比べの一番安い物、どちらも無ければ 0)。100 人回す時の 1 本ごとの値段 */
const startPrice = (): number => startOf(doc.value).price ?? startChoice.value?.cost ?? 0;
/** 使う始め方 (start.from で決めた方、決めていなければ一番安い物。10-24 夜オーナー「フラクチャー済みから / フラクチャー前から」)。cost は値段が無ければ null */
const startChoice = computed((): { k: string; label: string; cost: number | null } | null => {
  const c = baseCost.value, st = startOf(doc.value), f = st.from;
  // フラクチャー前からは白のベースから木の中でフラクチャーする (前の外れ込みの ×3 = FRACTURE_MISS は 11-05 に外した)。始めの値段は白のベース代だけ
  if (f === "four" && fractureMarks(doc.value).length) return { k: "white", label: tr("白のベース", "White base"), cost: st.prices?.white ?? null };
  if (!c) return null;
  if (!f) return c.best;
  const k = c.kinds.find((x) => x.k === f);
  return k ? { k: k.k, label: k.label, cost: k.cost } : null;
});
function setStartFrom(v: StartFrom): void { edit((d) => { migrateStart(d); d.start!.from = v; delete d.start!.autoWhite; d.start!.rarity = startRarity(d); }); }
function setStartPrice(v: number | null): void { edit((d) => { migrateStart(d); if (v == null || !Number.isFinite(v) || v < 0) delete d.start!.price; else d.start!.price = v; }); }
/** blank = 始まりの箱に手が無い (白紙) */
const isBlank = (d: TreeDoc): boolean => !d.boxes.start?.hand && !d.boxes.start?.split && Object.keys(d.boxes).length === 1;
/** 白紙の木を開いた時にベースを選ばせるか (読んだら下ろす) */
function takeAskBase(): boolean { const d = doc.value; const v = askBase.value && isBlank(d) && !d.baseChosen && !d.memoAims?.length; askBase.value = true; return v; }
/** 今のベースで決めた印を付ける (同じベースを押した・2 の段へ進んだ時。1 つ戻すで戻せる) */
function chooseBase(): void { needBase.value = false; edit((d) => { d.baseChosen = true; }); }
/** クラフト台のベースとアイテムレベルで白紙の木を開く (前の木は 1 つ戻すで戻せる)。ページを開くのは呼ぶ側 */
function startTreeWith(base: string, itemLevel: number): void {
  needBase.value = false;
  opened.value++;
  edit((d) => { for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k]; Object.assign(d, newTree(base, itemLevel), { baseChosen: true }); });
  askBase.value = false;
}
/**
 * アイテムレベルの「適正」(オーナー 10-22「ベース → アイテムレベル適正 → ツリー」): 狙い (当たりの箱・始まりの MOD・欲しい MOD のメモ) の段が全部付く一番低いレベル
 * = 段の MOD レベルの一番高い物。狙いが無ければ null (今のレベルのまま)
 */
function fitLevelOf(d: TreeDoc): number | null {
  const data = s.data.value;
  if (!data) return null;
  const aims: Aim[] = [...Object.values(d.boxes).flatMap((b) => (b.out === "hit" && b.aim ? [b.aim] : [])), ...startOf(d).mods, ...(d.memoAims ?? [])];
  // (S-01d ①) 選んだ段でなく MOD ごとの一番上の段 (T1) で数える = T3 以上の狙いでも T2・T1 が付くレベル。冒涜専用 MOD は数えない (E-11b の例外、部位の cls で見分ける)
  return minIlvlFor(data, aims.map((a) => ({ modId: a.modId, tier: 1 })), freshItem(data, d.base, d.itemLevel, "rare").cls);
}
const fitIlvl = computed<number | null>(() => fitLevelOf(doc.value));
/** 組み替えの中で適正のレベルを合わせる (S-01c。edit が整理の前に呼ぶ)。合わせた知らせは下の watch と同じ */
function fitLevelIn(d: TreeDoc): void {
  const lv = d.ilvlFit ? fitLevelOf(d) : null;
  if (!lv || lv === d.itemLevel) return;
  ilvlNote.value = { from: d.itemLevel, to: lv };
  d.itemLevel = lv;
}
/** 適正を使う / 外す (使う時はすぐ合わせる。1 つ戻すで戻せる) */
function setFit(on: boolean): void {
  edit((d) => { if (on) { d.ilvlFit = true; if (fitIlvl.value) d.itemLevel = fitIlvl.value; } else delete d.ilvlFit; });
}
// 適正の間は狙いが変わるたびに合わせる (組み替えの 1 手と一緒なので 1 つ戻すには入れない)
watch(fitIlvl, (lv) => {
  const d = doc.value;
  if (!d.ilvlFit || !lv || lv === d.itemLevel) return;
  ilvlNote.value = { from: d.itemLevel, to: lv };
  doc.value = { ...d, itemLevel: lv };
  save(doc.value);
});
/** 適正で狙いに合わせてアイテムレベルを変えた知らせ (完成形の設定の窓に小さく 1 行、× で閉じる。10-24 オーナー「合わせましたと小さく一言」) */
const ilvlNote = ref<{ from: number; to: number } | null>(null);
/** ベースを替えると消える箱の数 (始まりより下の、画面に出る箱。品質を上げた後の通り抜けは数えない) */
const lostOnBase = computed(() => Object.values(doc.value.boxes).filter((b) => b.out !== "start" && b.out !== "pass").length);

/** 木のベース (レア) に付く MOD の行。データが読めるまでは空 */
const rows = computed((): ModRow[] => {
  const data = s.data.value;
  if (!data) return [];
  return modListFor(data, freshItem(data, doc.value.base, doc.value.itemLevel, "rare"), { blood: true }); // ブラッド MOD も (血の小瓶のリフォージで付く完成形の狙い、hand I8)
});
const rowOfMod = (modId: string): ModRow | undefined => rowOfModId(rows.value, modId);
/** ブラッド MOD (血の小瓶のリフォージだけで付く、hand I8) の行か */
const isBloodRow = (modId: string): boolean => rowOfMod(modId)?.group === "blood";

// 当たりの札・始まりの MOD の文は use-tree-labels.ts (1 ファイル 500 行まで、11-16 整理 ③)
const tiersOf = (r: ModRow, modId: string): ModRow["tiers"] => tiersOfMod(r, modId); // 行のうちその MOD の段 (まとめ行は段ごとに modId)
const { aimLabel, aimShort, boxAimLabel, startModLabel } = makeAimLabels(rowOfMod, tiersOf, (id, x) => (s.data.value ? eleDailyText(s.data.value, doc.value, id, x) : x), () => doc.value.memoAims ?? [], (g, m) => !!s.data.value && sameAim(s.data.value, { modId: g.modId, tier: g.tier }, m)); // 「いずれか」2 本以上は ①② (S-10h2 ⑥)・始まりの MOD も「いずれか」の札 (S-10h2 ④)

/** ツリーのベースのアイテム (値段の鍵を引く。骨は部位で顎骨・肋骨・鎖骨が変わる) */
const treeItem = computed(() => (s.data.value ? freshItem(s.data.value, doc.value.base, doc.value.itemLevel, "rare") : null));
/**
 * ツリーの値段 (高貴建て、相場)。エミュレーターの今のアイテムでなくツリーのベースで引く (10-22 分析君の調べ: 骨がツリーの部位と違う物になるか 0 になった)
 */
const treePrice = (key: string): number => priceOfKey(key, treeItem.value);
/**
 * 始まりの箱のベースの値段 (始め方を ③ の計算で比べた一番安い物、tree-base-cost.ts。カレンシーは今の相場)。
 * 計算は 1 回 3〜4 秒かかる (③ の式)。10-22 オーナー「この画面にならないように」: 開いた時にこれを先に計算して、ページが真っ黒のまま 3 秒待たされた。
 * なので (1) 値段に関わる物 (ベース・アイテムレベル・始まりの形と値段) だけを鍵にし、箱を足しても計算し直さない (前は木を替えるたびに計算した)
 * (2) 最初の計算は箱を全部出し終えて描いた後に回す (allowCost、計算中は題の横の札) (3) 同じ鍵と相場の答えは覚える
 */
// 費用の計算は use-tree-cost.ts (1 ファイル 500 行まで、10-28)
const { baseCost, baseCostBusy, allowCost: allow } = makeBaseCost(doc, treePrice);
/** 始まりの値段の計算を始めてよい (ツリーのページが箱を全部出し終えた時、use-tree-reveal) */
export const allowCost = allow;

/**
 * 手元の dev サーバーで、木の中身 (use-tree とその下の services/simulator/tree) が HMR で差し替わる時はページを読み直す
 * (木の状態の版が 2 つになって箱の見本の回しが重なり、ページが固まった。10-28 シミュ部長、3 回。読み直せば直っていた)
 */
if (import.meta.hot) import.meta.hot.dispose(() => location.reload());
export function useTree() {
  return { loading, renewOld, putTree, bigStepNow, tabDocs, active, switchTab, focusRecipeTab, addTab, closeTab, resetAll, tabLabel, renameTab, copyTab, leaveNewTab, ilvlNote, startPrice, setStartPrice, startChoice, setStartFrom, goalPage, needBase, goalInline, startPage, runReady, reportOpen, goals, hasGoal, toggleGoal, toggleFracture, goalItem, goalRarity, setRarity, fitIlvl, setFit, doc, edit, chooseBase, undo, canUndo, redo, canRedo, reset, setBase, lostOnBase, open, opened, setTreeNote, rows, aimLabel, aimShort, boxAimLabel, startModLabel, baseCost, baseCostBusy, treePrice, takeAskBase, startTreeWith, isBloodRow };
}
