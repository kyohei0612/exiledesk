<!--
  CraftStage.vue — クラフトステージ (2026-09-27、ADR-001 docs/decisions/001-craft-stage.md)

  オーナー:「動画映えするシミュレーター、配信用。実際に同じ挙動でカレンシーをクリックして押すと変化する」「クラフトステージでいこう」
  「操作は Craft of Exile 仕様 (カレンシーアイコンをクリックしてカーソルに持ち、アイテムをクリックで適用)」。
  4 つの枠: アイテム枠 ([[StageItemCard.vue]]) / カレンシー棚 ([[CurrencyShelf.vue]]) / 直前の変化 / 工程履歴 ([[StageHistory.vue]])。
  持っている間はカーソルにアイコンが付く。Esc / 右クリックで手放す。R (Ctrl+Z も) で 1 手戻す。
  再生モード: URL の ?stage-plan=<手順 JSON>&step=N で、その手まで進めた状態 (POE2Tube の撮影用)。
  状態と操作は [[craft-stage.ts]]、1 手の中身は services/craft-stage (計算機と同じ規則)。
-->
<script setup lang="ts">
import { preloadSfx, setSfxOff, sfxOff } from "../../utils/sfx";
import { scrollToTop } from "../../utils/keep-place";
import { baseNameOf, tr } from "../../i18n/lang";
import { LOG_KEEP, TUTORIAL_LOCKED } from "../../state/craft-stage";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePinTop } from "./use-pin-top";
import { usePhone } from "../../utils/use-phone";
import { useDismiss } from "../../utils/use-dismiss";
import { toCss } from "../../utils/zoom";
import StagePhoneBar from "./StagePhoneBar.vue";
import BusyTag from "../../components/ui/BusyTag.vue";
import StageSettings from "./StageSettings.vue";
import { useStageBase } from "./use-stage-base";
import { useTabFresh } from "./use-tab-fresh";
import StageItemCard from "../../components/for-share/item/StageItemCard.vue";
import StageQualityBar from "../../components/for-share/item/StageQualityBar.vue";
import GrantedSkillPick from "../../components/for-share/trade/GrantedSkillPick.vue";
import { tradeSkill } from "../../state/emulator/trade-skill";
import StageSanctifyBar from "./StageSanctifyBar.vue";
import StageAimPanel from "./StageAimPanel.vue";
import StageForesight from "./StageForesight.vue";
import StageBasePage from "./StageBasePage.vue";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import StageHomeBar from "./StageHomeBar.vue";
import { PAGES_ON, ROUTES_MAX, basePage, baseUnpicked, openRoutes } from "../../state/web-page"; // Web のページ (ベース選び。web/page.ts)
import { openSharedRecipe, simEmuNote } from "../../state/for-share/sim-links";
import StageAimPicker from "./StageAimPicker.vue";
import CurrencyShelf from "../../components/for-share/shelf/CurrencyShelf.vue";
import ShelfUnusableToggle from "../../components/for-share/shelf/ShelfUnusableToggle.vue";
import StageHistory from "./StageHistory.vue";
import StageSaves from "./StageSaves.vue";
import StageWaystoneRewards from "./StageWaystoneRewards.vue";
import { OMEN_KEY, forceKey, tierRankOf, isRune, hasQuality, isWaystone, type StageMod, isSanctifySet, runeNameOf, RUNE_PREFIX, IMPLICIT_SET, isCatalystSet, isQualitySet, QUALITY_CAP, sanctifyPreview } from "../../services/craft-stage/engine";
import { sanctifyK } from "../../state/for-share/stage-tuning";
import { previewUse, unsocketKey, sanctifySetKey, catalystSetKey, implicitSetKey, qualityCapKey, qualitySetKey } from "../../services/emulator/emu-engine";
import { courseActive as inLesson, courseHidesEmulator, courseHidesShelf, endLesson, CourseHost } from "../tutorial/course-entry"; // チュートリアルのコースの間 (2026-10-17)。隠す判定は course-host に 1 か所 (R4 手 2)
import RevealPanel from "./RevealPanel.vue";
import StageReforgePanel from "./StageReforgePanel.vue"; // 1.0 の印を選んでリフォージ (M-18b・M-18c)
import { useForgeRows } from "./use-forge-rows";
import { forgeAttach, forgeDisarm, forgeKey, isPendingMark } from "../../state/emulator/forge-pick";
import { useOmenMemory } from "../../state/emulator/omen-memory";
import { useStageFx } from "../../components/for-share/use-stage-fx";
import StageModList from "./StageModList.vue";
// 部ごとの差し込み口 (2026-10-20 R4): シミュレーターと使い方・コースの中身は各部の部品が持つ
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import SiteSkinPicker from "../../components/for-share/SiteSkinPicker.vue";
import { craftStage, iconOf, nameOf } from "../../state/craft-stage";
import { displayCurrency } from "../../state/display-currency";
import HeldOmens from "../../components/for-share/shelf/HeldOmens.vue";
import HeldCursor from "../../components/for-share/shelf/HeldCursor.vue";
import { heldOmensOf } from "../../components/for-share/shelf/held-omens";
import ModalShell from "../../components/ui/ModalShell.vue";
import Icon from "../../components/ui/Icon.vue";
import { preventMenu } from "../../utils/no-context-menu"; // 右クリックで離す。文字の欄・選んだ文字の上はメニューを残す (U-38)

const s = craftStage;
/** Web で 50 手より前を消したか (頭の手の番号が 1 より大きい、M-45)。工程の下の一言 (要望 939d54db) */
const histCut = computed(() => (s.log.value[0]?.out.index ?? 1) > 1);
// お告げは持った物ごとに覚える (持ち替えで前の物のお告げは外れる。スイッチ omenPerHeld、オーナー 10-26 夜)
useOmenMemory(() => !!inLesson.value);
/** ルーンを持ってルーンの入ったソケットを押した: そのソケットを置き換える手 (`rune:<名前>@<n>`)。ルーン以外はアイテムを押したのと同じ */
function useAtSocket(n: number): void {
  const k = s.held.value;
  if (k && isRune(k)) s.use(`${RUNE_PREFIX}${runeNameOf(k)}@${n}`);
  else if (!forgeAttach()) s.use(); // 印の素材はカードと同じく付けるだけ (M-18b)
}
onMounted(() => void s.init());
/** スマホで上に貼るカードは、この画面のすぐ前に貼り付く帯があればその下に貼る (M-72b、use-pin-top.ts) */
const rootEl = ref<HTMLElement | null>(null);
usePinTop(rootEl);
// シミュレーターのレシピの URL (#recipe=、recipe-share.ts) から来た時・同じタブに貼った時は、そのレシピで始める
// ジェムコラプトの画面を開いていたら閉じる (開いたままだと上に残り、URL はシミュレーターなのにジェムコラプトが見えていた。2026-10-19 モンキーテスト)
const openRecipeUrl = (): void => { if (location.hash.startsWith("#recipe=")) openSharedRecipe(); };
onMounted(() => { openRecipeUrl(); window.addEventListener("hashchange", openRecipeUrl); });
onBeforeUnmount(() => window.removeEventListener("hashchange", openRecipeUrl));
// M-22 使った時の音を先に読んでおく (初めて使うカレンシーで遅れないように)
onMounted(preloadSfx);
/** 読めなかった時の「もう一度」 */
function retryInit(): void { s.error.value = null; void s.init(); }

