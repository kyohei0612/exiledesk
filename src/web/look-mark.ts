/**
 * look-mark.ts — 一新 B「夜の鍛冶場」を 1 画面ずつ広げる印 (U-49、12-10 デザイン部長)。
 * 印の付け外しはここ 1 か所: スイッチ forgeLook が開いていて、今のページが FORGE_PAGES の時だけ <html data-look="forge">。
 * 土台 (style.css のトークン・styles/forge-*.css・motion.css) はこの印の時だけ効く。全部の画面が済んだら印ごと消す (U-49)。
 * 皮 (U-49b) は印の画面では差し色の色相だけ: data-skin-hue と --skin-hue (= 12 か月の表の見出しの色相 a) を書く。
 */
import { watch } from "vue";
import { flag } from "./release-flags";
import { page } from "./page";
import { siteSkin, skinOfChoice } from "../state/site-skin";
import { enterPage, startCardMotion } from "./card-motion";
import { justArrivedByTab } from "../utils/tab-arrive";
import "../styles/motion.css";
import "../styles/emu-frame.css";

/** エミュの面の枠の型 (U-49f、スイッチ emuFrame)。替える時は styles/emu-frame.css に変数の組を足して、ここをその名前にするだけ (オーナー 12-12「枠だけ即反映できるようにねまた変える時」)。g2 = 青銅の隅飾り */
const EMU_FRAME = "g2";
/** 枠を広げた画面 (オーナー 12-12「全前縁があって使われてる所に採用ね」、ブラックの順 = エミュ → 共通の面 → 記事 → デイリー → シミュ)。
 *  今はシミュ (page=sim-*) とデイリー (page=daily*) の外 = エミュ・要望・使い方などのページと右の列・窓。シミュとデイリーは自分の段で外す */
const frameOn = (p: string): boolean => !p.startsWith("page=sim-") && !p.startsWith("page=daily");
/** 印: 枠を広げた画面の時だけ <html data-emu-frame="<型>"> */
function markEmuFrame(on: boolean): void {
  if (on) document.documentElement.setAttribute("data-emu-frame", EMU_FRAME);
  else document.documentElement.removeAttribute("data-emu-frame");
}

/** 印を付ける画面 (page.ts の page の値)。"" = クラフトステージ、page=base = その入口のベース選び (オーナー 12-11「おｋ」)、page=sim-base = シミュのベース選び (12-11「おｋ」)、page=sim-mods・page=sim-tree = シミュの完成の MOD と木 */
const FORGE_PAGES = new Set<string>(["", "page=base", "page=sim-base", "page=sim-mods", "page=sim-tree"]);
/** 前方一致で印を付ける画面: デイリー (page=daily・page=daily-start、お題の q 付きも。開発版だけで、見た目はオーナーの OK 待ち) */
const FORGE_PREFIX = ["page=daily"];
const isForge = (p: string): boolean => FORGE_PAGES.has(p) || FORGE_PREFIX.some((x) => p.startsWith(x));
/** 明朝の見出しと本文の字 (印の画面が出た時に 1 回だけ読む。全部の画面が済んだら web.html の <link> へ移す) */
const FONT_URL = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Shippori+Mincho+B1:wght@600;700&display=swap";

let fontAsked = false;
function askFont(): void {
  if (fontAsked) return;
  fontAsked = true;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = FONT_URL;
  document.head.appendChild(l);
}

function apply(on: boolean, choice: string): void {
  const root = document.documentElement;
  if (!on) {
    root.removeAttribute("data-look");
    root.removeAttribute("data-skin-hue");
    root.style.removeProperty("--skin-hue");
    return;
  }
  askFont();
  root.setAttribute("data-look", "forge");
  const k = skinOfChoice(choice);
  if (!k) { root.removeAttribute("data-skin-hue"); root.style.removeProperty("--skin-hue"); return; }
  root.setAttribute("data-skin-hue", k.id);
  root.style.setProperty("--skin-hue", String(k.a));
}

/** 入口 (main.ts) で 1 回。スイッチの閉じた本番では何もしない */
export function startLookMark(): void {
  if (!flag("forgeLook")) return;
  watch(() => [isForge(page.value), siteSkin.value] as const, ([on, c]) => apply(on, c), { immediate: true });
  if (flag("emuFrame")) watch(() => frameOn(page.value), markEmuFrame, { immediate: true, flush: "sync" });
  startCardMotion();
  // ① 画面の移り (U-49e): 移った画面を描いた直後・絵になる前 (同じコマ) に出し直す (印の無い画面では enterPage が何もしない)。
  // 前は requestAnimationFrame で次のコマに付けたので、新しい画面が 1 コマ出てから動きの頭に戻ってチラついた (12-11 オーナー「一回チラつく」)。
  // 上のタブ (エミュ・シミュ・デイリー) で移った時は ① の上がりも ⑥ の線も出さず入れ替えるだけ (12-11 夜 オーナー「シームレスじゃなくなってる…タブで開きなおすから単純にちらつく」→ 案 1)
  watch(page, () => { if (!justArrivedByTab()) enterPage(); }, { flush: "post" });
}
