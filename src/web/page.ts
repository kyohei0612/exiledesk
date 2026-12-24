/**
 * Web 版のページ (2026-10-18 オーナー「チュートリアルはタブに大々的に出さず、使い方にしまう。ページ遷移させて」)。Y-10 (クラフト台は /、ほかは ?page=)・Y-12 (入口はここ 1 か所)。
 * 広告はページで数えるので ([[ads-page-model]])、画面ごとに URL と題を変える:
 *   - エミュレーターなど: / (今までどおり)
 *   - 使い方・コツ (動画へのリンク + チュートリアルのコース一覧): ?page=guide
 *   - コースの途中: ?course=<id>
 *   - ベース選び: ?page=base (「ベースを変える」・まだ選んでいない時。2026-10-18 2 回目)
 *   - スパムシミュレーター: ?page=routes (カレンシーの見出しから・X のシェアから。旧カオススパム計算機 ?page=spam は 2026-10-19 に消した)
 *   - 要望・バグを送る: ?page=feedback
 *   - シミュレーターのレシピ (保存・上書き・共有): ?page=recipes (2026-10-21)
 *   - クラフトの道 (ツリー): ?page=sim-tree (2026-10-22、開発版だけ。工程の sim-○○ より先に見分ける)。最初のベース選び ?page=sim-base・完成の MOD ?page=sim-mods も同じツリーのページ (treeStep、2026-10-24)
 *   - デイリークラフトチャレンジ: ?page=daily (一覧)・?page=daily&q=<id> (お題)・?page=daily-start&q=<id> (フラクチャー選び) (2026-10-22、開発版だけ。ヘッダーの「デイリー」から)
 *   - コスメティック (PoE2 で使える PoE1 のスキンの一覧): ?page=skins (2026-10-25、開発版だけ。ヘッダーの「コスメティック」から)
 *   - 旧シミュレーターの工程 (?page=sim-mods など) は 10-22 に消した。古い URL はクラフトのまま開く
 * 移るたびに履歴に積む (ブラウザの戻るで前のページへ)。URL から開いた時もそのページで始める (計算機は今のアイテムが要るので URL からは開かない)。
 * ページを移るたびに広告の枠を出し直す (utils/ads.ts の pageTick)。MOD 一覧は重ねる窓のまま、ページにしない (2026-10-12)
 */
import { computed, ref, watch } from "vue";
import { craftStage as s } from "../state/craft-stage";
import { topic, topicAt } from "../state/tutorial/craft-topic";
import { course } from "../state/tutorial/craft-course";
import { endLesson, inLesson, startTopicAt } from "../state/tutorial/craft-lesson";
import { basePage, baseUnpicked, dailyPage, feedbackPage, openRoutes, recipesPage, routesOpen, routesRunes, routesTarget, treePage, type DailyView } from "../state/web-page";
import { SIM_LOCKED } from "../state/craft-stage";
import { TOPIC_COURSES } from "../services/tutorial/topic-courses";
import { courseShown } from "../services/tutorial/course-release";
import { pageTick } from "../utils/ads"; import { notePage, prevIsFeedback } from "./page-prev";
import { markTabArrive } from "../utils/tab-arrive";
import { tr } from "../i18n/lang";
import { track } from "./track";
import { arriveKind, backNav, remember } from "./page-memo";
import { REC } from "../utils/rec-mode";
import { holdLeave } from "../state/simulator/tree-room";
import { postOf, postPage, postQuery, postTitle } from "./post-page"; import { closeExtraPages, tabScreenOf, vaalPage } from "./vaal-page"; import { applyMarket, marketPage, marketQuery } from "./market-page"; import { flag } from "./release-flags";

/** コスメティック = PoE2 で使える PoE1 のスキンの一覧のページ (?page=skins、views/skins/SkinsPage.vue はスキン部長。2026-10-25 オーナー)。開発版だけ (スイッチ skins) */
export const skinsPage = ref(false);

/**
 * 戻って来た時 (戻る・記事から) に前の画面へ戻す写し (page-memo.ts、スイッチ emuFresh の下。10-25 オーナー「戻るは前の画面」)。
 * スパムシミュは狙いと嵌めるルーン (結果はその狙いで回し直す)、コースは今の段。エミュのアイテムと工程は stage-session.ts
 */
