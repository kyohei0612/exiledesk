<!--
  DailyHero.vue — お題の顔 (一覧の今日のお題・お題のページ)。今日のお題は伏せたままベースと MOD の数だけ、締めた日は MOD も全部出す (D-32b、完成形のカード D-37e)。
  スタートは今日のお題だけ、14:50 まで、1 日 1 回 (D-01・D-33)。ニックネームが無ければ先に決める (D-51)。幅 1280 未満は今は挑戦できない (D-70、シミュの PC の木の境)
-->
<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref, watch } from "vue";
import { DAILY_SKIN_KEY } from "./skin/skin";
import { tr } from "../../i18n/lang";
import PcPlayButton from "../../components/for-share/PcPlayButton.vue";
import { baseArt } from "../../components/art/base-art";
import { useViewOnly } from "../../utils/view-only";
import { goDaily } from "./daily-open";
import { canStartAny, canStartCourse, CLOSE_TEXT, tryOfCourse, tryOver, DAY, getTry, H16, JST, leftMs, myNick, nextCourse, recheckTry, SLOT_NAMES, syncTodayTry, triesOf, twoOn, type DailyTopic, type DailyTry } from "./daily-api";
import { clockOf } from "./daily-clock";
import { phoneDevice } from "../../utils/phone-pc-view";
import { devBackState, devBackTry, devTreeUrl } from "./daily-dev-states";
import DailyAimCard from "./DailyAimCard.vue";
import DailyGiveUpAsk from "./DailyGiveUpAsk.vue";
import DailyCourseAsk from "./DailyCourseAsk.vue";
import { courseOfTry, courseTopic, dropPick, hasEasy, pickCourse, type Course } from "./daily-course";
import DailyNick from "./DailyNick.vue";
import DailyRank from "./DailyRank.vue";
import { dailyShare, sendDailyShare, type DailyShare } from "./daily-share";
import { eleTopicOf } from "./daily-ele";
import { zeroRanked } from "./daily-score";
import { flag } from "../../web/release-flags";

