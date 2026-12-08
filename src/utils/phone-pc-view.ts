/**
 * phone-pc-view.ts — スマホの端末で木を組む画面 (シミュの木・デイリーの挑戦) は、横持ちの時だけ PC と同じ画面を全体表示で縮めて出す (U-53d・view F2・D-70c、2026-11-24)
 * その間は頁の viewport を width=1280 (U-53 の境) にする。頁のピンチ拡大は虫めがねとして効く (枠の並びは page-size で動かさない、U-53d4)。木の中では木の拡大が勝つ。
 * 頁は回さない (回すのは端末に任せる)。ただし縦の案内の「横に向ける」で端末の向きを固定できない時 (iPhone) だけ、頁を回す (utils/turn-page.ts、11-24 オーナー)。
 * 幅の判定 (usePhone・CSS の境) は頁の幅を見るので、この間は全部 PC 扱いになる (スマホの見るだけの木 S-94 は出ない)。PC のブラウザは viewport を見ないので変わらない。
 * 縦持ちの間は木を見せず、スマホの画面のままヘッダーの下を「画面を横にしてください」の案内 (for-share/TurnSideways.vue) にする。WebApp が木を組む画面かどうか (treeShown) を見て setPcView を呼ぶ。
 */
import { ref, watch } from "vue";
import { isTouchOnly, PHONE_MAX } from "./use-phone";
import { setTurned, turned } from "./turn-page";
import { setSteady } from "./page-size";

/** 木を組む画面の頁の幅 (U-53 の境と同じ) */
const PC_VIEW_WIDTH = 1280;
/** 頁のピンチ拡大は止めない (12-02 オーナー「大きさ固定でいいからピンチを効かせるようにして、そのままの枠で」。前の user-scalable=no は外した、U-53d4) */
const PC_VIEW = `width=${PC_VIEW_WIDTH}`;
/** 元の viewport (web.html の物。最初に替える時に覚える) */
let base: string | null = null;

/** 指の端末で、画面の幅 (screen.width = viewport に左右されない) が U-53 の境より狭い = スマホ・小さいタブレット */
export const phoneDevice = (): boolean => typeof screen !== "undefined" && isTouchOnly() && screen.width < PHONE_MAX;

/** 木を組む画面を出している (WebApp が書く) */
export const treeShown = ref(false);
/** 縦持ち (頁の形で見る。viewport を 1280 にしても縦持ちは縦長のまま、横持ちは横長) */
export const portrait = ref(false);
if (typeof matchMedia === "function") {
  const mq = matchMedia("(orientation: portrait)");
  portrait.value = mq.matches;
  mq.addEventListener("change", () => { portrait.value = mq.matches; startSettle(); });
}

/**
 * 端末を倒した直後、頁の形が落ち着くまで (幅が 1280 ⇄ スマホの幅に替わって測り直す間) 木を組む画面を地の色の幕で覆う
 * (11-24 オーナー「普通に画面を横向きにすると画面がぐちゃっとなってからなので結構体感気持ち悪い」)。
 * iPhone は倒すと先にスマホの幅で並べ、その後 viewport 1280 に替えて縮め直すので、途中の形 (見るだけの木・拡大のずれ) が見えた。
 * 頁の幅・高さが 0.25 秒動かず、PC の画面にすべき時は幅が 1280 になったら外す (長くても 1.5 秒)。幕は for-share/TurnSideways.vue が出す
 */
