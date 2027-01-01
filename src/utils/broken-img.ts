/**
 * broken-img.ts — 読めなかった絵の URL を覚えて、もう出さない (U-13、2026-12-30 オーナー「シンプルに画像がはてなマーク」)。
 * よその絵 (相場の assets.poe.ninja) が届かない時、iPhone の Chrome は壊れた「?」の絵を出すので、その <img> を消す (枠と名前・値段は残る)。
 * 覚えるのはページの間だけ (読み直せばまた試す)
 * 全画面の見張り (startBrokenImgGuard、Web の入口 main.ts で 1 回): どの <img> も読めた時だけ見せる。読み込み待ちのまま (空の枠) と読めなかった物 (「?」) は
 * 場所の大きさを残したまま見えなくする (1px もずらさない)。後で別の絵に替わって読めたら見える。画面ごとに @error を足して回らない
 * (01-01 オーナー「たてて」、外の絵を自前に替える頼みの 3。同じ日のスマホの写真で相場の表の絵が全部「?」か空の枠)
 */
import { reactive } from "vue";

const broken = reactive(new Set<string>());
/** 出してよい絵 (空・読めなかった物は false) */
export const imgOk = (url: string | null | undefined): url is string => !!url && !broken.has(url);
/** <img @error> から呼ぶ */
export const markBroken = (url: string | null | undefined): void => { if (url) broken.add(url); };

/** 読めた絵の印 (印の無い <img> は見えない) */
const READY = "data-img-ready";

/** 全画面の <img> を読めた時だけ見せる (1 回だけ呼ぶ)。img の load / error は泡立たないので捕まえる側 (capture) で聞く */
export function startBrokenImgGuard(): void {
  if (typeof document === "undefined") return;
  const st = document.createElement("style");
  // visibility だけ = 場所の大きさはそのまま、壊れた「?」・読み込み待ちの枠・代わりの字 (alt) は出ない
  st.textContent = `img:not([${READY}]){visibility:hidden!important}`;
  document.head.appendChild(st);
  document.addEventListener("load", (e) => { if (e.target instanceof HTMLImageElement) e.target.setAttribute(READY, ""); }, true);
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    img.removeAttribute(READY);
    markBroken(img.currentSrc || img.getAttribute("src"));
  }, true);
  const loaded = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0;
  const mark = (img: HTMLImageElement): void => { if (loaded(img)) img.setAttribute(READY, ""); else img.removeAttribute(READY); };
  // ① 同じ <img> の src が替わった時 (部品の使い回し): 次の絵が読めるまでは印を外す (読み込み待ちのまま残らない)
  // ② ページの外で読み終えてから足された <img> (Suspense・KeepAlive の外に置かれていた間・先に読んだ絵を後から足す): load が document を通らないので、足された時に読めていれば印
  //    足された節の中の img は getElementsByTagName (その場で数える生きた一覧) で引き、img の無い節は 1 回の確かめで済ませる (棚・木で節が多く足されても重くしない)
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "attributes") { if (m.target instanceof HTMLImageElement) mark(m.target); continue; }
      for (const n of m.addedNodes) {
        if (n instanceof HTMLImageElement) { if (loaded(n)) n.setAttribute(READY, ""); continue; }
        if (!(n instanceof Element) || !n.firstElementChild) continue;
        const imgs = n.getElementsByTagName("img");
        for (let i = 0; i < imgs.length; i++) if (!imgs[i].hasAttribute(READY) && loaded(imgs[i])) imgs[i].setAttribute(READY, "");
      }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "srcset"] });
  // 見張りより前に読み終えていた物
  for (const img of Array.from(document.images)) if (img.complete && img.naturalWidth > 0) img.setAttribute(READY, "");
}
