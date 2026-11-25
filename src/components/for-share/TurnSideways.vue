<script setup lang="ts">
/**
 * TurnSideways.vue — スマホで木を組む画面 (シミュの木・デイリーの挑戦、U-53d) が縦持ちの間、上のヘッダー (スマホの形) は出したまま、
 * その下を「横向きで見る画面です」と「← 戻る」の案内にする (スイッチ phonePcView、2026-11-17)。
 * 横にすると何も押さずに消えて、同じページのまま PC の画面で遊べる (utils/phone-pc-view.ts)。挑戦の時間は止まらない。
 * 縦持ちで木は見せない (11-24 オーナー「縦画面でツリーはもう見れんって話でええと思う」)。「横に向ける」は端末の向きを横に固定し、出来ない端末 (iPhone) は頁を 90 度回す
 * (utils/turn-page.ts、11-24 オーナー「ボタン押したら傾けるか　それにしてくれ」)。回した状態はツリーから出る時のいつものボタン (上のタブ・戻るなど) で外れる (11-24 オーナー「他のツリーから出る時のボタン押したらでいいんじゃね戻すのそもそも」、左下の「横向きをやめる」はやめた)。
 * その時に保存していない変更があれば、回すのを外してこの案内で⑤を聞き、閉じたら押した先へ (オーナー「間に途中で戻したときのあの例の画面だせばいいのでは」)。
 * 11-24 オーナー「導線しっかり使って」: ① 何の画面か・やる事 ② 横に倒せば押さずに PC の画面 ③ 戻る先を書く ④ 共有のレシピなら何のツリーか。
 * ⑤ (オーナー「縦に戻したら保存して閉じるか保存せず閉じるかきいてあげたらええ」) 横で組んだシミュの木に保存していない変更がある時は「保存して閉じる / 保存せずに閉じる」。
 * デイリーの挑戦は木がいつも端末に残るので聞かない (D-36e ③)。
 * 端末を倒した直後は、頁の形が落ち着くまで地の色の幕で覆う (phone-pc-view の settling、11-24 オーナー「画面がぐちゃっとなってからなので結構体感気持ち悪い」)。
 * 縦持ちの間は頁の幅はスマホのまま (案内の字は px)。ヘッダーから他の画面へ移れる (オーナー 11-17「ヘッダーはあったがええな」)。
 */
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from "vue";
import { roomAsk } from "../../state/simulator/tree-room";
import { tr, isEn } from "../../i18n/lang";
import { jaTypeName } from "../../i18n/item-names-ja";
import { BUSY_SPIN, guideOn, settling, turnByButton } from "../../utils/phone-pc-view";
import { setTurned, turned } from "../../utils/turn-page";
import { dailyPage } from "../../state/web-page";
import { currentTreeRecipe } from "../../state/simulator/tree-recipes";
import { canGoBack, closeTurned, leaveUnsaved, openDailyPage, openTreePage, setTurnedOut } from "../../web/page";
import { flag } from "../../web/release-flags";
/** (U-53d2 ②、スイッチ guideTiltStop) 絵は 3 回揺れて横に倒れた形で止まる */
const TILT_STOP = flag("guideTiltStop");

const on = computed(() => guideOn());
const daily = computed(() => dailyPage.value?.view === "start");
/**
 * 保存していない変更があるか。縦に戻した時に控える: 縦の幅に替わると木のページは見るだけの幅と見て離れる時の確かめを外すので
 * (SimTreePage の setLeaveGuard)、その前 = 頁の幅がまだ PC の時に読む (sync)。縦の間は木を触れないので控えのままでよい
 */
const unsaved = ref(false);
/**
 * 頁を回している間 (iPhone) にツリーから出るボタン (上のタブ・戻るなど) を押して、保存していない変更がある時の行き先 (11-24 オーナー「間に途中で戻したときのあの例の画面だせばいいのでは」)。
 * 回したままの窓は出さず、回すのを外してこの案内で「保存して閉じる / 保存せずに閉じる」を聞き、閉じたら押した先へ。「横に向ける」で回した画面へ戻ればやめる。
 * 聞けない時 (デイリーの挑戦・保存の手が無い) は回すのだけ外し、いつもの窓 (LeaveConfirm) を縦で出す
 */
