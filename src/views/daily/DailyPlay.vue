<!--
  DailyPlay.vue — 挑戦のページ (D-30〜D-36)。お題を開いて 1 時間。順番: 始め方とフラクチャー予定の MOD を選ぶ (D-37j) → シミュの木 → 100 人回す → 提出。
  木は SimTreePage をそのまま中に置き、上の帯だけここの物 (D-31)。外す部品は daily-skin.css が隠す (D-90・D-41)。
  木はこのブラウザに覚え、開き直すと戻る。時間はスタートからの実際の時計で、ページを閉じても進む (D-32)。挑戦は 1 日 1 回で始め直せない (D-33)
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import PcPlayButton from "../../components/for-share/PcPlayButton.vue";
import { baseArt } from "../../components/art/base-art";
import { craftStage as s } from "../../state/craft-stage";
import { treeStep } from "../../web/page";
import { goDaily } from "./daily-open";
import { zeroRanked } from "./daily-score";
import { useViewOnly } from "../../utils/view-only";
import SimTreePage from "../simulator/tree/SimTreePage.vue"; import { setHandDoneOk } from "../simulator/tree/tree-hand-done";
import { useTree } from "../simulator/tree/use-tree";
import { recipeCardOf } from "../simulator/recipe-card";
import DailyEssNote from "./DailyEssNote.vue";
import DailyRuneLine from "./DailyRuneLine.vue";
import { toRecipeV1 } from "../../services/simulator/tree/tree-recipe-v1";
import { toEleSlots } from "../../services/simulator/tree/tree-ele-slot";
import type { StartFrom, TreeDoc } from "../../services/simulator/tree/tree-model";
import { eleMissText, setEleTopic } from "./daily-ele";
import { isGenesis } from "./daily-check";
import { liveAct, liveDoc, liveStart, liveStop } from "./daily-live";
import { doneOkOf, exactOn, extraMods, fourOnlyOn, missingAims, perBoxOn, qualityShort, runNOf, setJudgeDay, topicPrice, unmetDone } from "./daily-cost";
import { qualityWords } from "./daily-quality-words";
import { tierRankLabel, type StageItem } from "../../services/craft-stage/engine";
import { treeRunRig } from "../simulator/tree/use-tree-run";
import DailyPlayBar from "./DailyPlayBar.vue";
import DailySaveRecipe from "./DailySaveRecipe.vue";
import DailyFracPick from "./DailyFracPick.vue";
import DailyNick from "./DailyNick.vue";
import DailySubmitAsk from "./DailySubmitAsk.vue";
import DailyGiveUpAsk from "./DailyGiveUpAsk.vue";
import DailyRestartAsk from "./DailyRestartAsk.vue";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import { keepDailyBuilt } from "./daily-save";
import { closeDailyPage, setLayerLeaveGuard } from "../../web/page";
import { DEV_RUN, DEV_RUN0, devPrices, devState, devTry } from "./daily-dev-states";
import { DEV_BUILD, flag, type Flag } from "../../web/release-flags";
import { setCurrentTreeRecipe } from "../../state/simulator/tree-recipes";
/** 新しい始め方 (白から確定フラクチャー + フラクチャー無し、D-03) を出す日か。開発版は今日のお題でも出す (11-11 オーナー「開発版で触って挙動確認するわ。今日のデイリー出してくれ開発に」)、本番は FOUR_ONLY_FROM から */
const fourOnlyHere = (id: string): boolean => DEV_BUILD || fourOnlyOn(id);
import "./daily-play.css";
import "./daily-top-b.css";
import "../../styles/forge-tabs.css";
import "../../styles/forge-tools.css";
import "../../styles/forge-more.css";
import { pcViewOn } from "../../utils/phone-pc-view";
import { getTry, leftMs, limitOfTry, slotsOf, SOLVE_RATE, startTry, swapSlot, switchTreeSlot, TIME_LIMIT_MS, updateTry, type DailyTopic, type DailyTry, type StartError } from "./daily-api";
import { clockOf } from "./daily-clock";
import { anyStarted, loadSlot, openTrees, runKeyOf, treeChoices } from "./daily-trees";
import DailyTreeTabs from "./DailyTreeTabs.vue";
import { treeMore } from "./daily-tree-more";
import { liveTree } from "./daily-live";

const props = defineProps<{ topic: DailyTopic }>();
// 完成の物差しの日の門 (D-35b ④⑤): 今開いているお題の日を物差しに知らせる (新しい物差しは NEW_JUDGE_FROM の日のお題から。開発版はどの日でも)
watch(() => props.topic.id, (id) => setJudgeDay(id), { immediate: true });
const t = useTree();
/** 開発版だけ: 状態ごとに開く見本 (daily-dev-states.ts)。この間はサーバーにも端末の控えにも書かない */
const dev = devState();
const devNoAims = ref(false);
/** サーバーの返りが来るまでは null (端末の写しを先に出すと古い時刻が見える) */
const tryOf = ref<DailyTry | null>(null);
// 忍者産のお題と、取り込みで「いずれか」の印を持ったお題 (D-06e、箱のお題も) は火・冷気・雷を「いずれかの元素耐性」で狙う・数える (D-06c、daily-ele。木の組み・完成の判定が見る)。印は狙い (挑戦の控え、締めた日はお題) から
// 初心者コースの挑戦は「いずれか」にせず元素ごと (D-39b ⑧) = 箱のお題と同じ扱い
watch([() => (tryOf.value?.course === "easy" ? true : props.topic.fromBox), () => s.data.value, () => tryOf.value?.aims ?? props.topic.aims], ([b, d, a]) => setEleTopic(b, d, a), { immediate: true });
const treeOn = ref(false);
const art = computed(() => baseArt(props.topic.base));

