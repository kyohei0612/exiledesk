/**
 * craft-stage.ts — クラフトステージの画面の状態 (2026-09-27、ADR-001 docs/decisions/001-craft-stage.md)
 *
 * オーナー:「動画映えするシミュレーター、配信用。実際に同じ挙動でカレンシーをクリックして押すと変化する」
 * 「操作は Craft of Exile 仕様 (アイコンを持ってアイテムをクリック)」「カレンシーっていうかクラフトに使える奴全部」。
 *   - 手で打つ: 棚の物を持って (held) アイテムを押すと 1 手。お告げは押すと「掛けておく」(何枚でも)。次の手に関係する物だけ食う。
 *     seed は 開始の seed + 手の番号 なので、打った手をそのまま手順 JSON にして scripts/craft-stage-run.mjs に流すと同じ結果になる
 *   - 冒涜: 骨で未発現の MOD が付き、発現の候補 3 つ (revealOffers) から選ぶと reveal:N の手になる
 *   - 再生: 手順 JSON と step (URL の ?stage-plan=…&step=N) で、その手まで進めた状態を出す (POE2Tube の撮影用)
 *   - 動画モード: 打った手 (か手順 JSON) を 16:9 の撮影用画面で 1 手ずつ再生する ([[VideoStage.vue]])。
 *     URL に &video=1 を付けると最初から動画モード (step=N でその手から、autoplay=1 で自動再生、controls=0 で操作欄を出さない、
 *     layout=clip で撮影用のすっきりレイアウト)
 * 1 手の中身は services/craft-stage (計算機と同じ規則)。棚・名前・値段は [[craft-stage-shelf.ts]]。
 */
import { hasUsableSession, restoreStageSession } from "./stage-session";
/** 写しがあれば相場を最大 2.5 秒待ってから戻す (待たずに再生すると工程の費用が 0 で積まれる)。写しが無い・使わない読み込み (emuFresh のリロードなど) なら待たない */
async function hasStageSession(market: Promise<unknown>): Promise<boolean> {
  if (!hasUsableSession()) return false;
  await Promise.race([market.catch(() => null), new Promise((r) => setTimeout(r, 2500))]);
  return restoreStageSession();
}
import { playSfx, playUseSfx } from "../utils/sfx";
import { isRareChance } from "../utils/format-pct";
import { isTauriRuntime } from "../utils/isTauriRuntime";
import { toggleOmen as toggledOmens } from "../services/craft-stage/omens";
import { recordHistory } from "../services/history";
import { computed, ref, shallowRef, watch, type Ref, type WritableComputedRef } from "vue";
import { htcBaseInfo, loadHtcPatch } from "../services/htc/patch";
import { REC_START, recNext } from "../utils/rec-mode";
import { extraFromUrl, videoFromUrl, type StageExtra } from "./emulator/stage-extra";
export type { ResistsBlock, StageExtra } from "./emulator/stage-extra";
import { aims, aimPicker, modJump, modOverlay } from "./emulator/aim-state";
export { AIM_MAX, type AimPick } from "./emulator/aim-state";
import { fullSockets, planStepOf, type PlanStep } from "./for-share/stage-steps";
/** ?base=<英語名> (ベースの読み物のページから来た時)。録画モードの base= とは別 */
export const URL_BASE: string | null = (() => { try { return new URLSearchParams(location.search).get("base"); } catch { return null; } })();
import { loadCurrencyHover } from "../services/currency/currency-hover";
import { omensFor, useReason, type ApplyHint } from "../services/craft-stage/apply-currency";
import { revealOffers, unrevealedOf } from "../services/craft-stage/apply-desecrate";
import { freshItem, playStep, startFrom, type PlayedStep, type StartSpec } from "../services/craft-stage/run-plan";
import type { Force } from "../services/craft-stage/stage-core";
import { mulberry32 } from "../services/htc/rng";
import { logRecord } from "../utils/log-record";
import { marketStore } from "./market-store";
import { BONES, CATALYSTS, iconOfKey, nameOfKey, OMEN_GROUPS, ORBS, priceOfKey } from "./for-share/craft-stage-shelf";
import type { PatchData } from "../vendor/poe2htc/engine/types";
import type { StageItem, StageMod } from "../services/craft-stage/types";
import type { CraftStagePlan } from "../services/craft-stage/contract";
import type { PobBlock } from "../services/craft-stage/stage-pob";
import { tr, lang } from "../i18n/lang";
import { stageReplay } from "./stage-replay";
import { cardStopped, maint, MAINT_WORD } from "../web/maint";