export const settling = ref(false);
let settleId = 0;
function startSettle(): void {
  if (typeof window === "undefined" || !treeShown.value || !phoneDevice()) return;
  const id = ++settleId, t0 = performance.now();
  settling.value = true;
  let last = "", since = t0;
  const tick = (): void => {
    if (id !== settleId) return;
    const now = performance.now(), k = `${window.innerWidth}x${Math.round(window.innerHeight)}`;
    if (k !== last) { last = k; since = now; }
    const ready = !wantPc() || window.innerWidth === PC_VIEW_WIDTH;
    if ((ready && now - since >= 250) || now - t0 >= 1500) { settling.value = false; return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** (run F4) 幕と回る輪を出してから 2 コマ後に呼ぶ (2 つ目のコマの前に 1 つ目が描かれている = 幕を描き終えてから頁の幅を替えて塞ぐ) */
export function afterPaint(fn: () => void): void {
  if (typeof requestAnimationFrame !== "function") { fn(); return; }
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

/** 今 PC の画面にしている */
export const pcViewOn = ref(false);

/** on = PC の画面にする。スマホの端末だけ viewport を替え、外したら元へ戻す */
export function setPcView(on: boolean): void {
  const meta = typeof document !== "undefined" ? document.querySelector<HTMLMetaElement>('meta[name="viewport"]') : null;
  if (!meta) return;
  const before = meta.content;
  if (on && phoneDevice()) {
    if (base === null) base = meta.content;
    if (meta.content !== PC_VIEW) meta.content = PC_VIEW;
    pcViewOn.value = true;
  } else {
    if (base !== null && meta.content !== base) meta.content = base;
    pcViewOn.value = false;
  }
  // PC の画面の間は頁の幅・高さを指の拡大・文字の拡大で動かさない (utils/page-size、11-24 オーナー「スマホで文字を拡大してみたら画面がバグる」→ 案ア)
  setSteady(pcViewOn.value);
  // 頁のピンチ拡大は止めない (U-53d4、12-02 オーナー「完成形の見本がとても小さいのでそこだけピンチすることが多い」)。前の html.no-page-zoom (touch-action: pan-x pan-y) は外した
  if (meta.content !== before) catchUp();
}

/** 今 PC の画面にすべきか (木を組む画面で横持ち、か縦のまま「横に向ける」で頁を回している) */
export const wantPc = (): boolean => treeShown.value && (!portrait.value || turned.value);

/**
 * viewport を替えた後、iPhone は window の resize を出さない (visualViewport の resize だけ、か何も出さない)。
 * window の resize を聞く所 (usePhone・WebApp の fitZoom・木の高さ) がスマホの幅のまま残り、
 * 外は PC なのに中はスマホの見るだけの木が出た (11-24 オーナー「とんでもなくバグり散らかしてる」)。
 * 替えてから約 2 秒は毎フレーム、と visualViewport の resize の時に、頁の幅・高さが最後に替えた時から動いていたら window の resize を出す
 */
const sizeKey = (): string => `${window.innerWidth}x${window.innerHeight}`;
let heard = "";
let until = 0;
function kick(): void {
  const k = sizeKey();
  if (k === heard) return;
  heard = k;
  window.dispatchEvent(new Event("resize"));
}
function catchUp(): void {
  if (typeof window === "undefined") return;
  // 替えた直後に 1 回は必ず出す (meta を替えた時点で頁の幅はもう新しい値のことがあり、その値を「聞いた」とすると 1 回も出さず、
  // 縦のまま頁を回した時にスマホの見るだけの木が残った。11-24 回す形の確かめ)
  heard = "";
  const running = performance.now() < until;
  until = performance.now() + 2000;
  if (running) return;
  const tick = (): void => { kick(); if (performance.now() < until) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
if (typeof window !== "undefined") {
  // 木の中 (Vue Flow の枠 .vue-flow) のピンチだけは頁を拡大させず木の拡大に渡す (iOS の Safari は gesture を止めると頁の拡大が始まらない。
  // touch の列は止めないので木の拡大は d3 が読む)。木の外のピンチは頁の拡大 (U-53d4、12-02 オーナー)
  const inTree = (e: Event): boolean => e.target instanceof Element && !!e.target.closest(".vue-flow");
  document.addEventListener("gesturestart", (e) => { if (pcViewOn.value && inTree(e)) e.preventDefault(); }, { passive: false });
  document.addEventListener("gesturechange", (e) => { if (pcViewOn.value && inTree(e)) e.preventDefault(); }, { passive: false });
  window.addEventListener("resize", () => { heard = sizeKey(); });
  window.visualViewport?.addEventListener("resize", () => { if (pcViewOn.value || base !== null) kick(); });
}
/** 縦持ちの案内を出す時 (スマホの端末で木を組む画面、縦持ち)。反応する値 (treeShown・portrait) を先に読む (phoneDevice() は反応しない) */
export const guideOn = (): boolean => {
  const shown = treeShown.value, tall = portrait.value, round = turned.value;
  return shown && tall && !round && phoneDevice();
};

/**
 * 案内の「横に向ける」ボタン (11-24 オーナー「横に向けるボタンも表示しといてねここで色々選択できるように」)。
 * 頁を CSS で回す形 (前の「横向きで表示」) は崩れたので使わず、端末の向きそのものを替える: 全画面にして横に固定 (Android の Chrome など)。
 * 出来ない端末 (iPhone の Safari は全画面も向きの固定も無い) は false を返し、案内が「スマホを横に倒してください」と一言出す
 */
type LockOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };
const canTurnByButton = (): boolean =>
  typeof document !== "undefined" && !!document.documentElement.requestFullscreen && typeof (screen.orientation as LockOrientation | undefined)?.lock === "function";
/** 横に固定した (木を組む画面を離れたら外す) */
let turnedByButton = false;
/** 木を離れても、ボタンで固定した向き・全画面を外さない間 (要望のページ。WebApp が書く、スイッチ dailyPhoneFix、U-53d5)。頁を回す形 (iPhone) は今まで通り外す */
export const keepTurn = ref(false);
export async function turnByButton(): Promise<boolean> {
  startSettle(); // (run F4) 押した直後も幕と回る輪 (頁の幅を替える前に描く)
  // 向きを固定できない端末 (iPhone) は頁を回す (turn-page、11-24 オーナー「ボタン押したら傾けるか　それにしてくれ」)
  if (!canTurnByButton()) { setTurned(true); return true; }
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (screen.orientation as LockOrientation).lock!("landscape");
    turnedByButton = true;
    return true;
  } catch {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    setTurned(true); // 固定を断られた時 (全画面を許さない設定など) も頁を回す
    return true;
  }
}
/** 木を組む画面を離れたら、ボタンで固定した向きと全画面を外す (縦の画面へ戻れるように) */
export function releaseTurn(): void {
  if (turned.value) setTurned(false);
  if (!turnedByButton) return;
  turnedByButton = false;
  try { screen.orientation.unlock(); } catch { /* 外せなくても進む */ }
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}
if (typeof window !== "undefined") {
  watch(treeShown, (on) => { if (on) return; if (keepTurn.value) { if (turned.value) setTurned(false); } else releaseTurn(); });
  // 要望のページから木でないページへ移ったら外す (木へ戻った時は外さない。木の印は WebApp の pre の watch が書くので post で見る)
  watch(keepTurn, (keep) => { if (!keep && !treeShown.value) releaseTurn(); }, { flush: "post" });
  // 頁を回している間に端末を本当に横へ倒したら回すのをやめる (そのまま横持ちの PC の画面になる。回したままだと横の画面で中身が縦になる)
  watch(portrait, (tall) => { if (!tall && turned.value) setTurned(false); });
}
