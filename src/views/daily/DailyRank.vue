<!-- DailyRank.vue — お題の順位 (D-50)。行を押すとその人のレシピをシミュで開く (D-50b)。今日の分は、今日まだ挑戦できる人には先に「見ると諦めた扱い」の窓を通す (D-50c) -->
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import { canEditNote, canStillTry, getTry, leftMs, myNick, rankByScore, rankOf, SOLVE_RATE, tryOfCourse, twoOn, type DailyRankRow, type DailyTopic } from "./daily-api";
import { BAND_RATE_MIN } from "./daily-band";
import DailyBandTip from "./DailyBandTip.vue";
import { scoreOf, squaredDay } from "./daily-score";
import { usePhone } from "../../utils/use-phone";
import { useRankRecipe } from "./daily-open";
import DailyName from "./DailyName.vue";
import DailyNick from "./DailyNick.vue";
import DailyPeekAsk from "./DailyPeekAsk.vue";
import DailyNoteEdit from "./DailyNoteEdit.vue";
import DailyTurnout from "./DailyTurnout.vue";
import DailyRankTabs from "./DailyRankTabs.vue";
import { flag } from "../../web/release-flags";
import { courseOfTry, courseTopic, hasEasy, lastCourse, rememberViewed, viewedCourse, type Course } from "./daily-course";