const data = shallowRef<PatchData | null>(null);
/**
 * 遊んでいる中身の置き場: emu = エミュレーター、lesson = チュートリアル (2026-10-18 オーナー「エンジンは同じでも完全に分離」)。
 * アイテム・工程・ベース・持っている物・お告げ・乱数などは 2 組あり、外からは今の置き場の方を読み書きする (dual)。
 * データ・モードのタブ・表示の設定・シミュレーターは 1 つ (共通)。チュートリアルの間は emu_use と履歴を記録しない
 */
// post = デイリーの投稿の中のエミュ (D-12b・M-06c、スイッチ dailyPostOwnItem)。エミュのタブとは別の品で、切り替えは state/emulator/post-slot.ts だけ。emu_use・履歴・写しは emu だけ
const play = ref<"emu" | "lesson" | "post">("emu");
function dual<T>(make: () => Ref<T>): WritableComputedRef<T> {
  const slot = { emu: make(), lesson: make(), post: make() };
  return computed({ get: () => slot[play.value].value, set: (v) => { slot[play.value].value = v; } });
}
const item = dual(() => shallowRef<StageItem | null>(null));
const log = dual(() => shallowRef<PlayedStep[]>([]));
const held = dual(() => ref<string | null>(null));
/** 掛けてあるお告げ。omenKeep = 打っても外さない (使った分の費用は毎回。2026-10-17 要望 aef329b8「削減のお告げを ON にしたままカオス連打」) */
const omens = dual(() => ref<string[]>([]));
// 2026-10-18 オーナー「デフォで打ってもお告げは外さない、チェックはもういらない」で既定にした (切り替えの OmenKeepToggle は外した)。外すのはお告げをもう一度押す
const omenKeep = ref(true);
/** 1 手戻した手の食ったお告げの戻し先 (omen-memory.ts が入れる。その手のカレンシーの控えへ戻したら true。M-13・M-14) */
let undoOmensTo: ((currency: string, ate: string[]) => boolean) | null = null;
export function setUndoOmensTo(fn: typeof undoOmensTo): void { undoOmensTo = fn; }
const seed = dual(() => ref(0));
/**
 * 次の手の乱数 (2026-10-09 オーナー「1 戻すと次も同じ。1 戻したら次の MOD はまた新しい変数で」「ヒネコラの予見が固定値」)。
 * 前は「最初の seed + 何手目か」で決まり、戻して打ち直すと同じ結果・予見はどのカレンシーでも同じ乱数だった。
 * 打った後と戻した後に引き直す。カレンシーごとに混ぜる (予見で高貴・上級・完全を持ち替えると別の結果)。発現は候補を出した時と同じ乱数 (stepSeedFor)
 */
const rollSeed = dual(() => ref(freshSeed()));
function freshSeed(): number {
  // 録画モードの種 (?rec=1&seed=) があれば種から決める (POE2Tube 要望 ㊷)
  const r = recNext();
  if (r != null) return r;
  try { return crypto.getRandomValues(new Uint32Array(1))[0]! % 2_147_483_647; } catch { return Math.floor(Math.random() * 2_147_483_647); }
}
/** その手の乱数 (カレンシーのキーを混ぜる。発現は混ぜない = 出した候補のまま) */
function stepSeedFor(key: string): number {
  return seedOfRoll(rollSeed.value, key);
}
/** 乱数の元 (rollSeed) とキーからその手の乱数 (チュートリアルが成功例を先に探す時にも使う。craft-lesson.ts) */
export function seedOfRoll(roll: number, key: string): number {
  if (key.startsWith("reveal")) return roll;
  let h = roll ^ 0x9e3779b9;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0;
  return h % 2_147_483_647;
}
const error = dual(() => ref<string | null>(null));
/** 再生モード (URL の手順)。手で打つ操作は止める */
const replay = ref<{ plan: CraftStagePlan; step: number } | null>(null);
/** 録画モードで URL の最初の状態 (base / ilvl / hands) を入れた (画面はベース選びを開かずに始める。POE2Tube 要望 ㊷) */
const recPreset = ref(false);
const base = dual(() => ref("Gold Ring"));
const itemLevel = dual(() => ref(82));
/** 動画モード (開始の手・自動再生・操作欄) */
/**
 * 動画モード (開始の手・自動再生・操作欄・見た目)。layout "clip" は POE2Tube の撮影用 (要望 ⑤、2026-09-28):
 * アイテム + 棚だけを大きく、見出し・右の欄・進行バー無し、下 15% 空け (結果の文字を重ねる所)
 */