/** 時計は 1 秒ごとに読み直すだけ (残りはスタートの時刻から数える) */
const now = ref(Date.now());
const tick = setInterval(() => (now.value = Date.now()), 1000);
// 端末の時計がサーバーより遅いと 60:01 のように 1 時間を超えて見えるので、上は 1 時間で止める
/** 挑戦の長さ (D-39e: 2 コースはハード 75 分・初心者は 16:00 まで、1 コースは 1 時間) */
const limit = computed(() => (tryOf.value ? limitOfTry(tryOf.value) : TIME_LIMIT_MS));
const left = computed(() => Math.min(limit.value, tryOf.value ? leftMs(tryOf.value, now.value) : limit.value));
/** 時間切れか諦めた (D-37b)。木は見るだけ */
const over = computed(() => left.value <= 0 || !!tryOf.value?.ended);
const clock = computed(() => clockOf(Math.ceil(left.value / 1000) * 1000, true));
/** 残りの割合 (導火線の長さ、D-60b) */
const fuse = computed(() => Math.max(0, Math.min(1, left.value / limit.value)));
const heat = computed(() => (left.value < 60_000 ? "last" : left.value < 600_000 ? "near" : ""));

/** 完成を押した時の精査 (doneGate、D-35b ③) の控え。見本の木は下の begin の中ですぐ開くので、木を開く所より前に置く */
const doneNote = ref<string | null>(null);
let doneSeen = new Set<string>(), justOpened = false, keepNote = false;
/** スタートを押してここへ来た時に挑戦が始まる (POST /daily/start)。データが来るまで待つ。今日でない・14:50 を過ぎた時はサーバーが断る。始めていれば同じ挑戦が返る */
const refused = ref<StartError | null>(null);
/** 名前がサーバーに無いと分かった (置き場の作り直し等)。その場で名前の窓を出し、決めたらそのまま始める (D-51b)。閉じたら一覧へ戻る案内 */
const askNick = ref(false);
let starting = false;
async function begin(): Promise<void> {
  // 端末の写しがあってもサーバーに聞く (時刻・終わった印の正はサーバー。写しは別の名前・置き場の作り直しで古くなる)。始めていれば同じ挑戦が返る
  if (starting || !s.data.value) return;
  if (dev) { devOpen(); return; }
  starting = true;
  const r = await startTry(props.topic.id);
  starting = false;
  if (typeof r === "string") { if (r === "nick") askNick.value = true; else refused.value = r; return; }
  tryOf.value = r;
  if ((r.fractured || anyStarted(r)) && !treeOn.value) openTree();
}
/** 開発版の見本を開く (一度だけ)。窓の状態はここで開く */
let devDone = false;
function devOpen(): void {
  if (devDone || !dev) return;
  devDone = true;
  const x = devTry(props.topic, dev);
  if (!x) { devNoAims.value = true; return; }
  tryOf.value = x;
  if (x.fractured || anyStarted(x)) openTree();
  void nextTick(() => setTimeout(() => {
    if (dev === "submit") asking.value = { ...DEV_RUN };
    if (dev === "done") { doneShown.value = { ...DEV_RUN }; asking.value = { ...DEV_RUN }; }
    if (dev === "submit0") asking.value = { ...DEV_RUN0 };
    if (dev === "done0") { doneShown.value = { ...DEV_RUN0 }; asking.value = { ...DEV_RUN0 }; }
  }, 300));
}
/** スマホの幅では挑戦しない (D-70)。URL を開いても始めず (時計を動かさない)、一覧へ戻る口だけ出す。幅が広がれば始める */
/** 挑戦できない画面 (D-70 = シミュの木と同じ見るだけ = 指の端末のスマホの画面で、横持ちの PC の画面でない間。幅では決めない) */
const phone = useViewOnly();
watch([() => s.data.value, phone], () => { if (!phone.value) void begin(); }, { immediate: true });

/** 始め方とフラクチャー予定の MOD を選ぶ画面 (D-37c・D-37j、DailyFracPick)。諦めた後は選ばない */
/**
 * 創生の樹スタート (D-03・D-37j、11-20 オーナー「創生の樹が1つあるコースは基本的にフラクチャースタートで選べないとしよう。要は始めた瞬間ツリーから始まる」):
 * 狙いに創生の樹の MOD (クラフトで付かない) があれば始め方を選ばせず、その MOD 1 つが ✦ で付いた品 ((a) の形、ここまでの費用 0) の木から始める
 */
const genesisAim = computed<string | null>(() => { const d = s.data.value, x = tryOf.value; return d && x ? x.aims.find((a) => isGenesis(d, a.modId))?.modId ?? null : null; });
const picking = computed(() => !!tryOf.value && !tryOf.value.fractured && !tryOf.value.ended && !genesisAim.value);
// 開発版の見本は上の begin (immediate) がこの watch より先に挑戦を入れるので immediate に。pick の中の物が揃ってから回す (nextTick)
watch([tryOf, genesisAim], () => void nextTick(() => { const x = tryOf.value, g = genesisAim.value; if (x && g && !x.fractured && !x.ended) pick(g, "fractured"); }), { immediate: true });

