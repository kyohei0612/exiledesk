/**
 * use-tree-open.ts — 木を開く (S-196)。写しと組み直しは木を開く口 tree-open-core の openTree (ここは覆い・待ち・置くだけ)
 * 組み直しは途中で描かず、組み終わった木を 1 回だけ置く (PC・スマホ共通、11-10 オーナー「1回組んじゃえばおｋ」。前は 150ms ごとに途中の木を描き、
 * スマホで描き直しだけで約 1.7 秒使っていた)。組んでいる間は「レシピ読み込み中…」で全ての操作を止める (TreeLoadingCover.vue)。
 * 途中は保存も 1 つ戻すの履歴も通さない。別の木を開いたら今の読み込みは捨てる
 */
import type { ShallowRef } from "vue";
import type { PatchData } from "../../../services/craft-stage/engine";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { openTree } from "./tree-open-core";
import { checkOldSame } from "./tree-old-same";

/** 開いている間の印は tree-loading (頁の外枠からも読む軽い物、run F6) */
import { treeLoading, treeRenewing, treeWaitTurn } from "./tree-loading";
import { flag } from "../../../web/release-flags";
import { watch } from "vue";
import { guideOn, settling } from "../../../utils/phone-pc-view";
export { treeLoading };
let openNo = 0, openFrom: TreeDoc | null = null;

/** (run F4) 2 コマ返す: 2 つ目のコマの前に 1 つ目が描かれているので、覆いと回る輪を描き終えてから組み直しで塞ぐ */
const frames2 = (): Promise<void> => new Promise((ok) => { const t = setTimeout(ok, 200); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); ok(); }, 0))); });
/**
 * (U-53d2b) スマホの縦の案内の間は組み直しを待つ (案内の下に木は描かないので、縦の間に組む要が無い。
 * 前は大の木で約 10 秒、案内の上に覆いを出して案内のボタンも効かなかった)。案内が消えたら (横にした・「横に向ける」・木の画面を離れた)、
 * 向きの幕 (settling) が外れるのを待ってから組む。別の木を開いたら待つのをやめる
 */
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
  treeLoading.value = true; treeRenewing.value = fresh && flag("renewCover"); start();
  let done: TreeDoc | null = null;
  try {
    await frames2();
    if (no === openNo && guideOn()) {
      treeWaitTurn.value = true;
      await guideGone();
      if (no === openNo) {
        treeLoading.value = true; // 念のため (組む間は必ず覆う)
        await settled(); await frames2();
      }
    }
    // 写し (デイリーの提出・組み上がり・古いレシピの裏の組み) か段に分けた組み直しで組む (中身は木を開く口 tree-open-core の openTree)
    if (no === openNo) done = await openTree(data, tree0, { copies: "screen", fresh, live: () => no === openNo });
  } finally {
    if (no === openNo) {
      doc.value = openFrom!; openFrom = null; treeLoading.value = false; treeRenewing.value = false;
      if (done) put(done);
      // (スイッチ recipeFrozen、S-104g ⑥) 古い写しのまま開いた木は、裏で 1 回組み直して差が無ければ古いレシピの印を出さない
      if (done?.oldBuilt && !fresh) void checkOldSame(data, tree, doc);
    }
  }
  return no === openNo ? done : null;
}
