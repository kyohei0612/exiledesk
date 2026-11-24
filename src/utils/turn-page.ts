/**
 * turn-page.ts — 縦持ちの案内の「横に向ける」(U-53d、11-24 オーナー「ボタン押したら傾けるか　それにしてくれ」): 端末の向きを固定できない時 (iPhone)、
 * 端末は縦のまま (向きのロックが入ったままでも)、頁の中身を 90 度回して横画面の形で描く。11-24 に一度消して、同じ日に「横に向ける」の替わりとして戻した。
 * 頁の幅 (viewport 1280、utils/phone-pc-view が替える) はそのままなので、幅の判定 (usePhone・CSS の境) は PC のまま。body を「幅 1280 × 横画面の高さ」の箱にし、
 * 右へ 90 度回して画面いっぱいに伸ばす。スマホを左へ倒して持てば横画面に見える。
 * 高さで木や窓の大きさを決める所 (innerHeight) が回した箱の高さを読むよう、回している間だけ innerHeight を箱の高さに見せる。
 * 位置の読み直し (前に崩れた所、11-18 オーナー「ツリー内をスマホで動かすとめっちゃ挙動変」): 回している間だけ、指・マウスの位置 (clientX・clientY) と
 * 要素の箱 (getBoundingClientRect)・elementFromPoint を「回す前の頁の座標」で返す (installShim)。木を指で動かす向き (Vue Flow / d3 は clientX と枠の箱から読む)・
 * 窓の置き場・木の帯の幅が、どの部品も手を入れずに頁の向きで揃う。弱い所: select などブラウザの窓は回らない。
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
      installShim();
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
      removeShim();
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
  // 箱・指の位置は頁の拡大 (html の zoom) の後のピクセルで返るので、translateX の W / z (拡大前) に z を掛けた W で戻す
  // (前は W / z のままで、拡大 0.85 の時に位置が 104px ずれ、木の高さが短く測られて下が空いた。11-24 回す形の確かめ)
  const W = window.innerWidth;
  return { s: readRealH() / W, wu: W };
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

/** 頁の点 → 画面の点 (unturnPoint の逆。elementFromPoint に渡す時) */
function turnPoint(x: number, y: number): { x: number; y: number } {
  const t = turnMap();
  return t ? { x: t.wu - t.s * y, y: t.s * x } : { x, y };
}
/**
 * 回している間の位置の読み直し (上の説明)。型の上の getter を回す前の頁の座標を返す物に差し替え、やめたら元へ戻す。
 * 指 (Touch)・マウス / ポインター (MouseEvent) の clientX・clientY、要素の getBoundingClientRect、document.elementFromPoint
 */
type Saved = { o: object; k: string; d: PropertyDescriptor };
let shim: Saved[] = [];
function swapGetter(o: object, kx: "clientX", ky: "clientY"): void {
  const dx = Object.getOwnPropertyDescriptor(o, kx), dy = Object.getOwnPropertyDescriptor(o, ky);
  if (!dx?.get || !dy?.get) return;
  const gx = dx.get, gy = dy.get;
  shim.push({ o, k: kx, d: dx }, { o, k: ky, d: dy });
  Object.defineProperty(o, kx, { ...dx, get(this: unknown) { return unturnPoint(gx.call(this) as number, gy.call(this) as number).x; } });
  Object.defineProperty(o, ky, { ...dy, get(this: unknown) { return unturnPoint(gx.call(this) as number, gy.call(this) as number).y; } });
}
function installShim(): void {
  if (shim.length) return;
  swapGetter(MouseEvent.prototype, "clientX", "clientY");
  if (typeof Touch !== "undefined") swapGetter(Touch.prototype, "clientX", "clientY");
  const ep = Element.prototype, dr = Object.getOwnPropertyDescriptor(ep, "getBoundingClientRect");
  if (dr?.value) {
    const raw = dr.value as (this: Element) => DOMRect;
    shim.push({ o: ep, k: "getBoundingClientRect", d: dr });
    Object.defineProperty(ep, "getBoundingClientRect", { ...dr, value(this: Element) { const r = raw.call(this), u = unturnRect(r); return new DOMRect(u.left, u.top, u.width, u.height); } });
  }
  const dp = Document.prototype, df = Object.getOwnPropertyDescriptor(dp, "elementFromPoint");
  if (df?.value) {
    const raw = df.value as (this: Document, x: number, y: number) => Element | null;
    shim.push({ o: dp, k: "elementFromPoint", d: df });
    Object.defineProperty(dp, "elementFromPoint", { ...df, value(this: Document, x: number, y: number) { const p = turnPoint(x, y); return raw.call(this, p.x, p.y); } });
  }
}
function removeShim(): void {
  for (const s of shim.reverse()) Object.defineProperty(s.o, s.k, s.d);
  shim = [];
}