/** home = デイリーのホームの今日のお題の順位 (「諦めて順位を見る」はここだけ、D-37b2) */
const props = defineProps<{ topic: DailyTopic; home?: boolean }>();
/** 見ているコース (D-50k)。最初は自分の挑戦のコース、まだ始めていなければこの端末で最後に選んだコース (D-39d) */
const course0 = ref<Course>(viewedCourse() ?? (getTry(props.topic.id) ? courseOfTry(getTry(props.topic.id)) : lastCourse())); // 前回見ていたコースが先 (D-39k、スイッチ dailyCourseMemo)
const course = computed<Course>({ get: () => course0.value, set: (c) => { course0.value = c; rememberViewed(c); } });
const tabs = computed(() => hasEasy(props.topic));
const cur = computed<Course>(() => (tabs.value ? course.value : "hard"));
/** 見ているコースを上 (お題の顔の見本のカード) へ知らせる (D-37e6、オーナー 12-02「ハードランキングとかみるとき見本が初心者見本とかだからそろえて」) */
const emit = defineEmits<{ course: [c: Course] }>();
watch(cur, (c) => emit("course", c), { immediate: true });
/** 数・参加の数・諦めた人・締めた日の狙いはそのコースの物 */
const view = computed(() => courseTopic(props.topic, cur.value));
const rows = computed(() => rankOf(props.topic.id, cur.value).slice(0, 10));
/** スコアで並べる日 (D-02b)。列はスコアを一番右に足し、スマホは時間の列を外す (名前を潰さない) */
const score = computed(() => rankByScore(props.topic.id));
const sq = computed(() => squaredDay(props.topic.id));
const pw = computed(() => (sq.value ? "²" : ""));
const phone = usePhone();
const showTime = computed(() => !(score.value && phone.value));
const noteSide = computed(() => !phone.value);
const noteWide = computed(() => phone.value);
/** 提出の後から一言を足す・直す・消す (D-35e): 今日のお題で自分の行が表にある時だけ、表の下に 1 つ */
const noteOpen = ref(false);
const myNote = computed(() => rows.value.find((r) => r.me)?.note ?? "");
const noteEditable = computed(() => canEditNote(props.topic.id, Date.now(), cur.value) && rows.value.some((r) => r.me));
/** 挑戦前・挑戦中のぼかし (D-50): 今日のお題でまだ始めていない人と、始めてまだ終えていない人 (D-50、11-16 オーナー「ここモザイクかけてくれ」) は順位と名前だけ。数は画面に置かず仮の字をぼかす */
/** 2 コース (D-39f ⑤) はタブのコースごと: そのコースを終えた (提出・諦め・時間切れ) 人には、もう片方のコースが残っていてもそのコースの数字を見せる (11-26 オーナー「ハードクリアしたらハードのランキングは見れないといけない」) */
const courseOpen = (): boolean => { const t = tryOfCourse(props.topic.id, cur.value); return !t || (!t.ended && leftMs(t) > 0); };
const veiled = computed(() => score.value && !closed.value && (twoOn() ? courseOpen() : !getTry(props.topic.id) || canStillTry(props.topic.id)));
const num = (real: string, fake: string): string => (veiled.value ? fake : real);
/** 締めた日 (狙いが見える日) か。行はいつも押せる。自分の行は窓なし・諦めの扱いもなしで開く (D-50c、11-11 オーナー「あと自分のレシピクリックして見れないじゃん」) */
const closed = computed(() => !!props.topic.aims);
const canOpen = (_me?: boolean): boolean => true;
const mins = (ms: number): string => tr(`${Math.round(ms / 60_000)} 分`, `${Math.round(ms / 60_000)}m`);
const { busy, failed, open } = useRankRecipe();
/** 1 個あたりの数の吹き出し (D-50l): 幅のある行は幅、完成率 80% 未満は「出しません」。伏せ字・開いている最中・数の無い行 (—) は無し */
const tipOf = (r: DailyRankRow): "band" | "low" | null => (veiled.value || busy.value === r.name || r.rate < SOLVE_RATE ? null : r.rate < BAND_RATE_MIN ? "low" : r.band ? "band" : null);
const costText = (r: DailyRankRow): string => (busy.value === r.name ? tr("開いている", "Opening") : num(r.rate >= SOLVE_RATE ? `${r.cost} ${tr("神", "div")}` : "—", `000.0 ${tr("神", "div")}`));
/** 窓を出している名前 (D-50c) と、名前を決めてから窓へ進む名前 (諦めの印は名前に置く、D-51) */
const peekName = ref<string | null>(null);
const nickFor = ref<string | null>(null);
/** (D-50c ②) 2 コースの日は窓と諦めをタブのコースごと: そのコースを終えた人は窓なしで開き、もう片方のコースは残る (オーナー 11-27「ア」) */
const peekCourse = computed<Course | null>(() => (twoOn() && tabs.value ? cur.value : null));
function press(name: string, me?: boolean): void {
  const still = canStillTry(props.topic.id) && (!peekCourse.value || courseOpen());
  if (me || !still) { void open(props.topic.id, name, props.topic.day, cur.value); return; }
  if (!myNick() && !getTry(props.topic.id)) { nickFor.value = name; return; }
  peekName.value = name;
}
/**
 * 「諦めて順位を見る」(D-37b2、スイッチ dailyGiveRank、オーナー 12-09「レシピに飛ぶからちょっと使いづらい時ある」): ぼかしている今日の表の上のボタン。
 * 置くのはデイリーのホームの順位だけ (お題のページには出さない。オーナー 12-09「デイリーのホーム画面に設置するだけ…始めなくても諦めれるから」)。始めていない人も押せる。
 * レシピを見る前の窓 (D-50c) と同じ諦め (タブのコースごと・名前が無ければ先に決める) で、終えたらその場でぼかしが外れる (レシピは開かない)
 */
const rankOn = flag("dailyGiveRank");
const rankAsk = ref(false);
const nickRank = ref(false);
function pressRank(): void {
  if (!myNick() && !getTry(props.topic.id)) { nickRank.value = true; return; }
  rankAsk.value = true;
}
function peeked(): void {
  const name = peekName.value;
  peekName.value = null;
  if (name) void open(props.topic.id, name, props.topic.day, cur.value);
}
</script>