/** お題の木を開く。覚えた木があればそれを、無ければお題から白紙で */
function openTree(): void {
  const x = tryOf.value;
  if (!x || !(x.fractured || anyStarted(x))) return;
  treeStep.value = "tree";
  justOpened = true; doneSeen = new Set(); doneNote.value = null;
  setCurrentTreeRecipe(null); // シミュで開いていたレシピの印を残さない = シミュに戻って上書きしてもデイリーの木が入らない (D-36f・S-100b ②)
  openTrees(x, props.topic.base, props.topic.ilvl); // 3 本をタブ 1〜3 に (D-33b)
  treeOn.value = true;
  // 挑戦中の木と動作の控えをサーバーへ (D-57b)。見本・終わった挑戦では送らない
  if (!dev && !x.ended) { liveStart(props.topic.id, x.startedAt); liveTree((x.cur ?? 0) + 1); }
}
/**
 * スタートからやり直す (D-37j、11-10 オーナー「タイマーは進むけどスタートのやり直しができるボタンを最初のカードに」)。
 * 木・始め方・MOD の覚えを消して 1 段目 (始め方) へ。時刻はサーバーの始めた時刻のままなので残り時間は進む。終わった挑戦では出さない
 */
const restarting = ref(false);
/** 差し込み先 = スタートの箱 (下の段を持つ箱)。木の箱は後から描かれ、描き直しで替わることもあるので、出た物を見張って拾う (Teleport は先にある所にしか置けない) */
const startBox = ref<HTMLElement | null>(null);
let startObs: MutationObserver | null = null;
watch(treeOn, (on) => {
  startObs?.disconnect(); startObs = null; startBox.value = null;
  const root = document.querySelector<HTMLElement>("[data-daily-play]");
  if (!on || !root) return;
  const find = (): void => { const el = root.querySelector<HTMLElement>("[data-tree-box]:has([data-tree-start-under])"); if (el !== startBox.value) startBox.value = el; };
  find();
  startObs = new MutationObserver(find);
  startObs.observe(root, { childList: true, subtree: true });
}, { immediate: true, flush: "post" });
onBeforeUnmount(() => { startObs?.disconnect(); setEleTopic(null); }); // 挑戦の画面を出たらシミュの木へ「いずれか」の印 (手の窓の単体の行を出さない、D-06d ②) を残さない
function restart(): void {
  restarting.value = false;
  if (!tryOf.value || over.value) return;
  clearTimeout(saveT); saveFn = null;
  liveAct("restart");
  // 3 本の時は今の木だけ始め方の 2 段へ (ほかの木は残る、D-33b ③)。ほかに始めた木が無ければ前のまま
  if (slotsOf(tryOf.value).some((sl, i) => i !== (tryOf.value!.cur ?? 0) && !!sl.fractured)) {
    const clear = { fractured: undefined, from: undefined, tree: undefined, builtZ: undefined, run: undefined };
    if (dev) tryOf.value = { ...tryOf.value, ...clear };
    else { updateTry(props.topic.id, clear); const x = getTry(props.topic.id); if (x) tryOf.value = { ...x }; }
    t.startTreeWith(props.topic.base, props.topic.ilvl);
    return;
  }
  treeOn.value = false;
  if (dev) { tryOf.value = { ...tryOf.value, fractured: undefined, from: undefined, tree: undefined }; return; }
  updateTry(props.topic.id, { fractured: undefined, from: undefined, tree: undefined });
  const x = getTry(props.topic.id);
  if (x) tryOf.value = { ...x };
}
function pick(modId: string, from: StartFrom): void {
  // 3 本で木がもう開いている時は今のタブの木だけをお題の木に (D-33b ②)
  const inTabs = treeOn.value;
  if (dev && tryOf.value) { tryOf.value = { ...tryOf.value, fractured: modId, from }; if (inTabs) loadSlot(tryOf.value, { fractured: modId, from }, props.topic.base, props.topic.ilvl); else openTree(); return; }
  updateTry(props.topic.id, { fractured: modId, from });
  tryOf.value = getTry(props.topic.id);
  if (inTabs && tryOf.value) { justOpened = true; loadSlot(tryOf.value, { fractured: modId, from }, props.topic.base, props.topic.ilvl); }
  else openTree();
  liveAct("pick", { mod: modId, from });
}

// 完成形のカードはいつも開く (デイリーでは畳むボタンを隠しているので、畳んだまま開けなくなっていた、11-09)。開く物はシミュのカードの畳みの印 (この端末の覚え) を押すだけ
watch(treeOn, (on) => { if (on) setTimeout(() => void nextTick(() => document.querySelector<HTMLButtonElement>('[data-daily-play] [data-tree-goal-fold][aria-expanded="false"]')?.click()), 0); }, { immediate: true });
// 前提は変えられない (D-34): 完成形・始まりの窓を開かせず、1 つ戻すで白紙へ抜けた時は戻す
watch(() => t.goalPage.value, (p) => { if (treeOn.value && p) t.goalPage.value = 0; });
watch(() => t.startPage.value, (p) => { if (treeOn.value && p) t.startPage.value = false; });
/**
 * 完成を押した時の精査 (D-35b ③、スイッチ dailyDoneCheck。11-12 オーナー「完成ボタン押したときに精査して、精査はその枠と完成形の枠を比べて合格なら完成とする」)。
 * 完成の印が新しく付いた箱の見本の品をお題の完成形と比べ (物差しは提出・検算と同じ missingAims)、足りなければその 1 手を戻して訳を 1 行出す。
 * 開いた時に残っていた満たさない印 (古い挑戦の木) は外して知らせる。ほかの手を替えて後から満たさなくなった印は触らない (今までどおり提出の所で止まる。外すと「戻す」で戻れなくなる)。
 * 見るだけの木 (提出済み・諦めた・時間切れ) は触らない。シミュの部品は触らない (シミュでは完成は人が決める、S-05)。手を入れたら true
 */
