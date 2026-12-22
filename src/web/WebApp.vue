<script setup lang="ts">
/**
 * Web 版の殻 (2026-10-07 オーナー「ウェブ版でクラフトステージ動かないとダメ」)。
 * 上に名前とアプリ版へのリンク、真ん中にクラフトステージ (アプリと同じ部品)、右に配信中のチャンネル (server/live の /live.json)。
 * アプリ版の App.vue にある起動の処理 (更新・PoB・画像パック・ログイン・見回り) は Web では要らないので載せない。
 * 画面は 1660 幅で組んだ絵を窓に合わせて拡大縮小する (アプリと同じ。狭い時は縮める)
 */
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from "vue";
import { marketStore } from "../state/market-store";
import CraftStage from "../views/craft-stage/CraftStage.vue";
import { craftStage } from "../state/craft-stage";
import LivePanel from "./LivePanel.vue";
import FeedbackDialog from "./FeedbackDialog.vue";
import ChangelogDialog from "../components/ChangelogDialog.vue";
import SupportDialog from "../components/SupportDialog.vue";
import HomeAddGuide from "./HomeAddGuide.vue";
import LeaveConfirm from "./LeaveConfirm.vue";
import PressPopups from "./PressPopups.vue";
import { FORCE_ON, forceReady, forceReload } from "./force-update";
import ToTop from "./ToTop.vue";
import TurnSideways from "../components/for-share/TurnSideways.vue";
import Icon from "../components/ui/Icon.vue";
import HoverStack from "../components/decor/HoverStack.vue";
import { SUPPORT_LINKS, supportOpen } from "../state/support";
import { changelogNew, changelogOpen, initChangelog } from "../state/changelog";
import { checkReplies, imageAskFor } from "../state/feedback-replies";
import { REC } from "../utils/rec-mode";
import { forgetResult } from "../utils/no-log";
import { RECIPE_UNREADABLE, recipeOpenFailed } from "../state/for-share/sim-links";
import MarketNotice from "./MarketNotice.vue";
import pkg from "../../package.json";
import { tr } from "../i18n/lang";
import { loadBoot, type Boot } from "./boot";
import InstallButton from "./InstallButton.vue";
import LangSwitch from "../components/LangSwitch.vue";
import { closeDailyPage, closeSkinsPage, openFeedback, page, skinsPage, treeStep } from "./page"; import ModeTabs from "../components/for-share/ModeTabs.vue"; import { vaalPage } from "./vaal-page"; import { marketPage } from "./market-page";
import { postPage } from "./post-page";
import AdSlot from "../components/ui/AdSlot.vue";
import WebFooter from "./WebFooter.vue";
import { pageTick, sideAdW } from "../utils/ads"; // 枠は読み物の面 (textPage) の両脇だけ Y-20、スマホは上の帯の下に phone-top 1 つ Y-23
import { BLOG_ON, dailyPage, feedbackPage, recipesPage, routesOpen, treePage } from "../state/web-page";
import { prefetchWhenIdle } from "./prefetch";
import { initSiteSkin } from "../state/site-skin";
const SideReads = defineAsyncComponent(() => import("./SideReads.vue")); // 右の列の読み物 (新しい記事 = 人の記事、/post/list.json、P-09b)
const PostPage = defineAsyncComponent(() => import("../views/post/PostPage.vue")); // 人が書く記事のページ ?page=post (post.md。Tiptap はこの塊だけ)
const VaalWebPage = defineAsyncComponent(() => import("./vaal/VaalWebPage.vue")); // ヴァールの天秤 (Web、U-49g、スイッチ vaalGemWeb)
const MarketPage = defineAsyncComponent(() => import("./MarketWebPage.vue")); // 相場 (Web、U-49h、スイッチ marketWeb。中身はアプリの物を embedded で、app.md の相場の節)
const SkinsPage = defineAsyncComponent(() => import("../views/skins/SkinsPage.vue")); // コスメティック = PoE2 で使える PoE1 のスキンの一覧 (2026-10-25、開発版だけ。中身はスキン部長)
const StageRoutesPage = defineAsyncComponent(() => import("../views/craft-stage/StageRoutesPage.vue"));
const loadTree = () => import("../views/simulator/tree/SimTreePage.vue");
const SimTreePage = defineAsyncComponent(loadTree); // クラフトの道 (ツリー) のページ (2026-10-22、開発版だけ)。手が空いたら先に読む (下の onMounted)
/**
 * デイリークラフトチャレンジのページ (2026-10-22、開発版だけ。中身 views/daily/DailyPage.vue はデイリー部長が作る)。
 * まだ無い間は下の「準備中」の入れ物 (glob は無いファイルを空で返すので、ビルドは落ちない)
 */
