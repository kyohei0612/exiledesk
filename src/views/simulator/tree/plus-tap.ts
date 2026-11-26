/**
 * plus-tap.ts — 指の端末で箱の下の ＋ を押しやすく (S-147q、スイッチ plusTap、オーナー 11-26「スマホ版プラスボタンが反応しないことが多い」→「おススメで」)。
 * スマホは頁を 1280 幅にして縮める (U-53d) ので、＋ (28px) が画面の上で 12〜15pt、押しと引っ張りの遊び (5 CSS px) が約 2pt になり、少し外すか指がぶれると何も起きなかった。
 * - 押せる所: 見た目の ○ はそのまま、透明の当たりを画面の上で横 HIT_PT・下 HIT_PT/2 (上は箱の下の端まで) に広げる。大きさは木の面で ＋ を 1 つ測って出す (plusHitPx)
 * - 遊び: 指の時は画面の上で SLOP_PT (touchSlop、use-gesture の座標 = 拡大前の CSS px に直した値)
 * PC のマウス・ペンは今のまま (指だけの端末 = hover の無い端末の時だけ)
 */
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";
import { isTouchOnly } from "../../../utils/use-phone";
import { pageZoom } from "../../../utils/zoom";
import { turned } from "../../../utils/turn-page";
import { pageH, pageW } from "../../../utils/page-size";
import { flag, type Flag } from "../../../web/release-flags";
/** (表 release-flags-list への 1 行はデザインの持ち物なのでブラックへ頼む。lostTierDrop と同じ形) */
const PLUS_TAP = "plusTap" as Flag;

/** 押せる所の横の幅 (画面の pt、Apple の目安) */
const HIT_PT = 44;
/** 指の時の押しと引っ張りの遊び (画面の pt) */
const SLOP_PT = 9;
/** ＋ の見た目の幅 (TreeBox の w-7、倍率を掛ける前の px) */
const PLUS_PX = 28;

/** スイッチが入っていて、指だけの端末 */
export const plusTapOn = (): boolean => flag(PLUS_TAP) && isTouchOnly();

/** 画面の拡大 (指の拡大・頁を縮めた分。PC は 1) */
const vvScale = (): number => window.visualViewport?.scale ?? 1;

/**
 * use-gesture の座標 (拡大前の CSS px、頁を回している時は回す前の頁の座標) の 1 px が画面の何 pt か。
 * 指の位置は 頁の拡大 (html の zoom)・回した箱の縮め (turn-page の scale = 頁の高さ / 幅)・画面の拡大 (visualViewport.scale) を通って画面に出る
 */
function ptPerCss(): number {
  const s = turned.value ? pageH() / Math.max(1, pageW()) : 1;
  return pageZoom() * s * vvScale();
}

/** 指の時の遊び (use-gesture の slop。拡大前の CSS px)。マウスの時は undefined = 今の 5 */
export function touchSlop(e: PointerEvent): number | undefined {
  if (e.pointerType !== "touch" || !flag(PLUS_TAP)) return undefined;
  const k = ptPerCss();
  return k > 0 ? SLOP_PT / k : undefined;
}

/**
 * 木の面の中の ＋ を 1 つ測って、押せる所の幅を ＋ の中の px (倍率を掛ける前) で返す。
 * getClientRects は回した頁の縮めと倍率を掛けた後の大きさ (回しても ○ は縦横同じ)。測れない時は 0 (広げない)
 */
export function plusHitPx(root: HTMLElement | null): number {
  if (!root || !plusTapOn()) return 0;
  const el = root.querySelector("[data-tree-next]:not([data-tree-foresee-next])"); // 予見の「進む」は横長なので測らない
  const r = el?.getClientRects()[0];
  if (!r || r.width <= 0) return 0;
  const ptPerPx = (r.width * vvScale()) / PLUS_PX;
  return Math.max(PLUS_PX, Math.round(HIT_PT / ptPerPx));
}

/**
 * 木の面 1 つ分の ＋ の押せる所の幅 (TreeCanvas が箱へ渡す)。倍率・箱の数・頁の大きさ (向き・アドレス帯・回す) が変わった次のコマで測り直す。
 * 指の端末でない時・スイッチが閉じている時は何もしない (0 のまま)
 */
export function usePlusHit(root: Ref<HTMLElement | null>, deps: () => unknown): Ref<number> {
  const hit = ref(0);
  if (!plusTapOn()) return hit;
  let id = 0;
  const measure = (): void => { cancelAnimationFrame(id); id = requestAnimationFrame(() => { hit.value = plusHitPx(root.value); }); };
  watch([deps, () => turned.value], measure);
  onMounted(() => {
    measure();
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
  });
  onBeforeUnmount(() => {
    cancelAnimationFrame(id);
    window.removeEventListener("resize", measure);
    window.visualViewport?.removeEventListener("resize", measure);
  });
  return hit;
}