/**
 * ジュエルはアイテムレベルの欄を出さない (2026-10-12 オーナー「ジュエルにアイテムレベルって意味あるんか、なかったら表示しなくていい」:
 * MOD は全部レベル 1・重みは全部同じで、付く物はアイテムレベルで変わらない)。カレンシー・骨の制限も掛けない (apply-currency の noIlvl)
 */

/** 持っているカレンシーのアイコンをカーソルに付ける */
const mouse = ref({ x: 0, y: 0 });
// マウスの位置は拡大前の CSS ピクセルに直して持つ (fixed の left/top に入れるため)。1660 幅より広い窓 (全画面 1920 で zoom 1.157) で
// カーソルに付く絵と波紋が右下にずれていた (2026-10-08 POE2Tube 要望 ㊳。clientX は実ピクセル、fixed の left は CSS ピクセル)
const onMove = (e: MouseEvent) => (mouse.value = { x: toCss(e.clientX), y: toCss(e.clientY) });
const self = getCurrentInstance();
/** 自分が見えているか。ほかのページ (ツリー・スパムシミュ・デイリー・要望・レシピ) の後ろで隠れている時は false (WebApp.vue の v-show) */
function shown(): boolean {
  const root = self?.proxy?.$el as HTMLElement | undefined;
  return !(root instanceof HTMLElement) || root.getClientRects().length > 0;
}
function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") s.hold(null);
  // 隠れている時は動かさない (2026-10-22 ツリーで Tab を押すと MOD 一覧が開いた)
  if (!shown()) return;
  // 入力欄の中 (MOD 一覧・ベースの検索) と窓を開いている時は、文字の取り消しや窓の物に任せる (2026-10-10 点検: 文字ではなく 1 手戻っていた)
  const t = e.target as HTMLElement | null;
  const typing = !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
  const dialog = !!document.querySelector("[role=dialog], [aria-modal=true]");
  // M-17 MOD 一覧の窓: Tab でいつでも開け閉め (2026-10-11 オーナー)。Esc は ModalShell が窓だけ閉じる (持っている物は離さない)
  const otherDialog = document.querySelectorAll("[role=dialog], [aria-modal=true]").length > (s.modOverlay.value ? 1 : 0);
  if (e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey && !typing && !otherDialog && s.item.value && (s.mode.value === "hand" || s.replay.value) && !phone.value) { e.preventDefault(); s.modOverlay.value = !s.modOverlay.value; return; }
  // 1 手戻す: R (2026-10-11 オーナー「Ctrl+Z はデフォルトみたいな存在だから R でいい」)。Ctrl+Z も残す
  // やり直し: Ctrl+Shift+Z・Ctrl+Y (スイッチ emuRedo、U-25 シミュのツリーと同じ鍵。オーナー 10-28「統一で」)
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  const redoKey = mod && ((e.shiftKey && k === "z") || (!e.shiftKey && k === "y"));
  const undoKey = !redoKey && ((!mod && !e.altKey && k === "r") || (mod && k === "z"));
  if ((undoKey || redoKey) && !e.repeat && !typing && !dialog && (s.mode.value === "hand" || s.replay.value)) { e.preventDefault(); if (!inLesson.value) (redoKey ? s.redo() : s.undo()); } // コースの間は戻さない (もう一度で)
}
/** M-18b 付けた状態の Esc は付けた状態だけやめる (素材は持ったまま、何も減らない)。外の Esc (持ち物を離す) より先に受ける */
function onForgeEsc(e: KeyboardEvent): void {
  if (e.key !== "Escape" || !forgeKey.value || !shown() || document.querySelector("[role=dialog], [aria-modal=true]")) return;
  forgeDisarm();
  e.preventDefault();
  e.stopPropagation();
}
/** M-18b 付けた状態でもう一度カードを押す (MOD の行・ボタン以外) と付けた状態だけやめる (オーナー 12-09「キャンセルももっかい押したらキャンセルしたい」)。
 * 先に (capture で) 見るので、付けた同じ押しではやめない (付けるのはカードの @use = 泡で後)。やめたらカードへは届けない:
 * 本物の押しは間に描き直しが入り、カードが「持っている」に戻って @use でまた付けていた (12-09 確かめ) */