const dailyFile = Object.values(import.meta.glob<{ default: Component }>("../views/daily/DailyPage.vue"))[0];
const DailyPage = dailyFile ? defineAsyncComponent(dailyFile) : null;
/** デイリーの挑戦中にエミュ・シミュへ移った先の「挑戦へ戻る」帯 (D-37g)。スイッチ daily の下 */
const goingFile = Object.values(import.meta.glob<{ default: Component }>("../views/daily/DailyGoingPill.vue"))[0];
const DailyGoingPill = goingFile ? defineAsyncComponent(goingFile) : null;
const StageRecipesPage = defineAsyncComponent(() => import("../views/simulator/StageRecipesPage.vue")); // シミュレーターのレシピのページ (2026-10-21) // 後から読む (2026-10-19 スマホ強化: 最初に読む JS を縮める。その画面・カードを出す時に初めて読む)
import { isPhoneWidth, PHONE_MAX } from "../utils/use-phone";
import { afterPaint, keepTurn, setPcView, settling, treeShown as pcTreeShown, wantPc } from "../utils/phone-pc-view";
import { backFromFeedback } from "./page-prev";
import { preventMenu } from "../utils/no-context-menu"; // 右クリックで離す。文字の欄・選んだ文字の上はメニューを残す (U-38)
import TreeLoadingCover from "../views/simulator/tree/TreeLoadingCover.vue";
import PageMaint from "../components/for-share/PageMaint.vue";
import { pageStopped } from "./maint";


/**
 * 要望・バグを送るはページ (?page=feedback、web/page.ts。2026-10-18 オーナー「広告入れてる前提のページ作り」)。前は重ねる窓。
 * 返事の「画像を送る」(imageAskFor) も同じページで開く。開いたら一番上から、戻ったら前の位置へ
 */
watch(imageAskFor, (id) => { if (id) feedbackPage.value = true; }, { immediate: true });
// 開いた時に積んだ履歴なら戻るで閉じる (積まない。U-53d5)
function closeFeedback(): void { imageAskFor.value = null; if (!backFromFeedback()) feedbackPage.value = false; }
// 要望のページの間は、ボタンで横に固定した向きと全画面を外さない (要望から木へ戻ると横のまま。U-53d5)。木を離れた判定より先に (sync)
watch(feedbackPage, (on) => { keepTurn.value = on; }, { immediate: true, flush: "sync" });
/** 要望のページの戻るボタン = 開いた元のページの名前 (U-05c) */
const feedbackBack = computed(() => (treePage.value ? tr("← ツリーへ戻る", "← Back to tree") : recipesPage.value ? tr("← レシピへ戻る", "← Back to recipes")
  : dailyPage.value ? tr("← デイリーへ戻る", "← Back to daily") : skinsPage.value ? tr("← 見た目へ戻る", "← Back to looks") : tr("← クラフトへ戻る", "← Back to craft")));
let fbScroll = 0;
watch(feedbackPage, (on) => {
  if (on) { fbScroll = window.scrollY; window.scrollTo(0, 0); return; }
  imageAskFor.value = null;
  void nextTick(() => window.scrollTo(0, fbScroll));
});
/**
 * 右についてくる列 (チャンネルと 300×250 の枠) があるのはクラフト画面だけ。ほかのページ (使い方・コツ・コース・ベース選び・計算機・要望) は
 * 右の列を外して、両脇に縦長の枠 (2026-10-18 オーナー「固定スクロールがあるのはクラフト画面のみ、それ以外は全部別ページ扱い」。MOD 一覧だけ重ねる窓)
 */
const craftPage = computed(() => page.value === "");
/**
 * 止めるスイッチ (Y-116・U-37b ①): シミュ = 木のページ、エミュ = エミュの画面とスパムシミュ、相場・天秤・コスメ = そのページをメンテの画面 (PageMaint) に替える。上の切り替えタブはそのまま。
 * 止める物の一覧の正は web/web-tabs.json (タブを足したらここにも 1 つ。見張り scripts/check-web-tabs.mjs)。
 * チュートリアル (使い方のページ = mode tutorial・コースの間 = play lesson) は止めない。デイリーは DailyPage が自分で替える (D-104)
 */
