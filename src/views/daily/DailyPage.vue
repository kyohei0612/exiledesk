<!--
  DailyPage.vue — デイリークラフトチャレンジのページ (設計図 docs/spec/daily.md)。入口・URL・題は web/page.ts、ここは dailyPage を読んで出し分けるだけ。
  ページは 5 枚: 一覧 ?page=daily / お題 ?page=daily&q=<id> / 投稿 ?page=daily&q=post / 皮の見比べ ?page=daily&q=skins / 挑戦 ?page=daily-start&q=<id> (URL は仮、D-90)。
  見た目は皮 (skin/skin.ts) の変数を一番外の要素に渡すだけ。その日の皮は日付で回り、見比べで押すと開発の間だけ替わる (D-60)
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from "vue";
import "./daily-skin.css";
import "./look.css";
import "./daily-forge.css";
import { tr } from "../../i18n/lang";
import { dailyPage } from "../../state/web-page";
import { jaTypeName } from "../../i18n/item-names-ja";
import { closeDailyPage } from "../../web/page";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import { pageZoom } from "../../utils/zoom";
import { isPhoneWidth } from "../../utils/use-phone";
import { squaredDay } from "./daily-score";
import { daily, dayNoOf, HARD_MIN, getTry, myAwards, myNick, myTitlePick, refreshDaily, setTitlePick, SLOT_NAMES, todayId, topicOfId, tryOfCourse, twoOn, untilRefresh, weekBoard, yesterdayTop, type DailyBoxItem, type DailyTopic } from "./daily-api";
import { myBox } from "./daily-box-api";
import { CLOSE_OF, CLOSE_TEXT } from "./daily-time";
import { flag, type Flag } from "../../web/release-flags";
import WebFooter from "../../web/WebFooter.vue";
import { baseArt } from "../../components/art/base-art";
import { dropRecipeHash, goDaily, seatListUnder, useRankRecipe } from "./daily-open";
import { DAILY_SKIN_KEY, skinById, skinOfDay, skinVars } from "./skin/skin";
import DailyHero from "./DailyHero.vue";
import DailyName from "./DailyName.vue";
import DailyPlay from "./DailyPlay.vue";
import DailyPost from "./DailyPost.vue";
import DailySkins from "./DailySkins.vue";
import DailyPast from "./DailyPast.vue";
import { isDayId, isPastDay, loadPastDay, past } from "./daily-past";
import { genesisWhy } from "./daily-check";
import { dailyMaint } from "./daily-maint";
import DailyMaint from "./DailyMaint.vue";
import DailyRankTabs from "./DailyRankTabs.vue";
import { courseOfTry, courseTopic, hasEasy, lastCourse, rememberViewed, viewedCourse, type Course } from "./daily-course";

/** 今週のお題の各日に「n 人挑戦」(D-50g)。新しいサーバーは始める前の諦めを除いた数 (turnout.tried)、古いサーバーは行の数 (tries) */
const triedOf = (t: DailyTopic): number => t.turnout?.tried ?? t.tries;

const view = computed(() => dailyPage.value?.view ?? "list");
const q = computed(() => dailyPage.value?.q ?? null);
const post = computed(() => view.value === "detail" && (q.value === "post" || q.value === "post-emu"));
/** 投稿の中のエミュ (D-12)。中はエミュのタブと全く同じ見た目にするので、この間は外枠からデイリーの皮を外す (皮の枠の絵が中のエミュの面に重なり、工程と MOD 一覧の見出しを潰していた。オーナー 11-12「この投稿ページはエミュと全く同じデザインで作っておk」) */
const postEmu = computed(() => view.value === "detail" && q.value === "post-emu");
const skins = computed(() => view.value === "detail" && q.value === "skins");
/** 過去のお題の一覧 (D-50m) */
const pastList = computed(() => view.value === "detail" && q.value === "past");
// メンテナンス中はデイリーの画面の中身をメンテナンス中に替える (D-104)。どの入口から来ても同じ。開いたままの画面も秒の時計で替わる
const maint = ref(dailyMaint());
// 挑戦の URL を直に開いた時は戻るで一覧へ (D-37k)
if (!maint.value) seatListUnder();
// 順位のレシピから戻った時に #recipe= を残さない (D-50b)
onMounted(dropRecipeHash);