const props = defineProps<{ topic: DailyTopic; today?: boolean; now: number }>();
/** 挑戦できない画面 (D-70 = 指の端末のスマホの画面で、横持ちの PC の画面でない間。幅では決めない) と、横持ちにしないと組めない端末 (phoneDevice = 縦持ちのタブレットも。D-70c、11-23 スマホのデイリーの導線 2) は、スマホと同じ「PC 版を表示して挑戦」の形 */
const narrow = useViewOnly();
const pcOn = phoneDevice();
const phone = computed(() => narrow.value || pcOn);
/** 今日のお題の期間 (16:00 から次の日の 16:00、JST。D-50k、導線 5) */
const period = computed(() => {
  const s = props.topic.dayNo * DAY + H16 - JST;
  const md = (ms: number): string => { const d = new Date(ms + JST); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  return `${md(s)} 16:00 〜 ${md(s + DAY)} 16:00`;
});
/** ラベルと数を離さない空き (D-50j、スイッチ dailyWrap。閉じている間は普通の空き) */
const sp = " ";
const art = computed(() => baseArt(props.topic.base));
const name = computed(() => tr(props.topic.baseJa, props.topic.base));
const slot = computed(() => SLOT_NAMES[props.topic.slot] ?? null);
/** 開発版の見本 (dev=back / backdone、D-37h2): 開いた時に 1 度だけ作り、端末の控えは見ない・書かない */
const devBack = devBackState();
const devT = devBack ? devBackTry(props.topic, devBack) : null;
const t = computed(() => devT ?? getTry(props.topic.id));
const left = computed(() => (t.value ? leftMs(t.value, props.now) : 0));
const closed = computed(() => !!props.topic.aims);
const clock = clockOf;
const asking = ref(false);
/** 続けられる挑戦がある (時間が残り、諦めていない) */
const going = computed(() => !!t.value && left.value > 0 && !t.value.ended);
const giving = ref(false);
const go =(): void => goDaily({ view: "start", q: props.topic.id });
const start = (): void => {
  if (devT) { location.assign(devTreeUrl(props.topic.id)); return; }
  // 初心者のあるお題でまだ始めていない時は、先にコースの窓 (D-39c)
  if (!t.value && hasEasy(props.topic)) { choosing.value = true; return; }
  // 2 つ目のコース (D-39f ①): コースは決まっているので窓なしで始める
  if (next.value && over.value) { pickCourse(props.topic.id, next.value); if (myNick()) go(); else asking.value = true; return; }
  dropPick(); // 続きから・選ばずに始める時は前に選んだコースを送らない (選んだコースはサーバーが答えるまで残る、#7)
  if (t.value || myNick()) go(); else asking.value = true;
};
/** コースの窓 (D-39c)。選んだら名前の窓 (D-51、決めていない時だけ) → 挑戦へ */
const choosing = ref(false);
function picked(c: Course): void { pickCourse(props.topic.id, c); choosing.value = false; if (myNick()) go(); else asking.value = true; }
/** 初心者コースの挑戦の札 (D-39d、ハードは出さない) */
const easyTry = computed(() => hasEasy(props.topic) && courseOfTry(t.value) === "easy");
/** 終わった挑戦 (提出・諦めた・時間切れ)。ボタンは「挑戦済み」で押せない (D-35c、11-09 夜オーナー「提出後は戻ってきた際は挑戦済みにしてグレーアウト」) */
const over = computed(() => !!t.value && (!!t.value.ended || left.value <= 0));
/** 2 コース (D-39e・D-39f): 次に挑めるコース (今の挑戦が終わっていて、まだ挑んでいないコース) と、それを今始められるか */
const two = computed(() => !devT && twoOn());
const next = computed<Course | null>(() => (two.value && props.today ? nextCourse(props.topic.id, hasEasy(props.topic), props.now) : null));
const nextOpen = computed(() => !!next.value && canStartCourse(props.now, next.value));
/** 終えた挑戦の記録の行 (2 コースはコースごと、1 コースは今の挑戦だけ) */
const done = computed<DailyTry[]>(() => (two.value ? triesOf(props.topic.id).filter((x) => x.submitted) : t.value?.submitted ? [t.value] : []));
const courseName = (x: DailyTry): string => (x.course === "easy" ? tr("初心者", "Beginner") : tr("ハード", "Hard"));
/** 完成形のカードに出す狙い: 締めた日はお題の狙い (D-37e)、今日のお題は挑戦済みの人だけ挑戦の控えの狙い (D-37e2)。挑戦前・挑戦中は伏せたまま (D-32b) */
/** 忍者産のお題と、取り込みで「いずれか」の印を持ったお題 (D-06e、箱のお題も) は火・冷気・雷を「いずれかの元素耐性」で見せる (D-06c。決めは挑戦の画面と同じ 1 か所) */
/** 見本のカードのコース = 下の順位のタブで見ているコース (D-37e6)。順位が知らせるまでは今の挑戦のコース */
const rankCourse = ref<Course | null>(null);
const cardCourse = computed<Course>(() => (hasEasy(props.topic) ? rankCourse.value ?? courseOfTry(t.value) : "hard"));
/** そのコースの自分の挑戦 (2 コースの形でない日・見本の挑戦は今の挑戦) */
const cardTry = computed(() => (two.value ? tryOfCourse(props.topic.id, cardCourse.value) : t.value));
const cardOver = computed(() => !!cardTry.value && tryOver(cardTry.value, props.now));
const eleCard = computed(() => eleTopicOf(cardCourse.value === "easy" ? true : props.topic.fromBox, cardAims.value)); // 初心者の狙いは元素ごと (D-39b ⑧)
/** 締めた日はそのコースのお題の狙い、今日はそのコースを終えた人だけその挑戦の狙い。まだ挑んでいないコースのタブでは出さない (伏せる、D-32b) */
const cardAims = computed(() => (props.topic.aims ? courseTopic(props.topic, cardCourse.value).aims ?? null : cardOver.value && cardTry.value?.aims?.length ? cardTry.value.aims : null));
/** 完成形のカードの品質 (D-03d): 狙いと同じ出し分け */
const cardQuality = computed(() => (props.topic.aims ? props.topic.quality : cardTry.value?.quality) ?? null);
// 置き場でリセットされた挑戦は、端末の控えが終わったままだと「挑戦済み」で始め直せなかった (11-10、要望 c28f225a の後)。今日のお題で控えが終わっている時だけ、開いた時に 1 回サーバーに行があるかを聞く
onMounted(() => { if (props.today && !devT && over.value) void recheckTry(props.topic.id); });
// 今日のお題は、開いた時とタブに戻った時に端末の控えをそろえる (別のタブ・別の端末で挑戦した日も「挑戦済み」に、D-56b、11-15 オーナー「俺の記録表示されてるのに始めるボタンになってるよ」)
const sync = (): void => { if (props.today && !devT && document.visibilityState === "visible") void syncTodayTry(props.topic.id); };
onMounted(() => { sync(); document.addEventListener("visibilitychange", sync); });
onUnmounted(() => document.removeEventListener("visibilitychange", sync));
/** 押せる物: 始める (今日・14:50 まで) / 続きから始める (残りがある) / 挑戦済み (押せない) / 無し */
const action = computed(() => {
  // 諦めた後も (木を開く前に諦めた = 今日の順位のレシピを見た D-50c も) 提出の後と同じく「挑戦済み」の灰色 (D-35c、11-09 オーナー「このURLは諦めた後か。ならなってないねボタンが」)
  // 2 つ目のコースのボタン (D-39f ①): 初心者を終えた人は「ハードに挑戦する」、ハードを終えた人は「初心者へ指南する」。締め切りの後と 2 つ済んだ後は「挑戦済み」
  if (over.value && next.value && nextOpen.value) return next.value === "hard" ? { label: tr("ハードに挑戦する", "Take on Hard"), sub: tr(`75 分・${CLOSE_TEXT.hard} まで`, `75 min, start by ${CLOSE_TEXT.hard}`), next: true } : { label: tr("初心者へ指南する", "Mentor the Beginner course"), sub: tr(`時間無制限・${CLOSE_TEXT.easy} まで`, `No time limit, start by ${CLOSE_TEXT.easy}`), next: true };
  if (over.value) return { label: tr("挑戦済み", "Already taken") };
  // 残り時間は 2 行目 (1 行に並べると狭い幅で字がボタンの枠の外に出た、11-09 オーナー「はみ出てるし」)
  if (t.value) return { label: tr("続きから始める", "Resume"), sub: tr(`残り ${clock(left.value)}`, `${clock(left.value)} left`) };
  if (!props.today || closed.value) return null;
  if (two.value) return canStartAny(props.now, hasEasy(props.topic)) ? { label: tr("挑戦を始める", "Start the challenge") } : null;
  return canStartCourse(props.now, "hard") ? { label: tr("1 時間の挑戦を始める", "Start the 1 hour challenge") } : null;
});
/** 札の文を 2 コースの形に (D-39h、スイッチ dailyCardWords): コースごとの MOD の数と時間の行・始める前の一文はボタンの上 */
const words = computed(() => two.value && flag("dailyCardWords"));
const easyN = computed(() => (hasEasy(props.topic) ? props.topic.easyN ?? 0 : 0));
/** 始める前の一文 (ボタンの上、オーナー 11-26「始めると初心者・ハードが選べ、それぞれ 1 回ずつ挑戦可能。ただし一度開始すると制限時間は止まらない」) */
const beforeNote = computed(() => (easyN.value ? tr("始めると初心者・ハードが選べ、それぞれ 1 回ずつ挑戦可能。ただし一度開始すると制限時間は止まらない。", "When you start, you choose Beginner or Hard, and you can try each once. Once started, the clock doesn't stop.") : tr("挑戦は 1 回。ただし一度開始すると制限時間は止まらない。", "One try. Once started, the clock doesn't stop.")));
/** 提出した挑戦の X シェア (D-38、スイッチ dailyShare。RELEASED に足すのはオーナーの「出して」の後)。完成 0 の提出 (last だけ) もそのまま */
const share = ref<DailyShare | null>(null);
/** 0% の提出も順位に載せる日 (D-35g)。「順位に載らない」の字を出さない */
const zeroOn = computed(() => zeroRanked(props.topic.id));
/** 今の皮 (カードの色を合わせる。ページの外で開いた時は無し = 元の真鍮の色) */
const skinId = inject(DAILY_SKIN_KEY, null);
/** 2 コースはコースごとのシェア (D-39f ①、順位はそのコースの表) */
const shares = ref<Array<DailyShare | null>>([]);
watch(() => [t.value?.submitted, t.value?.best?.cost, t.value?.last?.rate, props.topic.tries, skinId?.value, done.value.length] as const, async () => {
  const r = t.value?.submitted ? (t.value.best ?? t.value.last) : null;
  share.value = r ? await dailyShare(props.topic.id, t.value!.best ? r.cost : null, r.rate, skinId?.value ?? null, courseOfTry(t.value)) : null;
  shares.value = two.value ? await Promise.all(done.value.map((x) => { const y = x.best ?? x.last; return y ? dailyShare(props.topic.id, x.best ? y.cost : null, y.rate, skinId?.value ?? null, courseOfTry(x)) : null; })) : [];
}, { immediate: true });
</script>

<template>
  <section data-daily-hero class="daily-hero">
    <h2 class="daily-title" data-daily-title><span class="daily-title-plate">{{ today ? tr("今日のお題", "Today's challenge") : tr(`${topic.day} のお題`, `Challenge of ${topic.day}`) }}</span></h2>
    <div class="daily-hero-main">
      <div class="daily-veil" :class="{ 'has-card': !!cardAims }">
        <span class="daily-veil-frame"><img v-if="art" :src="art" alt="" class="daily-veil-art" :class="t || closed ? 'open' : ''" /></span>
        <div class="min-w-0">
          <div class="daily-plate"><p class="daily-veil-name">{{ name }}</p></div>
          <template v-if="words">
            <p v-if="easyN" data-daily-course-line="easy" class="daily-meta daily-course-line">{{ tr(`初心者: ${easyN} MOD 制限時間なし`, `Beginner: ${easyN} mods, no time limit`) }}</p>
            <p data-daily-course-line="hard" class="daily-meta daily-course-line">{{ tr(`ハード: ${topic.modCount} MOD 制限時間あり`, `Hard: ${topic.modCount} mods, timed`) }}</p>
          </template>
          <p v-else class="daily-meta">{{ tr(`狙う MOD${sp}${topic.modCount}${sp}つ、アイテムレベル${sp}${topic.ilvl}`, `${topic.modCount} target mods, item level${sp}${topic.ilvl}`) }}<template v-if="slot">{{ tr(`、${slot.ja}の日`, `, ${slot.en} day`) }}</template></p>
          <p v-if="topic.fromBox" class="daily-meta">{{ tr("クラフトボックスの投稿から", "From the craft box") }}</p>
          <!-- 今日のお題の期間 (D-50k、日曜の昼に「今日のお題」が土曜の物で迷った、導線 5) -->
          <p v-if="today" data-daily-period class="daily-meta">{{ tr(`期間 ${period}`, `${period} JST`) }}</p>
          <p v-if="easyTry" data-daily-easy-tag class="daily-meta"><span class="daily-easy-tag">{{ t?.submitted ? tr("初心者コースで提出済み", "Submitted on Beginner") : over ? tr("初心者コースで終了", "Finished on Beginner") : tr("初心者コースで挑戦中", "Playing on Beginner") }}</span>{{ tr(` 狙う MOD ${t?.aims.length ?? 0} つ`, ` ${t?.aims.length ?? 0} target mods`) }}</p>
        </div>
      </div>
      <!-- 締めた日・挑戦済みの人は狙いを完成形のカードで (D-37e・D-37e2)。挑戦前・挑戦中の今日のお題は伏せたまま (D-32b) -->
      <DailyAimCard v-if="cardAims" data-daily-aims ess-note :day="topic.id" :base="topic.base" :ilvl="topic.ilvl" :aims="cardAims" :quality="cardQuality" :ele="eleCard" />
      <template v-if="phone">
        <!-- 始める前の一文はボタンの上 (D-39h、スイッチ dailyCardWords) -->
        <p v-if="words && pcOn && !closed && !t && action" data-daily-before-note class="daily-sub daily-before-note">{{ beforeNote }}{{ tr(" 横持ちで組みます。", " You build it in landscape.") }}</p>
        <p v-if="closed" data-daily-closed class="daily-sub">{{ tr("この日は締めた。お題と順位は見られるが、挑戦はできない。", "This day is closed. You can see the challenge and ranking, but not take it.") }}</p>
        <!-- スマホの端末は PC の挑戦ボタンと同じ働きの「PC 版を表示して挑戦」(D-70c、スイッチ dailyPcView)。出せない時は今の字 -->
        <PcPlayButton v-else-if="action && (!over || action.next)" :resume="!!t && !action.next" @go="start"><p data-daily-pc-only class="text-[14px] opacity-80">{{ tr("挑戦は幅の広い画面 (PC) で", "Open on a wider screen (PC) to take the challenge") }}</p></PcPlayButton>
        <!-- 押す前に PC と同じ注意と「横持ちで組む」(D-70c、導線 3) -->
        <p v-if="pcOn && !closed && action && (!over || action.next) && !(words && !t)" data-daily-pc-note class="daily-sub">{{ action.next ? (next === "hard" ? tr("押すとすぐ 75 分が動き出す。横持ちで組みます。", "The 75 minutes start as soon as you press. You build it in landscape.") : tr("押すとすぐ始まる。時間無制限で、挑戦は 16:00 まで。横持ちで組みます。", "Starts as soon as you press. No time limit; the try runs until 16:00. You build it in landscape.")) : t ? tr("横持ちで組みます。", "You build it in landscape.") : two ? tr("押すとお題の MOD が開き、時間が動き出す (ハード 75 分・初心者は 16:00 まで)。ページを閉じても止まらない。挑戦はコースごとに 1 日 1 回。横持ちで組みます。", "Pressing reveals the target mods and starts the clock (Hard 75 min, Beginner until 16:00). Closing the page doesn't stop it. One try per course per day. You build it in landscape.") : tr("押すとお題の MOD が開き、1 時間が動き出す。ページを閉じても止まらない。挑戦は 1 日 1 回。横持ちで組みます。", "Pressing reveals the target mods and starts 1 hour. Closing the page doesn't stop it. One try per day. You build it in landscape.") }}</p>
        <p v-else-if="!(words && pcOn && !t && action)" data-daily-pc-only class="text-[14px] opacity-80">{{ tr("挑戦は幅の広い画面 (PC) で", "Open on a wider screen (PC) to take the challenge") }}</p>
        <!-- スマホも提出の記録の行のすぐ下にシェア (PC と同じ並び、11-11 オーナー「シェアはやっぱこの画面だな」) -->
        <p v-if="t?.submitted && t.best" data-daily-solved class="mt-2 text-[14px]">{{ tr(`提出済み: 完成 1 個あたり ${t.best.cost} 神 (完成率 ${t.best.rate}%)`, `Submitted: ${t.best.cost} div per finished item (${t.best.rate}% finished)`) }}</p>
        <p v-else-if="t?.submitted && t.last" class="mt-2 text-[14px] opacity-80">{{ zeroOn ? tr(`提出済み: 完成なし (完成率 ${t.last.rate}%)`, `Submitted: nothing finished (${t.last.rate}% finished)`) : tr(`順位に載らない記録: 完成率 ${t.last.rate}%`, `Not ranked: ${t.last.rate}% finished`) }}</p>
        <a v-if="share" data-daily-hero-share :href="share.web" target="_blank" rel="noopener" class="g-btn mt-2 self-start" @click="sendDailyShare($event, share, topic.id)">{{ tr("X でシェア", "Share on X") }}</a>
      </template>
      <template v-else>
        <p v-if="words && !t && today && action" data-daily-before-note class="daily-sub daily-before-note">{{ beforeNote }}</p>
        <div v-if="action" class="daily-start-row">
          <button type="button" class="g-btn-red daily-start" data-daily-start :data-daily-next="action.next ? next : undefined" :data-daily-done="(over && !action.next) || undefined" :disabled="over && !action.next" @click="start"><span>{{ action.label }}</span><small v-if="action.sub" class="daily-start-sub" data-daily-start-left>{{ action.sub }}</small></button>
          <!-- 続けられる間は横に諦める (D-37f、帯と同じ窓) -->
          <button v-if="going" type="button" class="g-btn daily-start-giveup" data-daily-hero-giveup @click="giving = true">{{ tr("諦める", "Give up") }}</button>
        </div>
        <!-- 2 つ目のコースの下の 1 行と、締めた時の訳 (D-39f ①②) -->
        <p v-if="action?.next" data-daily-next-note class="daily-sub">{{ next === "hard" ? tr("押すとすぐ 75 分が動き出す。", "The 75 minutes start as soon as you press.") : tr("押すとすぐ始まる。時間無制限で、挑戦は 16:00 まで。", "Starts as soon as you press. No time limit; the try runs until 16:00.") }}</p>
        <p v-else-if="over && next && !nextOpen" data-daily-next-closed class="daily-sub">{{ next === "hard" ? tr(`ハードは ${CLOSE_TEXT.hard} で締めた。`, `Hard closed at ${CLOSE_TEXT.hard}.`) : tr(`初心者は ${CLOSE_TEXT.easy} で締めた。`, `Beginner closed at ${CLOSE_TEXT.easy}.`) }}</p>
        <template v-if="two && done.length">
          <template v-for="(x, i) in done" :key="x.startedAt">
            <p data-daily-solved class="mt-2 text-[14px]" :class="{ 'opacity-80': !x.best }">{{ x.best ? tr(`${courseName(x)}で提出済み: 完成 1 個あたり ${x.best.cost} 神 (完成率 ${x.best.rate}%)`, `${courseName(x)} submitted: ${x.best.cost} div per finished item (${x.best.rate}% finished)`) : tr(`${courseName(x)}で提出済み: 完成なし (完成率 ${x.last?.rate ?? 0}%)`, `${courseName(x)} submitted: nothing finished (${x.last?.rate ?? 0}% finished)`) }}</p>
            <a v-if="shares[i]" data-daily-hero-share :href="shares[i]!.web" target="_blank" rel="noopener" class="g-btn mt-2 self-start" @click="sendDailyShare($event, shares[i]!, topic.id)">{{ tr("X でシェア", "Share on X") }}</a>
          </template>
        </template>
        <p v-if="!t && closed" data-daily-closed class="daily-sub">{{ tr("この日は締めた。お題と順位は見られるが、挑戦はできない。", "This day is closed. You can see the challenge and ranking, but not take it.") }}</p>
        <p v-else-if="!t && today && !action" data-daily-closed class="daily-sub">{{ two ? tr(`今日のスタートは締めた (ハード ${CLOSE_TEXT.hard}・初心者 ${CLOSE_TEXT.easy})。次のお題は 16:00。`, `Today's start has closed (Hard ${CLOSE_TEXT.hard}, Beginner ${CLOSE_TEXT.easy}). The next challenge opens at 16:00.`) : tr("今日のスタートは 14:50 で締めた。次のお題は 16:00。", "Today's start closed at 14:50. The next challenge opens at 16:00.") }}</p>
        <template v-else-if="!t && words" />
        <p v-else-if="!t && two" class="daily-sub">{{ tr("押すとお題の MOD が開き、時間が動き出す (ハード 75 分・初心者は 16:00 まで)。ページを閉じても止まらない。挑戦はコースごとに 1 日 1 回。", "Pressing reveals the target mods and starts the clock (Hard 75 min, Beginner until 16:00). Closing the page doesn't stop it. One try per course per day.") }}</p>
        <p v-else-if="!t" class="daily-sub">{{ tr("押すとお題の MOD が開き、1 時間が動き出す。ページを閉じても止まらない。挑戦は 1 日 1 回。", "Pressing reveals the target mods and starts 1 hour. Closing the page doesn't stop it. One try per day.") }}</p>
        <template v-else-if="two" />
        <p v-else-if="t.ended && !t.submitted && !t.last" data-daily-gave-up class="daily-sub">{{ tr("今日の挑戦は諦めた。次のお題は 16:00。", "You gave up today's challenge. The next one opens at 16:00.") }}</p>
        <p v-else-if="t.best" data-daily-solved class="mt-2 text-[14px]">{{ tr(`提出済み: 完成 1 個あたり ${t.best.cost} 神 (完成率 ${t.best.rate}%)`, `Submitted: ${t.best.cost} div per finished item (${t.best.rate}% finished)`) }}</p>
        <p v-else-if="t.last" class="mt-2 text-[14px] opacity-80">{{ zeroOn ? tr(`提出済み: 完成なし (完成率 ${t.last.rate}%)`, `Submitted: nothing finished (${t.last.rate}% finished)`) : tr(`順位に載らない記録: 完成率 ${t.last.rate}%`, `Not ranked: ${t.last.rate}% finished`) }}</p>
        <a v-if="share && !two" data-daily-hero-share :href="share.web" target="_blank" rel="noopener" class="g-btn mt-2 self-start" @click="sendDailyShare($event, share, topic.id)">{{ tr("X でシェア", "Share on X") }}</a>
      </template>
    </div>
    <DailyRank :topic="topic" @course="rankCourse = $event" />
    <DailyCourseAsk v-if="choosing" :topic="topic" :open="choosing" :now="now" @close="choosing = false" @pick="picked" />
    <DailyNick v-if="asking" @done="asking = false; go()" @close="asking = false" />
    <DailyGiveUpAsk v-if="going" :id="topic.id" :open="giving" :dev="!!devT" @close="giving = false" @done="giving = false" />
  </section>
</template>
