/**
 * page-size.ts — スマホで木を組む画面 (PC の画面にしている間) は、頁の幅・高さ (innerWidth・innerHeight) を指の拡大・文字の拡大で動かさない
 * (U-53d、11-24 オーナー「スマホで文字を拡大してみたら画面がバグる」→ 案ア「拡大しても崩れない」)。
 * iPhone の Safari は拡大すると innerWidth・innerHeight が「見えている所」の大きさになり、幅で決める所 (WebApp の fitZoom・usePhone・見るだけの木・
 * 回した箱 turn-page) が拡大のたびに測り直されて、スマホの形に替わったり回した箱が縮んで端に寄ったりした。
 * PC の画面の間 (phone-pc-view の setPcView が setSteady) だけ、innerWidth を頁の幅 (根の clientWidth = 拡大で動かない)、
 * innerHeight を「頁の幅 × 見えている所の縦横比」(縦横比は拡大で動かない) で返す。拡大は普通の虫めがねとして効く。
 * 回している間の innerHeight は turn-page が overrideHeight で上書きする。PC のブラウザは setSteady されないので元のまま
 */

import { flag } from "../web/release-flags";

type Getter = () => number;

/** 元の innerWidth / innerHeight の読み手 (window か、その上の型に付いている getter) */
function rawOf(k: "innerWidth" | "innerHeight", fallback: Getter): Getter {
  for (let o: object | null = window; o; o = Object.getPrototypeOf(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (d?.get) { const g = d.get; return () => g.call(window) as number; }
    if (d) break;
  }
  return fallback;
}

const hasWin = typeof window !== "undefined";
const root = (): HTMLElement => document.documentElement;
const rawW: Getter = hasWin ? rawOf("innerWidth", () => root().clientWidth) : () => 0;
const rawH: Getter = hasWin ? rawOf("innerHeight", () => root().clientHeight) : () => 0;

let steady = false;
let over: Getter | null = null;

/**
 * (スイッチ pageWOnce、U-53d3) PC の画面の間の根の幅は、今の流れ (同じマイクロタスクの間) の中では 1 回だけ読む。
 * 根の clientWidth を読むと、書き換えの途中の頁をその場で並べ直す。木を出す時に品のカード (StageItemCard) が作られるたびに幅を読み、
 * カードの数だけ頁を並べ直していた (大の木を横にして出すまでの 18 秒のうち 1.5 秒、CPU 4 倍)。同じ流れの中で窓の大きさは変わらない
 * (向き・大きさの変わりは別の流れの resize で届く)。値は毎回読むのと同じ
 */
let wNow: number | null = null;
const steadyW = (): number => {
  if (!flag("pageWOnce")) return root().clientWidth || rawW();
  if (wNow === null) { wNow = root().clientWidth || rawW(); queueMicrotask(() => { wNow = null; }); }
  return wNow;
};
/** 頁の幅 (CSS px)。PC の画面の間は拡大で動かない */
export const pageW = (): number => (steady ? steadyW() : rawW());
/** 頁の高さ (CSS px)。PC の画面の間は「頁の幅 × 見えている所の縦横比」で、拡大で動かない (アドレス帯の出入り・向きでは動く) */
export const pageH = (): number => {
  if (!steady) return rawH();
  const w = rawW();
  return w > 0 ? (pageW() * rawH()) / w : rawH();
};

/** PC の画面にしている間 = 拡大で動かさない (phone-pc-view が呼ぶ) */
export function setSteady(on: boolean): void { steady = on; wNow = null; }
/** innerHeight を別の値に見せる (turn-page の回した箱の高さ)。null で戻す */
export function overrideHeight(fn: Getter | null): void { over = fn; }

if (hasWin) {
  Object.defineProperty(window, "innerWidth", { configurable: true, enumerable: true, get: pageW });
  Object.defineProperty(window, "innerHeight", { configurable: true, enumerable: true, get: () => (over ? over() : pageH()) });
}