let routesBack = remember("routes", () => (routesOpen.value && routesTarget.value ? { target: routesTarget.value, runes: routesRunes.value } : null));
let courseBack = remember("course", () => (topic.value ? { id: topic.value.id, at: topicAt.value } : null));

/**
 * 送りの位置 (スイッチ backPlace、U-27、オーナー 10-28「戻るボタンだからね上のエミュとかのタブ押したらリセットだけど初めて訪問しましたみたいなくくりにしたい」)。
 * 履歴の番号 (edIdx) ごとに離れた時の位置を覚え、戻る / 進むで来た時はその位置へ。記事から戻った読み込みは page-memo の写し。上の切り替えタブは一番上から (topOfPage)
 */
const BACK_PLACE = typeof window !== "undefined";
const placeOf = new Map<number, number>();
let lastY = 0;
let yBack = BACK_PLACE ? remember("scrollY", () => (lastY > 0 ? lastY : null)) : undefined;
if (BACK_PLACE) {
  try { history.scrollRestoration = "manual"; } catch { /* 選べなくてもブラウザの戻し方のまま */ }
  addEventListener("scroll", () => { lastY = window.scrollY; }, { passive: true });
}
/** y へ送る。中身が出来上がって届くまで (最大 1.5 秒) 待つ */
function placeAt(y: number | undefined): void {
  if (!BACK_PLACE || y == null) return;
  const until = performance.now() + 1500;
  const step = (): void => {
    const room = document.documentElement.scrollHeight - innerHeight;
    if (room >= y || performance.now() > until) { window.scrollTo(0, Math.min(y, Math.max(0, room))); lastY = window.scrollY; return; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/** 上の切り替えタブ (ModeTabs) を押した時: 初めて開いたのと同じく一番上から */
export function topOfPage(): void {
  if (!BACK_PLACE) return;
  window.scrollTo(0, 0);
  lastY = 0;
  markTabArrive();
}

/**
 * ツリーのページの中の段 (2026-10-24 オーナー「シミュレーターのタブを押したら最初のベース選択のページへ (オーバーレイでなくページ全体)、MOD も別ページ」)。
 * tree = ツリー、base = 最初のベース選び、mods = 完成の MOD。どれも treePage = true で、SimTreePage が見て出し分ける
 */
type TreeStep = "tree" | "base" | "mods";
export const treeStep = ref<TreeStep>("tree");
const TREE_PAGES: Record<string, TreeStep> = { "page=sim-tree": "tree", "page=sim-base": "base", "page=sim-mods": "mods" };

/**
 * 離れる時の確かめ (2026-10-24 オーナー「ツリー作成中は離れる時に保存せずに終了するか聞く」)。fn(to) が true = 聞く (保存していない変更あり)。
 * to = 移る先のページ (page の値。"" = クラフト、"unload" = 閉じる・読み直す・外のリンク)。
 * 登録中にツリーのページから外へ移る時 (open○○Page・closeTreePage・戻る / 進む) は LeaveConfirm.vue で聞く。ツリーの中の段の行き来 (treeStep だけ替わる) は聞かない
 */
let leaveGuard: ((to: string) => boolean) | null = null;
/** 保存の手 (opts.save) がある時は「保存して進む / 保存せず進む / やめる」の 3 つで聞く (2026-10-26 オーナー「保存しますかって聞かれたら保存でおｋ」、シミュ部長 29) */
let leaveSave: (() => void) | null = null;
const guardCanSave = ref(false);
/** askLeave で渡した、その回だけの保存の手 (答えたら消す) */
let askSave: (() => void) | null = null;
const askCanSave = ref(false);
/**
 * 外の層 (デイリーの挑戦のページ) の確かめ (2026-11-09 オーナー「ページ離れる時とかも保存促したりしてね」、U-28)。
 * ある間はページの確かめより先に聞く (ツリーのページでなくても)。置くのはデイリーの挑戦のページだけ (DailyPlay が mount で置き unmount で null)。null の間は今までと同じ
 */
type LayerGuard = { ask: (to: string) => boolean; save: () => void };
let layerGuard: LayerGuard | null = null;
const layerCanSave = ref(false);
export function setLayerLeaveGuard(g: LayerGuard | null): void {
  layerGuard = g;
  layerCanSave.value = !!g;
}
export const leaveCanSave = computed(() => askCanSave.value || layerCanSave.value || guardCanSave.value);
export function setLeaveGuard(fn: ((to: string) => boolean) | null, opts?: { save?: () => void }): void {
  leaveGuard = fn;
  leaveSave = (fn && opts?.save) || null;
  guardCanSave.value = !!leaveSave;
  guardVer.value++;
}
/** setLeaveGuard を替えた回数 (縦持ちの案内の leaveUnsaved が読み直すため) */
const guardVer = ref(0);
/**
 * スマホの縦持ちの案内 (for-share/TurnSideways、U-53d ⑤) で保存を聞くか: 今のページの離れる時の確かめが「聞く」(保存していない変更あり) で、保存の手もある。
 * デイリーの挑戦 (外の層) は木がいつも端末に残るので聞かない (D-36e ③)
 */
export function leaveUnsaved(): boolean {
  void guardVer.value;
  return !layerGuard && guardCanSave.value && (treePage.value || recipesPage.value) && !!leaveGuard?.("unload");
}
/**
 * 縦持ちの案内の「戻る / 閉じる」(U-53d ③⑤): このサイトの中で前の画面があればブラウザの戻る、無ければ fallback。
 * ans = "save" は保存の手を呼んでから、true は保存せずに (どちらも離れる時の窓は重ねて出さない)、null はふだんの戻る (要ればいつもの窓で聞く)
 */
export function closeTurned(fallback: () => void, ans: true | "save" | null = null, to?: () => void): void {
  if (to && ans !== null) { leaveAsk.value = to; answerLeave(ans); return; }
  const back = histOf() > 0 && !prevIsFeedback(); // 1 つ前が要望なら戻らず行き先へ (U-53d5)
  const go = (): void => { if (!back) { fallback(); return; } if (ans !== null) popThrough = true; history.back(); };
  if (ans === null) { go(); return; }
  leaveAsk.value = go;
  answerLeave(ans);
}
/** 縦持ちの案内の「戻る」で前の画面へ戻れるか (無ければ fallback の行き先を出す) */
export const canGoBack = (): boolean => histOf() > 0 && !prevIsFeedback();
/** 聞いている間の「保存せずに終了」で移る先 (null = 聞いていない)。LeaveConfirm.vue が出す */
export const leaveAsk = ref<(() => void) | null>(null);
function mustAsk(to: string): boolean {
  if (layerGuard) return layerGuard.ask(to);
  // シミュのレシピのページから外へ出る時も聞く (StageRecipesPage も登録する。10-24 夜 シミュ部長 21 本目)
  return (treePage.value || recipesPage.value) && !(to in TREE_PAGES) && !!leaveGuard?.(to);
}
/**
 * 頁を回している間 (iPhone の「横に向ける」、U-53d) にツリーから出ようとして聞く時の受け手 (TurnSideways が置く)。
 * 回したままの窓は出さず、回すのを外して縦の案内で「保存して閉じる / 保存せずに閉じる」を聞く (11-24 オーナー「間に途中で戻したときのあの例の画面だせばいいのでは」)。
 * take = 案内で聞ける (保存の手がある・デイリーの挑戦の外の層でない)。true を返したら受け取った (窓は出さない)
 */
let turnedOut: ((go: () => void, take: boolean) => boolean) | null = null;
export function setTurnedOut(fn: ((go: () => void, take: boolean) => boolean) | null): void { turnedOut = fn; }
/** 離れる前に聞く (回している間は縦の案内へ、ふだんは LeaveConfirm) */
function askOut(go: () => void): void {
  if (turnedOut?.(go, !layerGuard && guardCanSave.value)) return;
  leaveAsk.value = go;
}
/** to へ移る前に、確かめが要れば聞いてから、要らなければすぐ移る */
function leaveThen(to: string, go: () => void): void {
  if (mustAsk(to)) askOut(go);
  else go();
}
/**
 * ページを移らない操作 (白紙に戻す・タブの ×・レシピを開いて今の木を替える) でも同じ窓で聞く (2026-10-26 オーナー「ツリー消す作業とかもろもろ」、シミュ部長 29)。
 * 聞くかどうかは呼ぶ側が決める (ここではすぐ聞く)。save はその回だけの保存の手、無ければ setLeaveGuard の save
 */
export function askLeave(go: () => void, save?: () => void): void {
  askSave = save ?? null;
  askCanSave.value = !!save;
  leaveAsk.value = go;
}
/** LeaveConfirm.vue のボタン (true = 保存せず進む、"save" = 保存の手を呼んでから進む) */
export function answerLeave(ok: boolean | "save"): void {
  const go = leaveAsk.value;
  leaveAsk.value = null;
  const save = askSave ?? layerGuard?.save ?? leaveSave;
  askSave = null;
  askCanSave.value = false;
  if (ok === "save") {
    save?.();
    // レシピが 15 個で保存が一覧の窓の待ちになったら、進むのは窓で 1 つ消して保存した後 (S-101b ①。先に進むと窓が画面ごと消えていた)
    if (go && holdLeave(go)) return;
  }
  if (ok) go?.();
}
/** 戻る / 進むで聞いて「保存せずに終了」になった時の 1 回は聞かずに通す。popBack = 聞くために元の位置へ戻した 1 回は何もしない */
let popThrough = false, popBack = false;
/** 履歴の何番目か (history.state の edIdx。戻る / 進むでどちらへ何歩動いたかを知り、聞く間は元の位置へ戻すため) */
function histOf(): number {
  const n = (history.state as { edIdx?: unknown } | null)?.edIdx;
  return typeof n === "number" ? n : 0;
}
let histAt = histOf();
function stateAt(i: number): Record<string, unknown> {
  const st = history.state as unknown;
  return { ...(st && typeof st === "object" ? st : {}), edIdx: i };
}

/** ベース選び・計算機・要望のページを閉じる (別のページへ移る時) */
function leaveSubPages(): void {
  feedbackPage.value = false;
  skinsPage.value = false; postPage.value = null; closeExtraPages();
  recipesPage.value = false;
  treePage.value = false;
  dailyPage.value = null;
  routesOpen.value = false;
  routesTarget.value = null;
  basePage.value = false;
}

/** 使い方・コツを開く (ヘッダーのボタン)。コースの途中なら抜ける */
export function openGuide(): void {
  leaveThen("page=guide", () => {
    leaveSubPages();
    s.hold(null);
    endLesson();
    s.mode.value = "tutorial";
  });
}

/**
 * 要望・バグを送るのページを開く (ヘッダーのボタン・返事の窓から)。開く前のページ (木・レシピ・デイリー・見た目) は閉じずに下に残し、
 * 閉じると開く前のページへそのまま戻る (U-05c、11-10 オーナー「おすすめでおｋ」。前は閉じるとベース選びへ戻った)。ページを離れないので保存の確かめも聞かない。
 * 木のページは作り直さず隠すだけ (WebApp の v-show) なので、全体図・動かした位置・組みかけもそのまま
 */
export function openFeedback(): void {
  s.hold(null);
  feedbackPage.value = true;
}

/** レシピのページを開く (シミュレーターの右上・ベースを選ぶページから) */
export function openRecipesPage(): void {
  if (SIM_LOCKED) return;
  leaveThen("page=recipes", () => {
    s.hold(null);
    feedbackPage.value = false;
    treePage.value = false;
    dailyPage.value = null;
    skinsPage.value = false; closeExtraPages();
    recipesPage.value = true;
  });
}

/** クラフトの道 (ツリー) のページを開く (開発版だけ)。step = ツリーの中のどの段か (段だけ替えるのも、これ。履歴に積む) */
export function openTreePage(step: TreeStep = "tree"): void {
  const go = (): void => {
    s.hold(null);
    feedbackPage.value = false;
    recipesPage.value = false;
    dailyPage.value = null;
    skinsPage.value = false; closeExtraPages();
    treeStep.value = step;
    treePage.value = true;
  };
  // デイリーの挑戦のページから上のタブの「シミュ」で来る時だけ聞く (ふだんのシミュの中の段の行き来は今までどおり聞かない)
  if (dailyPage.value && layerGuard) leaveThen(`page=sim-${step}`, go);
  else go();
}
/** ツリーのページを閉じてクラフトへ (上の切り替えタブの「エミュレーター」)。then = 閉じた後 (やめたら呼ばない) */
export function closeTreePage(then?: () => void): void {
  leaveThen("", () => {
    treePage.value = false;
    then?.();
  });
}

/** デイリークラフトチャレンジのページを開く (ヘッダーの「デイリー」・ページの中の移動。開発版だけ)。既定は一覧 */
export function openDailyPage(to: DailyView = { view: "list" }): void {
  leaveThen(dailyQuery(to), () => {
    s.hold(null);
    feedbackPage.value = false;
    recipesPage.value = false;
    treePage.value = false;
    skinsPage.value = false; closeExtraPages();
    dailyPage.value = { ...to };
  });
}
/** スキンの一覧のページを開く (ヘッダーの「コスメティック」。開発版だけ) */
export function openSkinsPage(): void {
  leaveThen("page=skins", () => {
    s.hold(null);
    feedbackPage.value = false;
    recipesPage.value = false;
    treePage.value = false;
    dailyPage.value = null; postPage.value = null; closeExtraPages();
    skinsPage.value = true;
  });
}
/** スキンの一覧のページを閉じてクラフトへ戻る */
export function closeSkinsPage(): void { skinsPage.value = false; }
/** ヴァールの天秤 (Web) のページを開く (上のタブの「ヴァールの天秤」、スイッチ vaalGemWeb。U-49g)。閉じるのは vaal-page.ts */
export function openVaalPage(): void { leaveThen("page=vaal", () => { s.hold(null); leaveSubPages(); vaalPage.value = true; }); }
/** 相場のページを開く (上のタブの「カレンシー相場」、スイッチ marketWeb。U-49h)。閉じるのは market-page.ts */
export function openMarketPage(): void { leaveThen("page=market", () => { s.hold(null); leaveSubPages(); marketPage.value = true; }); }
/** デイリーのページを閉じてクラフトへ戻る (クラフト画面は隠していただけなので、前の状態のまま) */
export function closeDailyPage(): void { dailyPage.value = null; }
/** デイリーのページ → URL の query (page と q) */
function dailyQuery(d: DailyView): string {
  const q = new URLSearchParams({ page: d.view === "start" ? "daily-start" : "daily" });
  if (d.view !== "list" && d.q) q.set("q", d.q);
  return q.toString();
}
/** URL の query → デイリーのページ (デイリーでなければ null) */
function dailyOf(p: string): DailyView | null {
  const q = new URLSearchParams(p);
  const k = q.get("page"), id = q.get("q") ?? undefined;
  if (k === "daily-start" && id) return { view: "start", q: id };
  if (k === "daily" || k === "daily-start") return id ? { view: "detail", q: id } : { view: "list" };
  return null;
}

/** ベース選びのページを開く (「ベースを変える」) */
function openBasePage(): void {
  leaveThen("page=base", () => {
    s.hold(null);
    recipesPage.value = false;
    treePage.value = false;
    dailyPage.value = null;
    skinsPage.value = false; closeExtraPages();
    basePage.value = true;
  });
}

/**
 * ベースを選ぶ画面が自分で出ている (まだ選んでいない。人が開いたのではない)。今出ているページがベース選びの時だけ
 * (ツリーなど別のページを出している間も true だと、そこから「← 戻る」で出る時に履歴を積まず置き換え、ブラウザの戻るでツリーに戻れなかった。2026-10-23)
 */
const autoBase = computed(() => baseUnpicked.value && !basePage.value && page.value === "page=base");

/** 今のページ (URL の query の 1 組。空 = エミュレーターなど今までの画面) */
export const page = computed((): string => {
  if (feedbackPage.value) return "page=feedback";
  if (recipesPage.value) return "page=recipes";
  if (treePage.value) return `page=sim-${treeStep.value}`;
  if (dailyPage.value) return dailyQuery(dailyPage.value);
  if (skinsPage.value) return "page=skins";
  if (vaalPage.value) return "page=vaal"; if (marketPage.value) return marketQuery();
  if (postPage.value) return postQuery(postPage.value); // 人が書く記事 (post-page.ts)
  if (routesOpen.value) return "page=routes";
  const id = topic.value?.id ?? course.value?.id;
  if (id) return `course=${id}`;
  if (s.mode.value === "tutorial") return "page=guide";
  if (s.replay.value) return "";
  if (basePage.value || baseUnpicked.value) return "page=base";
  return "";
});

/** タブの題 */
export const pageTitle = computed((): string => {
  const p = page.value;
  if (p === "page=feedback") return tr("要望・バグを送る — ExileDesk", "Send feedback — ExileDesk");
  if (p === "page=routes") return tr("スパムシミュレーター — ExileDesk", "Spam simulator — ExileDesk");
  if (p === "page=recipes") return tr("レシピ — シミュレーター — ExileDesk", "Recipes — Simulator — ExileDesk");
  if (p === "page=sim-tree") return tr("クラフトの道 (ツリー) — ExileDesk", "Craft route tree — ExileDesk");
  if (p === "page=skins") return tr("コスメティック (PoE1 の MTX・スキン) — ExileDesk", "Cosmetics (PoE1 MTX & skins) — ExileDesk"); // 検索で「PoE2 MTX」と探す人向け (ブラック 10 代目の呼び名の決め)
  if (p === "page=vaal") return tr("ヴァールの天秤 (ジェムコラプトの賭け) — ExileDesk", "Vaal Scales (gem corruption) — ExileDesk"); if (p === "page=market") return tr("カレンシー相場 — ExileDesk", "Currency Market — ExileDesk"); if (p === "page=market-unique") return tr("ユニーク相場 — ExileDesk", "Unique Market — ExileDesk");
  if (p === "page=sim-base") return tr("ベースを選ぶ — シミュレーター — ExileDesk", "Choose a base — Simulator — ExileDesk");
  if (p === "page=sim-mods") return tr("完成の MOD — シミュレーター — ExileDesk", "Target mods — Simulator — ExileDesk");
  const d = dailyOf(p), pt = postTitle(p);
  if (pt) return pt;
  if (d) return d.view === "list" ? tr("デイリークラフトチャレンジ — ExileDesk", "Daily Craft Challenge — ExileDesk") : d.view === "detail" ? tr("お題 — デイリークラフトチャレンジ — ExileDesk", "Challenge — Daily Craft Challenge — ExileDesk") : tr("フラクチャー選び — デイリークラフトチャレンジ — ExileDesk", "Pick a fracture — Daily Craft Challenge — ExileDesk");
  const t = topic.value?.title ?? course.value?.video.title;
  if (t) return `${tr(t[0], t[1])} — ExileDesk`;
  if (p === "page=guide") return tr("使い方・コツ — ExileDesk", "Guide & Tips — ExileDesk");
  if (p === "page=base") return tr("ベースを選ぶ — ExileDesk", "Choose a base — ExileDesk");
  return tr("ExileDesk — PoE2 クラフトシミュレーター", "ExileDesk — PoE2 Craft Simulator");
});

const PAGE_KEYS = ["guide", "base", "feedback", "routes", "recipes", "sim-tree", "sim-base", "sim-mods", "skins", "vaal", "market", "market-unique", "daily", "daily-start"];
function urlFor(p: string): string {
  const u = new URL(location.href);
  u.searchParams.delete("page");
  u.searchParams.delete("course");
  u.searchParams.delete("q"); u.searchParams.delete("id"); u.searchParams.delete("new");
  // sample はツリーの見本を開く鍵。ツリーを出る時は消す (残すと「← 戻る」で /?sample=… になっていた。2026-10-23 シミュのモンキー 2 回目)
  if (!(p in TREE_PAGES)) u.searchParams.delete("sample");
  for (const [k, v] of new URLSearchParams(p)) u.searchParams.set(k, v);
  return u.pathname + u.search + u.hash;
}
function pageOfUrl(): string {
  const q = new URLSearchParams(location.search);
  const c = q.get("course");
  if (c) return `course=${c}`;
  const p = q.get("page");
  if (p === "daily" || p === "daily-start") return dailyQuery(dailyOf(q.toString())!);
  if (p === "post" && postOf(q.toString())) return postQuery(postOf(q.toString())!);
  return p && PAGE_KEYS.includes(p) ? `page=${p}` : "";
}
/** URL を今の画面に合わせる (出せなかったページ・自分で出たベース選び。履歴は積まない) */
function syncUrl(): void {
  if (pageOfUrl() !== page.value) try { history.replaceState(history.state, "", urlFor(page.value)); } catch { /* 変えられなくても開く */ }
}

/** URL のページを画面に出す (開いた時・戻る / 進む) */
let applying = false;
function apply(p: string): void {
  applying = true;
  try {
    if (p === "page=feedback") { feedbackPage.value = true; return; }
    feedbackPage.value = false;
    if (p === "page=recipes" && !SIM_LOCKED) { recipesPage.value = true; return; }
    recipesPage.value = false;
    if (p in TREE_PAGES) { treeStep.value = TREE_PAGES[p]; treePage.value = true; return; }
    treePage.value = false;
    const d = dailyOf(p);
    if (d) { dailyPage.value = d; return; }
    dailyPage.value = null;
    if (p === "page=skins") { skinsPage.value = true; return; }
    vaalPage.value = p === "page=vaal" && flag("vaalGemWeb"); marketPage.value = applyMarket(p); if (vaalPage.value || marketPage.value) return;
    postPage.value = postOf(p); if (postPage.value) return;
    skinsPage.value = false; closeExtraPages();
    if (p.startsWith("course=")) {
      const c = TOPIC_COURSES.find((x) => x.id === p.slice(7) && courseShown(x));
      if (c) { if (topic.value?.id !== c.id) { leaveSubPages(); s.hold(null); endLesson(); const at = courseBack?.id === c.id ? courseBack.at : 0; courseBack = undefined; startTopicAt(c, at); } return; }
      p = "page=guide";
    }
    if (p === "page=guide") { if (page.value !== p) openGuide(); return; }
    // スパムシミュレーターは URL からも開く (s.ready の後なので今のアイテムで「狙う MOD を選ぶ」から。途中の結果は再読み込みで消える。モンキー 10-23 の 2)
    if (p === "page=routes" && routesOpen.value) return;
    if (s.mode.value === "tutorial" || inLesson.value) { s.hold(null); endLesson(); s.mode.value = "hand"; }
    if (p === "page=routes") {
      leaveSubPages(); openRoutes();
      if (routesBack) { routesRunes.value = routesBack.runes; routesTarget.value = routesBack.target; routesBack = undefined; }
      return;
    }
    if (p === "page=base") { openBasePage(); return; }
    leaveSubPages();
    // 旧シミュレーターの工程 (page=sim-<工程>) は 10-22 に消した。古い URL はクラフトのまま開く
  } finally {
    applying = false;
    syncUrl();
  }
}

export function startPages(): void {
  // 読み込み (s.ready) を待ってから URL のページへ (コースはデータが要る)
  // M-03 (要望 a7fad5eb): ?page=base を新しく開いた時 (ブックマーク・打ち直し・入力の補完・外) は最初の画面 (作りかけかハンマー)。
  // 0.1.868 の前は初めての人の URL を ?page=base に書き換えていたので履歴に残っていた。戻る・リロード・サイトの中のリンク・録画 (?rec=1) はベース選びのまま
  const first = pageOfUrl() === "page=base" && !REC && arriveKind() === "fresh" ? "" : pageOfUrl();
  const stop = watch(() => s.ready.value, (r) => {
    if (!r) return;
    stop();
    if (first) apply(first);
    else syncUrl();
    if (backNav()) placeAt(yBack); // ブラウザの戻る・進むで来た読み込みだけ離れた時の位置へ。記事のロゴなどリンクで来た時は一番上 (backPlace)
    yBack = undefined;
  }, { immediate: true });
  // ページと「自分で出たベース選びか」を組で見る。auto = 移る直前のページが自分で出たベース選びだったか
  // (前は移った時にだけ覚え直していたので、?page=base を直に開いた時の「自分で出た → 人が開いた」(ページの文字は同じ) を取りこぼし、戻るで飛ばされていた。2026-10-23)
  watch(() => [page.value, autoBase.value] as const, ([p, nowAuto], [old, auto]) => {
    if (p === old) return;
    movedAt = performance.now();
    pageTick.value++; // ページを移った = 広告の枠の出し直し (utils/ads.ts、60 秒に 1 回まで)
    // Y-13・Y-105: ページを移った印 (D1 の screen。広告のページの数を見る)。クラフト画面へ戻ったのも 1 ページ (広告の枠を出し直すので。2026-10-19 PV の点検で抜けていた)
    if (p === "page=guide") track("page:guide");
    else if (p.startsWith("course=")) track("page:course", p.slice(7));
    else if (p === "page=base") track("page:base");
    else if (p === "page=feedback") track("page:feedback");
    else if (p === "page=recipes") track("page:recipes");
    else if (p === "page=sim-tree") track("page:tree");
    else if (p === "page=sim-base") track("page:sim-base");
    else if (p === "page=sim-mods") track("page:sim-mods");
    else if (dailyOf(p)) track("page:daily", dailyOf(p)!.view);
    else if (tabScreenOf(p)) track("page:tab", tabScreenOf(p)!); // 上のタブの 1 枚のページ (相場・天秤・コスメ …) は表 web-tabs.json から
    else if (postOf(p)) track("page:post", postOf(p)!.id ? "edit" : postOf(p)!.isNew ? "new" : "list");
    else if (p === "page=routes") track("page:routes");
    else if (p.startsWith("page=sim-")) track("page:sim", p.slice(9));
    else if (p === "") track("page:craft");
    if (applying || pageOfUrl() === p) return;
    // 自分で出たベース選び (初めて・白に戻した後) と、そこから選んで出た時は積まない (戻るで選ぶ前に戻っても選び直しになるだけ)
    try {
      // 自分で出たベース選びへ移る時は、クラフトの画面が替わっただけの時 (白に戻した後など) だけ積まない。ツリーなどから出た時は積む (戻るでそのページへ)
      if (auto || (nowAuto && old === "")) { history.replaceState(history.state, "", urlFor(p)); notePage(histAt, p); }
      else { placeOf.set(histAt, lastY); history.pushState(stateAt(++histAt), "", urlFor(p)); notePage(histAt, p); }
    } catch { /* 積めなくても画面はそのまま */ }
  });
  try { history.replaceState(stateAt(histAt), ""); notePage(histAt, page.value); } catch { /* 番号が無くても戻る / 進むはできる (聞いた時に URL を戻せないだけ) */ }
  window.addEventListener("popstate", () => {
    const to = pageOfUrl(), at = histOf();
    if (popBack) { popBack = false; return; } // 聞くために元の位置へ戻った分
    const step = histAt - at;
    if (popThrough || !mustAsk(to) || !step) { popThrough = false; placeOf.set(histAt, lastY); histAt = at; notePage(at, to); apply(to); placeAt(placeOf.get(at)); return; }
    // 保存していない変更がある: 履歴の元の位置 (ツリー) へ戻してから聞く (積み直さないので、やめた後の戻るもすぐ聞く)。「保存せずに終了」なら行こうとした所へ (その 1 回は聞かない)
    popBack = true;
    history.go(step);
    askOut(() => { popThrough = true; history.go(-step); });
  });
  // 閉じる・読み直す・外のリンク (ブログなど) はブラウザの確かめ
  // 新しい版の直後の自動の読み直し (web.html の __staleReload が __staleGo を立てる) では聞かない。作りかけの木はシミュが pagehide で取っておき、読み直した後に戻す (2026-10-26 オーナー「A で」、シミュ部長 30)
  window.addEventListener("beforeunload", (e) => { if (!(window as { __staleGo?: unknown }).__staleGo && mustAsk("unload")) e.preventDefault(); });
  // ページが替わった直後 (0.5 秒) のクリックは受けない (「← 戻る」のダブルクリックの 2 回目が、移った先の同じ位置のヘッダーの「ブログ」に当たって /blog/ へ飛んだ。モンキーテスト 10-23 の 3)
  // 比べるのは押された時刻 (e.timeStamp)。移った先の描画が重いと 2 回目のクリックが待たされ、配られる時には 300ms を過ぎていた (10-23 シミュ部長の確かめ)
  // 守っている間のクリックは守りを延ばす (8 連打だと 0.5 秒を過ぎた後ろのクリックがブログに当たった。10-23 ジン部長の確かめ)
  // 上の切り替えタブ (ModeTabs) は守らない。どのページでも同じ位置で、続けて押すとずっと捨てられて替わらなかった (10-23 オーナー「エミュとシミュを高速でタブ替えすると死ぬほど重い」)
  for (const ev of ["click", "pointerdown"]) window.addEventListener(ev, (e) => { if (e.timeStamp - movedAt < MOVE_GUARD_MS && !(e.target as Element | null)?.closest?.("[data-mode-tab]")) { movedAt = e.timeStamp; e.preventDefault(); e.stopPropagation(); } }, { capture: true });
}
/** ページが替わった時刻と、その後クリックを受けない長さ */
let movedAt = -Infinity;
const MOVE_GUARD_MS = 500;
