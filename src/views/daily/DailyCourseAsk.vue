<!--
  DailyCourseAsk.vue — 始める時のコースの窓「コースを選ぶ」(D-39c)。品の名前とアイテムレベル・大きな選び 2 つ (名前・狙う MOD の数・説明 1 行・始めるボタン)・注意書きの帯 (3 点、枠と ⚠ で目立たせる。オーナー 11-26「選ぶと○○はしっかり注意書きで目立たせてくれな」)・やめる。
  MOD の中身は出さない (D-32b、数だけ)。前に選んだ方に「前回」。見た目は案 A (オーナー 11-26「A」)
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { canStartCourse, CLOSE_TEXT, HARD_MIN, twoOn, type DailyTopic } from "./daily-api";
import { pickedBefore, type Course } from "./daily-course";

const props = defineProps<{ topic: DailyTopic; open: boolean; now?: number }>();
/** 2 コース (D-39e): カードに時間と締め切り、締め切りを過ぎたコースのボタンは灰色 */
const two = twoOn();
const closedOf = (c: Course): boolean => two && !canStartCourse(props.now ?? Date.now(), c);
const timeOf = (c: Course): string => (c === "hard" ? tr(`${HARD_MIN} 分・${CLOSE_TEXT.hard} まで`, `${HARD_MIN} min, start by ${CLOSE_TEXT.hard}`) : tr(`時間無制限・${CLOSE_TEXT.easy} まで`, `No time limit, start by ${CLOSE_TEXT.easy}`));
const emit = defineEmits<{ close: []; pick: [c: Course] }>();
const last = pickedBefore(); // 一度も選んでいない端末は「前回」を出さない (D-39c)
const name = (): string => tr(props.topic.baseJa, props.topic.base);
const cards = (): Array<{ c: Course; ja: string; en: string; n: number; dja: string; den: string }> => [
  { c: "hard", ja: "ハード", en: "Hard", n: props.topic.modCount, dja: "お題の MOD 全部", den: "Every target mod" },
  { c: "easy", ja: "初心者", en: "Beginner", n: props.topic.easyN ?? 0, dja: "プレフィックス 2・サフィックス 2、T3 以上", den: "2 prefixes, 2 suffixes, T3 or better" },
];
/** 注意書きの 3 点 (D-39c) */
const notes = (): string[] => [
  two ? tr("押すとすぐ時間が動き出します", "The clock starts as soon as you press") : tr("押すとすぐ 1 時間が動き出します", "The hour starts as soon as you press"),
  two ? tr("コースごとに 1 日 1 回", "One try per course per day") : tr("挑戦は 1 日 1 回", "One try per day"),
  tr("始めた後はコースを替えられません", "You can't switch courses after starting"),
];
</script>

<template>
  <ModalShell :open="open" :title="tr('コースを選ぶ', 'Choose a course')" width="w-[600px] max-w-[94vw]" @close="emit('close')">
    <div data-daily-course-ask class="daily-course-ask">
      <p class="daily-course-item"><b>{{ name() }}</b>{{ tr(`、アイテムレベル ${topic.ilvl}`, `, item level ${topic.ilvl}`) }}</p>
      <ul class="daily-course-note" data-daily-course-note role="note">
        <li v-for="n in notes()" :key="n"><span class="daily-course-warn" aria-hidden="true">⚠</span>{{ n }}</li>
      </ul>
      <div class="daily-course-cards">
        <section v-for="k in cards()" :key="k.c" class="daily-course-card" :class="k.c" :data-daily-course="k.c">
          <h3>{{ tr(k.ja, k.en) }}<span v-if="last === k.c" class="daily-course-last">{{ tr("前回", "Last") }}</span></h3>
          <p class="daily-course-n"><b>{{ k.n }}</b><span>{{ tr("狙う MOD", "target mods") }}</span></p>
          <p class="daily-course-d">{{ tr(k.dja, k.den) }}</p>
          <p v-if="two" class="daily-course-time" data-daily-course-time>{{ timeOf(k.c) }}</p>
          <button type="button" class="g-btn-red daily-course-go" :data-daily-course-go="k.c" :disabled="closedOf(k.c)" @click="emit('pick', k.c)">{{ closedOf(k.c) ? tr(`${CLOSE_TEXT[k.c]} で締めた`, `Closed at ${CLOSE_TEXT[k.c]}`) : tr(`${k.ja}で始める`, `Start ${k.en}`) }}</button>
        </section>
      </div>
      <div class="flex justify-end"><button type="button" class="g-btn" data-daily-course-cancel @click="emit('close')">{{ tr("やめる", "Cancel") }}</button></div>
    </div>
  </ModalShell>
