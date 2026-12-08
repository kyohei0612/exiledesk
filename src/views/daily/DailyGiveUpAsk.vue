<!--
  DailyGiveUpAsk.vue — 挑戦を諦める確かめの窓 (D-37b)。スイッチ dailyGiveRank では「諦めて順位を見る」も (押すと窓の中で goRank = その日の順位の表へ、D-37b2)。帯の「諦める」と一覧の「続ける」の横 (D-37f) で同じ窓・同じ口 (POST /daily/giveup)。
  終えられたら done、つながらない時は窓の中に一言
-->
<script setup lang="ts">
import { nextTick, ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { giveUpTry, twoOn } from "./daily-api";
import { liveFlush } from "./daily-live";
import { flag } from "../../web/release-flags";
import { goRank } from "./daily-open";

const props = defineProps<{ id: string; open: boolean; /** 開発版の見本 (dev=giveup): サーバーに送らない */ dev?: boolean }>();
const emit = defineEmits<{ close: []; done: [] }>();
const failed = ref(false);
/**
 * 「諦めて順位を見る」(D-37b2、スイッチ dailyGiveRank): 諦めは同じ、終えた後に一覧でなくその日の順位の表へ (done は出さない)。
 * 移るのはここで呼ぶ (一覧の「続き」の横の窓は諦めた時点で外れ、外れた部品の emit は届かないので呼ぶ側に任せない)
 */
const rankOn = flag("dailyGiveRank");
async function giveUp(to?: "rank"): Promise<void> {
  failed.value = false;
  if (!props.dev) await liveFlush(); // 終える前に最後の手と離れた印を控えへ (D-57b)
  if (!(props.dev || (await giveUpTry(props.id)))) { failed.value = true; return; }
  // 窓を閉じ切ってから次のページへ (done で一覧へ移る。同じ時に閉じて移ると、窓が開いた時に覚えたページの止めが残って一覧が送れず固まった、11-18 オーナー「諦めるボタン押して次のページフリーズする」)
  emit("close");
  await nextTick();
  if (to === "rank") goRank(props.id);
  else emit("done");
}
</script>

<template>
  <ModalShell :open="open" :title="tr('挑戦を諦める', 'Give up the challenge')" width="w-[420px] max-w-[94vw]" @close="emit('close')">
    <div data-daily-giveup-ask class="flex flex-col gap-3 p-4 text-[14px]">
      <!-- 11-09 夜オーナー「本当に諦めますか？でいいと思う赤文字」 -->
      <p data-daily-giveup-q class="text-[16px] text-[var(--exile-color-signal-down)]">{{ tr("本当に諦めますか?", "Really give up?") }}</p>
      <p class="text-[13px] opacity-80">{{ twoOn() ? tr("提出せずに終わります。このコースはもう始め直せません。", "This ends without a submission. You can't restart this course.") : tr("提出せずに終わります。今日の挑戦はもう始め直せません。", "This ends without a submission. You can't restart today's challenge.") }}</p>
      <p v-if="failed" class="text-[13px] text-[var(--exile-color-signal-down)]">{{ tr("サーバーにつながらず、終えられませんでした。もう一度押してください。", "Couldn't reach the server, so it didn't end. Press again.") }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="g-btn" @click="emit('close')">{{ tr("続ける", "Keep going") }}</button>
        <button v-if="rankOn" type="button" class="g-btn-red" data-daily-giveup-rank @click="giveUp('rank')">{{ tr("諦めて順位を見る", "Give up and see ranking") }}</button>
        <button type="button" class="g-btn-red" data-daily-giveup-ok @click="giveUp()">{{ tr("諦める", "Give up") }}</button>
      </div>
    </div>
  </ModalShell>
</template>
