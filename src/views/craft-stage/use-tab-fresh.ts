/**
 * use-tab-fresh.ts — 上のタブ「エミュレーター」を押したら、初めて開いた時と同じ形に戻す (U-27・M-03、オーナー 11-29「おけ」。スイッチ tabFresh)。
 * 初めての形 = リロードと同じ: Web はベース選びの空から、ベースは既定の金の指輪・アイテムレベル 82 (state/craft-stage.ts の base・itemLevel の初めの値)、
 * 工程・お告げ・持っている物・始めの MOD・狙い (M-30)・付与スキルの選び (M-05) は空。人が選んだベースの印 (chosenBase) はリロードと同じく残す。
 * 呼ばれるのは、タブを押して離れる時の確かめ (U-28: シミュの作りかけ・デイリーの挑戦) を通った時だけ (ModeTabs → utils/tab-arrive の tabPicked)。
 * エミュの作りかけを消す前に聞くか (U-28) は未決 (シミュのタブと揃える)。聞くと決まったら whenFresh で web/page の askLeave を挟む
 */
import { nextTick, onBeforeUnmount } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { aimPicker, aims, modJump, modOverlay } from "../../state/emulator/aim-state";
import { tradeSkill } from "../../state/emulator/trade-skill";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { onTabPick } from "../../utils/tab-arrive";
import { flag } from "../../web/release-flags";
import { useStageBase } from "./use-stage-base";

const FIRST_BASE = "Gold Ring";
const FIRST_ILVL = 82;

/** 今は聞かずにすぐ戻す (U-28 の答えを足す所) */
function whenFresh(go: () => void): void {
  go();
}

/** CraftStage の setup で 1 回呼ぶ。endLesson = チュートリアルのコースを抜ける (タブの pickMode と同じ) */
export function useTabFresh(endLesson: () => void): void {
  const { handNoBase } = useStageBase();
  const off = onTabPick((t) => {
    if (t !== "hand" || !flag("tabFresh") || s.replay.value) return;
    s.hold(null);
    endLesson();
    // デイリーの投稿の中のエミュ・コースを閉じた後、置き場がエミュに戻ってから (post-slot・course-entry が watch で戻す)
    void nextTick(() => {
      if (s.play.value !== "emu") return;
      whenFresh(() => {
        s.mode.value = "hand";
        s.base.value = FIRST_BASE;
        s.itemLevel.value = FIRST_ILVL;
        s.reset();
        aims.value = [];
        aimPicker.value = null;
        modJump.value = null;
        modOverlay.value = false;
        tradeSkill.value = null;
        if (!isTauriRuntime()) handNoBase.value = true;
      });
    });
  });
  onBeforeUnmount(off);
}