/** この挑戦は完成形との完全一致で完成を見るか (初心者コース、D-39j) */
const exactOf = (x: DailyTry): boolean => exactOn(x.topicId, x.course);
function doneGate(d: TreeDoc): boolean {
  const data = s.data.value, x = tryOf.value;
  if (!data || !x || over.value) return false;
  if (keepNote) keepNote = false; else doneNote.value = null;
  const ex = exactOf(x), bad = unmetDone(data, d, x.aims, x.quality, ex), opened = justOpened;
  justOpened = false;
  const fresh = opened ? bad : bad.filter((id) => !doneSeen.has(id));
  doneSeen = new Set(Object.values(d.boxes).filter((b) => b.done === "main" && !fresh.includes(b.id)).map((b) => b.id));
  if (!fresh.length) return false;
  keepNote = true;
  if (opened || !t.canUndo.value) {
    doneNote.value = ex // 初心者の完全一致 (D-39j)
      ? tr(`完成形を満たさない「完成」の印を ${fresh.length} つ外しました。初心者コースで完成にできるのは、完成形と同じ MOD だけを持つ箱${x.quality ? `で ${qualityWords(x.quality)}の物` : ""}だけです。`, `Removed ${fresh.length} "finished" mark(s) that don't match the target item. In the Beginner course, only boxes with exactly the target mods${x.quality ? ` and ${qualityWords(x.quality)}` : ""} can be finished.`)
      : x.quality // 品質のあるお題は品質も (D-03d)
      ? tr(`完成形を満たさない「完成」の印を ${fresh.length} つ外しました。デイリーで完成にできるのは、完成形の MOD を全部持ち、${qualityWords(x.quality)}の箱だけです。`, `Removed ${fresh.length} "finished" mark(s) that don't match the target item. In the daily challenge, only boxes with every target mod and ${qualityWords(x.quality)} can be finished.`)
      : tr(`完成形を満たさない「完成」の印を ${fresh.length} つ外しました。デイリーで完成にできるのは、完成形の MOD を全部持つ箱だけです。`, `Removed ${fresh.length} "finished" mark(s) that don't match the target item. In the daily challenge, only boxes with every target mod can be finished.`);
    t.edit((doc) => { for (const id of fresh) if (doc.boxes[id]) doc.boxes[id]!.done = null; });
  } else {
    const miss = missingAims(data, d, fresh[0]!, x.aims).map((a) => `${eleMissText(data, a, t.aimShort({ modId: a.modId, tier: a.tier }))} (${tierRankLabel(a.tier)})`);
    // 品質が足りない時も同じ 1 行に (D-03d)
    if (x.quality && qualityShort(data, d, fresh[0]!, x.quality)) miss.push(qualityWords(x.quality));
    // 初心者の完全一致 (D-39j): 完成形に無い MOD が付いた箱は、その MOD を出す
    const extra = extraMods(data, d, fresh[0]!, x.aims, ex).map((m) => `${tr(m.textJa, m.textEn)} (${m.tierName})`);
    doneNote.value = !miss.length && extra.length
      ? tr(`完成にできません。初心者コースは完成形と同じ MOD だけで完成です。完成形に無い MOD: ${extra.join("・")}`, `Can't mark this as finished. In the Beginner course, the item must have exactly the target mods. Not in the target item: ${extra.join(", ")}`)
      : tr(`完成にできません。完成形に足りない MOD: ${miss.join("・")}${extra.length ? `。完成形に無い MOD: ${extra.join("・")}` : ""}`, `Can't mark this as finished. Missing from the target item: ${miss.join(", ")}${extra.length ? `. Not in the target item: ${extra.join(", ")}` : ""}`);
    t.undo();
  }
  return true;
}
let saveT = 0;
/** 待っている木の書き込み (木を替える・提出の前に書き切る、D-33b) */
let saveFn: (() => void) | null = null;
function flushSave(): void { clearTimeout(saveT); const f = saveFn; saveFn = null; f?.(); }
watch(() => t.doc.value, (d) => {
  if (!treeOn.value) return;
  const x = tryOf.value;
  // 3 本: 始め方の前の木はお題のベースの空の木のまま (上に始め方の 2 段)。ほかの木は外れたらその木だけ戻す (D-33b ⑦)
  if (x && !x.fractured) { if (d.base !== props.topic.base) t.startTreeWith(props.topic.base, props.topic.ilvl); return; }
  if (d.base !== props.topic.base || !d.memoAims?.length) { if (x) loadSlot(x, slotsOf(x)[x.cur ?? 0]!, props.topic.base, props.topic.ilvl); else openTree(); return; }
  if (doneGate(d)) return; // 完成は押した箱だけ (D-35b ②。自動で付けない)
  clearTimeout(saveT);
  if (!dev) { saveFn = () => { updateTry(props.topic.id, { tree: JSON.stringify(toEleSlots(toRecipeV1(d))) }); void keepDailyBuilt(props.topic.id, d); }; saveT = window.setTimeout(flushSave, 500); } // 写し = 提出した時の形のまま開く用 (D-50h)
  if (!dev) liveDoc(d);
});
/** 今の木を替える (D-33b ①)。今の木を書き切ってから、控えとタブを替える */
function goTree(k: number): void {
  const x = tryOf.value;
  if (!x || k === (x.cur ?? 0)) return;
  flushSave();
  if (dev) tryOf.value = swapSlot({ ...x }, k);
  else { switchTreeSlot(props.topic.id, k); const y = getTry(props.topic.id); if (y) tryOf.value = { ...y }; }
  justOpened = true; doneNote.value = null;
  t.switchTab(k);
  if (!dev) liveTree(k + 1);
}
/** ＋ で木を増やす・空いた木へ写す (D-40c ⑤⑥、スイッチ dailyTopB) */
const more = treeMore({ id: props.topic.id, base: props.topic.base, ilvl: props.topic.ilvl, dev: !!dev, get: () => tryOf.value, set: (x) => { tryOf.value = x; }, before: flushSave, after: () => { justOpened = true; doneNote.value = null; } });
const runUnmet = ref<ReadonlySet<string>>(new Set());
let rigKey = "";
// 100 人回す・穴チェックはお題に固定した種と相場の写しで、始めの値段は 0 (D-34・D-58、シミュの S-70c)。16:00 の検算 (runCost) と同じ数になる。
// 開発の見本 (D-37h2) は見本の種と今の相場で同じ回し (人数 runNOf も本番どおり)
watch([treeOn, tryOf, () => s.data.value, () => (dev ? devPrices() : null)], ([on, x, data, devP]) => {
  const prices = x?.prices ?? devP;
  const price = on && x?.seed != null && data ? topicPrice(data, { base: props.topic.base, ilvl: props.topic.ilvl, prices }) : null;
  if (!price) { if (treeRunRig.value) treeRunRig.value = null; rigKey = ""; return; }
  // 同じ種・同じ写しなら入れ直さない (挑戦の控えは読み直すたびに別の物になる。入れ直すと回した結果が消える)
  const key = `${x!.seed}|${x!.prices ? JSON.stringify(x!.prices) : `dev:${devP?.items.length ?? 0}`}`;
  if (treeRunRig.value && key === rigKey) return;
  rigKey = key;
  // 完成の箱に着いた人の品も見る (D-35b ④、検算と同じ物差し doneOkOf)。足りない人の着いた箱を控えて 1 行で知らせる
  const ok = doneOkOf(data!, x!.aims, x!.quality, exactOf(x!));
  const doneOk = ok && ((item: StageItem, box: string): boolean => { const r = ok(item); if (!r && !runUnmet.value.has(box)) runUnmet.value = new Set([...runUnmet.value, box]); return r; });
  treeRunRig.value = { seed: x!.seed!, price, startCost: 0, perBox: perBoxOn(props.topic.id), doneOk, n: runNOf(props.topic.id) }; // 箱ごとの乱数は D-58b の日から (検算と同じ)
}, { immediate: true });
onBeforeUnmount(() => { treeRunRig.value = null; setHandDoneOk(null); });
// 次に打つ手の窓の「完成」はお題の完成形を満たす箱だけ出す (シミュの口 S-145i。物差しは完成を押した時の精査 doneGate と同じ)
setHandDoneOk((d, id) => { const data = s.data.value, x = tryOf.value; return !!data && !!x && !over.value && !missingAims(data, d, id, x.aims).length && !qualityShort(data, d, id, x.quality) && !extraMods(data, d, id, x.aims, exactOf(x)).length; });
// 別の場所の木を持ち込まない (D-36): 貼り付けは入力欄の外では届かせない
const noPaste = (e: ClipboardEvent): void => { if (!(e.target as HTMLElement | null)?.closest?.("input, textarea")) e.stopPropagation(); };
window.addEventListener("paste", noPaste, true);
// 離れる時の窓は出さない (D-36e ③ 案 A: 木はいつも端末に残り「続きから始める」で戻れる)
// 離れる・閉じる・読み直す時は待っている木の書き込み (0.5 秒の間) を捨てずにすぐ書く (D-32d、11-29 オーナー「消えたデイリーの枝　絶対だめだよ」)
window.addEventListener("pagehide", flushSave);
onBeforeUnmount(() => { flushSave(); window.removeEventListener("pagehide", flushSave); liveStop(true); clearInterval(tick); window.removeEventListener("paste", noPaste, true); setLayerLeaveGuard(null); });