/** offers = 発現の手で止めた時に候補 3 つを出したままにする (URL の offers=1、POE2Tube 要望 ㉕-3) */
/**
 * animT = 手つきを時刻で止める (URL の anim_t=<ミリ秒> か end、POE2Tube 要望 ㉖)。step 手目の手つきを始まりからその時刻まで進めた絵で止める。
 * 時刻の情報は window.__stageAnim ([[anim-clock.ts]])
 */
const video = ref<{ from: number; autoplay: boolean; controls: boolean; layout?: "default" | "clip"; offers?: boolean; animT?: number | "end" | "pick" | null } | null>(null);
const extra = ref<StageExtra | null>(null);

/** スポットライト (URL の focus=<MOD の id か系統>)。動画モードのアイテム枠でその行だけ光らせる */
const focus = ref<string | null>(null);
/** MOD の横にタグの札を出す (URL の tags=1、POE2Tube 要望 ㉔-5)。ゲームの中では見えないので動画で「データサイトで確認」と言う用 */
const showTags = ref(false);
/** PoB の計算 (要望 ⑰-3、URL の stage-pob=<結果 JSON の pob>)。動画モードで手ごとの DPS を出す */
const pob = shallowRef<PobBlock | null>(null);
/**
 * 始めの状態に付けた MOD (要望 ⑱-2、オーナー「指定 MOD 選んでからそこからクラフトできるように、動画用として」)。
 * まだ 1 手も打っていない間だけ、MOD 一覧から足せる。手順 JSON の start.mods に書き出す
 */
const startMods = dual(() => ref<Force[]>([]));
/**
 * 札のとおりに置いた始めの状態 (シミュの「エミュで試す」、view G5・スイッチ simToEmuAll)。付きうるかを問わず置いた MOD (placed)・ソケット・ルーン・品質・暗黙の種を丸ごと持つ。
 * ある間は始めの MOD を足す・外すはしない (置いた物は 1 つずつ外せない)。手順 JSON の start にそのまま書く (再生・共有・1 手戻すも同じ品から)
 */
const startPlaced = dual(() => shallowRef<StartSpec | null>(null));
/**
 * シミュレーションのタブ (2026-10-05、実験): 画面の切り替えと、狙いの MOD (MOD の一覧の段の表の「狙う」で足す)。
 * minTierIndex はエンジンの段の番号 (0 = 一番下、T1 = tiers.length - 1)。[[stage-sim.ts]]
 */
/** hand = エミュレーター、tutorial = クイズのチュートリアル (2026-10-16)。旧シミュの "sim" は 10-24 に消した (シミュはツリーのページだけ、古い保存の "sim" は stage-session.ts が hand に読み替える) */
const mode = ref<"hand" | "tutorial">("hand");
/**
 * Web 版はシミュレーションを閉じる (2026-10-10 オーナー「未完成すぎるからシミュレーションは調整中って出してクリックできないように、ウェブ版」)。
 * タブは「調整中」で押せず、前に開いていた・URL・はじめの窓から入っても手で打つ方に戻す
 */
// 開発版 (pnpm dev:web) では開ける (クイズのレシピをオーナーに触ってもらう。リリースはオーナーの OK まで閉じたまま、2026-10-12)
export const SIM_LOCKED = !isTauriRuntime() && false; // 本番は閉じる (スイッチ sim、web/release-flags.ts)。開発版 (preview:prod -- --dev) と手元の dev は開く (2026-10-18 オーナー「シミュレーターにとりかかろう、開発版で触ろうか」。10-17 は開発版も閉じていた)
// チュートリアルは 2026-10-17 に一度出して、同じ日に取り下げた (オーナー「白紙、動画のクラフトを難しさ順に 1 から作らせる形に作り直す」)
export const TUTORIAL_LOCKED = false; // 2026-10-17 本番に出した (コースは StageCourses.vue の RELEASED だけ)
watch(mode, (m) => { if (TUTORIAL_LOCKED && m === "tutorial") mode.value = "hand"; }, { immediate: true, flush: "sync" });

