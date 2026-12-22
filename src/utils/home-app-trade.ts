/**
 * home-app-trade.ts — ホームに追加したアプリの窓 (スマホ・タブレット) から取引所を開く (U-56、オーナー 12-22「アプリ版はトレード機能しないの書いた方がええ」)。
 * iPhone のホームの Web アプリはクッキーを Safari と別に持ち、外のリンクもアプリの中の窓で開くので、取引所にログインできない (iOS 26 からはサイトの側で止められない)。
 * なので、その窓の時だけ: 押したら URL を写し、iPhone は x-safari-https:// で Safari へ渡すのを試す (Apple の文書に無いので効かなくても困らない形)。
 * Android は今まで通り開く (Chrome の中の窓は Chrome とクッキーを共有する)。ふつうのブラウザと PC のデスクトップアプリ (外のリンクはふだんのブラウザで開く) は今のまま。
 * 知らせと「URL を写す」は for-share/trade/HomeAppTradeNote.vue。取引所のサイトには触れない (Y-42b、URL を作って開くだけ)
 */
import { ref } from "vue";
import { isTouchOnly } from "./use-phone";

/** iPhone・iPad のホームの Web アプリ (navigator.standalone は iOS の Safari だけにある) */
const iosHomeApp = typeof navigator !== "undefined" && (navigator as { standalone?: boolean }).standalone === true;
/** ホームに追加したアプリの窓で、指の端末 (PC のデスクトップアプリは入れない) */
export const homeAppPhone: boolean =
  typeof window !== "undefined" && (iosHomeApp || (isTouchOnly() && !!window.matchMedia?.("(display-mode: standalone)").matches));

/** 「ホーム画面に追加する時の注意」の窓 (web/HomeAddGuide.vue)。フッターのリンクと知らせのリンクが開く */
export const homeGuideOpen = ref(false);

/** 最後に押した取引所の URL (知らせの「URL を写す」が使う) */
export const lastTradeUrl = ref<string | null>(null);
/** 写せたか (null = まだ押していない) */
export const tradeCopied = ref<boolean | null>(null);

/** URL を写す。押した直後でないと止める端末があるので、だめなら false (知らせの「URL を写す」で押し直してもらう) */
export async function copyTradeUrl(url: string): Promise<boolean> {
  let ok = false;
  try {
    await navigator.clipboard.writeText(url);
    ok = true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand("copy");
      ta.remove();
    } catch { ok = false; }
  }
  tradeCopied.value = ok;
  return ok;
}

/** 取引所を開く (Web)。ホームに追加したアプリの窓の時だけ URL を写して外へ渡すのを試す */
export function openTradeUrl(url: string): void {
  if (!homeAppPhone) { window.open(url, "_blank", "noopener"); return; }
  lastTradeUrl.value = url;
  void copyTradeUrl(url);
  if (iosHomeApp && /^https:\/\//.test(url)) {
    // 効かない版では何も起きない (アプリの窓は今の画面のまま)。知らせに「ブラウザに貼って」がある
    try { window.location.href = `x-safari-${url}`; } catch { /* 試すだけ */ }
    return;
  }
  window.open(url, "_blank", "noopener");
}

/** `<a href target=_blank>` の取引所のリンク用。ホームのアプリの窓の時だけ止めて openTradeUrl に回す */
export function onTradeLinkClick(e: MouseEvent, url: string | null | undefined): void {
  if (!homeAppPhone || !url) return;
  e.preventDefault();
  openTradeUrl(url);
}