const outGo = ref<(() => void) | null>(null);
setTurnedOut((go, take) => {
  if (!turned.value) return false;
  if (take) outGo.value = go;
  setTurned(false);
  return take;
});
onBeforeUnmount(() => setTurnedOut(null));
watch(on, (v) => {
  if (!v) outGo.value = null;
  unsaved.value = v && !daily.value && (!!outGo.value || leaveUnsaved());
}, { flush: "sync", immediate: true });
// 案内を出したら頁の上へ (ヘッダーのすぐ下から案内が見えるように)
watch(on, (v) => { if (v) window.scrollTo(0, 0); });

/**
 * 今の木のベース (英名)。木のページの部品は最初に読まない塊なので、案内を出した時に借りる (木のページが開いていれば読み込み済み)。
 * レシピが 15 個で一覧に足さずに開いた共有のレシピ (S-101b ②) は名前が無いので、ベースだけ出す
 */
const treeBase = ref("");
watch(on, (v) => {
  if (!v || daily.value) return;
  void import("../../views/simulator/tree/use-tree").then((m) => { treeBase.value = m.useTree().doc.value.base ?? ""; }, () => { treeBase.value = ""; });
}, { immediate: true });
/** 何のツリーか (シミュの木。開いているレシピの名前、名前にベースが入っていなければベースも) */
const what = computed((): { name: string; base: string } | null => {
  if (daily.value) return null;
  const r = currentTreeRecipe.value, en = r?.tree.base || treeBase.value;
  const b = en ? (isEn.value ? en : jaTypeName(en)) : "";
  if (!r) return b ? { name: b, base: "" } : null;
  return { name: r.name, base: b && !r.name.includes(b) && !r.name.includes(en) ? b : "" };
});

/** 前の画面が無い時 (共有の URL で直に開いた等) の行き先: デイリーの挑戦ならお題の画面、シミュの木なら完成形の MOD の段。挑戦の時間は止まらない */
function fallback(): void {
  const d = dailyPage.value;
  if (d?.view === "start" && d.q) openDailyPage({ view: "detail", q: d.q });
  else openTreePage("mods");
}
/** 戻る先の名前 (オーナー 11-17「戻るボタンもな」、11-24 迷わず戻れるように行き先を書く) */
const backLabel = computed(() => {
  void on.value; // 出すたびに読み直す (履歴は反応しない)
  if (canGoBack()) return tr("← 前の画面に戻る", "← Back to previous page");
  return daily.value ? tr("← お題に戻る", "← Back to the challenge") : tr("← 完成形の MOD に戻る", "← Back to target mods");
});
/**
 * レシピが 15 個ある時の「保存して閉じる」は「1 つ消す」窓の待ちになる (S-101b ①、閉じるのは消して保存した後)。
 * その窓は木の画面 (TreeOverlays) にあり縦の間は出ていないので、待ちがある時だけここで後から読んで出す
 */
const RoomModal = defineAsyncComponent(() => import("../../views/simulator/tree/TreeRoomModal.vue"));
const roomWait = computed(() => on.value && !!roomAsk.value);
/**
 * 「横に向ける」(11-24 オーナー「横に向けるボタンも表示しといてねここで色々選択できるように」「ボタン押したら傾けるか」): 端末の向きを横に固定する (全画面)、
 * 出来ない端末 (iPhone) は頁を回す。回した頁はツリーを離れた時に外れる (phone-pc-view の releaseTurn。保存していなければ離れる時の確かめ U-28 の窓が聞く)
 */