/** 今の木の 100 人の結果。画面で回した結果 (liveRun) が無ければ、その木の控え (木を替えても残す、D-33b ④) を木の形が回した時のままの時だけ */
const run = computed((): { rate: number; cost: number | null } | null => {
  const r = liveRun.value;
  if (r || !treeOn.value) return r;
  const kept = (dev ? tryOf.value : getTry(props.topic.id))?.run;
  return kept && kept.key === runKeyOf(t.doc.value) ? { rate: kept.rate, cost: kept.cost } : null;
});
/** 3 本の木の提出の行 (D-33b ⑤)。タブ i = 木 i */
const choices = computed(() => {
  const data = s.data.value, x = dev ? tryOf.value : getTry(props.topic.id);
  if (!treeOn.value || !data || !x) return [];
  void tryOf.value; void x.run; void x.slots; void x.cur;
  const cur = x.cur ?? 0, docs = t.tabDocs.value.map((d, i) => (i === cur ? t.doc.value : d));
  return treeChoices(data, x, docs, run.value);
});
/** 画面で今回した結果 (recipe-card の控え。組み替えると消える)。人数はお題の回す人数 (D-58e の 50 人の日は 50、runNOf) と同じ時だけ = 試走 10 人は数えない */
const liveRun = computed((): { rate: number; cost: number | null } | null => {
  if (!treeOn.value) return null;
  const c = recipeCardOf(t.doc.value);
  if (c.n !== runNOf(props.topic.id) || c.p == null) return null;
  if (c.c != null) return { rate: c.p, cost: c.c };
  // 完成 0 人は費用が無い (—) が、そのまま提出できる (D-35d、11-10 オーナー「完成率０でも別にいいと思う」)。順位には載らない
  return c.p === 0 ? { rate: 0, cost: null } : null;
});
// 100 人回した結果も動作の列へ (D-57b)
watch(liveRun, (r) => { if (r && !dev) liveAct("run", { rate: r.rate, cost: r.cost }); });
/** 回した時に、完成形に足りない人が着いた完成の箱 (D-35b ④)。木を組み替えて結果が消えたら空に戻す */
watch(run, (r) => { if (!r && runUnmet.value.size) runUnmet.value = new Set(); });
/** 今も完成の印のある箱だけ数える (印を外した・失敗に替えた箱は知らせない) */
const runUnmetN = computed(() => (run.value ? [...runUnmet.value].filter((id) => t.doc.value.boxes[id]?.done === "main").length : 0));
/** お題の狙いを満たさない完成の箱 (D-35b)。あれば提出できない (シミュでは完成は人が決めるが、デイリーで完成に数えるのは狙いを満たした品だけ) */
const unmet = computed(() => (treeOn.value && s.data.value && tryOf.value ? unmetDone(s.data.value, t.doc.value, tryOf.value.aims, tryOf.value.quality, exactOf(tryOf.value)) : []));
/** 提出の確かめと結果の窓 (D-35c)。出したら挑戦は終わり */
const asking = ref<{ cost: number | null; rate: number } | null>(null);
/** 開発版の見本の「終わった後の結果」(dev=done) */
const doneShown = ref<{ cost: number | null; rate: number } | null>(null);
function submit(): void {
  if (over.value || !canSubmit.value) return;
  flushSave(); asking.value = { ...(run.value ?? { rate: 0, cost: null }) }; // 3 本: 木は窓で選ぶ (D-33b ⑤)
}
/** 提出の窓で選んだ木を今の木にしてから送る (D-33b ⑤。送るのは今の木の控え) */
function pickTree(k: number): void { goTree(k); flushSave(); }
/** 「これで提出」を押せるか。3 本の時は最終チェックを通った木が 1 本でもあれば (D-33b ⑤) */
const canSubmit = computed(() => choices.value.some((c) => c.ok));
// 回した結果を木の控えへ (D-33b ④)
watch(liveRun, (r) => { if (r && !dev && tryOf.value && !over.value) updateTry(props.topic.id, { run: { ...r, key: runKeyOf(t.doc.value) } }); });
/** 出した: 挑戦は終わり (木は見るだけ・札も窓も出ない)。控えの中身は daily-api が書き替えたので写し直して画面に効かせる */
function submitted(): void {
  if (dev && tryOf.value && asking.value) { tryOf.value = { ...tryOf.value, ended: true, submitted: true, last: { ...asking.value, cost: asking.value.cost ?? 0, ms: 0, at: Date.now() } }; return; }
  const x = getTry(props.topic.id);
  if (x) tryOf.value = { ...x };
}
/** 提出・諦めるは木の右の欄の完成形のカードの下 (D-37m、11-10 オーナー「諦めると提出するは完成形カードの下に配置でいいかもね」)。
 *  右の欄を閉じた時 (シミュの v-show で隠れる) は木の枠の右上の「完成形」の下へ移す。閉じたかは欄の style を見る (シミュの部品は触らない)。
 *  右の欄・木の枠は木が開いてから描かれるので、スタートの箱と同じく出た物を見張って拾う (先に Teleport すると空振りして描き直しが落ちる、12-02) */