/** 一覧の読み直しの合図 (称号を選んだ時) */
const stamp = ref(0);
const now = ref(Date.now());
const timer = setInterval(() => { now.value = Date.now(); maint.value = dailyMaint(); }, 1000);
onBeforeUnmount(() => clearInterval(timer));
/** 日が替わる (16:00) までは同じ棚。秒ごとに組み直さない */
const dayNo = computed(() => dayNoOf(now.value));
/** 一覧はサーバー (GET /daily.json) から。開いた時・ページを移った時・16:00 を越えた時に読み直す */
watch([dayNo, () => dailyPage.value?.view], () => void refreshDaily(), { immediate: true });
const week = computed(() => weekBoard(jaTypeName));
const today = computed(() => week.value.find((x) => x.today)?.t ?? null);
/** 「締め切りまで」に乗せた時の説明 (D-39e): 時刻は表 COURSE_CLOCK から、初心者の無い日はハードだけ (監査 12-26 L13) */
const closeTitle = computed((): string => {
  if (!twoOn()) return tr(`スタートは毎日 ${CLOSE_TEXT.one} まで`, `Starts close daily at ${CLOSE_TEXT.one} JST`);
  return hasEasy(today.value) ? tr(`スタートは ハード ${CLOSE_TEXT.hard}・初心者 ${CLOSE_TEXT.easy} まで`, `Starts close at ${CLOSE_TEXT.hard} (Hard) / ${CLOSE_TEXT.easy} (Beginner) JST`) : tr(`スタートは ハード ${CLOSE_TEXT.hard} まで (今日は初心者なし)`, `Starts close at ${CLOSE_TEXT.hard} (Hard) JST (no Beginner today)`);
});
/** 一覧の頭の説明の ² (今日のお題が新式の日から、D-02b) */
const pw = computed(() => (squaredDay(todayId()) ? "²" : ""));
const topic = computed(() => (q.value ? topicOfId(jaTypeName, q.value) : null));
// 今週の外の締めた日は 1 日分を読みに行く (D-50m)。今週の一覧を読んだ後に見る (今週の日を二重に読まない)
watch([q, () => daily.remote], () => { if (daily.remote && isDayId(q.value) && !topic.value) void loadPastDay(q.value); }, { immediate: true });
/** お題のページの戻る口: 過去のお題の一覧から来た日は一覧の過去のお題へ */
const fromPast = computed(() => !!topic.value && isPastDay(topic.value.id));
const solved = (t: DailyTopic): boolean => !!getTry(t.id)?.best;
const box = computed(() => myBox().filter((b) => b.status !== "used"));
const boxWhy = (b: DailyBoxItem): string => (b.why === "no-mods" ? tr("お題にできる MOD が無い", "No usable mods") : b.why === "not-full" ? tr("MOD の数がそのベースの上限の合計に届かない", "Fewer mods than the base allows") : b.why === "bad-word" ? tr("名前か一言に使えない言葉がある", "The name or note has a banned word") : b.why === "genesis-2" ? genesisWhy() : b.why === "no-normal" ? tr("ジュエルはお題にできない (ノーマルの無いベース。デイリーは白い品から始める)", "Jewels can't be daily topics (no normal rarity; the daily starts from a plain base)") : b.why ?? "");
const boxText = (b: DailyBoxItem): string =>
  b.status === "ok" ? tr("箱の中。選ばれた日の 16:00 に出る", "In the box. It goes out at 16:00 on the day it's picked")
  : b.status === "wait" ? tr("箱に入った。毎朝 9:00 に確かめる", "In the box. Checked at 9:00 JST each morning")
  : tr(`落ちた: ${boxWhy(b)}`, `Rejected: ${boxWhy(b)}`);
const nick = computed(() => myNick());
/** 卓の右 = 昨日の上位 3 人と札 (D-60d) */
const top3 = computed(() => yesterdayTop());
/** 昨日の上位がどの品の順位か (D-50b) */
const yTopic = computed(() => (daily.remote ? topicOfId(jaTypeName, daily.remote.yesterday) : null));
const rec = useRankRecipe();