function onWellClick(e: MouseEvent): void {
  if (!forgeKey.value || (e.target as HTMLElement | null)?.closest("[data-card-mod], [data-fracture-head], button, input, select, a[href]")) return;
  forgeDisarm();
  e.stopPropagation();
}
onMounted(() => { window.addEventListener("mousemove", onMove); window.addEventListener("keydown", onKey); window.addEventListener("keydown", onForgeEsc, true); });
onBeforeUnmount(() => { window.removeEventListener("mousemove", onMove); window.removeEventListener("keydown", onKey); window.removeEventListener("keydown", onForgeEsc, true); s.hold(null); });
/** M-10 押して持つ: 同じ物をもう一度で離す・別の物で持ち替え */
function hold(k: string): void { s.hold(s.held.value === k ? null : k); }
/** カレンシーの枠 (棚)。持っている間に、棚・アイテムのカード・スマホの下の帯・窓・小窓の外を押したら離す (2026-10-22 オーナー「キャンセルは枠の外をクリックで」。押した物には届ける) */
const shelfEl = ref<HTMLElement | null>(null);
// 隠れている時は離さない: 持つ物は全部のエミュで共通で、デイリーの投稿の中のエミュ (D-12) の品を押すと、隠れた上のタブのエミュが「外」と数えて打つ前に離していた (2026-11-09)
// 「1 手戻す」も外に数えない = 持ったまま戻す (M-14、スイッチ undoKeepHeld。オーナー 10-29「どうせもっかい打つ人多いだろうからね」)
// 押せる物 (ボタン・入力・選び箱・リンク・タブ) も外に数えない = 持ったまま押せて、その動きだけする。放すのは何も無い所・右クリック・Esc (M-12b、スイッチ heldKeepOnButtons。
// オーナー 11-12「持ったまま色々いじれるようにしてくれ。ボタンじゃないところで放しておｋ」)。次の手で狙うの欄 (行・「回す」) は今までどおり外に数える (行は持ち替え、M-12・M-32)
const HELD_KEEP = ", :is(button, a[href], input, select, textarea, label, summary, [role=button], [role=tab]):not([data-aim-panel] *)";
useDismiss(() => !!s.held.value && !s.replay.value, [shelfEl, () => cardEl.value], () => { if (shown() && !forgeDisarm()) s.hold(null); }, { swallow: false, keep: `[data-bottom-bar], [role=dialog], [aria-modal=true], [data-mod-add-menu], [data-helptip-pop], [data-mod-list], [data-reforge-panel]${", [data-rec=undo]"}${HELD_KEEP}` });
/** M-18b 1.0 の印の素材を持ってカードを押すと付けた状態 (打たない)、そこで MOD を押して印を選ぶ。外を押す・Esc は付けた状態だけやめる (固定はリフォージ = M-18c) */
const forge = useForgeRows((reason) => { s.miss.value = { n: (s.miss.value?.n ?? 0) + 1, reason }; });
/** 持っている物に掛けられるお告げ (欄は HeldOmens.vue。ここは slot を出すかだけ) */
// 品も渡す (ウェイストーンだけのカオスのお告げ 4 つはウェイストーンの時だけ並ぶ = エンジンの omensAllowedFor、E-18i・M-16d)
const heldOmens = computed(() => heldOmensOf(s.held.value, s.item.value));
/** M-40 持っている物を打つ前に光らせる: 変わる候補の MOD (オレンジの文字) と付く空き (緑の枠)。エンジンの previewUse から (2026-10-17 オーナー、前は削減のカオスだけ) */
const preview = computed(() => (s.held.value && s.item.value && s.data.value && !s.replay.value ? previewUse(s.data.value, s.item.value, s.held.value, s.omens.value) : null));
const doomed = computed(() => preview.value?.change ?? []);
/** M-42 打った瞬間の演出 (波紋・枠の光・「レアに!」など) */
const fx = useStageFx(mouse);
const fxCls = computed(() => (fx.value ? { hit: "stage-hit", up: "stage-up", shake: "stage-shake" }[fx.value.kind] : ""));
/** 付いた / 消えた MOD を光らせ直すための番号 (手ごとに変わる) */
const flashKey = computed(() => s.log.value[s.log.value.length - 1]?.out.index ?? 0);

/** 道具の帯のボタン (ゲームの 3 枚ボタン、src/styles/game-ui.css) */
const btn = "g-btn sm";
/**
 * スマホの形 (U-53、幅 1280 未満 = usePhone): 棚からアイテムまで縦に遠いので、何か持っている間は画面の下に「持っている物 → アイテムに使う」の帯を出す
 * (2026-10-08 オーナー「タップして使う時はアイテムに再度付けるような動作で。押した瞬間付けるだとお告げが使えない」。お告げは掛けてから「アイテムに使う」)
 */
const phone = usePhone();
/** アイテムのカードの枠 (持っている時、外を押すと離す判定から外す) */
const cardEl = ref<HTMLElement | null>(null);
/**
 * アイテムの MOD を右クリックでフラクチャー (今の段のまま固定。2026-10-09 オーナー「MOD 右クリックでフラクチャー化させてあげてもいいかも」)。
 * MOD 一覧の「フラクチャー」と同じ手 (レアだけ・道具なので 6 つまで = エンジンの TOOL_FRACTURE_MAX、E-40 の道具の行・オーナー 12-18。7 つ目はエンジンの理由「フラクチャーは 6 つまで」が出る)
 */
/** M-54 品質の欄: 続けて押した分は 1 手にまとめる (前の手も品質の手なら戻してから) */
function setQuality(n: number, tag?: string): void {
  // 種類は戻す前に読む (前の手が種類を付けた手なら、戻すと消える)
  const keep = tag ?? s.item.value?.qualityTag ?? null;
  const last = s.log.value[s.log.value.length - 1];
  if (last && isQualitySet(last.out.currency)) s.undo();
  s.use(qualitySetKey(n, keep));
}
/** カタリストの品質の欄 (ベースの品質とは別に持つグラスピングメイル)。続けて押した分は 1 手にまとめる (品質と同じ) */
function setCatalyst(n: number, tag: string): void {
  const last = s.log.value[s.log.value.length - 1];
  if (last && isCatalystSet(last.out.currency)) s.undo();
  s.use(catalystSetKey(n, tag));
}
/** 暗黙の値を手で上下 (カードの ▲▼)。同じ行を続けて変えた分は 1 手にまとめる (品質と同じ) */
function setImplicit(line: number, values: number[]): void {
  const last = s.log.value[s.log.value.length - 1];
  if (last && last.out.currency.startsWith(`${IMPLICIT_SET}${line}:`)) s.undo();
  s.use(implicitSetKey(line, values));
}
/** 聖別の倍率を決めている間のカードの見本 (今の値 × 倍率、スイッチ sanctifyHint、M-55)。打つまでアイテムは変わらない。打てない時は null */
const sanctifySample = computed(() => {
  const it = s.item.value, d = s.data.value;
  if (!it || !d || s.replay.value || sanctifyK.value == null || !s.omens.value.includes(OMEN_KEY.sanctification) || s.usable("divine")) return null;
  return sanctifyPreview(d, it, sanctifyK.value / 100);
});
function setSanctify(k: number | "max" | "min"): void {
  const last = s.log.value[s.log.value.length - 1];
  if (last && isSanctifySet(last.out.currency)) s.undo();
  s.use(sanctifySetKey(k));
}
/** 品質の上限 (プルダウン)。続けて変えた分は 1 手にまとめる */
function setQualityCap(n: number): void {
  const last = s.log.value[s.log.value.length - 1];
  if (last && last.out.currency.startsWith(QUALITY_CAP)) s.undo();
  s.use(qualityCapKey(n));
}
/** MOD 一覧を重ねて開く (飛ばない。2026-10-11 オーナー「ジャンプしなくていいから MOD 一覧が全て画面に出て」) */
function toModList(): void { s.modOverlay.value = true; }
watch(() => s.item.value, (it) => { if (!it) s.modOverlay.value = false; });
/** 「エミュで試す」の訳 (M-06d) はベースを変えたら消す (sync = 入口がベースを入れた後に訳を入れる順のまま) */
watch(() => s.base.value, () => { simEmuNote.value = null; }, { flush: "sync" });
function fractureMod(m: StageMod): void {
  if (isPendingMark(m)) return; // M-18b リフォージ待ちの印の行 (FORGEMARKED) はフラクチャーにしない (外すのは素材を持って押す)
  if (m.fractured) { s.use(forceKey(m.modId, null, "u")); return; } // フラクチャー済みは右クリック (押しても) で外す (2026-10-18 オーナー)
  const d = s.data.value; s.use(forceKey(m.modId, d ? `T${tierRankOf(d, m.modId, m.tierIndex)}` : null, "f")); // データに無い MOD はエンジン (applyForce) が止める
}
/** 発現の候補が出ている時: 帯を「発現する MOD を選ぶ ↑」にしてパネルへ送る (骨 → 発現の流れ。2026-10-08 レビュー A3) */
function scrollToReveal(): void { scrollToTop(document.querySelector("[data-reveal-panel]"), "smooth", "center"); }
/**
 * 手で打つ画面の今のアイテムをそのままシミュレーションの始めの状態に (2026-10-08 オーナー「その MOD が付いた状態以降を確認したい時があるから、
 * 手打ちからそのまま持っていくコース」)。ベース・アイテムレベルは同じ、ベース代の既定は 手打ちの累計 + 白ベース代
 */
