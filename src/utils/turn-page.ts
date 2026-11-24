/**
 * turn-page.ts — 「横向きで表示」(U-53d、スイッチ phonePcView、2026-11-17): 端末は縦のまま (向きのロックが入ったままでも)、頁の中身を 90 度回して横画面の形で描く。
 * 頁の幅 (viewport 1280) はそのままなので、幅の判定 (usePhone・CSS の境) は PC のまま。body を「幅 1280 × 横画面の高さ」の箱にし、
 * 右へ 90 度回して画面いっぱいに伸ばす。スマホを左へ倒して持てば横画面に見える。
 * 高さで木や窓の大きさを決める所 (innerHeight) が回した箱の高さを読むよう、回している間だけ innerHeight を箱の高さに見せる。
 * 弱い所: 要素の位置 (getBoundingClientRect) は回った画面の座標で返るので、木を指で動かす向きが 90 度ずれる・位置から大きさを決める所は少しずれる。select などブラウザの窓は回らない。
 */
import { ref } from "vue";

/** 今回している */
export const turned = ref(false);

let saved: { body: string; app: string; html: string } | null = null;
/** 本物の innerHeight (window か、その上の型に付いている) */
const ownH = Object.getOwnPropertyDescriptor(window, "innerHeight");
const realGet = ((): (() => number) | null => {
  for (let o: object | null = window; o; o = Object.getPrototypeOf(o)) {
    const d = Object.getOwnPropertyDescriptor(o, "innerHeight");
    if (d?.get) return d.get as () => number;
    if (d && "value" in d) return null;
  }
  return null;
})();
const readRealH = (): number => (realGet ? realGet.call(window) : (ownH?.value as number | undefined) ?? document.documentElement.clientHeight);
let busy = false;

/** 箱の高さ (頁の CSS px)。幅 1280 の横画面 = 1280 × 1280 / 縦の高さ */
const boxH = (): number => (window.innerWidth * window.innerWidth) / Math.max(1, readRealH());

/** 最後に箱を描いた時の頁の幅 × 高さ */
let laidKey = "";
const sizeKey = (): string => `${window.innerWidth}x${readRealH()}`;

function lay(): void {
  const b = document.body, app = document.getElementById("app");
  const z = parseFloat(document.documentElement.style.zoom) || 1;
  const W = window.innerWidth, H = readRealH();
  laidKey = `${W}x${H}`;
  const wu = W / z, hu = boxH() / z;
  // Web 版の min-height: 100% (style.css) を外さないと箱の高さが効かない
  b.style.cssText = `${saved?.body ?? ""};position:fixed;left:0;top:0;margin:0;width:${wu}px;height:${hu}px;min-height:0;max-height:${hu}px;overflow:hidden;transform-origin:0 0;transform:translateX(${wu}px) rotate(90deg) scale(${H / W})`;
  if (app) app.style.cssText = `${saved?.app ?? ""};height:100%;min-height:0;overflow:auto;overscroll-behavior:contain`;
}

/** 回す / やめる。替えた後に resize を出して、幅・高さで決める所 (WebApp の fitZoom・木の高さ) を測り直させる */
export function setTurned(on: boolean): void {
  if (on === turned.value || busy) return;
  busy = true;
  try {
    const html = document.documentElement, app = document.getElementById("app");
    if (on) {
      saved = { body: document.body.style.cssText, app: app?.style.cssText ?? "", html: html.style.overflow };
      Object.defineProperty(window, "innerHeight", { configurable: true, get: boxH });
      html.style.overflow = "hidden";
      turned.value = true;
      window.dispatchEvent(new Event("resize"));
      lay();
      window.addEventListener("resize", onResize);
      window.visualViewport?.addEventListener("resize", onResize);
      settle();
    } else {
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      if (ownH) Object.defineProperty(window, "innerHeight", ownH); else delete (window as { innerHeight?: number }).innerHeight;
      document.body.style.cssText = saved?.body ?? "";
      if (app) app.style.cssText = saved?.app ?? "";
      html.style.overflow = saved?.html ?? "";
      saved = null;
      turned.value = false;
      window.dispatchEvent(new Event("resize"));
    }
  } finally { busy = false; }
}

/**
 * 回した画面の座標を頁の座標へ戻す口 (指の受け口・位置から大きさを決める所が使う、11-18 オーナー「ツリー内をスマホで動かすとめっちゃ挙動変」)。
 * 頁は lay() の transform (translateX(wu) rotate(90deg) scale(s)、原点 0 0) で回すので、頁の点 (x, y) は画面の (wu − s·y, s·x)。回していない時はそのまま
 */
function turnMap(): { s: number; wu: number } | null {
  if (!turned.value) return null;
  const z = parseFloat(document.documentElement.style.zoom) || 1, W = window.innerWidth;
  return { s: readRealH() / W, wu: W / z };
}
/** 画面の点 (clientX, clientY) → 頁の点 */
export function unturnPoint(x: number, y: number): { x: number; y: number } {
  const t = turnMap();
  return t ? { x: y / t.s, y: (t.wu - x) / t.s } : { x, y };
}
/** 画面の箱 (getBoundingClientRect) → 頁の箱 (回すと縦横が入れ替わり縮むので戻す) */
export function unturnRect(r: { left: number; top: number; right: number; width: number; height: number }): { left: number; top: number; width: number; height: number } {
  const t = turnMap();
  return t ? { left: r.top / t.s, top: (t.wu - r.right) / t.s, width: r.height / t.s, height: r.width / t.s } : { left: r.left, top: r.top, width: r.width, height: r.height };
}

/** 回している間にアドレス帯などで高さが変わったら、箱を引き直す */
function onResize(): void { if (turned.value && !busy) lay(); }

/**
 * 回した直後は頁の幅がまだスマホの幅 (約 390) で、その後に WebApp が viewport を 1280 に替える。iPhone の Safari はこの替わりで
 * resize を出さない (か幅が替わる前に出す) ので、スマホの幅で描いた箱が 390/1280 ≈ 0.3 倍に縮んで左上に残った (オーナー 11-24「ひだりしたでかたまる」)。
 * 回してから約 2 秒は毎フレーム頁の幅・高さを見て、替わっていたら resize を出して (WebApp の fitZoom・木の高さ) 箱を描き直す
 */
function settle(): void {
  const until = performance.now() + 2000;
  const tick = (): void => {
    if (!turned.value) return;
    if (sizeKey() !== laidKey && !busy) { window.dispatchEvent(new Event("resize")); lay(); }
    if (performance.now() < until) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
