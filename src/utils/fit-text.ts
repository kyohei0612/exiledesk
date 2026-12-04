/**
 * 1 行に入らない文は、まず字を縮めて 1 行に収める。縮めるのは下限 (10px) まで、下限でも入らなければ折る (2026-10-26 夜オーナー (shared-ui U-42)
 * 「折り返すくらいなら小さくしておけ。指定の px 以下になったら流石に 2 行でおけ。見えないとかになるくらいなら 1 行にこだわらなくていい」)。
 * 折る時は語の切れ目 (空白) で: 「-1個」の数と単位の間では割らない (keep-all)。空白の無い長い語だけは仕方なくどこでも割る。
 * 使い方: 文の入った枠に v-fit-text (枠の幅は親が決める物、min-w-0 flex-1 など)。枠の幅が変わった時・中身が変わった時に測り直す。
 * v-fit-text="false" の間は何もしない (シミュの箱の中の MOD の行は縮めずに札を次の行へ折る、10-26 夜オーナー「折る感じで行こうか」)
 */
import type { Directive, DirectiveBinding } from "vue";

const MIN_PX = 10;
type FitEl = HTMLElement & { __fitRo?: ResizeObserver };

const over = (el: HTMLElement): boolean => el.scrollWidth > el.clientWidth + 0.5;

function fit(el: HTMLElement, on = true): void {
  // 幅 0 (一瞬隠れた・付け直しの途中) の時は大きさを戻さずに次のコマへ。戻してから帰ると、同じコマの中で見える形に戻った時に幅の見張りが変化を見ず、
  // 元の大きさ・1 行のまま枠を越えて残る (12-04 見張りの回し 4〜8: スマホ 390 の暗黙 6〜8% が 13px のまま 54 px はみ出し、▲ に重なった)
  if (on && !el.clientWidth) { queueRefit(); return; }
  el.style.fontSize = "";
  el.style.whiteSpace = on ? "nowrap" : "";
  el.style.wordBreak = on ? "keep-all" : "";
  el.style.overflowWrap = on ? "anywhere" : "";
  if (!on) return;
  if (!el.clientWidth || !over(el)) return;
  // 中に字の大きさの決まった札 (10px のタグなど) があるので、比で縮めて入るまで数回
  let size = parseFloat(getComputedStyle(el).fontSize);
  for (let i = 0; i < 4 && over(el) && size > MIN_PX; i++) {
    size = Math.max(MIN_PX, Math.floor(size * (el.clientWidth / el.scrollWidth) * 10) / 10);
    el.style.fontSize = `${size}px`;
  }
  // 下限でも入らない → 下限の大きさで折る
  if (over(el)) el.style.whiteSpace = "";
}

// 字体 (ゲームの字) が後から読み込まれると、枠の幅は同じまま字だけ広がる。1 行にぎりぎり入っていた文が隣の物 (暗黙の ▼▲) へはみ出すので測り直す
// (12-04 エミュ部長の見張りで見つけた: スマホ 390 の金の指輪の暗黙「…8%増加する」の「る」に ▼ が重なる)。
// 日本語の字体は字の範囲ごとに読み込みの知らせが何十回も来る。枠ごとに全部測り直すと枠が何百もある頁 (デイリーの木) で重くなるので、
// 知らせはコマに 1 回にまとめ、まず全部の枠を読むだけで見て、今はみ出している枠だけ測り直す (shared-ui U-42)
const live = new Set<FitEl>();
let fontsOn = false, queued = false;
const refitOver = (): void => {
  queued = false;
  const bad = [...live].filter((el) => el.isConnected && el.dataset.fitOff !== "1" && el.clientWidth > 0 && over(el));
  for (const el of bad) fit(el, true);
};
const queueRefit = (): void => { if (!queued) { queued = true; requestAnimationFrame(refitOver); } };
function watchFonts(): void {
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  if (fontsOn || !fonts) return;
  fontsOn = true;
  void fonts.ready.then(queueRefit);
  fonts.addEventListener?.("loadingdone", queueRefit);
  // 画面の幅が変わった時 (スマホの向き・PC の窓) も、はみ出した枠だけ
  addEventListener("resize", queueRefit);
}

const onOf = (b: DirectiveBinding<boolean | undefined>): boolean => b.value !== false;
export const vFitText: Directive<FitEl, boolean | undefined> = {
  mounted(el, b) {
    el.dataset.fitOff = onOf(b) ? "" : "1";
    fit(el, onOf(b));
    if (typeof ResizeObserver !== "undefined") {
      let w = el.clientWidth;
      el.__fitRo = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; fit(el, el.dataset.fitOff !== "1"); } });
      el.__fitRo.observe(el);
    }
    live.add(el);
    watchFonts();
    // 付いた時の測りの後に並びが決まる事がある (12-04 見張りの回し 4〜7: スマホ 390 の暗黙 6〜8% が 13px・1 行のまま 54 px はみ出した)。次のコマにはみ出した枠だけ測り直す
    queueRefit();
  },
  updated(el, b) { el.dataset.fitOff = onOf(b) ? "" : "1"; fit(el, onOf(b)); },
  unmounted(el) { el.__fitRo?.disconnect(); live.delete(el); },
};
