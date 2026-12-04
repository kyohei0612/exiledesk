/**
 * use-stage-base.ts — クラフトステージでベースを選んだか・選ぶ (CraftStage.vue と設定の欄 StageSettings.vue で共通、2026-10-16 500 行の決まりで分けた)。
 * 1 つの画面で 1 回だけ作る (最初に呼んだ所の物をあとの呼び出しでも返す)
 */
import { computed, nextTick, ref, watch } from "vue";
import { postNoBase } from "../../state/emulator/post-slot";
import { craftStage as s, URL_BASE } from "../../state/craft-stage";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { scrollToTop } from "../../utils/keep-place";
import { course, topic } from "../tutorial/course-entry";
import { restoredFromSession } from "../../state/stage-session";
import { isPhoneWidth } from "../../utils/use-phone";
import { htcBaseInfo } from "../../services/craft-stage/engine";
import { flag } from "../../web/release-flags";
import { arm, pickedHere, restoreKept } from "./use-stage-keep";

/** 入口のベース (maceHome): 頑丈なハンマー (片手メイス、データ extra-bases.json の "Fortified Hammer") */
const HOME_BASE = "Fortified Hammer";

function create() {
  const inApp = isTauriRuntime();
  const phone = { get value(): boolean { return isPhoneWidth(); } };
  /**
   * 人が自分で選んだベース (ベースのページで押した物・「金の指輪ですぐ試す」)。空 = まだ選んでいない。
   * この 1 つの印で ① ベースのページの選んだ見た目 ② 上の帯とすぐ試す ③ / やエミュのタブで入った時にクラフトの画面かベースのページか、を全部決める
   * (2026-10-23 オーナー「開発版で絶対金の指輪で始まる」「直ってなくね」: 既定の金の指輪を持っているだけで選んだ扱いになり、帯が消えてクラフトの画面から始まっていた)
   */
  const CHOSEN_KEY = "exiledesk.stage.chosenBase";
  let chosen0 = "";
  try { chosen0 = localStorage.getItem(CHOSEN_KEY) ?? ""; } catch { /* 覚えられない時は選んでいない扱い */ }
  const chosenBase = ref(chosen0);
  /**
   * Web の PC は「ベース未選択」から始める: ベース選びだけ開いて、アイテム・棚・MOD 一覧は選ぶまで出さない (シミュレーターの最初と同じ)。
   * 2026-10-10 オーナー「PC はベース選びから」「最初から指輪の画面出てるから違う、ベースから下は非表示」。
   * スマホは選んだ事のある人だけ今まで通りすぐ打てる形、選んでいない人はベース選びから (2026-10-11 オーナー「初めての人には人気のベースを選択させる」)。
   * ベースの読み物のページから ?base= で来た時は、選ぶ所を飛ばしてそのベースから
   */
  // スイッチ emuFresh (10-25 オーナー「エミュもリロードしたら基本最初から」): スマホの選んだ事のある人もベース選びから (ベースは覚えていないので、前は既定の金の指輪のクラフトの画面になっていた)
  // スイッチ maceHome (M-02・M-03、オーナー 12-04「メイス始まりで即打てる画面をホームに」): ベース選びから始めず、すぐ下の watch でクラフト台の白から
  const MACE = flag("maceHome");
  const emuNoBase = ref(!MACE && !inApp && !URL_BASE && s.mode.value === "hand" && !s.log.value.length);
  /**
   * 入口のベース (maceHome): いつも頑丈なハンマー (片手メイス)。前に選んだベースがあっても最初の画面はこれ (オーナー 12-04「１P目は頑丈なハンマーからスタートしてあげるか」)。
   * 選んだ印 (chosenBase) はベース選びのページの選んだ見た目にだけ使う。データに無い時 (版替わりで消えた等) は今までの既定のまま
   */
  function homeBase(): string {
    return htcBaseInfo()[HOME_BASE] ? HOME_BASE : s.base.value;
  }
  // 読み込みが済んだ時、まだ何もしていない白の品 (?base=・録画の始め・戻って来た写し・コース・再生でない) なら、
  // 手元に覚えた作りかけ (use-stage-keep.ts、最後に触ってから 24 時間) から出す。無ければ入口のベースに替える。この後から作りかけを手元に覚える
  if (MACE && !inApp) {
    const stop = watch(() => s.ready.value, (r) => {
      if (!r) return;
      void nextTick(() => stop());
      const b = homeBase();
      if (URL_BASE || s.recPreset.value || restoredFromSession.value || s.replay.value || course.value || topic.value) { arm(b); return; }
      if (s.mode.value !== "hand" || s.play.value !== "emu" || s.log.value.length || s.startMods.value.length) { arm(b); return; }
      if (restoreKept(b)) return;
      if (s.base.value !== b) { s.base.value = b; s.reset(); }
    }, { immediate: true });
  }
  // 録画モードで URL の最初の状態を入れた時もベースは決まっている (POE2Tube 要望 ㊷)
  watch(() => s.recPreset.value, (v) => { if (v) emuNoBase.value = false; }, { immediate: true });
  // 記事などから戻って写しから戻した時: 戻したベースが人の選んだ物の時だけクラフトの画面へ (既定の金の指輪の写しならベース選びのまま、2026-10-23)
  watch(() => restoredFromSession.value, (v) => { if (v && (chosenBase.value === s.base.value)) emuNoBase.value = false; }, { immediate: true });
  // クラフトのコースを始めた時もベースは決まっている (2026-10-17)
  watch(() => course.value ?? topic.value, (c) => { if (c) emuNoBase.value = false; }, { immediate: true });
  // 投稿の中のエミュ (置き場 post、M-06c) は自分の印を持つ (エミュのタブでベースを選んでいても、投稿の中はベース選びから)
  const handNoBase = computed({ get: () => (s.play.value === "post" ? postNoBase : emuNoBase).value, set: (v) => { (s.play.value === "post" ? postNoBase : emuNoBase).value = v; } });
  /** 人が選んだ印だけ付ける (今のベースを押し直した時はアイテムはそのまま) */
  function markChosen(en: string): void {
    pickedHere.value = true; // スイッチ maceHome: 選んだだけの白 (工程 0) も作りかけ (タブで戻す・手元に覚える。M-03、オーナー 12-04「ベースから途中判定にしたらいいのかな」)
    chosenBase.value = en;
    try { localStorage.setItem(CHOSEN_KEY, en); } catch { /* 無くてよい */ }
  }
  /** ベースを選ぶ (クラフト台。旧シミュレーターの狙い・順番などを空に戻す所は 10-23 に消した、ツリー特化) */
  function pickSimBase(en: string): void {
    handNoBase.value = false;
    if (s.play.value !== "post") markChosen(en); // 投稿の中で選んだベースは、エミュのタブの「選んだベース」に覚えない
    s.base.value = en;
    s.reset();
    // スマホ: 選んだ所 (下の方) から一番上の見出しまで飛ばず、ベースの欄 (次に決めるアイテムレベル・始め方) を画面の上に (2026-10-09)
    if (phone.value) void nextTick(() => scrollToTop(document.querySelector("[data-stage-settings]"), "auto"));
  }
  return { handNoBase, chosenBase, markChosen, pickSimBase, homeBase, MACE };
}
let one: ReturnType<typeof create> | null = null;
export function useStageBase(): ReturnType<typeof create> {
  one ??= create();
  return one;
}