</template>

<style scoped>
.daily-course-ask { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px 12px; }
.daily-course-item { font-size: 14px; color: var(--exile-color-text-secondary); }
.daily-course-item b { color: var(--exile-color-text-primary); font-weight: 600; }
.daily-course-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.daily-course-card { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px 14px 14px; text-align: center; border: 1px solid rgba(200, 170, 110, 0.35); background: linear-gradient(180deg, rgba(255, 240, 200, 0.06), rgba(0, 0, 0, 0.25)); }
.daily-course-card.easy { border-color: rgba(120, 200, 170, 0.5); }
.daily-course-card h3 { font-size: 22px; letter-spacing: 0.2em; color: var(--exile-color-text-title); }
.daily-course-last { margin-left: 6px; padding: 0 6px; font-size: 12px; letter-spacing: 0; vertical-align: 3px; color: #9fe0c8; border: 1px solid rgba(120, 200, 170, 0.5); }
.daily-course-n { display: flex; flex-direction: column; align-items: center; }
.daily-course-n b { font-size: 54px; line-height: 1; color: var(--exile-color-text-primary); }
.daily-course-n span { font-size: 14px; color: var(--exile-color-text-secondary); }
.daily-course-d { margin: 2px 0 8px; font-size: 13px; color: var(--exile-color-text-tertiary); white-space: nowrap; }
.daily-course-go { width: 100%; min-height: 44px; font-size: 15px; }
.daily-course-time { margin: -4px 0 8px; font-size: 14px; font-weight: 600; color: var(--exile-color-text-secondary); }
.daily-course-note { display: flex; flex-direction: column; gap: 4px; padding: 10px 14px; border: 1px solid rgba(220, 180, 90, 0.55); border-left: 4px solid #d8a640; background: rgba(216, 166, 64, 0.12); }
.daily-course-note li { display: flex; align-items: baseline; gap: 8px; font-size: 15px; font-weight: 600; color: #f3e3bd; }
.daily-course-warn { flex-shrink: 0; color: #f0b53c; }
/* スマホの形 (木の外のページは窓の幅 1280 の 1 本、U-53g ③): カードを縦に 2 枚 (D-39c) */
@media (max-width: 1279px) {
  .daily-course-cards { grid-template-columns: 1fr; }
  .daily-course-card { flex-direction: row; flex-wrap: wrap; justify-content: space-between; text-align: left; padding: 12px; }
  .daily-course-card h3 { font-size: 19px; }
  .daily-course-n b { font-size: 36px; }
  .daily-course-d { width: 100%; margin: 0; white-space: normal; }
  /* 390 の幅で注意書きの最後の 1 字だけが次の行へ落ちた (11-26): 帯の内の余白と字間を詰める。目立たせ方 (枠・左の太線・⚠・太字) はそのまま */
  .daily-course-note { padding: 10px 8px; }
  .daily-course-note li { gap: 5px; font-size: 13.5px; letter-spacing: 0; }
}
/* それでも折り返す幅では、最後の行が 1 字だけにならないように割る */
.daily-course-note li { text-wrap: pretty; }
</style>