/** Web 版の工程を覚える手の数 */
export const LOG_KEEP = 50;
/**
 * 50 手より前に消した手の、手順 JSON に書く分だけ (重い打つ前 / 後のアイテムは持たない)。
 * 消した手も手順に要る (無いと再生で始めの方の手が抜け、送った人のアイテムにならなかった。2026-10-16 要望 0ce15a82 の決闘のワンド)
 */
const dropped = dual(() => shallowRef<Array<{ step: PlanStep; index: number }>>([]));
/** 手で打って打てなかった時の知らせ (工程には積まない。画面は震えて理由を出す) */
const miss = dual(() => ref<{ n: number; reason: string } | null>(null));

export const priceOf = (key: string): number => priceOfKey(key, item.value);
export const iconOf = (key: string): string => iconOfKey(key, item.value);
export const nameOf = (key: string): string => nameOfKey(key, item.value);
/** 手順の記録のカレンシー名・お告げ名 (記録の currency_ja / omen_ja は日本語のまま残すので、英語の画面ではキーから引く。2026-10-10) */
export const stepNameOf = (o: { currency: string; currency_ja: string }): string => (lang.value === "en" ? nameOf(o.currency) : o.currency_ja);
export const stepOmenOf = (o: { omen?: string | null; omen_ja?: string | null }): string | null => (!o.omen ? null : lang.value === "en" ? o.omen.split("+").map(nameOf).join(" · ") : o.omen_ja ?? null);

function newSeed(): number {
  const r = recNext();
  if (r != null) return r;
  return Math.floor(Date.now() % 1_000_000_000);
}
/** 手順・再生で値段を引くキー全部 (相場 JSON 用) */
function priceKeysAll(): string[] {
  return [...ORBS.flatMap((g) => g.keys), ...BONES, ...CATALYSTS, ...OMEN_GROUPS.flatMap((g) => g.keys), ...log.value.map((s) => s.out.currency)];
}

/**
 * 打てるか = ゲームが右クリックを受け付けるか。打つ前に分かる条件 (部位・レア度・コラプト・空き枠・お告げの前提など) だけで決め、
 * 当たり所で弾かれる物 (skipRandom、apply の random) は打てる扱い。結果は押した時に決まる
 * (2026-10-12 オーナーの方針「結果をリークしない、ゲームと同じく自由に」[[feedback-game-rules-as-written]]。
 * 要望 541d2ae1 / 1b901ac5: 軽蔑を外してプレが 3 つのルビーで、カオスと液化した感情が「使用可能」から消えていた)
 */