const turn = (): void => { void turnByButton(); };
const back = (): void => closeTurned(fallback);
const saveClose = (): void => closeTurned(fallback, "save", outGo.value ?? undefined);
const dropClose = (): void => closeTurned(fallback, true, outGo.value ?? undefined);
</script>

<template>
  <div v-if="on" data-turn-sideways role="alertdialog" :aria-label="tr('このツリーは横向きで見る画面です', 'This tree is shown in landscape')" class="turn-sideways">
    <p v-if="what" class="turn-sideways-what" data-turn-sideways-what>
      <span class="turn-sideways-what-k">{{ tr("レシピ", "Recipe") }}</span>
      <b>{{ what.name }}</b><span v-if="what.base" class="turn-sideways-what-base">{{ what.base }}</span>
    </p>
    <div class="turn-sideways-phone" :class="{ 'turn-sideways-phone-stop': TILT_STOP }" aria-hidden="true"><span /></div>
    <p class="turn-sideways-title">{{ tr("このツリーは横向きで見る画面です", "This tree is shown in landscape") }}</p>
    <p class="turn-sideways-sub">
      {{ tr("スマホを横に倒すと PC と同じ画面になります。", "Turn your phone sideways and the full PC layout appears.") }}<br>
      {{ tr("ロック中は「横に向ける」を押してください。", "With rotation lock on, tap \"Turn sideways\".") }}
    </p>
    <button type="button" class="g-btn turn-sideways-btn turn-sideways-turn" data-turn-sideways-turn @click="turn">{{ tr("横に向ける", "Turn sideways") }}</button>
    <!-- ⑤ 横で組んだ木に保存していない変更がある時 (シミュの木だけ) -->
    <div v-if="unsaved" class="turn-sideways-ask" data-turn-sideways-ask>
      <p class="turn-sideways-ask-t">{{ tr("保存していない変更があります", "You have unsaved changes") }}</p>
      <div class="turn-sideways-acts">
        <button type="button" class="g-btn turn-sideways-btn" data-turn-sideways-save @click="saveClose">{{ tr("保存して閉じる", "Save and close") }}</button>
        <button type="button" class="g-btn turn-sideways-btn" data-turn-sideways-drop @click="dropClose">{{ tr("保存せずに閉じる", "Close without saving") }}</button>
      </div>
      <p class="turn-sideways-note">{{ tr("横に戻せば、そのまま続けられます。", "Turn it sideways again to keep going.") }}</p>
    </div>
    <div v-else class="turn-sideways-acts">
      <button type="button" class="g-btn turn-sideways-btn" data-turn-sideways-back @click="back">{{ backLabel }}</button>
    </div>
    <!-- 時間の一文はデイリーの挑戦の時だけ (シミュの木に時間は無い、d13 11-17)。木は端末に残る (D-32) -->
    <p v-if="daily" class="turn-sideways-note">{{ tr("挑戦の時間は止まりません。ツリーはこの端末に残ります。", "The challenge clock keeps running. Your tree stays on this device.") }}</p>
    <RoomModal v-if="roomWait" />
  </div>
  <!-- 端末を倒した直後の幕 (並べ直しの途中を見せない。落ち着いたら薄く消す) -->
  <Transition name="turn-curtain">
    <div v-if="settling" class="turn-curtain" aria-hidden="true" data-turn-curtain>
      <!-- (S-196k、スイッチ busySpin) 回る輪と「読み込み中…」。輪は transform で回すので、頁の作り直しで主の処理が塞がっても止まらない -->
      <div v-if="BUSY_SPIN" class="turn-curtain-busy" data-turn-curtain-busy>
        <span class="turn-curtain-ring" />
        {{ tr("読み込み中…", "Loading…") }}
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.turn-curtain {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  background: var(--exile-color-bg-canvas, #0b0a08);
  pointer-events: none;
}
.turn-curtain-busy {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 15px;
  letter-spacing: 0.08em;
  color: var(--exile-color-text-title, #f1d9a6);
}
.turn-curtain-ring {
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  animation: turn-curtain-spin 0.9s linear infinite;
  will-change: transform;
}
@keyframes turn-curtain-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .turn-curtain-ring { animation-duration: 2.4s; } }
.turn-curtain-leave-active { transition: opacity 0.18s ease-out; }
.turn-curtain-leave-to { opacity: 0; }
/* ヘッダー (スマホの形、h-11 = 44px) の下を全部覆う。ヘッダーは押せるまま */
.turn-sideways {
  position: fixed;
  inset: 44px 0 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  justify-content: safe center; /* 背の低い画面 (iPhone SE) で入りきらない時は上から並べて送る (真ん中のままだと上が切れて届かない) */
  gap: 14px;
  padding: 0 20px 44px;
  background: var(--exile-color-bg-canvas, #0b0a08);
  color: var(--exile-color-text-primary, #e8dcc0);
  text-align: center;
  touch-action: none;
  overflow-y: auto;
}
/* ④ 何のツリーか (共有のレシピを開いた人に) */
.turn-sideways-what {
  margin: 0 0 4px;
  max-width: 24em;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: baseline;
  gap: 4px 8px;
  font-size: 15px;
  line-height: 1.5;
}
.turn-sideways-what b { word-break: break-word; color: var(--exile-color-text-title, #e6c77a); }
.turn-sideways-what-k {
  font-size: 11px;
  padding: 1px 6px;
  border: 1px solid currentColor;
  border-radius: 4px;
  opacity: 0.6;
}
.turn-sideways-what-base { font-size: 13px; opacity: 0.7; }
/* 縦の板が横へ倒れる絵 (縦 ⇄ 横をゆっくり行き来。動きを減らす設定の時は倒れた形で止める) */
.turn-sideways-phone {
  width: 44px;
  height: 76px;
  border: 4px solid currentColor;
  border-radius: 9px;
  opacity: 0.85;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  padding-bottom: 5px;
  animation: turn-sideways-tilt 1.6s ease-in-out 0.3s infinite alternate;
}
.turn-sideways-phone span {
  width: 12px;
  height: 3px;
  border-radius: 3px;
  background: currentColor;
}
/* (U-53d2 ②) 3 回で止める: 行き来の 3 回目は倒れる向きなので、そのまま横の形で残す */
.turn-sideways-phone-stop { animation-iteration-count: 3; animation-fill-mode: forwards; }
@keyframes turn-sideways-tilt {
  from { transform: rotate(0deg); }
  to { transform: rotate(-90deg); }
}
@media (prefers-reduced-motion: reduce) {
  .turn-sideways-phone { animation: none; transform: rotate(-90deg); }
}
.turn-sideways-title {
  margin: 4px 0 0;
  max-width: 22em;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--exile-color-text-title, #e6c77a);
}
.turn-sideways-sub {
  margin: 0;
  max-width: 24em;
  font-size: 14px;
  line-height: 1.7;
  opacity: 0.85;
}
/* 横に向ける (案内の主の手、幅は保存の枠と揃える) */
.turn-sideways-turn { width: 100%; max-width: 300px; }
/* ⑤ 保存を聞く枠 */
.turn-sideways-ask {
  margin-top: 4px;
  width: 100%;
  max-width: 300px;
  padding: 12px 12px 6px;
  border: 1px solid rgb(251 191 36 / 0.45);
  border-radius: 8px;
  background: rgb(251 191 36 / 0.06);
}
.turn-sideways-ask-t {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: rgb(252 211 77);
}
.turn-sideways-ask .turn-sideways-acts { flex-direction: column; align-items: stretch; margin-top: 0; gap: 10px; }
/* 戻る */
.turn-sideways-acts {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.turn-sideways-btn {
  min-height: 48px;
  padding: 0 14px;
  font-size: 16px;
}
.turn-sideways-note {
  margin: 8px 0 0;
  max-width: 24em;
  font-size: 13px;
  line-height: 1.6;
  opacity: 0.65;
}
</style>
