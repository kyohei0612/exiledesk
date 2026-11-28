/**
 * use-sim-tab-fresh.ts — 上のタブ「シミュレーター」を押したら初めて開いた時と同じ形に (U-27、オーナー 11-29「おけ」。スイッチ tabFresh)。
 * 初めての形 = ベース選びの空から: タブは 1 つ・木は白紙・開いていたレシピも開き直さない (S-02 ① の覚えたレシピを捨てる)。保存したレシピは消えない。
 * 作りかけの木 (保存していない変更) が消える時は、離れる時の確かめ (U-28) と同じ窓で聞く (オーナー 11-29「きく」)。やめたら今の木と画面のまま。
 * 受け手は木のページ (SimTreePage) とレシピのページ (StageRecipesPage)。シミュの外から来た時は木がもう白紙 (外へ出た時に resetAll) なので、
 * 木のページが開いた時に resumeTree が takeTabPick を読み、覚えたレシピを開き直さない。デイリーの挑戦から来た時は挑戦の木のまま (D-37g・S-03c ②)
 */
import { onBeforeUnmount } from "vue";
import { onTabPick } from "../../../utils/tab-arrive";
import { askLeave } from "../../../web/page";
import { flag } from "../../../web/release-flags";
import { forgetResume, quickSave } from "./tree-save";
import { dropDraftOpens } from "./tree-draft-open";
import { useTree } from "./use-tree";

/** 木を初めての形へ (タブ 1 つの白紙・ベースはまだ選んでいない・覚えたレシピを捨てる) */
function simFresh(): void {
  const t = useTree();
  forgetResume();
  dropDraftOpens();
  t.resetAll();
  t.needBase.value = true;
  t.goalPage.value = 1;
}

/** setup で 1 回呼ぶ。dirty = 消える前に聞くか (その画面の離れる時の確かめと同じ見方) */
export function useSimTabFresh(dirty: () => boolean): void {
  const off = onTabPick((tab, go) => {
    if (tab !== "sim" || !flag("tabFresh")) return;
    const fresh = (): void => { simFresh(); go(); };
    if (dirty()) askLeave(fresh, () => void quickSave());
    else fresh();
    return true;
  });
  onBeforeUnmount(off);
}
