/**
 * use-tree-open.ts — 木を開く (S-196)。組み直しは tree-rebuild の rebuildInSteps
 * 組み直しは途中で描かず、組み終わった木を 1 回だけ置く (PC・スマホ共通、11-10 オーナー「1回組んじゃえばおｋ」。前は 150ms ごとに途中の木を描き、
 * スマホで描き直しだけで約 1.7 秒使っていた)。組んでいる間は「レシピ読み込み中…」で全ての操作を止める (TreeLoadingCover.vue)。
 * 途中は保存も 1 つ戻すの履歴も通さない。別の木を開いたら今の読み込みは捨てる
 */
import type { ShallowRef } from "vue";
import type { PatchData } from "../../../services/craft-stage/engine";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { rebuildInSteps } from "./tree-rebuild";
import { DEV_SERVE_BUILD, fromBuilt, fromDailyPast, markDailyPast } from "../../../services/simulator/tree/tree-built";
import { keepBuilt } from "../../../state/simulator/tree-recipes";
import { checkOldSame } from "./tree-old-same";
import { staleAnnulOuts } from "./tree-stale-outs";
import { flag } from "../../../web/release-flags";

/** 開いている間の印は tree-loading (頁の外枠からも読む軽い物、S-196f2) */
import { treeLoading, treeWaitTurn } from "./tree-loading";
import { watch } from "vue";
import { guideOn, settling } from "../../../utils/phone-pc-view";
export { treeLoading };
let openNo = 0, openFrom: TreeDoc | null = null;

/** 1 コマ返す (読み込み中の覆いを先に描く)。隠れたタブでも止まらない */
const frame = (): Promise<void> => new Promise((ok) => { const t = setTimeout(ok, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); ok(); }, 0)); });
/** (S-196k、スイッチ busySpin) 2 コマ返す: 2 つ目のコマの前に 1 つ目が描かれているので、覆いと回る輪を描き終えてから組み直しで塞ぐ */
const frames2 = (): Promise<void> => new Promise((ok) => { const t = setTimeout(ok, 200); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); ok(); }, 0))); });
const BUSY_SPIN = flag("busySpin");
/**
 * (U-53d2b、スイッチ guideBuildLater) スマホの縦の案内の間は組み直しを待つ (案内の下に木は描かないので、縦の間に組む要が無い。
 * 前は大の木で約 10 秒、案内の上に覆いを出して案内のボタンも効かなかった)。案内が消えたら (横にした・「横に向ける」・木の画面を離れた)、
 * 向きの幕 (settling) が外れるのを待ってから組む。別の木を開いたら待つのをやめる
 */
const BUILD_LATER = flag("guideBuildLater");
let quitWait: (() => void) | null = null;
function guideGone(): Promise<void> {
  return new Promise((ok) => {
    const stop = watch(() => guideOn(), (on) => { if (!on) end(); });
    const end = (): void => { stop(); quitWait = null; treeWaitTurn.value = false; ok(); };
    quitWait = end;
  });
}
/** 向きの幕が外れるまで (長くても 2 秒) */
function settled(): Promise<void> {
  return new Promise((ok) => {
    if (!settling.value) { ok(); return; }
    const t = setTimeout(end, 2000), stop = watch(settling, (v) => { if (!v) end(); });
    function end(): void { clearTimeout(t); stop(); ok(); }
  });
}

/** fresh = 写しを使わず打ち方から今の決まりで組み直す (古いレシピの組み直し S-104e)。組めた木を返す (別の木を開いて捨てた時は null) */
export async function openStepped(data: PatchData, tree0: TreeDoc, doc: ShallowRef<TreeDoc>, start: () => void, put: (t: TreeDoc) => void, fresh = false): Promise<TreeDoc | null> {
  const tree = fresh ? (({ built: _b, oldBuilt: _o, builtZ: _z, dailyPast: _p, ...r }) => r as TreeDoc)(tree0) : tree0;
  const no = ++openNo;
  quitWait?.(); // 前の木が縦の案内の間で待っていたら捨てる
  openFrom ??= doc.value;
  treeLoading.value = true; start();
  let done: TreeDoc | null = null;
  try {
    await (BUSY_SPIN ? frames2() : frame());
    if (BUILD_LATER && no === openNo && guideOn()) {
      treeWaitTurn.value = true;
      await guideGone();
      if (no === openNo) {
        treeLoading.value = true; // 念のため (組む間は必ず覆う)
        await settled(); await frames2();
      }
    }
    // 同じ組み方の版・同じ打ち方の組み上がった木の写しがあれば組み直さない (S-104b、開く速さの案 E)。無ければ・違えば今どおり組み直す
    // デイリーの順位から開く木 (提出の数 dailyPast がある木) は提出した時の写し builtZ で、版を比べず組み直さない (D-50h・S-104d)
    const past = no === openNo ? await fromDailyPast(tree) : null;
    // 写しに消去の誰も来ない古い結果の箱 (順に組んだ時だけ残った箱、S-28g ⑧) があれば写しを使わず組み直す (下の決めは S-107b の帯の数で外す)
    const copy0 = no === openNo && !past ? fromBuilt(tree) : null;
    const copy = copy0 && !staleAnnulOuts(data, copy0).length ? copy0 : null;
    if (no === openNo) done = past ?? copy ?? (await rebuildInSteps(data, tree, () => {}, () => no === openNo));
    if (done) markDailyPast(tree, done, !past);
    // (S-104b ⑦) 開発の画面は、保存したレシピを組み直したらその写しをレシピに付ける (次からは組み直さず開く。共有 URL から足したレシピも)
    if (DEV_SERVE_BUILD && done && !past && !copy && !fresh && no === openNo) keepBuilt(tree0, done);
  } finally {
    if (no === openNo) {
      doc.value = openFrom!; openFrom = null; treeLoading.value = false;
      if (done) put(done);
      // (スイッチ recipeFrozen、S-104g ⑥) 古い写しのまま開いた木は、裏で 1 回組み直して差が無ければ古いレシピの印を出さない
      if (done?.oldBuilt && !fresh) void checkOldSame(data, tree, doc);
    }
  }
  return no === openNo ? done : null;
}
