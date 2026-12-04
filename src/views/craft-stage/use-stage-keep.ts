/**
 * use-stage-keep.ts — スイッチ maceHome: 作りかけ (選んだベース・品・工程) を手元 (localStorage、サーバーには送らない) に覚え、
 * リロード・開き直しでもそこから出す (M-03、オーナー 12-04「リロードとかサイト開きなおしても途中からもしあるなら更新ミスでおじゃんになるのしょーもないから
 * リセットはかけないでおいたら？キャッシュあるなら。時間制限でリセットでいいと思うけど」)。
 * 最後に触って (ベース・アイテムレベル・工程が変わって) から KEEP_MS (24 時間) 過ぎたら消して頑丈なハンマーから。作りかけが無い人は今までどおりハンマー。
 * 古い・壊れた保存・戻せない手順は消して初めから (落とさない)。
 * 戻って来た時のタブの写し (state/stage-session.ts、sessionStorage) が先。こちらはリロード・打ち直し・外から来た時に使う。
 * 作りかけ = ベースを選んだ品 (工程 0 の白も): 工程・始めの MOD がある、この開いている間にベースを選んだ、今のベースが入口のハンマーでない。
 * タブ「エミュレーター」で戻すかの見分け (use-tab-fresh.ts) も同じ inMaking
 */
import { ref, watch } from "vue";
import { craftStage as s } from "../../state/craft-stage";
import { htcBaseInfo } from "../../services/craft-stage/engine"; // ベースの有無 (?base= と同じ見方)
import type { CraftStagePlan } from "../../services/craft-stage/contract";
import type { StartSpec } from "../../services/craft-stage/run-plan";

const KEY = "exiledesk.stage.keep.v1";
/** 最後に触ってからこの時間で作りかけを忘れる (おすすめで 24 時間、オーナーの「時間制限で」) */
export const KEEP_MS = 24 * 60 * 60 * 1000;

interface Kept {
  v: 1;
  /** 最後に触った時 (ms) */
  at: number;
  base: string;
  itemLevel: number;
  /** 工程があれば手順 JSON、無ければ null (ベースだけ選んだ白) */
  plan: CraftStagePlan | null;
  /** 工程が無く、札のとおりに置いた始めの状態だけある時 (シミュの「エミュで試す」の直後) */
  start?: StartSpec;
}

/** この開いている間に人がベースを選んだか (覚えない。use-stage-base.ts の markChosen が立てる、手元から戻した時も立てる) */
export const pickedHere = ref(false);

/** 作りかけか (覚える・タブで戻す)。home = 入口のベース */
export function inMaking(home: string): boolean {
  return s.log.value.length > 0 || s.startMods.value.length > 0 || pickedHere.value || s.base.value !== home;
}

function drop(): void {
  try { localStorage.removeItem(KEY); } catch { /* 無くてよい */ }
}

/** 時間内で形の正しい作りかけ。時間切れ・壊れた物は消して null */
function read(): Kept | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const k = JSON.parse(raw) as Partial<Kept> | null;
    const now = Date.now();
    const ok = !!k && k.v === 1 && typeof k.at === "number" && now - k.at < KEEP_MS && k.at < now + 60_000
      && typeof k.base === "string" && !!htcBaseInfo()[k.base] && typeof k.itemLevel === "number"
      && (k.plan == null || (typeof k.plan === "object" && k.plan.base === k.base && Array.isArray(k.plan.steps)));
    if (!ok) { drop(); return null; }
    return k as Kept;
  } catch {
    drop();
    return null;
  }
}

let armed = false;
let lastTouch = Date.now();
let homeOf = (): string => s.base.value;

function save(): void {
  if (!armed) return;
  try {
    if (s.play.value !== "emu" || s.replay.value || s.mode.value !== "hand" || !s.data.value || !s.item.value) return;
    if (!inMaking(homeOf())) { drop(); return; }
    const hasSteps = s.log.value.length > 0;
    const k: Kept = {
      v: 1, at: lastTouch, base: s.base.value, itemLevel: s.itemLevel.value,
      plan: hasSteps ? s.plan() : null,
      ...(!hasSteps && s.startPlaced.value ? { start: s.startPlaced.value } : {}),
    };
    localStorage.setItem(KEY, JSON.stringify(k));
  } catch { /* 覚えられなくても動く (次はハンマーからになるだけ) */ }
}

/**
 * 読み込みが済んだ時に 1 回 (use-stage-base.ts の入口の watch から): 手元の作りかけがあれば戻して true。
 * 無い・時間切れ・戻せない時は false (呼んだ側がハンマーの白にする)。この後から覚え始める
 */
export function restoreKept(home: string): boolean {
  homeOf = () => home;
  const k = read();
  let ok = false;
  if (k) {
    // 戻せなかった時に読み込みの前の形へ (loadReplay は落ちるとベース・アイテムレベルを手順の値のまま残す)
    const prev = { mode: s.mode.value, base: s.base.value, itemLevel: s.itemLevel.value };
    try {
      s.mode.value = "hand";
      s.base.value = k.base;
      s.itemLevel.value = k.itemLevel;
      if (k.plan) {
        s.loadReplay(k.plan, 9999);
        if (s.replay.value) { s.continueFromReplay(); ok = true; }
      } else if (k.start) { if (s.startWithSpec(k.base, k.itemLevel, k.start)) s.reset(); ok = true; } else { s.reset(); ok = true; }
      ok = ok && !s.replay.value && !!s.item.value && !s.error.value;
    } catch { ok = false; }
    if (ok) { pickedHere.value = true; lastTouch = k.at; } else {
      drop();
      s.replay.value = null;
      s.error.value = null;
      s.mode.value = prev.mode;
      s.base.value = prev.base;
      s.itemLevel.value = prev.itemLevel;
      s.reset();
    }
  }
  arm();
  return ok;
}

/** 覚え始める (入口で戻さない時 = ?base=・写し・コースなどでも、読み込みが済んだら呼ぶ) */
export function arm(home?: string): void {
  if (home) homeOf = () => home;
  if (armed) return;
  armed = true;
  // 触った時 (ベース・アイテムレベル・工程・始めの MOD が変わった) に時を進めて覚える。更新の失敗で消えないよう、離れる時を待たずに
  watch(() => [s.base.value, s.itemLevel.value, s.log.value.length, s.startMods.value.length, pickedHere.value], () => { lastTouch = Date.now(); save(); });
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });
}