/** 2 コース (D-39e) は最後に始められるコースの締め切り (初心者のある日は 15:00・無い日はハードの 14:45) */
const lastClose = computed(() => (twoOn() ? CLOSE_OF[daily.remote?.week.find((d) => d.today)?.t?.easyN ? "easy" : "hard"] : undefined));
const left = computed(() => untilRefresh(now.value, lastClose.value));
const hm = (ms: number): string => { const m = Math.floor(ms / 60_000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };

/** 自分の称号と札の選び (D-54)。空 = 一番格上 */
const awards = computed(() => { void stamp.value; void dayNo.value; return nick.value ? myAwards() : []; });
const pick = computed({ get: () => { void stamp.value; return myTitlePick() ?? ""; }, set: (v: string) => void setTitlePick(v || null).then(() => stamp.value++) });

/** 今週の棚: 月〜日の 7 枠。来ていない日は曜日の部位だけ出す (D-05・D-60d) */
const WD: readonly (readonly [string, string])[] = [["月", "Mon"], ["火", "Tue"], ["水", "Wed"], ["木", "Thu"], ["金", "Fri"], ["土", "Sat"], ["日", "Sun"]];
const slots = computed(() => week.value.map((d) => ({ ...d, label: `${tr(...WD[d.wd]!)} ${d.md}`, part: SLOT_NAMES[d.wd]! })));
/** 今週の棚のコースのタブ (D-39i): 初心者のある日が今週に 1 つでもある時だけ。最初は今日の挑戦のコース、無ければ最後に選んだコース。押しても lastCourse は書かない (見るだけ) */
const weekTabs = computed(() => week.value.some((d) => hasEasy(d.t)));
const weekPicked = ref<Course | null>(null);
const weekCourse = computed<Course>({
  get: () => (weekTabs.value ? weekPicked.value ?? viewedCourse() ?? (today.value && getTry(today.value.id) ? courseOfTry(getTry(today.value.id)) : lastCourse()) : "hard"),
  set: (c) => { weekPicked.value = c; rememberViewed(c); },
});
/** 棚の 1 日の数と ✓ (タブの無い時は今の本番の形)。初心者のタブで初心者の無い日は none */
const tileOf = (t: DailyTopic): { none: boolean; mods: number; tried: number | undefined; done: boolean } => {
  if (!weekTabs.value) return { none: false, mods: t.modCount, tried: triedOf(t), done: solved(t) };
  const c = weekCourse.value;
  if (c === "easy" && !hasEasy(t)) return { none: true, mods: 0, tried: undefined, done: false };
  return { none: false, mods: courseTopic(t, c).modCount, tried: c === "easy" ? t.turnoutEasy?.tried : triedOf(t), done: !!tryOfCourse(t.id, c)?.best };
};

/** 1 ページ目は PC で窓の高さいっぱいの 1 枚 (スクロールさせない)。足りない窓ではページが伸びる */
const board = ref<HTMLElement | null>(null);
const boardH = ref(0);
/** 頁の倍率 (1280〜1440 で 0.85)。小さい字を見た目 12px より下げない CSS の --daily-z (D-50j、スイッチ dailyWrap) */
const pageZ = ref(1);
function fitBoard(): void {
  const el = board.value;
  pageZ.value = pageZoom();
  if (!el || isPhoneWidth()) { boardH.value = 0; return; }
  const z = pageZoom();
  boardH.value = Math.floor(innerHeight / z - (el.getBoundingClientRect().top + window.scrollY) / z - 20);
}
watch(board, () => void nextTick(fitBoard));
onMounted(() => window.addEventListener("resize", fitBoard));
onBeforeUnmount(() => window.removeEventListener("resize", fitBoard));

/** その日の皮 (D-60a)。見比べで押した皮は開発の間だけ優先 */
const SKIN_KEY = "exiledesk.daily.skin";
const picked = ref((() => { try { return localStorage.getItem(SKIN_KEY); } catch { return null; } })());
watch(picked, (v) => { try { if (v) localStorage.setItem(SKIN_KEY, v); else localStorage.removeItem(SKIN_KEY); } catch { /* 覚えられなくても使える */ } });
const skin = computed(() => skinById(picked.value) ?? skinOfDay(dayNo.value));
/** 今の皮の id を下に渡す (X シェアのカードの色、D-38) */
provide(DAILY_SKIN_KEY, computed(() => skin.value.id));
</script>

<template>
  <DailyMaint v-if="maint" />
  <section v-else data-daily-page :data-skinned="postEmu ? null : ''" :data-daily-skin="postEmu ? null : skin.id" :data-daily-view="post ? 'post' : skins ? 'skins' : view" class="daily-root min-w-0 flex-1" :style="postEmu ? undefined : { ...skinVars(skin), '--daily-z': String(pageZ) }">
    <DailyPlay v-if="view === 'start' && topic" :key="topic.id" :topic="topic" />
    <template v-else>
      <ModeTabs class="mb-3" :active="null" @pick="closeDailyPage" />
      <!-- 遊び方の 1 行 (D-10c)。告知なしで来た人にも何の所か分かるように、一覧の頭だけ -->
      <p v-if="view === 'list' && daily.remote" data-daily-how class="daily-how">{{ twoOn() ? tr(`毎日 16:00 に替わるお題を、シミュレーターのツリーに組む (ハード ${HARD_MIN} 分・初心者は時間無制限)。スコア (費用 ÷ 完成率${pw}) が小さいほど上位`, `A new challenge every day at 16:00 JST: build its tree in the Simulator (Hard ${HARD_MIN} min, Beginner no time limit). The lower the score (cost ÷ finish rate${pw}), the higher you rank`) : tr("毎日 16:00 に替わるお題を、1 時間でシミュレーターのツリーに組む。スコア (費用 ÷ 完成率" + pw + ") が小さいほど上位", "A new challenge every day at 16:00 JST: build its tree in the Simulator within an hour. The lower the score (cost ÷ finish rate" + pw + "), the higher you rank") }}</p>
      <DailyPost v-if="post" :in-emu="q === 'post-emu'" />
      <template v-else-if="skins">
        <p class="daily-clock">{{ tr(`今の皮: ${skin.ja}。押すと替わる。`, `Current skin: ${skin.en}. Click to switch.`) }} <button type="button" class="underline inline-block py-1 -my-1" data-daily-skin-auto @click="picked = null">{{ tr("日替わりに戻す", "Back to daily rotation") }}</button></p>
        <DailySkins @pick="(id) => (picked = id)" />
        <button type="button" class="g-btn m-4" data-ui="daily-skins-list" @click="goDaily({ view: 'list' })">{{ tr("一覧へ", "To the list") }}</button>
      </template>
      <DailyPast v-else-if="pastList" />
      <p v-else-if="!daily.remote && daily.failed" data-daily-offline class="daily-note">{{ tr("サーバーにつながらない。少し待ってからもう一度読む。", "Couldn't reach the server. Wait a moment and reload.") }} <button type="button" class="g-btn sm" data-daily-retry @click="refreshDaily()">{{ tr("もう一度読む", "Reload") }}</button></p>
      <p v-else-if="!daily.remote" class="daily-note">{{ tr("読み込み中", "Loading") }}</p>
      <p v-else-if="view === 'list' && !today" data-daily-none class="daily-note">{{ tr("今日のお題を組めなかった。次のお題は 16:00。", "Today's challenge couldn't be built. The next one opens at 16:00 JST.") }}</p>
      <div v-else-if="view === 'list'" ref="board" class="g-panel daily-board" :style="boardH ? { minHeight: `${boardH}px` } : {}">
        <DailyHero v-if="today" :topic="today" today home :now="now" />
        <div data-daily-clock class="daily-clock">
          <p><span :title="tr('毎日 16:00 に替わる', 'Changes daily at 16:00 JST')">{{ tr(`次のお題まで ${hm(left.next)}`, `Next challenge in ${hm(left.next)}`) }}</span><span data-daily-close :title="closeTitle">{{ left.close ? tr(`締め切りまで ${hm(left.close)}`, `Start closes in ${hm(left.close)}`) : tr("今日のスタートは締めた", "Today's start is closed") }}</span></p>
          <p><span v-if="nick" data-daily-me>{{ tr("名前:", "Name:") }} <DailyName :name="nick.name" :stamp="stamp" /></span>
            <label v-if="awards.length" data-daily-title-pick>{{ tr("札:", "Title:") }} <select v-model="pick" class="g-input sm" data-ui="daily-title-pick"><option value="">{{ tr("一番格上", "Highest") }}</option><option v-for="a in awards" :key="a.id" :value="a.id">{{ tr(a.ja, a.en) }}{{ a.retired ? tr(" (昔の称号)", " (retired)") : "" }}</option></select></label><button type="button" class="underline inline-block py-1 -my-1" data-daily-skins-open @click="goDaily({ view: 'detail', q: 'skins' })">{{ tr(`今日の色: ${skin.ja}`, `Today's colors: ${skin.en}`) }}</button></p>
        </div>
        <section data-daily-week data-daily-yesterday>
          <div class="g-sec-head"><h3 class="g-sec-title">{{ tr("昨日の上位 3 人", "Yesterday's top 3") }}</h3></div>
          <!-- どの品の順位か (D-50b)。押すと昨日のお題のページ -->
          <button v-if="yTopic" type="button" class="daily-ytopic" data-daily-ytopic @click="goDaily({ view: 'detail', q: yTopic.id })">
            <span class="g-slot daily-ytopic-art"><img v-if="baseArt(yTopic.base)" :src="baseArt(yTopic.base)!" alt="" /></span>
            <span class="min-w-0"><small>{{ tr(`昨日のお題 (${yTopic.day})`, `Yesterday's challenge (${yTopic.day})`) }}</small><b>{{ tr(yTopic.baseJa, yTopic.base) }}</b></span>
          </button>
          <ol v-if="top3.length">
            <li v-for="(r, i) in top3" :key="r.name" class="daily-rank-row" :class="r.me ? 'me' : ''">
              <button type="button" class="daily-rank-in link" :disabled="!!rec.busy.value" :data-daily-rank-open="r.name" :title="tr(`${r.name} のレシピをシミュレーターで開く`, `Open ${r.name}'s recipe in the Simulator`)" @click="yTopic && rec.open(yTopic.id, r.name, yTopic.day)">
                <span class="daily-place">{{ i + 1 }}</span><DailyName class="flex-1" :name="r.name" :stamp="stamp" /><b class="daily-points">{{ rec.busy.value === r.name ? tr("開いている", "Opening") : `${r.cost} ${tr("神", "div")}` }}</b>
              </button>
            </li>
          </ol>
          <p v-else class="text-[14px] opacity-70">{{ yTopic ? tr("昨日は順位に載った人がいない", "No one was ranked yesterday") : tr("昨日のお題は無い", "There was no challenge yesterday") }}</p>
          <p v-if="rec.failed.value" data-daily-rank-fail class="mt-1 text-[13px] text-[var(--exile-color-signal-down)]">{{ tr(`${rec.failed.value} のレシピを開けなかった (ツリーが残っていない)`, `Couldn't open ${rec.failed.value}'s recipe (no tree saved)`) }}</p>
          <p v-else-if="top3.length" class="mt-1 text-[13px] opacity-70">{{ tr("名前を押すとその人のレシピをシミュレーターで開く", "Click a name to open that recipe in the Simulator") }}</p>
        </section>
        <div class="daily-bottom g-section">
          <section class="min-w-0">
            <div class="g-sec-head"><h3 class="g-sec-title">{{ tr("今週のお題", "This week's challenges") }}</h3><button type="button" class="daily-past-open" data-daily-past-list @click="goDaily({ view: 'detail', q: 'past' })">{{ tr("過去のお題 →", "Past challenges →") }}</button></div>
            <!-- 投稿の優先 (D-84、11-09 夜オーナー「投稿のお題を優先いたしますって注意書きがいるね」) -->
            <p data-daily-week-note class="daily-week-note">{{ tr("投稿されたお題がある日は、そちらを優先します (下の部位と違うこともあります)", "On days with a posted challenge, the post comes first (it may differ from the slot below)") }}</p>
            <DailyRankTabs v-if="weekTabs" v-model="weekCourse" week />
            <ul data-daily-pending class="daily-tiles" :data-daily-week-course="weekTabs ? weekCourse : null">
              <li v-for="d in slots" :key="d.id" :data-daily-slot="d.today ? 'today' : d.t ? (solved(d.t) ? 'solved' : 'closed') : 'future'">
                <!-- 今日の枠は押せない (今日の印だけ、上の今日のお題と同じ物になる。スマホのデイリーの導線 6、11-23) -->
                <button type="button" class="daily-tile" data-ui="daily-week-tile" :disabled="!d.t" :aria-current="d.today ? 'date' : undefined" @click="d.t && !d.today && goDaily({ view: 'detail', q: d.t.id })">
                  <span class="g-slot daily-tile-art" :class="d.today ? 'on' : ''"><img v-if="d.t" :src="baseArt(d.t.base) ?? undefined" alt="" /><b v-if="d.t && tileOf(d.t).done" class="daily-tile-done">✓</b></span>
                  <span class="daily-tile-name">{{ d.t ? tr(d.t.baseJa, d.t.base) : tr(d.part.ja, d.part.en) }}</span>
                  <small>{{ d.label }}</small><small v-if="d.t && tileOf(d.t).none" data-daily-tile-no-easy>{{ tr("初心者なし", "No Beginner") }}</small><template v-else-if="d.t"><small>{{ tr(`MOD ${tileOf(d.t).mods} つ`, `${tileOf(d.t).mods} mods`) }}</small><small v-if="tileOf(d.t).tried != null" class="daily-tile-tries" data-daily-tile-tries>{{ tr(`${tileOf(d.t).tried} 人挑戦`, `${tileOf(d.t).tried} tried`) }}</small></template>
                </button>
              </li>
            </ul>
          </section>
          <section class="daily-post-entry min-w-0">
            <div class="g-sec-head"><h3 class="g-sec-title">{{ tr("お題を投稿", "Post a challenge") }}</h3></div>
            <button type="button" class="g-btn" data-daily-post-open @click="goDaily({ view: 'detail', q: 'post' })">{{ tr("作ってほしい装備を投稿", "Post an item to be crafted") }}</button>
            <p v-if="box.length" class="daily-rank-what mt-2">{{ tr("自分の投稿", "Your posts") }}</p>
            <ul v-if="box.length" data-daily-box class="daily-box">
              <li v-for="b in box" :key="b.id" class="daily-row" :data-daily-box-status="b.status"><span>{{ tr(b.baseJa, b.base) }}</span><small>{{ boxText(b) }}</small></li>
            </ul>
          </section>
        </div>
      </div>
      <div v-else-if="topic" class="g-panel daily-board one">
        <button v-if="fromPast" type="button" class="g-btn sm daily-back" data-daily-back @click="goDaily({ view: 'detail', q: 'past' })">{{ tr("過去のお題へ戻る", "Back to past challenges") }}</button>
        <button v-else type="button" class="g-btn sm daily-back" data-daily-back @click="goDaily({ view: 'list' })">{{ tr("ホームへ戻る", "Back to home") }}</button>
        <DailyHero :topic="topic" :today="topic.id === todayId()" :now="now" />
      </div>
      <p v-else-if="isDayId(q) && (past.day[q] === 'busy' || (!past.day[q] && !topic))" class="daily-note">{{ tr("読み込み中", "Loading") }}</p>
      <p v-else-if="isDayId(q) && past.day[q] === 'fail'" class="daily-note">{{ tr("サーバーにつながらない。少し待ってからもう一度読む。", "Couldn't reach the server. Wait a moment and reload.") }} <button type="button" class="g-btn sm" data-ui="daily-day-reload" @click="delete past.day[q!]; loadPastDay(q!)">{{ tr("もう一度読む", "Reload") }}</button></p>
      <p v-else class="daily-note">{{ tr("このお題はまだ無い。お題は毎日 16:00 に出る。", "This challenge isn't out yet. A new one opens every day at 16:00 JST.") }} <button type="button" class="g-btn sm" data-ui="daily-day-list" @click="goDaily({ view: 'list' })">{{ tr("一覧へ", "To the list") }}</button></p>
      <!-- 一番下の決まり事 (U-39、スイッチ pageFooter): 読むページなので出す。挑戦 (木を組む) では出さない -->
      <WebFooter v-if="flag('pageFooter' as Flag)" class="mt-10" />
    </template>
  </section>
</template>
