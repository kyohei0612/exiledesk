/**
 * use-tab-fresh.ts — 上のタブ「エミュレーター」を押したら、初めて開いた時と同じ形に戻す (U-27・M-03、オーナー 11-29「おけ」。本番 0.1.839、12-04 にスイッチを外した)。
 * 初めての形 = リロードと同じ: Web はベース選びの空から、ベースは既定の金の指輪・アイテムレベル 82 (state/craft-stage.ts の base・itemLevel の初めの値)、
 * 工程・お告げ・持っている物・始めの MOD・狙い (M-30)・付与スキルの選び (M-05) は空。人が選んだベースの印 (chosenBase) はリロードと同じく残す。
 * 呼ばれるのは、タブを押してページの確かめ (U-28: シミュの作りかけ・デイリーの挑戦) を通った後 (ModeTabs → utils/tab-arrive の tabPicked)。
 * 作りかけ (打った手・始めの MOD のある品) が消える時は、離れる時の確かめ (U-28) と同じ窓で先に聞く (シミュのタブと同じ、オーナー 11-29「きく」)。
 * エミュには保存の手が無いので「保存せずに終了 / やめる」。やめたら今の品のまま。
 * スイッチ maceHome (オーナー 12-04): 作っている最中の品 (ベースを選んだ品、工程 0 の白も) があればその品のクラフト台へ戻るだけ (聞かない・白に戻さない)。何も選んでいない時だけ頑丈なハンマーの白から
 */
import { nextTick, onBeforeUnmount } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { aimPicker, aims, modJump, modOverlay } from "../../state/emulator/aim-state";
import { tradeSkill } from "../../state/emulator/trade-skill";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { onTabPick } from "../../utils/tab-arrive";
import { askLeave } from "../../web/page";
import { useStageBase } from "./use-stage-base";
import { inMaking } from "./use-stage-keep"; // 作りかけ = 工程・始めの MOD・この間に選んだベース・入口でないベース

const FIRST_BASE = "Gold Ring";
const FIRST_ILVL = 82;

/** 消えると困る作りかけか (打った手・始めの MOD がある) */
const dirty = (): boolean => s.log.value.length > 0 || s.startMods.value.length > 0;

/** CraftStage の setup で 1 回呼ぶ。endLesson = チュートリアルのコースを抜ける (タブの pickMode と同じ) */
export function useTabFresh(endLesson: () => void): void {
  const { handNoBase, homeBase, MACE } = useStageBase();
  const fresh = (): void => {
    s.mode.value = "hand";
    // スイッチ maceHome: 開いた時と同じく、頑丈なハンマーの白でクラフト台から
    s.base.value = MACE ? homeBase() : FIRST_BASE;
    s.itemLevel.value = FIRST_ILVL;
    s.reset();
    aims.value = [];
    aimPicker.value = null;
    modJump.value = null;
    modOverlay.value = false;
    tradeSkill.value = null;
    if (!isTauriRuntime()) handNoBase.value = !MACE;
  };
  const off = onTabPick((t, go) => {
    if (t !== "hand" || s.replay.value) return;
    s.hold(null);
    endLesson();
    // デイリーの投稿の中のエミュ・コースを閉じた後、置き場がエミュに戻ってから (post-slot・course-entry が watch で戻す)
    void nextTick(() => {
      if (s.play.value !== "emu") { go(); return; }
      // スイッチ maceHome: 作っている最中の品はそのクラフト台へ戻るだけ (白に戻さない・窓も出さない。オーナー 12-04「今作ってるページに飛ぶようにしようか」)。
      // 作っている最中 = ベースを選んだ品 (工程 0 の白でも。オーナー 12-04「ベースから途中判定にしたらいいのかな？」)。何も選んでいない時だけハンマーの白
      if (MACE && inMaking(homeBase())) go();
      else if (dirty()) askLeave(() => { fresh(); go(); });
      else { fresh(); go(); }
    });
    return true;
  });
  onBeforeUnmount(off);
}