<template>
  <div data-daily-rank class="min-w-0">
    <!-- 題は短く、数え方は横の説明 (狭い幅では次の行へ回る。題は 1 行の字なので長いと右が切れた、11-11 ブラック 82) -->
    <div class="g-sec-head"><h3 class="g-sec-title">{{ score ? tr("スコアの順位", "Score ranking") : tr("一番安く作った人", "Cheapest crafts") }}</h3><span v-if="score" class="g-sec-sub" data-daily-rank-how>{{ tr(`費用 ÷ 完成率${pw}、小さいほど上`, `cost ÷ finish rate${pw}, lower is better`) }}</span></div>
    <DailyRankTabs v-if="tabs" v-model="course" :topic="topic" />
    <DailyTurnout :topic="view" where="head" :closed="closed" :veiled="veiled" />
    <p v-if="score" class="daily-rank-what" data-daily-rank-score-what>{{ closed ? tr(`${topic.day} のお題の順位。費用は完成 1 個あたり`, `Ranking for ${topic.day}. Cost is per finished item`) : tr("今日のお題の順位。費用は完成 1 個あたり", "Today's ranking. Cost is per finished item") }}</p>
    <p v-else class="daily-rank-what">{{ closed ? tr(`${topic.day} のお題の順位。完成 1 個あたりの費用の安い順`, `Ranking for ${topic.day}: cheapest per finished item first`) : tr("今日のお題の順位。完成 1 個あたりの費用の安い順", "Today's ranking: cheapest per finished item first") }}</p>
    <template v-if="rows.length">
      <p v-if="rankOn && home && veiled && canStillTry(topic.id)" class="mb-2"><button type="button" class="g-btn sm" data-daily-rank-giveup @click="pressRank">{{ tr("諦めて順位を見る", "Give up and see ranking") }}</button></p>
      <p class="daily-cols" aria-hidden="true"><span class="flex-1">{{ tr("名前", "Name") }}</span><span v-if="showTime" class="w-12 daily-rank-time">{{ tr("時間", "Time") }}</span><span class="w-10">{{ tr("完成率", "Done") }}</span><span class="w-16" :class="{ 'daily-rank-cost': score }" :title="tr('完成 1 個あたりの費用', 'Cost per finished item')">{{ tr("1 個あたり", "Per item") }}</span><span v-if="score" class="w-14" :title="tr(`1 個あたりの費用 ÷ 完成率${pw}。小さいほど上`, `Cost per item ÷ finish rate${pw}. Lower is better`)">{{ tr("スコア", "Score") }}</span><span class="daily-rank-views" :title="tr('このレシピを開いた人の数', 'People who opened this recipe')">{{ tr("閲覧", "Views") }}</span></p>
      <ol>
        <li v-for="(r, i) in rows" :key="r.name" class="daily-rank-row" data-daily-rank-row :class="r.me ? 'me' : ''">
          <component :is="canOpen(r.me) ? 'button' : 'div'" :type="canOpen(r.me) ? 'button' : undefined" class="daily-rank-in" :class="canOpen(r.me) ? 'link' : ''" :disabled="canOpen(r.me) && !!busy" :data-daily-rank-open="canOpen(r.me) ? r.name : undefined"
            :title="canOpen(r.me) ? tr(`${r.name} のレシピをシミュレーターで開く`, `Open ${r.name}'s recipe in the Simulator`) : undefined" @click="canOpen(r.me) && press(r.name, r.me)">
            <span class="daily-place">{{ i + 1 }}</span>
            <DailyName v-if="!r.note || noteWide" class="flex-1" :class="{ 'daily-rank-name1': noteWide && r.note }" :name="r.name" :mark="r.mark" />
            <span v-else class="daily-rank-who flex-1" :class="{ side: noteSide }"><DailyName :name="r.name" :mark="r.mark" /><small class="daily-rank-note" data-daily-rank-note :class="{ 'daily-veiled': veiled }" :title="veiled ? undefined : r.note">{{ tr("「", "“") }}{{ veiled ? tr("ひとことはまだ見えない", "Hidden for now") : r.note }}{{ tr("」", "”") }}</small></span>
            <span v-if="showTime" class="daily-num w-12 daily-rank-time" :class="{ 'daily-veiled': veiled }">{{ num(mins(r.ms), tr("00 分", "00m")) }}</span>
            <span class="daily-num w-10" :class="{ 'daily-veiled': veiled }">{{ num(`${r.rate}%`, "00%") }}</span>
            <component :is="score ? 'span' : 'b'" class="daily-num w-16" :class="[score ? 'daily-rank-cost' : 'daily-points', { 'daily-veiled': veiled }]"><DailyBandTip v-if="tipOf(r)" :band="r.band" :low="tipOf(r) === 'low'">{{ costText(r) }}</DailyBandTip><template v-else>{{ costText(r) }}</template></component>
            <b v-if="score" class="daily-num daily-points w-14" data-daily-rank-score :class="{ 'daily-veiled': veiled }">{{ num(String(scoreOf(r.cost, r.rate, sq) ?? "—"), "000.0") }}</b>
            <span class="daily-num daily-rank-views" data-daily-rank-views :class="{ 'daily-veiled': veiled }">{{ num(r.views ? String(r.views) : "—", "00") }}</span>
            <!-- スマホの形の幅は一言を行の 2 行目に、行の幅いっぱい・2 行まで (D-35e2) -->
            <small v-if="noteWide && r.note" class="daily-rank-note wide" data-daily-rank-note :class="{ 'daily-veiled': veiled }" :title="veiled ? undefined : r.note">{{ tr("「", "“") }}{{ veiled ? tr("ひとことはまだ見えない", "Hidden for now") : r.note }}{{ tr("」", "”") }}</small>
          </component>
        </li>
      </ol>
      <p v-if="noteEditable" class="daily-rank-note-edit"><button type="button" class="g-btn" data-daily-note-open @click="noteOpen = true">{{ myNote ? tr("ひとことを直す", "Edit your note") : tr("ひとことを書く", "Add a note") }}</button></p>
      <p v-if="failed" data-daily-rank-fail class="mt-1 text-[13px] text-[var(--exile-color-signal-down)]">{{ tr(`${failed} のレシピを開けなかった (ツリーが残っていない)`, `Couldn't open ${failed}'s recipe (no tree saved)`) }}</p>
      <p class="mt-2 text-[13px] opacity-70">{{ closed ? tr("行を押すと、その人のレシピをシミュレーターで開く (写しなので元は変わらない)", "Click a row to open that recipe in the Simulator (a copy; the original stays)") : tr("行を押すとその人のレシピを開く。今日まだ挑戦できる時は、見ると今日の挑戦は諦めた扱いになる", "Click a row to open that recipe. If you can still take today's challenge, viewing it counts as giving up") }}</p>
    </template>
    <p v-else class="text-[14px] opacity-70">{{ closed ? tr("この日は順位に載った人がいない。", "No one was ranked this day.") : tr("まだ誰も提出していない。最初の 1 人になれる。", "No one has submitted yet. You can be the first.") }}</p>
    <DailyTurnout :topic="view" where="list" :closed="closed" :veiled="veiled" />
    <DailyPeekAsk :id="topic.id" :name="peekName" :course="peekCourse" @close="peekName = null" @done="peeked" />
    <DailyNoteEdit :id="topic.id" :open="noteOpen" :course="cur" @close="noteOpen = false" />
    <DailyPeekAsk v-if="rankOn && home" :id="topic.id" :name="null" :rank="rankAsk" :course="peekCourse" @close="rankAsk = false" @done="rankAsk = false" />
    <DailyNick v-if="nickRank" @done="nickRank = false; rankAsk = true" @close="nickRank = false" />
    <DailyNick v-if="nickFor" @done="peekName = nickFor; nickFor = null" @close="nickFor = null" />
  </div>
</template>