const simStopped = computed(() => pageStopped("sim"));
const extraStopped = computed(() => ({ market: pageStopped("market"), vaal: pageStopped("vaal"), skins: pageStopped("skins") }));
const emuStopped = computed(() => pageStopped("emu") && craftStage.mode.value === "hand" && craftStage.play.value !== "lesson");
/** エミュの画面かスパムシミュを出す所 (ほかのページが上に無い) */
const emuShown = computed(() => !feedbackPage.value && !recipesPage.value && !treePage.value && !dailyPage.value && !skinsPage.value && !postPage.value && !vaalPage.value && !marketPage.value);
/** 広告の枠を置くのは文章のあるページだけ (使い方・コツ、コース、デイリー)。操作の画面 (クラフト台・ベース選び・スパムシミュレーター・要望) には置かない (2026-10-22 AdSense の再申請。デイリーはデイリー部長の頼みで両脇に置く) */
/** スマホのヘッダーのアイコンのボタン (ブログ・使い方・要望。1 段に収める、2026-10-25)。絵の下に小さな名前 (絵だけだと押すまで分からない、モンキー 10-26 の 14・オーナー「直して」) */
const PHONE_ICON = "!flex !h-10 !min-h-0 !w-9 max-[374px]:!w-[32px] max-[374px]:![border-inline-width:16px] max-[374px]:![border-image-width:0_16px] !min-w-0 shrink-0 flex-col items-center justify-center !gap-0.5 !p-0"; // 幅は前と同じ決め打ち (g-btn sm の左右の枠 18px ずつで中身の幅は 0、絵と名前は真ん中に寄せてはみ出させる)。375 未満は枠を 16px ずつにして 32px (320 で帯からはみ出した、10-26 夜)
const PHONE_LABEL = "whitespace-nowrap text-[9px] leading-none";
// デイリーの挑戦 (フラクチャー選び・木) は操作の画面なので枠を置かない (D-61)。一覧・お題・投稿は文章のページ。投稿の中のエミュ (q=post-emu、D-12) もエミュと同じ操作の画面なので置かない (オーナー 11-12「一旦広告審査まだだから広告なしで表示しておk」)
const textPage = computed(() => page.value === "page=guide" || page.value.startsWith("course=") || (!!dailyPage.value && dailyPage.value.view !== "start" && dailyPage.value.q !== "post-emu")); // コスメティックは広告を載せないページ (Y-27)
/**
 * 45 分以上触らずに戻ってきた時 (タブを開き直した・何か押した時) は、相場とチャンネルだけ裏で取り直す。画面と作業中の物はそのまま
 * (2026-10-07 オーナー「45 分放置でリロードにしようかな」→ ページごと読み直すと手で打った手順などが消えるので、取り直しだけに)
 */
const IDLE_MS = 45 * 60_000;
let lastActive = Date.now();
function onActive(): void {
  const idle = Date.now() - lastActive;
  lastActive = Date.now();
  if (idle < IDLE_MS) return;
  // 相場と配信の情報は /boot.json を 1 回だけ読み直す (boot.ts)
  void loadBoot(true).then((b) => { visitors.value = b?.visitors ?? visitors.value; marketStore.refreshMarket(); });
  window.dispatchEvent(new Event("exiledesk:refresh"));
  // 開きっぱなしの人にも、要望への返事を届ける
  if (!REC) void checkReplies().then((got) => { if (got && !changelogOpen.value) { changelogNew.value = []; changelogOpen.value = "new"; } });
}
const onVisible = (): void => { if (document.visibilityState === "visible") onActive(); };
// サイト全体の色の皮 (U-49b、スイッチ siteLook。既定は何もしない)
initSiteSkin();
onMounted(() => {
  for (const ev of ["pointerdown", "keydown", "wheel"] as const) window.addEventListener(ev, onActive, { passive: true, capture: true });
  document.addEventListener("visibilitychange", onVisible);
  // シミュレーター (ツリー) の塊は、開いてから読むのでなく手が空いた時に先に読む (開発版だけ。2026-10-23 オーナー「裏で読み込んでおいて」)
  prefetchWhenIdle(loadTree);
});
onBeforeUnmount(() => {
  for (const ev of ["pointerdown", "keydown", "wheel"] as const) window.removeEventListener(ev, onActive, { capture: true });
  document.removeEventListener("visibilitychange", onVisible);
});
/**
 * 上の「使い方」は使い方の動画 (POE2Tube の本編) を必ず別タブで開く (2026-10-18 から「使い方・コツ」のページ。動画はその中のリンク、web/page.ts)。2026-10-12 オーナー「はじめにのところを使い方ってボタンに変えちゃう」
 * (前は「はじめに」の窓。初めて来た人にも勝手には出さない 2026-10-10)。スマホは youtu.be なので YouTube のアプリがあればアプリで開く。
 * WELCOME_KEY は初めて来た人の判定 (更新内容を出さない) にだけ使う
 */