/** 止めるスイッチで止めた札か (Y-116・U-37b ②)。チュートリアルのコースの間 (play lesson) は止めない */
const maintStopped = (key: string | null): boolean => !!key && play.value !== "lesson" && cardStopped(key, item.value);
function usableWith(key: string, om: readonly string[]): string | null {
  if (!data.value || !item.value) return tr("読み込み中…", "Loading…");
  return useReason(data.value, item.value, key, om);
}
const redoList: PlayedStep[] = [];
let redoAt: StageItem | null = null;
let redoLog: PlayedStep[] | null = null;
const replayApi = stageReplay({
  data, item, log, dropped, replay, base, itemLevel, seed, startMods, startPlaced, omens, held, rollSeed, error,
  priceOf, priceKeysAll, freshSeed, reset: (): void => craftStage.reset(),
});
export const craftStage = {
  play, data, item, log, held, omens, omenKeep, seed, rollSeed, error, replay, recPreset, base, itemLevel, miss, video, extra, focus, showTags, pob, startMods, startPlaced, mode, aims, aimPicker, modJump, modOverlay,
  ready: computed(() => !!data.value && !!item.value),
  /** 累計の費用 (高貴) */
  total: computed(() => { const l = log.value; return l.length ? l[l.length - 1]!.out.cost.cumulative : 0; }),
  /** 直前の手 */
  last: computed(() => log.value[log.value.length - 1] ?? null),
  /** 発現の候補 (未発現の冒涜 MOD がある時。次の手の乱数で引くので、選んだ手の結果と一致する) */
  offers: computed(() => {
    if (!data.value || !item.value || !unrevealedOf(item.value)) return null;
    return revealOffers(data.value, item.value, mulberry32(stepSeedFor("reveal")));
  }),

  /**
   * ヒネコラの髪束の予見: 予見できるアイテムでカレンシーを持っている時、打った時の結果 (次の手の seed で引くので、打つとこの通りになる)
   */
  foresight: computed(() => {
    const it = item.value;
    const key = held.value;
    if (!data.value || !it?.foreseen || !key || key === "hinekora") return null;
    // 手の番号は前の手の続き (Web は 50 手より前を消すので、log の長さでは数えない)。乱数は次の手と同じ (カレンシーごと)
    const index = (log.value[log.value.length - 1]?.out.index ?? 0) + 1;
    const want = omensFor(key, omens.value);
    const p = playStep(data.value, it, key, { index, seed: stepSeedFor(key), price: () => 0, cumulative: 0, omen: want.length ? want.join("+") : null });
    return { key, applied: p.out.applied, reason: p.out.reason ?? null, added: p.added.map((m) => m.textJa), removed: p.removed.map((m) => m.textJa), after: p.after };
  }),

  async init(): Promise<void> {
    if (data.value) return;
    try {
      data.value = await loadHtcPatch();
      void loadCurrencyHover(); // 棚の詳細カードの公式の説明 (約 330KB、使う時に読む)
      const market = marketStore.ensureMarket();
      const q = new URLSearchParams(location.search);
      // 要望のその時の画面 (Y-120c): 管理画面は長い手順でもサーバーの URL の上限に掛からないようハッシュ (#stage-plan=) で渡す
      const raw = q.get("stage-plan") ?? (location.hash.startsWith("#stage-plan=") ? decodeURIComponent(location.hash.slice(12)) : null);
      focus.value = q.get("focus");
      showTags.value = q.get("tags") === "1";
      extra.value = extraFromUrl(q);
      if (q.get("stage-pob")) pob.value = JSON.parse(q.get("stage-pob")!) as PobBlock;
      // 再生は費用も出すので相場を待つ (手で打つ時は待たない。値段は打った時に引く)
      if (raw) await market;
      const step = Number(q.get("step") ?? "9999");
      const wantVideo = q.get("video") === "1";
      // 動画モードは手順を最後まで打っておき、step の手から見せる (前後に動かせるように)
      if (raw) craftStage.loadReplay(JSON.parse(raw) as CraftStagePlan, wantVideo ? 9999 : step);
      else if (URL_BASE || REC_START || isTauriRuntime() || !(await hasStageSession(market))) craftStage.reset(); // 記事などから戻った時は写しから (stage-session.ts。工程の費用のため相場を少し待つ)
      // ベースの読み物のページ (/bases/…) の「エミュレーターで試す」(?base=<英語名>、2026-10-13): そのベースの白から始める
      if (!raw && !REC_START && URL_BASE && data.value && htcBaseInfo()[URL_BASE]) {
        base.value = URL_BASE;
        mode.value = "hand";
        craftStage.reset();
        // 開いた後は URL から外す (読み直すたびに白に戻らないように)
        try { const u = new URL(location.href); u.searchParams.delete("base"); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch { /* 外せなくても開く */ }
        void import("./emulator/spam-share-open").then((m) => m.openSharedSpam()); // X のシェアから: スパムシミュレーターの運試しを開く (?spam=)
      }
      // 録画モードの最初の状態 (?rec=1&base=&ilvl=&hands=、POE2Tube 要望 ㊷): 準備の手まで URL で済ませる
      if (!raw && REC_START && data.value) {
        if (REC_START.base && htcBaseInfo()[REC_START.base]) base.value = REC_START.base;
        if (REC_START.ilvl) itemLevel.value = REC_START.ilvl;
        craftStage.reset();
        recPreset.value = true;
        for (const k of REC_START.hands) craftStage.use(k);
        held.value = null;
      }
      if (raw && wantVideo) video.value = videoFromUrl(q, step, log.value.length);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  },
  /**
   * 始めの状態に MOD を 1 つ足す (まだ 1 手も打っていない間だけ)。付きうる物だけ (付かなければ理由を震えで出す)。
   * 3 つ目からはレア、それまではマジック
   */
  addStartMod(f: Force): void {
    if (!data.value || log.value.length || replay.value) return;
    if (startPlaced.value) { miss.value = { n: (miss.value?.n ?? 0) + 1, reason: tr("完成形から載せた品には始めの MOD を足せません (白に戻してから)", "Starting mods can't be added to an item loaded from a build (reset first)") }; return; }
    // 50 手より前に消した手 (dropped) が残っている時は、工程を全部戻しても「打つ前」ではない。始めの MOD を足すと、手順 (始めの MOD + 消した手) と
    // 今のアイテム (始めの MOD だけ) が食い違う (2026-10-16 要望 0ce15a82 の調べで見つけた)
    if (dropped.value.length) { miss.value = { n: (miss.value?.n ?? 0) + 1, reason: tr("50 手より前の手が残っているので、始めの MOD は足せません (白に戻してから)", "Earlier steps (before the last 50) remain, so starting mods can't be added (reset first)") }; return; }
    const next = [...startMods.value, f];
    try {
      item.value = fullSockets(startFrom(data.value, base.value, itemLevel.value, { mods: next }, seed.value - 1));
      startMods.value = next;
    } catch (e) {
      miss.value = { n: (miss.value?.n ?? 0) + 1, reason: e instanceof Error ? e.message.replace(/^始めの状態の MOD \d+ つ目: /, "") : String(e) };
    }
  },
  /**
   * ベース・アイテムレベル・始めの MOD をまとめて入れ、工程なしの品から始める (投稿の確かめの品を投稿の中のエミュに載せる、M-06c)。
   * 付かない組ならエンジンの訳を返し、今の品は変えない。載せたら null
   */
  startWith(b: string, lv: number, mods: Force[], extra: { sockets?: number; runes?: string[] } = {}): string | null {
    if (!data.value || replay.value) return tr("読み込み中…", "Loading…");
    try {
      const sd = newSeed();
      // extra = 始めに差すソケットとルーン (シミュの「エミュで試す」の完成形。ルーンの池の MOD はルーンを差してからでないと付かない、S-211)
      const it = fullSockets(startFrom(data.value, b, lv, { mods, ...extra }, sd - 1));
      base.value = b; itemLevel.value = lv; startMods.value = [...mods]; startPlaced.value = null;
      log.value = []; dropped.value = []; omens.value = []; held.value = null;
      seed.value = sd; item.value = it; error.value = null;
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  },
  /**
   * 札のとおりの始めの状態 (エンジンの startSpecOf の結果) から、工程なしの品で始める (シミュの「エミュで試す」、view G5・スイッチ simToEmuAll)。
   * 付きうるかを問わず置くので、エッセンス・合金・ルーン・冒涜の MOD、規格外のソケット、品質・暗黙の値も札のまま。ソケットは開け足さない (札の数のまま)。
   * 置けなければエンジンの訳を返し、今の品は変えない。載せたら null
   */
  startWithSpec(b: string, lv: number, spec: StartSpec): string | null {
    if (!data.value || replay.value) return tr("読み込み中…", "Loading…");
    try {
      const sd = newSeed();
      const it = startFrom(data.value, b, lv, spec, sd - 1);
      base.value = b; itemLevel.value = lv; startMods.value = []; startPlaced.value = spec;
      log.value = []; dropped.value = []; omens.value = []; held.value = null;
      seed.value = sd; item.value = it; error.value = null;
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  },
  /** 白の新品から (ベース・アイテムレベルを変えた時も)。始めの MOD も外す */
  reset(): void {
    if (!data.value) return;
    try {
      startMods.value = [];
      startPlaced.value = null;
      log.value = [];
      dropped.value = [];
      omens.value = [];
      seed.value = newSeed();
      // 値を振る種は再生 (手順 JSON・共有) と同じ seed − 1 (前は前の seed のままで、再生とユニークの数値がずれた)
      item.value = { ...fullSockets(freshItem(data.value, base.value, itemLevel.value)), rollSeed: seed.value - 1 };
      error.value = null;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  },
  /** その状態で打てるか (打てないなら理由)。掛けてあるお告げ込み */
  usable(key: string): string | null {
    return usableWith(key, omens.value);
  },
  /** お告げを抜きにして打てるか (掛けたままのお告げのせいで打てない物を棚から消さないため。2026-10-10「錬金の後に高貴が打てない」) */
  usableBare(key: string): string | null {
    return usableWith(key, []);
  },
  /** 持っている物を 1 回打つ (Craft of Exile と同じ: 持ったままなら何度でも)。hint = 手の追加の指定 (1.0 の印の素材で選んだ MOD = hint.remove、E-43) */
  use(key: string | null = held.value, opts: { quiet?: boolean; hint?: ApplyHint } = {}): void {
    if (!key || !data.value || !item.value || replay.value) return;
    // 止めた札は打たない (棚では消さずに灰色で押せない、U-37b ②。棚の並び・畳みは今のまま = usable には入れない)
    const why = maintStopped(key) ? tr(...MAINT_WORD) : craftStage.usable(key);
    if (why) {
      miss.value = { n: (miss.value?.n ?? 0) + 1, reason: why };
      return;
    }
    // 手の番号は前の手の続き (Web は 50 手より前を消すので、log の長さで数えると 51 手目から止まり、毎回同じ乱数になっていた)
    const index = (log.value[log.value.length - 1]?.out.index ?? 0) + 1;
    const want = omensFor(key, omens.value);
    const p = playStep(data.value, item.value, key, {
      index, seed: stepSeedFor(key), price: priceOf, cumulative: craftStage.total.value, omen: want.length ? want.join("+") : null, hint: opts.hint,
    });
    rollSeed.value = freshSeed();
    // Web 版は工程を 50 手まで覚え、それより前は消す (データが長くなりすぎる。2026-10-08 オーナー「50 手まで保存でそれ以降は消そうか」)。
    // アプリは手順 JSON (POE2Tube の再生) に全部の手が要るので消さない
    if (!isTauriRuntime() && log.value.length >= LOG_KEEP) {
      const cut = log.value.slice(0, log.value.length - (LOG_KEEP - 1));
      dropped.value = [...dropped.value, ...cut.map((s) => ({ step: planStepOf(s), index: s.out.index }))];
      log.value = [...log.value.slice(-(LOG_KEEP - 1)), p];
    } else log.value = [...log.value, p];
    item.value = p.after;
    // 分析用の記録 (2026-10-09): 打つ前の MOD・打った物・お告げ・付いた / 消えた MOD
    const ms = (l: readonly StageMod[]): string[] => l.map((m) => `${m.modId}#${m.tierIndex}${m.fractured ? "f" : ""}${m.desecrated ? "d" : ""}`);
    // カオススパム (chaos-spam.ts) は 1 回ごとには送らない (何千回にもなる。スパムの終わりに 1 件だけ送る)
    // チュートリアルの手は記録しない (2026-10-18 オーナー「チュートリアルの手はいらない」。PV は visit・screen、コースは tutorial の記録で見る)
    if (!opts.quiet && play.value === "emu") logRecord("emu_use", { base: base.value, ilvl: itemLevel.value, rarity: p.before.rarity, before: ms([...p.before.prefixes, ...p.before.suffixes]), use: key, omens: want, added: ms(p.added), removed: ms(p.removed), ok: p.out.applied, ...(p.out.applied ? {} : { reason: String(p.out.reason ?? "").slice(0, 80) }), cost: p.out.cost?.subtotal ?? null, baseJa: p.before.baseJa, useJa: p.out.currency_ja }); // 打てなかった手は理由も (2026-10-19 分析で「打てなかった理由」がいつも空だった)
    // 使った時の音 (ゲームと同じ。珍しい段なら神のオーブの音)。カオススパム (quiet) では鳴らさない
    if (!opts.quiet && p.out.applied) playUseSfx(key, Object.values(p.chances ?? {}).some(isRareChance));
    if (!opts.quiet && play.value === "emu") recordHistory("craft-stage", "use", { base: base.value, itemLevel: itemLevel.value, seed: seed.value, startMods: startMods.value, out: p.out, after: p.after });
    // 食ったお告げは外す
    const ate = p.out.omen ? p.out.omen.split("+") : [];
    if (ate.length && !omenKeep.value) omens.value = omens.value.filter((o) => !ate.includes(o));
  },
  /** 1 手戻す (その手で食ったお告げは掛け直す) */
  undo(): void {
    const l = log.value;
    // まだ打っていない時は、始めの MOD を 1 つ外す。50 手より前に消した手 (dropped) が残っている時は打った後なので外さない
    // (外すとアイテムは白 + 始めの MOD に戻るのに、手順には消した手が残り、再生すると別物になった。2026-10-16 要望 0ce15a82 の調べ)
    if (!l.length && dropped.value.length) return;
    if (!l.length && startPlaced.value) return; // 札のとおりに置いた始めの状態は 1 つずつ外さない (view G5。白に戻すは「白に戻す」)
    if (!l.length && startMods.value.length && data.value && !replay.value) {
      startMods.value = startMods.value.slice(0, -1);
      // ソケットも付ける時と同じに (外すと規格外のソケットが消えていた。2026-10-08 使い倒しテスト)
      item.value = fullSockets(startFrom(data.value, base.value, itemLevel.value, { mods: startMods.value }, seed.value - 1));
      return;
    }
    if (!l.length || replay.value) return;
    const last = l[l.length - 1]!;
    if (item.value !== redoAt || l !== redoLog) redoList.length = 0; // 戻した後に打った・変えた = やり直しの続きではない
    item.value = last.before;
    log.value = l.slice(0, -1);
    redoList.push(last); redoAt = item.value; redoLog = log.value;
    // 戻したら次の手は新しい乱数で (同じ手を打ち直しても同じ結果にならない)
    rollSeed.value = freshSeed();
    const ate = last.out.omen ? last.out.omen.split("+") : [];
    if (ate.length && undoOmensTo?.(last.out.currency, ate)) return;
    omens.value = [...new Set([...omens.value, ...ate])];
  },
  /** やり直し (スイッチ emuRedo、U-25): 1 手戻した手をその結果のまま打ち直す (乱数は引き直さない)。戻した後に打つ・変えると消える */
  redo(): void {
    if (replay.value || !redoList.length) return;
    if (item.value !== redoAt || log.value !== redoLog) { redoList.length = 0; return; }
    const p = redoList.pop()!;
    log.value = [...log.value, p];
    item.value = p.after;
    const ate = p.out.omen ? p.out.omen.split("+") : [];
    if (ate.length && !omenKeep.value) omens.value = omens.value.filter((o) => !ate.includes(o));
    redoAt = item.value; redoLog = log.value;
  },
  /**
   * 履歴の手 (out.index) を打った直後に戻す (2026-10-09 オーナー「工程クリックしてもそこの工程に戻れない」)。
   * 1 手戻すを後ろから繰り返すだけ (食ったお告げの掛け直し・次の乱数の引き直しも同じ)。この後に打てば、その先の手は捨てる
   */
  goTo(index: number): void {
    if (replay.value || !log.value.some((s) => s.out.index === index)) return;
    while (log.value.length && log.value[log.value.length - 1]!.out.index !== index) craftStage.undo();
  },
  /** 1 手も打っていない状態に戻す (履歴の「始め」の行)。始めの MOD は外さない */
  goToStart(): void {
    if (replay.value) return;
    while (log.value.length) craftStage.undo();
  },
  hold(key: string | null): void {
    if (maintStopped(key)) return; // 止めた札は持てない (U-37b ②)
    held.value = key;
  },
  /**
   * カオススパムの前の状態を控える / 戻す (2026-10-16 カオススパムモード)。スパムは何百手にもなり、工程は 50 手で古い方が消えるので、
   * 1 手戻すではなく「スパムの前に戻す」で丸ごと戻す (アイテム・工程・消えた工程・お告げ)
   */
  snapshot(): { item: StageItem | null; log: typeof log.value; dropped: typeof dropped.value; omens: string[] } {
    return { item: item.value, log: log.value, dropped: dropped.value, omens: omens.value };
  },
  restore(snap: { item: StageItem | null; log: typeof log.value; dropped: typeof dropped.value; omens: string[] }): void {
    if (replay.value) return;
    item.value = snap.item;
    log.value = snap.log;
    dropped.value = snap.dropped;
    omens.value = snap.omens;
    rollSeed.value = freshSeed();
  },
  /** お告げを掛ける / 外す。一緒に掛けられない組 (左と右・勢力 2 枚など) の掛け替えはエンジンの toggleOmen (シミュの棚と同じ物) */
  toggleOmen(id: string): void {
    const was = omens.value.includes(id);
    if (!was && maintStopped(id)) return; // 止めたお告げは掛けられない (外すのはよい、U-37b ②)
    omens.value = toggledOmens(omens.value, id);
    if (was) return;
    // 掛けた時の音 (ゲームのお告げを使った時の Item_Omen_Use_01。2026-10-16)
    playSfx("omen");
  },
  /** 手順 JSON・結果 JSON・共有・再生 ([[stage-replay.ts]]、R5 で分けた) */
  ...replayApi,
};

/**
 * 止めるスイッチ (Y-116・U-37b ②): 札が止まった時、持っていた物と掛けていたお告げを離す (今の置き場だけ。コースの間は止めない)。
 * 木の中・工程に既にある手はそのまま (止めるのは新しく打つ・置くだけ)
 */
watch(maint, () => {
  if (held.value && maintStopped(held.value)) held.value = null;
  if (omens.value.some(maintStopped)) omens.value = omens.value.filter((o) => !maintStopped(o));
});
