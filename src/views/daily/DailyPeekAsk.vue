<!--
  DailyPeekAsk.vue — 今日の順位のレシピを見る前の窓 (D-50c)。今日まだ挑戦できる人に「見ると今日の挑戦は諦めた扱い」を出し、
  「諦めて見る」で諦め (POST /daily/giveup、始めていない人は始めずに諦めた印) にしてから done。つながらない時は窓の中に一言
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { giveUpTry } from "./daily-api";
import { liveFlush } from "./daily-live";
import type { Course } from "./daily-course";

/** course = 順位のタブのコース (D-50c ②)。その時はそのコースだけを諦めにし、文もコースの名前で言う */
/** rank = 「諦めて順位を見る」(D-37b2): レシピでなく順位の表の数を見るための窓 (name は要らない) */
const props = defineProps<{ id: string; name: string | null; course?: Course | null; rank?: boolean }>();
const emit = defineEmits<{ close: []; done: [] }>();
const failed = ref(false);
async function peek(): Promise<void> {
  failed.value = false;
  await liveFlush(); // 挑戦の画面から来た時は最後の手を控えへ (D-57b、挑戦中でなければ何もしない)
  if (await giveUpTry(props.id, props.course ?? undefined)) emit("done"); else failed.value = true;
}
const courseJa = (c: Course): string => (c === "easy" ? "初心者" : "ハード");
const courseEn = (c: Course): string => (c === "easy" ? "Beginner" : "Hard");
</script>

<template>
  <ModalShell :open="!!name || !!rank" :title="rank ? tr('今日の順位を見る', 'View today\'s ranking') : tr('今日のレシピを見る', 'View today\'s recipe')" width="w-[420px] max-w-[94vw]" @close="emit('close')">
    <div data-daily-peek-ask class="flex flex-col gap-3 p-4 text-[14px]">
      <p v-if="rank && course">{{ tr(`順位の数 (費用・完成率・スコア) を見ると、今日の${courseJa(course)}の挑戦は諦めた扱いになり、${courseJa(course)}はもう挑戦できない。もう片方のコースはそのまま遊べる。前に出した提出の記録は残る。`, `Seeing the ranking numbers (cost, finish rate, score) counts as giving up today's ${courseEn(course)} challenge; you can't take ${courseEn(course)} afterwards. The other course stays playable. Earlier submissions stay on record.`) }}</p>
      <p v-else-if="rank">{{ tr("順位の数 (費用・完成率・スコア) を見ると、今日の挑戦は諦めた扱いになり、もう挑戦できない。前に出した提出の記録は残る。", "Seeing the ranking numbers (cost, finish rate, score) counts as giving up today's challenge; you can't take it afterwards. Earlier submissions stay on record.") }}</p>
      <p v-else-if="course">{{ tr(`${name} のレシピの中身を見ると、今日の${courseJa(course)}の挑戦は諦めた扱いになり、${courseJa(course)}はもう挑戦できない。もう片方のコースはそのまま遊べる。前に出した提出の記録は残る。`, `Viewing ${name}'s recipe counts as giving up today's ${courseEn(course)} challenge; you can't take ${courseEn(course)} afterwards. The other course stays playable. Earlier submissions stay on record.`) }}</p>
      <p v-else>{{ tr(`${name} のレシピの中身を見ると、今日の挑戦は諦めた扱いになり、もう挑戦できない。前に出した提出の記録は残る。`, `Viewing ${name}'s recipe counts as giving up today's challenge; you can't take it afterwards. Earlier submissions stay on record.`) }}</p>
      <p v-if="failed" class="text-[var(--exile-color-signal-down)]">{{ tr("諦めの印を置けなかった (つながらない)。もう一度押す。", "Couldn't record giving up (connection). Try again.") }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="g-btn" data-ui="daily-peek-cancel" @click="emit('close')">{{ tr("見ない", "Don't view") }}</button>
        <button type="button" class="g-btn-red" data-daily-peek-ok @click="peek">{{ rank ? tr("諦めて順位を見る", "Give up and see ranking") : tr("諦めて見る", "Give up and view") }}</button>
      </div>
    </div>
  </ModalShell>
</template>