const WELCOME_KEY = "exiledesk.web.welcomed";
let firstVisit = false;
try { firstVisit = !localStorage.getItem(WELCOME_KEY); localStorage.setItem(WELCOME_KEY, "1"); } catch { /* 無くてよい */ }
// 更新した後に 1 回だけ更新内容を出す。初めて来た人には出さない (2026-10-10)
// 録画モード (?rec=1) では起動直後の窓を出さない (POE2Tube 要望 ㊶)
if (!REC) initChangelog(firstVisit);
// 送った要望・バグへの返事があれば、更新の窓 (無ければ返事だけの窓) で知らせる (state/feedback-replies.ts、2026-10-11)
if (!REC) void checkReplies().then((got) => { if (got && !changelogOpen.value) { changelogNew.value = []; changelogOpen.value = "new"; } });
/** 本日の訪問者 (/boot.json の visitors) */
const visitors = ref<NonNullable<Boot["visitors"]> | null>(null);
void loadBoot().then((b) => { visitors.value = b?.visitors ?? null; });
const DESIGN_WIDTH = 1660;
const frame = ref({ w: DESIGN_WIDTH, h: 900 });
/**
 * スマホの形 (幅 1280 CSS px 未満、U-53): 縮めずに等倍で、縦に積む並び (2026-10-08 オーナー「1080×1920 で表示頑張って作るか」「横スクロールは無しで調整」)。
 * 前は 0.55 倍まで縮めていて、字が 6 px ほどで読めなかった
 */
const phone = ref(false);
/** 縦のスクロールバーの太さ (拡大を掛ける前に 1 回だけ測る。スマホ・Mac の重なるスクロールバーは 0) */
const SCROLLBAR = ((): number => {
  const d = document.createElement("div");
  d.style.cssText = "position:absolute;top:-9999px;width:100px;height:100px;overflow:scroll";
  document.body.appendChild(d);
  const w = d.offsetWidth - d.clientWidth;
  d.remove();
  return w;
})();
function fitZoom(): void {
  phone.value = isPhoneWidth();
  // iPad など: 縮めると字が 7〜8 px になって読めないので、1280 未満は等倍、それより広くても 0.85 倍より小さくしない (並びは幅に合わせて折り返す。2026-10-10)
  // 幅はいつも「縦のスクロールバーがある時の幅」(innerWidth − スクロールバーの太さ)。innerWidth のままだと外枠が 10 px 横にはみ出し (2026-10-22 はみ出しの見張り)、
  // clientWidth (今バーがあるか次第) だと、高さが画面ぎりぎりのページでバーが出る → 縮む → 消える → 戻る を毎フレームくり返して CPU が回りっぱなしだった (2026-10-23 シミュ部長)
  const cw = window.innerWidth - SCROLLBAR;
  const z = phone.value || window.innerWidth < PHONE_MAX ? 1 : Math.min(1.6, Math.max(0.85, cw / DESIGN_WIDTH));
  document.documentElement.style.zoom = String(z);
  // 等倍の時は幅を決め打ちしない (innerWidth は縦のスクロールバーの分も入っていて、768〜1279 px で 10 px 横にはみ出した。2026-10-13 ランダム操作の確かめ)
  frame.value = { w: z === 1 ? 0 : cw / z, h: window.innerHeight / z };
}
fitZoom();
window.addEventListener("resize", fitZoom);
// 向きを変えた時・幅が変わったのに resize が来ない時もある (2026-10-13 確かめで外枠が 1024px のまま残った)
window.addEventListener("orientationchange", fitZoom);
window.visualViewport?.addEventListener("resize", fitZoom);
// スマホの端末で木を組む画面 (シミュの木・デイリーの挑戦のページ) は、横持ちの時だけ PC の画面を縮めて出す (U-53d・view F2・D-70c)。
// 縦持ちの間はスマホの画面のまま、ヘッダーの下を TurnSideways の案内 (木は見せない)。離れたら元のスマホの画面へ。替えた後に幅を測り直す
watch(() => !feedbackPage.value && !recipesPage.value
  && ((treePage.value && treeStep.value === "tree") || (!treePage.value && dailyPage.value?.view === "start")), (on) => {
  pcTreeShown.value = on;
  // 木を組む画面の印 (U-53e・U-53g): この中は木の部品の詰め vo: を効かせず、PC のブラウザの狭い窓でも PC の木のまま (style.css)
  document.documentElement.toggleAttribute("data-tree-build", on);
}, { immediate: true });
// (run F4) 向きを替えた直後 (幕を出している時) は、幕と回る輪を描き終えてから頁の幅を替える (替えると頁全体の作り直しで数秒塞がる)
watch(() => wantPc(), (on) => {
  if (settling.value) { afterPaint(() => { setPcView(wantPc()); fitZoom(); }); return; }
  setPcView(on); fitZoom();
}, { immediate: true });
</script>

