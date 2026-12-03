/**
 * use-strip-fold.ts — 消去の続きを畳む画面の口 (S-28i ①、services/simulator/tree/tree-strip-fold.ts)。
 * 開いた / 畳んだは覚えない: 木を開いた時・タブを替えた時に畳んだ形へ戻す。足りない所・止まりへ寄る時は、その箱が畳んだ中にあれば先に開く
 */
import { computed, nextTick, watch, type Ref } from "vue";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { foldOf, resetStripFolds, stripChains, stripFolds, stripHidden, stripOpen, toggleStripFold } from "../../../services/simulator/tree/tree-strip-fold";

export function useStripFold(doc: Ref<TreeDoc>, opened: Ref<number>, active: Ref<number>, issueBoxes: () => readonly string[]) {
  watch([opened, active], resetStripFolds, { immediate: true });
  const folds = computed(() => stripFolds(doc.value));
  const hidden = computed(() => stripHidden(doc.value, folds.value));
  /** 開いた続き (head の箱の左に「≈ 畳む」) */
  const opens = computed(() => [...stripChains(doc.value).values()].filter((f) => stripOpen.value.has(f.head)));
  /**
   * 重ねの角に出す数: 中の箱の足りない所 (end A8 の「!」)。
   * 古い札「消去 × n 段・止まった所 m」の数 (n・m・止まりの人・↩ の行・✦ の枝の手の数) は札ごと 12-03 に消した (sim-rules-view D17)
   */
  const countsOf = (head: string): { issues: number } => {
    const mids = new Set(folds.value.get(head)?.mids ?? []);
    return { issues: issueBoxes().filter((id) => mids.has(id)).length };
  };
  /** 寄る前に、その箱を隠している続きを開く (並べ直しの後まで待つ) */
  async function openFor(id: string): Promise<void> {
    const f = foldOf(doc.value, id);
    if (!f) return;
    // (S-72h) もう開いている続きは閉じない (前は 2 回目の寄せで畳み直して、寄る先が消えた)
    if (stripOpen.value.has(f.head)) return;
    toggleStripFold(f.head);
    await nextTick(); await nextTick();
  }
  /**
   * 寄る先 (S-72h): 描かない箱 (↩ だけの箱・札の下に並ぶ止まった所など) で、開ける畳みにも入っていない箱は、描く一番近い親の箱。左の枠へ重ねた箱は重ねた先の枠
   * 前は描かない箱の座標 (0, 0) へ寄って、18 段目の止まりを押すと木の左上 (2 段目) へ飛んだ (11-25 オーナー「クリックしたら18段目に行く予定だと思うけど2段目に飛ぶ」)
   */
  function shownUp(id: string): string {
    const d = doc.value;
    // 左の枠へ重ねて描く同じ流れの箱 (S-28h ④ の stack) は、重ねた先の枠 (＋ と札はそこに出る) へ。親をたどると ＋ の無い箱へ寄った (11-28 オーナーの木 bOoQzIcm「未設定おすと画面とぶ」)
    const st = folds.value.get(id);
    if (hidden.value.has(id) && st?.stack && st.keep && d.boxes[st.keep] && !hidden.value.has(st.keep)) return st.keep;
    let at = id;
    for (let i = 0; i < 200 && hidden.value.has(at) && !foldOf(d, at) && d.boxes[at]?.parent; i++) at = d.boxes[at]!.parent!;
    return at;
  }
  return { folds, hidden, opens, countsOf, openFor, shownUp, toggle: toggleStripFold };
}