const sideShut = ref(false);
const giving = ref(false);
const sideEl = ref<HTMLElement | null>(null);
const frameEl = ref<HTMLElement | null>(null);
let sideObs: MutationObserver | null = null;
watch(treeOn, (on) => {
  sideObs?.disconnect(); sideObs = null; sideEl.value = null; frameEl.value = null;
  const root = document.querySelector<HTMLElement>("[data-daily-play]");
  if (!on || !root) return;
  const find = (): void => {
    const side = root.querySelector<HTMLElement>("[data-tree-side]"), frame = root.querySelector<HTMLElement>("[data-tree-frame]");
    if (side !== sideEl.value) sideEl.value = side;
    if (frame !== frameEl.value) frameEl.value = frame;
    const shut = !!side && side.style.display === "none";
    if (shut !== sideShut.value) sideShut.value = shut;
  };
  find();
  sideObs = new MutationObserver(find);
  sideObs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
}, { immediate: true, flush: "post" });
onBeforeUnmount(() => { sideObs?.disconnect(); });
const actsTo = computed(() => (sideShut.value ? frameEl.value : sideEl.value));
/** このお題を回す人数 (D-58e、11-27〜11-29 のお題は 50 人、ほかは 100 人) */
const runN = runNOf(props.topic.id);
const submitTitle = computed(() => (over.value ? tr("時間切れ", "Time is up") : canSubmit.value ? "" : tr(`最終チェックを通ったツリーが無い (${runN} 人回して、狙いを満たさない完成の箱を無くすと出せる)`, `No tree has passed the final check (run ${runN} crafters with no finished box missing a target)`)));
/** 上の切り替えタブ (D-37g、11-09)。エミュは木のページを閉じた後にデイリーのページも閉じる。シミュ β・デイリーはタブが自分で移る (どれも離れる時の窓 D-36c を通る) */
function onTab(m: "hand" | "sim"): void { if (m === "hand") closeDailyPage(); }
/** 提出して終わった挑戦の一言 (今の記録は端末の控え = サーバーの返り) */
function submittedNote(): string {
  const r = tryOf.value?.last;
  if (!r) return tr("提出した挑戦。ツリーは見るだけ。", "Submitted. You can view the tree.");
  return r.rate >= SOLVE_RATE ? tr(`提出した: 完成 1 個あたり ${r.cost} 神 (完成率 ${r.rate}%)。今日の挑戦は終わり、ツリーは見るだけ。`, `Submitted: ${r.cost} div per finished item (${r.rate}% finished). Today's challenge is over; the tree is view-only.`) : zeroRanked(props.topic.id) ? tr(`提出した: 完成 0 の記録 (順位は完成した人の下に載る)。今日の挑戦は終わり、ツリーは見るだけ。`, `Submitted: nothing finished (ranked below those who finished). Today's challenge is over; the tree is view-only.`) : tr(`提出した: 完成 0 で順位に載らない記録。今日の挑戦は終わり、ツリーは見るだけ。`, `Submitted: nothing finished, so not ranked. Today's challenge is over; the tree is view-only.`);
}
const REFUSED: Record<StartError, () => string> = {
  closed: () => tr("今日のスタートは 14:50 で締めた。次のお題は 16:00。", "Today's start closed at 14:50. The next challenge opens at 16:00."),
  notToday: () => tr("このお題は今日の物ではないので挑戦できない。", "This isn't today's challenge, so it can't be taken."),
  nick: () => tr("ニックネームを決めてから一覧のスタートを押す。", "Choose a nickname, then press Start on the list."),
  net: () => tr("サーバーにつながらない。少し待って開き直す。", "Couldn't reach the server. Try again in a moment."),
};
</script>