/** アプリ版だけ (Web 版は POE2Tube 用の JSON・動画モードを出さない) */
const inApp = isTauriRuntime();
const guidePage = computed(() => !inApp && s.mode.value === "tutorial" && !inLesson.value && !s.replay.value); // Web の使い方・コツのページ (コース一覧)
// ベースを選んだか・選ぶ (設定の欄と共通、use-stage-base.ts)
const { handNoBase } = useStageBase();
// M-02・M-04 Web はベース選びを別のページに (?page=base、StageBasePage.vue)。まだ選んでいない時もそのページ (エミュレーターだけ。シミュレーターは今まで通り)
watch(() => PAGES_ON && !s.replay.value && s.mode.value === "hand" && handNoBase.value, (u) => { baseUnpicked.value = u; }, { immediate: true });
const subPage = computed(() => PAGES_ON && !s.replay.value && s.mode.value === "hand" && !inLesson.value && (basePage.value || baseUnpicked.value));
useTabFresh(endLesson); // 上のタブで初めてと同じ形に (U-27・M-03)
function pickMode(m: typeof s.mode.value): void {
  s.hold(null); endLesson(); s.mode.value = m;
}
</script>

<template>
  <!-- スクロールバーの分の幅は常に取っておく (出たり消えたりで横幅が変わり、ぎりぎりの高さでベースの並びが組み直されて跳んだ。2026-10-10 オーナー) -->
  <div ref="rootEl" data-stage-root class="h-full overflow-auto p-4 @container [scrollbar-gutter:stable]" :class="phone && s.mode.value === 'hand' && (s.held.value || s.offers.value) ? 'pb-32' : ''" @contextmenu="preventMenu($event); s.hold(null)">
    <!-- スマホ: 持っている物の帯 (画面の下に固定)。アイテムに使う / 離す (StagePhoneBar.vue) -->
    <StagePhoneBar v-if="phone && s.mode.value === 'hand' && (s.held.value || s.offers.value) && !s.replay.value" @scroll-to-reveal="scrollToReveal" />
    <div v-show="!subPage"><!-- ベース選びのページの間は中身を隠す (消さないので戻ると元のまま) -->
    <!-- スイッチ siteLook: 大きい題の帯はクラフト台では出さず、使い方・コツのページだけ (U-49、オーナー 11-03「ベース選ぶところだけ」「ずっとおっても邪魔」)。
         音・表示通貨・色は下の切り替えタブの行の右端 -->
    <h1 v-if="guidePage" class="g-tabbar g-brush flex items-center text-[22px] max-md:text-[15px] text-[var(--exile-color-text-title)]"><span class="g-plate">{{ tr("使い方・コツ", "Guide & Tips") }}</span></h1>
    <div v-if="(s.mode.value === 'tutorial' || inLesson) && !s.replay.value && !TUTORIAL_LOCKED" class="mb-3 flex items-start justify-between gap-4">
      <div class="min-w-0 flex-1" data-rec-part="title">
        <!-- 画面名は他の画面と同じ窓の題の帯 (TabBar の .g-tabbar) -->
        <CourseHost v-if="(s.mode.value === 'tutorial' || inLesson) && !s.replay.value && !TUTORIAL_LOCKED" part="header" :guide-page="guidePage" />
      </div>
      <!-- シミュレーションの時はシミュレーションだけの表示通貨 (タブの行の右端) を使う。スマホは縦に積む (横に並べると題が 2 行に折れる) -->
    </div>

    <!-- 手で打つ / シミュレーション (2026-10-05、実験。オーナー「ステージにもう 1 個タブ作ってやってみるか」) -->
    <!-- 再生中も消さずに隠す (スイッチ siteLook の時は右端の表示通貨を残すので、行は出したままタブだけ隠す) -->
    <div v-show="true" data-rec-part="tabs" class="mb-4 flex flex-wrap items-center gap-1.5">
      <!-- スマホは 2 つで横幅を分ける (170px ずつだと 375px の画面からはみ出した。2026-10-13) -->
      <!-- Web の使い方・コツ・コースのページはタブではなく、ほかのページと同じ「← クラフトへ戻る」(2026-10-18 オーナー) -->
      <button v-if="!inApp && (guidePage || inLesson)" type="button" data-guide-back class="g-btn sm max-md:min-h-10" @click="s.hold(null); endLesson(); s.mode.value = 'hand'">{{ tr("← クラフトへ戻る", "← Back to craft") }}</button>
      <!-- エミュレーター / シミュレーターの帯は共通の部品 (ModeTabs、2026-10-23 オーナー「帯を 1 つにして両方に」)。ここだけのタブは slot に -->
      <ModeTabs v-else v-show="!s.replay.value" :active="s.mode.value === 'hand' && !inLesson ? 'hand' : null" @pick="(m) => m === 'hand' && pickMode('hand')">
        <!-- Web はタブに出さず、ヘッダーの「使い方・コツ」のページへ (2026-10-18 オーナー「1 回きりでしょこんなもん使うの、使い方にしまう」) -->
        <button data-ui="stage-tab-tutorial" v-if="!TUTORIAL_LOCKED && inApp" type="button" role="tab" :aria-selected="s.mode.value === 'tutorial' || inLesson" class="g-tab min-w-[170px] gap-1.5 !inline-flex max-md:min-w-0 max-md:flex-1 max-md:!px-1 max-md:!text-[12px]" :class="s.mode.value === 'tutorial' || inLesson ? 'on' : ''" @click="s.hold(null); endLesson(); s.mode.value = 'tutorial'">{{ tr("チュートリアル", "Tutorial") }}</button><!-- β は外した (入門〜中級の 6 コースを公開。2026-10-18 オーナーの UI 点検) -->
      </ModeTabs>
      <!-- 本番の作りだけ: 前の旧シミュの「1 つ戻す」の置き場 (#sim-tools、中身は空) の箱を戻す。スマホで全幅の 2 行目になり、行の間 6px が下の中身の位置を決めていた (本番と照らした差、シミュ部長 18 本目 10-24) -->
      <!-- スイッチ siteLook: 音・表示通貨・色はタブの行の右端に右寄せ (U-49、オーナー 11-03「上に詰めていいよ」) -->
      <div data-stage-top-tools class="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 max-md:shrink">
        <button v-show="s.mode.value === 'hand' && !s.replay.value" type="button" data-sfx-toggle class="g-btn sm shrink-0 !px-1 max-md:min-h-10" :aria-pressed="!sfxOff" :aria-label="sfxOff ? tr('使った時の音を出す', 'Turn use sounds on') : tr('使った時の音を消す', 'Turn use sounds off')" :title="sfxOff ? tr('使った時の音を出す', 'Turn use sounds on') : tr('使った時の音を消す', 'Turn use sounds off')" @click="setSfxOff(!sfxOff)"><Icon :name="sfxOff ? 'volume-x' : 'volume'" class="size-4" :class="sfxOff ? 'opacity-50' : ''" /></button>
        <CurrencyPicker v-show="s.mode.value === 'hand' || !!s.replay.value" data-rec-part="display-currency" />
        <!-- サイト全体の色の皮 (既定 / 日替わり / 12 か月、U-49b) -->
        <SiteSkinPicker />
      </div>
    </div>

    <!-- スイッチ maceHome: 紹介文 1 行と今日のデイリー・記事・シミュへの入口の細い帯 (M-02、オーナー 12-04) -->
    <StageHomeBar v-if="PAGES_ON && s.mode.value === 'hand' && !inLesson && !s.replay.value && s.play.value === 'emu'" />
    <!-- data-stage-table: スイッチ siteLook の時はここが外枠 1 枚の卓 (中の枠は外して仕切りの絵、U-49 の 3。styles/site-look.css) -->
    <div data-stage-table>
    <!-- 再生モード -->
    <div v-if="s.replay.value" class="mb-3 flex items-center gap-3 rounded-xl border border-sky-400/40 bg-sky-500/10 px-3 py-2 text-[12px]">
      <b class="text-sky-200">{{ tr("再生中", "Replaying") }}</b>
      <span>{{ s.replay.value.plan.title ?? s.replay.value.plan.base }} · {{ tr(`${s.log.value.length} 手目まで`, `up to step ${s.log.value.length}`) }} (seed {{ s.replay.value.plan.seed }})</span>
      <button data-ui="stage-replay-video" v-if="inApp" type="button" :class="btn" class="ml-auto max-md:hidden" @click="s.video.value = { from: 0, autoplay: false, controls: true }">{{ tr("動画モード", "Video mode") }}</button>
      <button data-ui="stage-replay-leave" type="button" :class="btn" @click="s.leaveReplay()">{{ tr("エミュレーターへ", "To Emulator") }}</button>
    </div>

    <!-- 設定と操作 (StageSettings.vue) -->
    <StageSettings :phone="phone" />
    <!-- シミュの「エミュで試す」で完成形を載せられず白で開いた訳 (M-06d、スイッチ simToEmu)。× かベースを変えると消える -->
    <p v-if="simEmuNote" data-sim-emu-note class="mb-3 flex items-center gap-3 rounded-lg border border-amber-300/40 bg-amber-400/10 px-3 py-2 text-[13px] text-amber-100"><span class="min-w-0 flex-1">{{ simEmuNote }}</span><button data-ui="stage-sim-note-close" type="button" class="g-btn sm shrink-0" :aria-label="tr('閉じる', 'Close')" @click="simEmuNote = null">×</button></p>
    <!-- 読めなかった時は「もう一度」(web/MarketNotice.vue と同じ。2026-10-10 動きの揃え 8) -->
    <p v-if="s.error.value" class="mb-3 flex items-center gap-3 rounded-lg bg-rose-500/10 px-3 py-2 text-rose-300"><span class="min-w-0 flex-1">{{ s.error.value }}</span><button data-ui="stage-retry" v-if="!s.data.value" type="button" class="g-btn sm shrink-0" @click="retryInit">{{ tr("もう一度", "Retry") }}</button></p>
    <p v-if="!s.ready.value && !s.error.value" class="py-12 text-center"><BusyTag :text="tr('クラフトのデータを読み込み中', 'Loading craft data')" /></p>

    <!-- 使い方とコースの本体 (差し込み口、CourseHost.vue。旧シミュレーターの工程ページは 10-22 にツリーへ置き換えて消した) -->
    <CourseHost part="main" :guide-page="guidePage" />
    <!-- ベースを選んだ後に出る中身はふわっと出す (2026-10-10 オーナー「切り替えがワープみたい」) -->
    <Transition name="stage-fade" appear>
    <div v-if="s.ready.value && ((s.mode.value === 'hand' && !handNoBase) || s.replay.value)" class="grid gap-4 max-md:grid-cols-[minmax(0,1fr)] @5xl:grid-cols-[auto_1fr]">
      <!-- アイテム枠 + 直前の変化 -->
      <!-- スマホは中身を外の縦積みに直に並べる (contents): カードを棚の所まで上に貼れるように、工程を棚の後へ回せるように (M-72、オーナー 11-10) -->
      <div class="flex min-w-0 flex-col items-center gap-8 max-md:contents">
        <!-- 品質を変える帯はアイテムの説明の窓の外、すぐ上 (2026-10-10)。カードの上の帯: 左に「MOD 一覧へ」、右に品質 (2026-10-10 オーナー「アイテムカードの枠左上に MOD 一覧へ、行ったり来たり、ワープでいい」) -->
        <div v-if="!courseHidesEmulator" class="-mb-6 flex w-full max-w-[480px] items-center gap-2 max-md:-mb-2">
          <button type="button" data-rec="mod-list-open" data-rec-part="mod-list-button" class="tbtn-top shrink-0" :title="tr('このベースに付く MOD の一覧へ (Tab でも開く)', 'Go to the mod list (Tab also opens it)')" @click="toModList">{{ tr("MOD 一覧", "Mod list") }}</button><!-- Tab の札は説明へ (品質の帯が 1 行に入らなかった。2026-10-18) -->
          <!-- M-50・M-51・M-52・M-53 品質の帯 (土台は for-share の StageQualityBar、続けた分は 1 手 = M-54) -->
          <!-- 品質の無い品 (石板、エンジンの hasQuality = E-18e) は帯を出さない (M-16c) -->
          <StageQualityBar v-if="s.item.value && !s.replay.value && hasQuality(s.item.value)" data-rec-part="quality" :item="s.item.value" class="flex-1" @quality="setQuality" @cap="setQualityCap" @catalyst="setCatalyst" />
        </div>
        <!-- 2 行目: 付与スキルの選び (嘆きの / 前兆の / 不在のアミュレットだけ。取引所の検索にも効く。M-05・U-12f、スイッチ tradeSkill、オーナー 11-13「1行目品質系の設定おいて二行目に付与スキルでプルダウン」) -->
        <!-- 聖別した品は聖別の帯を付与スキルの横に並べて 1 列に・カードの枠に食い込まない (U-12h2、スイッチ barOneRow、オーナー 11-19「聖別時はどれでもの横に置こうか1列で」) -->
        <div v-if="!courseHidesEmulator && s.item.value && !s.replay.value" data-stage-skill-row class="-mb-4 flex w-full max-w-[480px] flex-wrap items-center justify-end gap-x-3 gap-y-1 empty:hidden max-md:-mb-2"><GrantedSkillPick v-model="tradeSkill" :base="s.item.value.base" /><StageSanctifyBar v-if="s.item.value.sanctified" data-rec-part="sanctify" class="w-auto!" :item="s.item.value" @set="setSanctify" /></div>
        <div v-else-if="!courseHidesEmulator && s.item.value && !s.replay.value" data-stage-skill-row class="-mb-6 flex w-full max-w-[480px] justify-end empty:hidden max-md:-mb-2"><GrantedSkillPick v-model="tradeSkill" :base="s.item.value.base" /></div>
        <!-- M-16d ウェイストーンの品の上のご褒美の合計 (5 行・直前の手の増減。中身はエンジンの waystoneRewardsOf) -->
        <StageWaystoneRewards v-if="!courseHidesEmulator && s.item.value && !s.replay.value && isWaystone(s.item.value)" :item="s.item.value" class="relative z-10 mt-6 max-md:mt-2" />
        <!-- 聖別の数値を決める帯 (聖別したアイテムだけ、品質の帯の下。2026-10-20) -->
        <!-- スマホはカードそのものを上に貼る (下へ送っても打っている物が見える。前の文字だけの要約の帯の代わり、オーナー 11-10「今打ってるアイテムカードから固定に」) -->
        <div ref="cardEl" data-stage-well data-item-pin class="relative max-md:sticky max-md:top-[var(--stage-pin-top,0px)] max-md:z-30" :class="[fxCls, forgeKey ? 'forge-hold' : '']" :style="fx ? { '--fx': fx.color } : undefined" @click.capture="onWellClick">
        <!-- M-11 持ったままカードを押すと打つ (@use、打てない時は理由 = M-41)・M-48 シミュの札は出さない -->
        <!-- M-18b 素材を持って選ぶ間: ゲームの「Select the modifier you wish to replace」の 1 行 (城の白い石の札) -->
        <p v-if="forgeKey" data-forge-select class="forge-select">{{ tr('置き換える MOD を選んでください', 'Select the modifier you wish to replace') }}</p>
        <StageItemCard
          :doomed="doomed" :open="preview?.open"
          :item="sanctifySample ?? s.item.value!"
          :note="sanctifySample ? tr('見本です。打つと数値は振り直されます', 'Preview only. Values reroll when you craft') : forgeKey ? tr('MOD を押して選ぶ (もう一度で外す) · 下の「リフォージ」で固定', 'Click a modifier to mark it (again to unmark) · Reforge below') : undefined"
          :added="s.last.value?.added ?? []"
          :removed="s.last.value?.removed ?? []"
          :holding="!!s.held.value && !s.replay.value && !forgeKey"
          :row-tags="forge.rowTags.value"
          :flash-key="flashKey"
          @use="() => { if (!forgeAttach()) s.use(); }"
          :removable="!s.replay.value && !courseHidesEmulator && !forgeKey"
          @remove="(id: string) => s.use(forceKey(id, null, 'x'))"
          :click-fracture="!forgeKey"
          @fracture="fractureMod"
          @jump="(id: string) => { if (forge.pick(id)) return; s.modOverlay.value = true; s.modJump.value = { modId: id, n: (s.modJump.value?.n ?? 0) + 1 }; }"
          @socket="useAtSocket"
          @unsocket="(n: number) => s.use(unsocketKey(n))"
          @implicit="setImplicit"
        />
        <span v-if="fx?.text" :key="fx.n" class="stage-float" :class="fx.kind === 'shake' ? 'stage-float-plate text-sm' : 'text-2xl'">{{ fx.text }}</span>
        </div>
        <!-- カオス (普通・上級・完全) を持っている時: カオススパム計算機へ (2026-10-16 オーナー「カオス持った時にアイテムの下にボタン、押したら MOD 選択から」) -->
        <RevealPanel />
        <StageReforgePanel /><!-- 1.0 の印のリフォージ (発現と同じ所、M-18c) -->
        <StageForesight /><!-- ヒネコラの髪束の予見 (StageForesight.vue) -->
        <!-- 工程 (累計と新しい手が上。2026-10-10 オーナー)。上の行との間はカードとの間と同じ mt-2、枠に近く p-1 (10-11)。コースの間は出さない (10-17) -->
        <CourseHost part="under-item" :phone="phone" /><!-- コースの案内はアイテムの下。スマホは今の手もアイテムのすぐ下 (2026-10-17 オーナー) -->
        <div v-if="!courseHidesEmulator" data-rec-part="history" class="g-panel mt-2 w-[480px] max-md:order-last max-md:mt-0 max-md:w-full p-1 text-[12px]"><!-- スマホは棚の後 (M-72、オーナー 11-10「カレンシー打つところと工程の位置逆だろ普通」) -->
          <p class="g-sec-head"><b class="g-sec-title">{{ tr("工程", "Steps") }}</b><span class="g-sec-sub">{{ inApp || s.replay.value ? "" : tr(`最近 ${LOG_KEEP} 手まで`, `last ${LOG_KEEP} steps`) }}</span>
            <span class="ml-auto tabular-nums opacity-70" data-rec-part="history-cost">{{ tr("累計", "Total") }} {{ displayCurrency.money(s.total.value) }} · {{ tr(`${s.last.value?.out.index ?? 0} 手`, `${s.last.value?.out.index ?? 0} step${(s.last.value?.out.index ?? 0) === 1 ? "" : "s"}`) }}</span><StageSaves v-if="!s.replay.value" /><!-- 保存した品 (M-15c) --></p>
          <!-- 中で送るのはここだけ。伸びるのは 3 手ぶんくらいまで (2026-10-11 オーナー「工程はでかくなる必要ない、ここで固定値」) -->
          <div class="max-h-[200px] overflow-y-auto pr-1"><StageHistory /></div>
          <!-- 手を押すと戻れる事を指の端末にも出す (PC は乗せた時の文)。50 手より前へは戻れないので、戻りたい所は「保存」(M-15c)。要望 939d54db -->
          <p v-if="s.log.value.length && !s.replay.value" data-history-hint class="px-1 pt-1 text-[11px] opacity-60" :class="histCut ? '' : 'md:hidden'">
            <span class="md:hidden">{{ tr("手を押すとその手の直後に戻ります。", "Tap a step to go back to right after it. ") }}</span><span v-if="histCut">{{ tr("50 手より前へは戻れません。戻りたい所は「アイテムの保存・一覧」で残せます", "Steps before the last 50 can't be reached; use “Saved items” to keep a point to come back to") }}</span>
          </p>
        </div>
      </div>

      <!-- カレンシー棚 (横並びの時は上をカードの枠に揃える: 左はカードの上に「MOD 一覧へ・品質」の帯 24px + 間 8px があり、枠の絵は外へ 8px はみ出すので 40px。
           2026-10-11 オーナー「枠の高さが違うのが気に食わん、カレンシーの方が高く感じる」) -->
      <div class="min-w-0 space-y-4 @5xl:pt-10">
        <!-- 狙う (MOD 一覧の「狙う」で出る。打ち方ごとの付く確率) -->
        <CourseHost part="above-shelf" :phone="phone" /><!-- コースの今の手 (棚のすぐ上) -->
        <StageAimPanel v-if="!s.replay.value && !courseHidesEmulator" data-rec-part="aim-panel" />
        <StageAimPicker v-if="s.aimPicker.value && s.item.value" />
        <!-- スマホは見出しと枠の間を空ける (オーナー 11-10「枠きわきわやな」) -->
        <section v-show="!courseHidesShelf" ref="shelfEl" class="g-panel relative p-2 max-md:px-3 max-md:pt-4">
          <p class="g-sec-head">
            <b class="g-sec-title">{{ tr("カレンシー", "Currency") }}</b>
            <!-- スマホは持っている物を下の帯で見せるので、見出しの札は出さない (オーナー 11-10「この欄もないし」) -->
            <span v-if="!s.held.value" class="g-sec-sub whitespace-nowrap">{{ tr("押して持つ → アイテムを押す", "Click to hold → click the item") }}</span>
            <!-- PC は「持っている」とお告げの札を折り返さない入れ物に入れ、足りない時だけ縮めて「…」(乗せると全部、× は残す)。見出しを折り返して棚をずらさない (オーナー「1mm もずれないでほしい」、U-13)。
                 お告げ 2 つ以上は縮めすぎないよう下限 280px (1280 は前と同じ折り返し)。スマホは contents で今のまま -->
            <span data-head-chips class="max-md:contents md:flex md:min-w-0 md:flex-1 md:items-center md:gap-2" :class="s.omens.value.length >= 2 ? 'md:min-w-[280px]' : ''">
              <span v-if="s.held.value && !phone" class="flex min-w-0 whitespace-nowrap rounded-full bg-amber-500/20 px-2 text-amber-200" :title="`${tr('持っている', 'Holding')}: ${nameOf(s.held.value)}`"><span class="truncate">{{ tr("持っている", "Holding") }}: {{ nameOf(s.held.value) }}</span></span>
              <span v-for="o in s.omens.value" :key="o" class="flex cursor-pointer whitespace-nowrap rounded-full bg-violet-500/20 px-2 text-violet-200 max-md:px-3 max-md:py-1.5 md:min-w-0" :title="`${nameOf(o)} — ${tr('押すと外す', 'Click to remove')}`" @click="s.toggleOmen(o)"><span class="md:truncate">{{ nameOf(o) }}</span><span class="shrink-0">&nbsp;×</span></span>
            </span><span class="ml-auto flex shrink-0 items-center gap-2"><ShelfUnusableToggle place="head" /><button v-if="PAGES_ON && s.mode.value === 'hand' && !courseHidesEmulator && s.item.value" type="button" data-routes-open class="g-btn sm" :title="tr(`狙う MOD を ${ROUTES_MAX} つまで選んで (どれか 1 つ付けば当たり)、増強とカオスのどちらのスパムが一番安く着くかを比べる`, `Pick up to ${ROUTES_MAX} target mods (any one is a hit) and compare which spam (augment / chaos) gets there cheapest`)" @click="openRoutes">{{ tr("スパムシミュレーター", "Spam simulator") }}</button></span>
          </p>
          <!-- M-07 見出しの右の「スパムシミュレーター」(openRoutes)、その左隣に棚の「使えない物も表示」(U-13)・M-10 押して持つ (hold) -->
          <CurrencyShelf toggle-outside @hold="hold">
            <!-- 棚の中の「神〜ヴァールオーブ」の段の下に出る (置き場は CurrencyShelf が決める。上に出すと持っているカレンシーがずれる、オーナー 2026-10-04) -->
            <template v-if="heldOmens.length" #held>
              <HeldOmens mod-list @mod-list="toModList" />
            </template>
          </CurrencyShelf>
        </section>

      </div>
    </div>
    </Transition>
    <!-- このベースに付く MOD (StageModList.vue、2026-09-29) -->
    <!-- 手で打つ画面は重ね (後ろを暗く) で出す。閉じる (×)・Esc・Tab で閉じる (枠の外を押しては閉じない = U-15a)。持っている物はそのまま (2026-10-11 オーナー) -->
    <!-- 大きさは後ろの画面の 75% (縦横とも。2026-10-11 オーナー「MOD 枠は後ろのウィンドウの大きさで決まる、75%」) -->
    <!-- ページの下にも同じ一覧 (同じ部品 = 同じエンジン。窓はすぐ見るための便利機能。2026-10-11 オーナー「スクロールした下に配置してていい」) -->
    <Transition name="stage-fade" appear><StageModList v-if="s.ready.value && s.item.value && ((s.mode.value === 'hand' && !handNoBase && !courseHidesEmulator) || s.replay.value)" data-rec-part="mod-list-bottom" /></Transition>
    </div>
    </div>
    <StageBasePage v-if="subPage" :phone="phone" />
    <!-- 窓の動きは ModalShell (Esc・× で閉じる、後ろを押しては閉じない U-15a、後ろのページは止める)。Tab でも開け閉め (M-17) -->
    <ModalShell :open="s.modOverlay.value && s.ready.value && !!s.item.value && ((s.mode.value === 'hand' && !handNoBase) || !!s.replay.value)" rec="mod-list" :title="tr('このベースに付く MOD', 'Mods for this base')" :close-title="tr('閉じる (Esc / Tab)', 'Close (Esc / Tab)')" width="w-[75%] h-[75%] max-md:h-auto" full-on-phone body-class="px-3 pb-3" @close="s.modOverlay.value = false">
      <template #header><span class="g-sec-sub max-md:hidden">{{ s.item.value ? baseNameOf(s.item.value) : "" }}</span></template>
      <StageModList overlay />
    </ModalShell>

    <!-- 押した所の波紋と、吸い込まれるアイコン -->
    <template v-if="fx && fx.kind !== 'shake'">
      <span :key="'r' + fx.n" class="stage-ripple" :style="{ left: `${fx.x}px`, top: `${fx.y}px`, '--fx': fx.color }" />
      <img v-if="fx.icon" :key="'d' + fx.n" :src="fx.icon" alt="" class="stage-drop object-contain" :style="{ left: `${fx.x}px`, top: `${fx.y}px` }" />
    </template>
    <!-- カーソルに付いたカレンシー (共有の部品、シミュの棚も同じ物) -->
    <!-- M-18b 印の素材をアイテムに付けて MOD を選ぶ間はマウスに絵を付けない (オーナー 12-09「この選び中マウスにカレンシーあるのダサいな　なくしてくれ」) -->
    <HeldCursor :src="s.held.value && !forgeKey ? iconOf(s.held.value) : null" />
    <!-- 動画モードと動画用の別の画面 (CourseHost.vue) -->
    <CourseHost part="overlay" />
    <!-- ページの一番下に置く物 (Web の決まり事の footer。2026-10-10 オーナー「固定バーは許されん、一番下に動かさず」) -->
    <slot name="footer" />
  </div>
</template>

<style scoped>
@reference "../../style.css";
/* 行き来のボタン (MOD 一覧へ / クラフトへ): 小さく平たい (段表の tbtn と同じ見た目) */
/* 「MOD 一覧」のボタン .tbtn-top の見た目は styles/game-ui.css (11-27 デザインが HeldOmens との写しを寄せた) */
/* M-18b 印の行: ゲームの品の中の行 (docs/org/research/notes/forge-icons/scene-icyveins-reforging-tooltip-crop.jpg) = 暗い赤の端から真ん中が明るい赤の帯、字は薄い藤色の小さな大文字。
   カードは for-share なので、行の札 (rowTags) の title が Forgemarked / Bloodmarked で始まる行を目印にする (use-forge-rows.ts) */
[data-stage-well] :deep([data-card-mod]:has([data-row-tag-name][title^="Forgemarked"], [data-row-tag-name][title^="Bloodmarked"])) {
  background: linear-gradient(90deg, #2a0606 0%, #6e1012 22%, #a8161c 50%, #6e1012 78%, #2a0606 100%);
  box-shadow: inset 0 1px 0 rgba(255, 120, 110, 0.35), inset 0 -1px 0 rgba(0, 0, 0, 0.6);
  border-radius: 0;
}
[data-stage-well] :deep([data-card-mod]:has([data-row-tag-name][title^="Forgemarked"], [data-row-tag-name][title^="Bloodmarked"]) > :not(:has([data-row-tag-name]))) { visibility: hidden; }
[data-stage-well] :deep([data-row-tag-name][title^="Forgemarked"]), [data-stage-well] :deep([data-row-tag-name][title^="Bloodmarked"]) {
  color: #e8def5; font-variant: small-caps; letter-spacing: 0.06em; text-shadow: 0 0 6px rgba(255, 80, 70, 0.55);
}
/* M-18b 素材を持って選ぶ間: カードの枠は城の白い石の淡い光、上に「選んでください」の札 (白い石・銀の縁・斜めの字)。
   札はカードの上に浮かせる (absolute)。前は流れの中に置いていて、付けた瞬間・やめた瞬間にカードと下の物が 31〜34px 跳ねた (オーナー 12-09「付けた時めっちゃカクつく」) */
.forge-hold { border-radius: 6px; box-shadow: 0 0 0 2px rgba(236, 230, 214, 0.75), 0 0 22px rgba(240, 232, 210, 0.35); }
.forge-select {
  position: absolute; left: 50%; bottom: calc(100% + 6px); z-index: 40; transform: translateX(-50%); white-space: nowrap;
  margin: 0; max-width: 480px; padding: 5px 12px; text-align: center; font-style: italic; font-size: 13px; letter-spacing: 0.02em; color: #2b2a2e;
  border: 1px solid #f3efe4; border-radius: 3px;
  background: linear-gradient(180deg, #f4f1ea 0%, #d9d4c8 55%, #bdb7a9 100%);
  box-shadow: 0 0 0 1px rgba(80, 74, 62, 0.8), 0 0 14px rgba(240, 232, 210, 0.35), inset 0 1px 0 #fff;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
}
/* スマホの形 (1280 未満、U-53) はカードが上に貼り付く (M-72b) ので、上に浮かせると画面の外に出る。カードの題の帯の上に重ねる */
.forge-select { @variant max-md { top: 8px; bottom: auto; } }
</style>