<template>
  <!-- 高さを決めず、ページ全体を縦に送る (決まり事の footer も一緒に流れる)。PC も同じ: スクロールの棒は窓の右端の 1 本だけ
       (2026-10-11 オーナー「スクロールはチャンネルの右側でおｋ、全体スクロールだけ」) -->
  <div class="flex flex-col" :style="{ width: phone || !frame.w ? '100%' : `${frame.w}px`, minHeight: `${frame.h}px` }">
    <header data-rec-part="header" class="flex shrink-0 items-center border-b border-[var(--exile-color-border-subtle)] text-[12px]" :class="phone ? 'h-11 min-w-0 gap-1 px-2 max-[374px]:gap-0.5 max-[374px]:px-1' : 'h-10 gap-3 px-4'">
      <!-- スマホも 1 段 (ロゴ・本日の訪問者と版を小さく 2 行に重ねて・言語・ブログ / 使い方 / 要望のアイコン。2026-10-25 オーナー「基本あそこは 1 行がいい、段がもったいない」) -->
      <!-- 375 未満 (320 など) は隠さずに詰める: 余白・すき間・ロゴ・言語・ボタンの幅を少しずつ (max-[374px]:)、人数は足りない時だけ 2 行に折る。375 以上は前のまま (10-26 夜 オーナー「320 で右がはみ出す」) -->
      <span class="flex shrink-0 items-center" :class="phone ? 'gap-1' : 'gap-2'">
        <img src="/favicon.png" alt="" class="g-brand-icon shrink-0" :class="phone ? 'size-6 max-[374px]:size-5' : 'size-8'" draggable="false" />
        <span class="g-brand-word leading-none" :class="phone ? 'text-[12px] max-[374px]:text-[11px]' : 'text-[18px]'">EXILEDESK</span>
      </span>
      <!-- スマホ: 本日の訪問者だけ (版は出さない、… で切らない。2026-10-26 オーナーの A、1 段の決まりのまま)。押すと更新履歴 -->
      <!-- 375 未満で帯が足りない時だけ縮んで「本日」/「1,234 人」の 2 行に折れる (数と人の間は詰めない空白、10-26 夜) -->
      <button v-if="phone && visitors && !(FORCE_ON && forceReady)" type="button" data-rec-part="header-version" class="g-plain flex shrink-0 flex-col items-start whitespace-nowrap text-left text-[10px] max-[374px]:min-w-0 max-[374px]:shrink max-[374px]:whitespace-normal leading-tight opacity-60 hover:opacity-100" :title="tr('更新履歴を見る', 'View changelog')" @click="changelogOpen = 'all'">
        <span data-rec-part="header-visitors">{{ tr(`本日 ${visitors.today.toLocaleString()}\u00a0人`, `${visitors.today.toLocaleString()} today`) }}</span>
      </button>
      <!-- 強制更新 (U-35): スマホは新しい版の合図が来た時だけ、本日の人数の所を絵と名前のボタンに替える (U-52 の 1 段のまま、幅を増やさない) -->
      <button v-if="phone && FORCE_ON && forceReady" type="button" data-rec-part="header-update" class="g-btn sm text-[var(--exile-color-accent-focus)]" :class="PHONE_ICON" :title="tr('新しい版に更新 (今の所はそのまま戻ります)', 'Update to the new version (you come back to where you are)')" :aria-label="tr('更新する', 'Update')" @click="forceReload"><Icon name="rotate" class="size-4" /><span :class="PHONE_LABEL">{{ tr("更新", "Update") }}</span></button>
      <span v-if="phone" class="ml-auto shrink-0 max-[374px]:[&_button]:!px-1.5" data-rec-part="header-lang"><LangSwitch /></span>
      <!-- 飾りの札 (画面名・アプリ版) は出さない (前は 1024 px 未満で隠していた。768 px で帯が詰まって「日本語」が縦に折れた、2026-10-13) -->
      <!-- siteLook の入では出さない (U-49、オーナー 11-03「あとここクラフトステージはずしておｋいらんからな」) -->
      <!-- 本日の訪問者 (9:00 から、1 時間ごとに数え直す。2026-10-11 オーナー)。数えられていない時は出さない -->
      <!-- 録画モードは訪問者を隠すので、右寄せの押さえだけ置く -->
      <span v-if="REC && !phone" class="ml-auto" />
      <span v-if="visitors && !phone" data-rec-part="header-visitors" class="ml-auto whitespace-nowrap opacity-60" :title="visitors.yesterday != null ? tr(`9:00 から (1 時間ごとに更新) · 昨日 ${visitors.yesterday.toLocaleString()} 人`, `Since 9:00 JST (updated hourly) · Yesterday ${visitors.yesterday.toLocaleString()}`) : tr('9:00 から (1 時間ごとに更新)', 'Since 9:00 JST (updated hourly)')">{{ phone ? tr(`本日 ${visitors.today.toLocaleString()} 人`, `${visitors.today.toLocaleString()} today`) : tr(`本日の訪問者 ${visitors.today.toLocaleString()} 人`, `Today's visitors ${visitors.today.toLocaleString()}`) }}</span>
      <!-- 版を押すと更新履歴 (2026-10-10) -->
      <button v-if="!phone" type="button" data-rec-part="header-version" class="g-plain opacity-50 hover:opacity-100 hover:text-[var(--exile-color-accent-focus)]" :title="tr('更新履歴を見る', 'View changelog')" @click="changelogOpen = 'all'">v{{ pkg.version }}</button>
      <!-- 強制更新 (U-35): 版の横に「更新」。今の所を写して読み直す。新しい版の合図が来ている時は金の字で「新しい版」 -->
      <button v-if="!phone && FORCE_ON" type="button" data-rec-part="header-update" class="g-plain inline-flex items-center gap-1 whitespace-nowrap" :class="forceReady ? 'text-[var(--exile-color-accent-focus)]' : 'opacity-50 hover:opacity-100 hover:text-[var(--exile-color-accent-focus)]'" :title="tr('読み直して最新の版に (今の所はそのまま戻ります)', 'Reload to the latest version (you come back to where you are)')" @click="forceReload"><Icon name="rotate" class="size-3.5" />{{ forceReady ? tr("新しい版に更新", "Update to new version") : tr("更新", "Update") }}</button>
      <span v-if="!phone" data-rec-part="header-lang" class="shrink-0 whitespace-nowrap"><LangSwitch /></span>
      <!-- 帯のボタンは窓と同じ g-btn sm (2026-10-10 動きの揃え 6) -->
      <!-- 使い方・コツのページ (動画へのリンク + チュートリアルのコース。2026-10-18 オーナー「チュートリアルは使い方にしまう」) -->
      <!-- デイリー・コスメティックの入口は上の切り替えタブの右端 (ModeTabs、2026-10-25 オーナー「ここの右端が良いな、目立たんし」) -->
      <!-- ブログ (読み物への入口、2026-10-22 AdSense の再申請。開発版だけ) -->
      <!-- PC の開発版は外す (スイッチ noHeaderBlog、右の欄の「新しい記事・すべて見る」で足りる。オーナー 10-25)。スマホは右の欄が下に回るので残す (同「スマホ版はヘッダーにブログを出していい」) -->
      <a v-if="BLOG_ON && phone" data-rec-part="header-blog" :href="tr('/blog/', '/en/blog/')" class="g-btn sm" :class="phone ? PHONE_ICON : ''" :title="phone ? tr('ブログ', 'Blog') : undefined" :aria-label="phone ? tr('ブログ', 'Blog') : undefined"><template v-if="phone"><Icon name="book" class="size-4" /><span :class="PHONE_LABEL">{{ tr("ブログ", "Blog") }}</span></template><template v-else>{{ tr("ブログ", "Blog") }}</template></a>
      <button type="button" data-rec-part="header-feedback" class="g-btn sm" :class="[phone ? PHONE_ICON : '', feedbackPage ? 'on' : '']" :aria-pressed="feedbackPage" :aria-label="phone ? tr('要望・バグを送る', 'Send feedback') : undefined" :title="tr('要望やバグを送る (今の画面の状態も一緒に届きます)', 'Send feedback or bug reports (the current screen state is sent along)')" @click="imageAskFor = null; openFeedback()"><template v-if="phone"><Icon name="message" class="size-4" /><span :class="[PHONE_LABEL, tr('', '!text-[8px] tracking-tighter')]">{{ tr("要望", "Feedback") }}</span></template><template v-else>{{ tr("要望・バグを送る", "Send feedback") }}</template></button>
      <!-- 支援 (投げ銭)。リンクが 1 つも無ければ出さない (2026-10-10) -->
      <button v-if="SUPPORT_LINKS.length" type="button" class="g-btn sm" :class="phone ? '!min-h-8 !px-1.5 text-[11px]' : ''" :title="tr('ExileDesk を支援する', 'Support ExileDesk')" data-ui="support-open" @click="supportOpen = true">{{ tr("支援する", "Support") }}</button>
      <!-- 前の「アプリ版 近日公開」の所: このサイトをアプリとしてデスクトップに置く (PWA、2026-10-17 オーナー) -->
      <InstallButton v-if="!phone" pc :phone="false" class="max-lg:hidden" />
    </header>
    <MarketNotice />
    <!-- レシピの URL が読めなかった時の一言 (黙ってベース選びに着かない、recipe B9) -->
    <p v-if="recipeOpenFailed" data-recipe-open-failed class="flex items-center gap-2 bg-amber-900/40 px-4 py-1.5 text-[12px] text-amber-200">
      {{ tr(...RECIPE_UNREADABLE) }}
      <button type="button" class="g-plain ml-auto opacity-60 hover:opacity-100" :aria-label="tr('閉じる', 'Close')" data-ui="recipe-fail-close" @click="recipeOpenFailed = false">×</button>
    </p>
    <!-- ?nolog=1 で開いた時の結果 (2026-10-10) -->
    <p v-if="forgetResult" class="flex items-center gap-2 px-4 py-1.5 text-[12px]" :class="forgetResult.ok ? 'bg-emerald-900/40 text-emerald-200' : 'bg-amber-900/40 text-amber-200'">
      {{ forgetResult.text }}
      <button type="button" class="g-plain ml-auto opacity-60 hover:opacity-100" data-ui="forget-close" @click="forgetResult = null">×</button>
    </p>
    <!-- ジェム・ベースなどのカードの重なり (アプリの App.vue と同じ部品) -->
    <HoverStack />
    <ChangelogDialog />
    <SupportDialog />
    <HomeAddGuide /><!-- ホーム画面に追加する時の注意 (U-56b、フッターと取引所の知らせから) -->
    <PressPopups /><!-- 次に押した時に出すポップアップ: 強制更新 (U-35)・要望への返事 (U-36)。web/force-update.ts -->
    <LeaveConfirm /><!-- ツリーの作りかけで外へ移る前の確かめ (web/page.ts の setLeaveGuard) -->
    <ToTop /><!-- スマホの「上へ戻る」(全部の画面の右下) -->
    <TreeLoadingCover /><!-- 共有 URL で開いた時は頁を読み始めた時から木が入るまで「レシピ読み込み中…」(run F6、スイッチ sharedOpenCover) -->
    <TurnSideways /><!-- スマホで木を組む画面が縦持ちなら「画面の向きのロックを解除し、画面を横にしてください」(U-53d) -->
    <!-- スマホの広告の枠: 上の帯の下に 1 つ。棚・「ベースを変える」から指 1 本分離す (誤タップは規約違反。utils/ads.ts) -->
    <div v-if="phone && textPage" class="mb-4 flex justify-center pt-2 empty:hidden"><AdSlot id="phone-top" :w="320" :h="100" :tick="pageTick" /></div>
    <component :is="DailyGoingPill" v-if="DailyGoingPill" />
    <!-- スマホは縦に積む: ステージ → チャンネル (横スクロールは出さない)。中身の入れ物は <main> (画面の main の印、見た目は変えない。10-26 夜 AdSense の点検) -->
    <main class="flex min-h-0 flex-1" :class="phone ? 'flex-col' : ''">
      <!-- クラフト画面以外のページ: 両脇に縦長の枠 (ページを移るたびに出し直す、60 秒に 1 回まで) -->
      <div v-if="textPage && !phone" class="sticky top-3 shrink-0 self-start py-4 pl-4 empty:hidden"><AdSlot id="page-left" :w="sideAdW()" :h="600" :tick="pageTick" /></div>
      <!-- 要望・バグを送るのページ (両脇の枠の間の真ん中にフォーム) -->
      <section v-if="feedbackPage" data-feedback-page class="flex min-w-0 flex-1 items-start justify-center gap-6 p-4">
        <div class="min-w-0 max-w-[48rem] flex-1">
          <button type="button" data-feedback-back class="g-btn sm mb-3 max-md:min-h-10" @click="closeFeedback">{{ feedbackBack }}</button>
          <FeedbackDialog page open :for-id="imageAskFor" @close="closeFeedback" />
          <WebFooter class="mt-10" />
        </div>
      </section>
      <!-- スパムシミュレーターのページ (カレンシーの見出しから。2026-10-18) -->
      <StageRoutesPage v-if="routesOpen && craftStage.item.value && !emuStopped" />
      <!-- シミュレーターのレシピのページ (2026-10-21) -->
      <StageRecipesPage v-if="recipesPage && !feedbackPage" />
      <template v-if="dailyPage && !feedbackPage && !recipesPage && !treePage">
        <component :is="DailyPage" v-if="DailyPage" />
        <!-- DailyPage.vue がまだ無い間の入れ物 -->
        <section v-else data-daily-page class="min-w-0 flex-1 p-4">
          <div class="mb-3 flex flex-wrap items-center gap-3">
            <h1 class="g-tabbar g-brush flex min-w-0 flex-1 items-center px-8 text-[22px] max-md:!min-h-[40px] max-md:px-6 max-md:text-[15px] tracking-[0.18em] max-md:tracking-[0.04em] text-[var(--exile-color-text-title)]"><span class="g-plate">{{ tr("デイリー", "Daily Craft") }}</span></h1>
            <button type="button" data-daily-back class="g-btn sm max-md:min-h-10" @click="closeDailyPage">{{ tr("← クラフトへ戻る", "← Back to craft") }}</button>
          </div>
          <div class="g-panel px-4 py-10 text-center text-[var(--exile-color-text-secondary)]">{{ tr("準備中", "Coming soon") }}</div>
        </section>
      </template>
      <template v-if="skinsPage && !feedbackPage"><PageMaint v-if="extraStopped.skins" page="skins" :active="null" /><div v-else class="flex min-w-0 flex-1 flex-col"><div class="px-4 pt-4"><ModeTabs :active="null" @pick="(m) => m === 'hand' && closeSkinsPage()" /></div><SkinsPage /></div></template><!-- コスメティックも上の切り替えタブを出したまま (12-21 オーナー「タブは見えた状態に」、U-49 の帯の行。タブは入口 = Y-12 のデザイン、中身はスキン部長) -->
      <template v-if="vaalPage && !feedbackPage"><PageMaint v-if="extraStopped.vaal" page="vaal" :active="null" /><VaalWebPage v-else /></template>
      <template v-if="marketPage && !feedbackPage"><PageMaint v-if="extraStopped.market" page="market" :active="null" /><MarketPage v-else /></template>
      <PostPage v-if="postPage && !skinsPage && !feedbackPage" />
      <!-- 要望の間は作り直さず隠すだけ (閉じると同じ見え方で戻る、U-05c) -->
      <div v-if="treePage && !recipesPage" v-show="!feedbackPage" class="contents"><PageMaint v-if="simStopped" page="sim" active="sim" /><SimTreePage v-else /></div><!-- クラフトの道 (ツリー) のページ (2026-10-22、開発版だけ) -->
      <PageMaint v-if="emuStopped && emuShown" page="emu" active="hand" />
      <CraftStage v-show="!emuStopped && !feedbackPage && !recipesPage && !treePage && !dailyPage && !skinsPage && !postPage && !vaalPage && !marketPage && !(routesOpen && craftStage.item.value)" class="min-w-0 flex-1 !h-auto !overflow-visible" :class="phone ? 'shrink-0' : ''">
        <template #footer>
          <WebFooter class="-mx-4" />
        </template>
      </CraftStage>
      <!-- PC のチャンネルは送っても画面に付いてくる (2026-10-11 オーナー「右のチャンネルは追従型」)。仕切りの線は下まで (aside は伸ばし、中だけ sticky) -->
      <!-- 右クリックは真ん中 (CraftStage.vue) と同じく「持っている物を手放す」。ブラウザのメニュー (コピーなど) は出さない (2026-10-13 オーナー) -->
      <div v-if="textPage && !phone" class="sticky top-3 shrink-0 self-start py-4 pr-4 empty:hidden"><AdSlot id="page-right" :w="sideAdW()" :h="600" :tick="pageTick" /></div>
      <!-- スマホのシミュ (ツリー) では出さない (空いた所にシミュがツリーの全体図を置く。2026-10-26 オーナー「スマホ版が死ぬほど使いづらい」、シミュ部長 30)。
           シミュのレシピのページも出さない (同日オーナー「シミュレータースマホに関してはブログやらチャンネルやらは載せなくてよろしい。邪魔なだけ」、シミュ部長 32)。デイリーの挑戦も木の操作の画面なので出さない (D-61) -->
      <aside v-show="(phone && !postPage && !treePage && !recipesPage && dailyPage?.view !== 'start') || craftPage" data-rec-part="channel" class="shrink-0 border-[var(--exile-color-border-subtle)] p-3" :class="phone ? 'border-t' : BLOG_ON ? 'w-[324px] border-l' : 'w-[280px] border-l'" @contextmenu="preventMenu($event); craftStage.hold(null)">
        <div :class="phone ? '' : 'sticky top-3'">
          <!-- 読み物 (関係する記事・新しい記事・使い方) を上、チャンネルを下 (2026-10-22、開発版だけ。右の列の広告の枠は外した) -->
          <SideReads v-if="BLOG_ON" class="mb-3" />
          <LivePanel />
        </div>
      </aside>
    </main>
  </div>
</template>