<template>
  <div v-if="phone" data-daily-play data-daily-pc-only class="daily-note">
    <p>{{ tr("挑戦は幅の広い画面 (PC) で。始めた挑戦の時間は止まらない。", "Open on a wider screen (PC) to take the challenge. A started challenge keeps its clock running.") }}</p>
    <!-- スマホの端末は「PC 版を表示して挑戦」で、このページのまま PC の画面にして始める (D-70c、スイッチ dailyPcView) -->
    <div class="mt-2"><PcPlayButton /></div>
    <button type="button" class="g-btn sm mt-2" data-daily-leave @click="goDaily({ view: 'list' })">{{ flag('dailyBarTools' as Flag) ? tr("ホームへ戻る", "Back to home") : tr("一覧へ戻る", "Back to the list") }}</button>
  </div>
  <!-- data-daily-bar-tools (D-40b、スイッチ dailyBarTools): 木の帯の新規・コピーを daily-skin.css で隠す印 -->
  <div v-else data-daily-play :data-daily-heat="heat || undefined" :data-daily-tree="treeOn || undefined" :data-daily-phone-pc="pcViewOn || undefined" :data-daily-bar-tools="flag('dailyBarTools' as Flag) || undefined" :data-daily-top-b="flag('dailyTopB' as Flag) || undefined">
    <!-- 上の切り替えタブ (D-37g、11-09 オーナー「出るルートが一切ないよね」)。木の中のタブは隠したまま、ここに出す -->
    <ModeTabs class="daily-play-tabs mb-2" :active="null" @pick="onTab" />
    <header class="daily-band">
      <div class="daily-band-topic">
        <img v-if="art" :src="art" alt="" />
        <div class="daily-band-title"><small class="daily-band-what">{{ tryOf?.ended ? tr("今日のお題 (挑戦は終わり)", "Today's challenge (over)") : tr("今日のお題に挑戦中", "Today's challenge") }}</small><p class="daily-band-name" :title="tr(topic.baseJa, topic.base)">{{ tr(topic.baseJa, topic.base) }}</p></div>
        <!-- ボタン 4 つはお題の名前の右 (D-37i を 11-09 に替えた。右の欄を閉じても消えない、オーナー「諦めるもない」「MOD一覧が見切れてる」) -->
        <DailyPlayBar v-if="tryOf" :dev-give-up="dev === 'giveup'" :dev="!!dev" :tree="treeOn" :topic="topic" :id="topic.id" :base="topic.base" :ilvl="topic.ilvl" :aims="tryOf.aims" :fractured="tryOf.fractured" :ended="over" @restart="restarting = true" />
        <!-- サーバーの返りの前・断られた時も戻る口は残す (11-05 オーナー「一度続きからにはいったら戻るすべが１つもない」) -->
        <div v-else class="daily-band2" data-daily-band2>
          <div class="daily-band2-btns">
            <button type="button" class="g-btn sm" data-daily-leave @click="goDaily({ view: 'list' })">{{ flag('dailyBarTools' as Flag) ? tr("ホームへ戻る", "Back to home") : tr("一覧へ戻る", "Back to the list") }}</button>
          </div>
        </div>
      </div>
      <div class="daily-time" data-daily-time><small>{{ tr("残り時間", "Time left") }}</small><b v-if="tryOf?.ended" data-daily-time-ended>{{ tr("終了", "Over") }}</b><b v-else role="timer" :aria-label="tr(`残り ${clock}`, `${clock} left`)">{{ clock }}</b></div>
      <div class="daily-band-score">
        <div v-if="treeOn" class="daily-acts daily-acts-top" data-daily-acts>
          <button type="button" class="g-btn-red" data-daily-submit :disabled="over || !canSubmit" :title="submitTitle" @click="submit">{{ tr("これで提出", "Submit this") }}</button>
          <button v-if="!over" type="button" class="daily-acts-giveup" data-daily-giveup @click="giving = true">{{ tr("諦める", "Give up") }}</button>
        </div>
        <div><b data-daily-cost>{{ run && run.cost != null ? `${run.cost} ${tr("神", "div")}` : "—" }}</b><small>{{ tr("完成 1 個あたりの費用", "Cost per finished item") }}</small></div>
        <div><b data-daily-rate>{{ run ? `${run.rate}%` : "—" }}</b><small>{{ tr("完成率", "Finished") }}</small></div>
      </div>
      <div class="daily-fuse" :style="{ '--fuse': fuse }"><i /></div>
    </header>

    <DailyNick v-if="askNick" @done="askNick = false; begin()" @close="askNick = false; refused = 'nick'" />
    <p v-if="refused" data-daily-refused class="daily-note">{{ REFUSED[refused]() }}</p>
    <p v-else-if="over" data-daily-over class="daily-note">{{ tryOf?.submitted ? submittedNote() : tryOf?.ended ? tr("諦めた挑戦。ツリーは見られるが、提出はできない。", "You gave up. You can still view the tree, but not submit.") : tr("時間切れ。ツリーは見られるが、提出はできない。", "Time is up. You can still view the tree, but not submit.") }}</p>
    <p v-else-if="unmet.length" data-daily-unmet class="daily-note">{{ tr(`「完成」の箱のうち ${unmet.length} つがお題の狙いを全部は持っていない。デイリーでは狙いを全部満たした箱だけを完成にでき、このままでは提出できない。`, `${unmet.length} finished box(es) don't have every target. In the daily challenge only boxes with all targets count as finished, so you can't submit yet.`) }}</p>
    <!-- 回した時に完成の箱へ着いた人の一部が完成形に足りない (D-35b ④)。提出は止めない (数はもう足りない人を除いた物) -->
    <p v-if="runUnmetN && treeOn && !over" data-daily-run-unmet class="daily-note daily-done-note" role="status"><span aria-hidden="true">⚠</span><span>{{ tryOf?.quality ? tr(`「完成」の箱 ${runUnmetN} つに、完成形の MOD か品質 (${qualityWords(tryOf.quality)}) が足りない人が着いています。その人は完成に数えていません (費用には入ります)。`, `${runUnmetN} finished box(es) received items missing target mods or quality (${qualityWords(tryOf.quality)}). Those runs are not counted as finished (their cost still counts).`) : tr(`「完成」の箱 ${runUnmetN} つに、完成形の MOD が足りない人が着いています。その人は完成に数えていません (費用には入ります)。`, `${runUnmetN} finished box(es) received items that are missing target mods. Those runs are not counted as finished (their cost still counts).`) }}</span></p>
    <!-- 完成を押した時の精査の訳 (D-35b ③)。注意書きと同じ金の縦線の枠 -->
    <p v-if="doneNote && treeOn && !over" data-daily-done-note class="daily-note daily-done-note" role="alert"><span aria-hidden="true">⚠</span><span>{{ doneNote }}</span></p>

    <DailySubmitAsk v-if="asking" :id="topic.id" :open="!!asking" :cost="asking.cost" :rate="asking.rate" :shown="doneShown" :dev="!!dev" :choices="choices" :pick-tree="pickTree" @close="asking = null" @done="submitted" />
    <p v-if="devNoAims" class="daily-note">{{ tr("開発の見本: このお題の狙いが見えない (締めた日のお題か、この端末で始めたお題の id を q に)。", "Dev sample: this topic's targets aren't visible (use a closed day's id or one you started here).") }}</p>
    <DailyTreeTabs v-if="treeOn" :choices="choices" :cur="tryOf?.cur ?? 0" :over="over" :picking="picking" @go="goTree" @add="more.add" @copy="more.copy" />
    <DailyFracPick v-if="picking" :base="topic.base" :ilvl="topic.ilvl" :aims="tryOf!.aims" :quality="tryOf!.quality":initial-from="dev === 'frac' ? 'fractured' : undefined" :four-only="fourOnlyHere(topic.id)" :day="topic.id" @pick="pick" />
    <!-- 3 本の時は始め方を選ぶ間も木の画面を残す (外すとシミュの木のタブが白紙に戻る、D-33b) -->
    <SimTreePage v-if="treeOn" v-show="!picking" />
    <p v-else-if="!refused && !picking && !treeOn" class="daily-note">{{ tr("読み込み中", "Loading") }}</p>
    <!-- 提出 (主) と諦める (控えめ) は完成形のカードの下。右の欄を閉じた時は木の枠の右上の「完成形」の下 (D-37m) -->
    <Teleport v-if="treeOn && !picking && actsTo" :to="actsTo">
      <DailyRuneLine v-if="!sideShut && tryOf" :base="topic.base" :ilvl="topic.ilvl" :aims="tryOf.aims" />
      <DailyEssNote v-if="!sideShut" :day="topic.id" :quality="tryOf?.quality" />
      <!-- レシピに保存はシミュと同じく完成形のカードの下 (D-36e ②、スイッチ dailySaveSplit)。右の欄を閉じた時は出さない (帯の保存だけ、④) -->
      <div v-if="!sideShut" class="daily-save-recipe" data-daily-save-under><DailySaveRecipe :topic="topic" /></div>
    </Teleport>
    <!-- スタートからやり直す (D-37j、11-10): 木のスタートの箱の下。シミュの部品は触らず、スタートの箱 (下の段を持つ箱) の末尾へ差し込む -->
    <Teleport v-if="startBox && treeOn && !picking && !over" :to="startBox">
      <button type="button" class="g-btn sm nodrag mt-1.5 w-full" data-daily-restart @click.stop="restarting = true">{{ tr("スタートからやり直す", "Start over") }}</button>
    </Teleport>
    <DailyRestartAsk :open="restarting" @close="restarting = false" @yes="restart" />
    <DailyGiveUpAsk :id="topic.id" :open="giving" :dev="!!dev" @close="giving = false" @done="giving = false; goDaily({ view: 'list' })" />
  </div>
</template>
