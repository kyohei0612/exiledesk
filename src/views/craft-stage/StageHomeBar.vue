<!--
  StageHomeBar.vue — エミュの入口の細い帯 (M-02・M-03。オーナー 12-04「１P目は頑丈なハンマーからスタート」、ブラック 263 経由)。
  前のベース選びのページにあった紹介文を 1 行だけ残し、同じ帯に入口を並べる。
  一新 B (スイッチ forgeLook) の時は入口を「記事」と「チュートリアル」の 2 つの札にし、開いた 1 回目に新しい記事があれば記事の札を光らせる
  (M-02 の帯の行、オーナー 12-11「ここにチュートリアルと記事への誘導をしたい新しいUIデザインで」)。印の無い時は前の 3 つのボタンのまま。
  スマホ縦でも棚を下へ押しすぎないよう 1 本 (文は 1 行で切り、入口は 1 行)。移り方は上のタブと同じ道 (page.ts・tab-arrive)
-->
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { lang, tr } from "../../i18n/lang";
import { hasNewPosts } from "../post/post-new";
import { BLOG_ON } from "../../state/web-page";
import { openDailyPage, openGuide, openTreePage, topOfPage } from "../../web/page";
import { flag } from "../../web/release-flags";
import { tabPicked } from "../../utils/tab-arrive";
import { todayId } from "../daily/daily-time";

const NEW_LOOK = flag("forgeLook");

/** 今日のお題 (16:00 JST 区切りの日) */
function toDaily(): void {
  openDailyPage({ view: "detail", q: todayId() });
  topOfPage();
}
/** シミュレーター (上のタブ「シミュレーター」と同じ: 最初のベース選びから) */
function toSim(): void {
  tabPicked("sim", () => { openTreePage("base"); topOfPage(); });
}
/** チュートリアル = 使い方・コツのページ (コース一覧、tutorial.md T-40 の表の帯の行) */
function toGuide(): void {
  openGuide();
  topOfPage();
}

/**
 * 新しい記事があるか。帯が最初に出た時に 1 回だけ記事の側の判定 (post.md P-29、post-new.ts の hasNewPosts) を読む。
 * 「見た」の記録は判定の中で済む (読んだ時点で見た扱い = 開いた 1 回目だけ光る)。同じページの間は同じ答え。`?nonew` で無しの見た目
 */
const freshPost = ref(false);
onMounted(async () => {
  if (!NEW_LOOK || !BLOG_ON || new URLSearchParams(location.search).has("nonew")) return;
  try { freshPost.value = await hasNewPosts(lang.value === "en" ? "en" : "ja"); } catch { /* 読めない時は光らせない */ }
});
</script>

<template>
  <div data-home-bar :data-home-new="NEW_LOOK ? '' : undefined" class="mb-3 flex items-center gap-2 rounded-lg border border-[var(--exile-color-border-brass)]/40 bg-black/40 px-3 py-1.5 max-md:flex-wrap max-md:gap-1.5 max-md:px-2">
    <p class="g-antique min-w-0 flex-1 truncate text-[13px] leading-snug text-[var(--exile-color-text-title)] max-md:basis-full max-md:text-[12px]" :title="tr('ExileDesk は PoE2 のクラフトを無料で試せるエミュレーターです。カレンシーを押して持ち、アイテムを押すと 1 回使います', 'ExileDesk is a free crafting emulator for Path of Exile 2. Tap a currency to hold it, then tap the item to use it')">
      {{ tr("ExileDesk は PoE2 のクラフトを無料で試せるエミュレーターです", "ExileDesk is a free crafting emulator for Path of Exile 2") }}
    </p>
    <span v-if="NEW_LOOK" class="hb-links">
      <a v-if="BLOG_ON" data-home-blog :data-fresh="freshPost ? '' : undefined" :href="tr('/blog/', '/en/blog/')" class="hb-link g-plain">
        <span class="hb-mark hb-mark-page" aria-hidden="true"><i /></span>
        <span class="hb-words">
          <b>{{ tr("記事", "Articles") }}</b>
          <small>{{ freshPost ? tr("新しい記事があります", "New article posted") : tr("攻略とクラフトの読み物", "Guides and crafting reads") }}</small>
        </span>
      </a>
      <button type="button" data-home-guide class="hb-link g-plain" @click="toGuide">
        <span class="hb-mark hb-mark-play" aria-hidden="true"><i /></span>
        <span class="hb-words">
          <b>{{ tr("チュートリアル", "Tutorial") }}</b>
          <small>{{ tr("はじめての使い方", "How to start") }}</small>
        </span>
      </button>
    </span>
    <span v-else class="flex shrink-0 items-center gap-1.5 max-md:flex-1">
      <button type="button" data-home-daily class="g-btn sm max-md:flex-1" @click="toDaily">{{ tr("今日のデイリー", "Today's Daily") }}</button>
      <a v-if="BLOG_ON" data-home-blog :href="tr('/blog/', '/en/blog/')" class="g-btn sm max-md:flex-1">{{ tr("記事", "Articles") }}</a>
      <button type="button" data-home-sim class="g-btn sm max-md:flex-1" @click="toSim">{{ tr("シミュレーター", "Simulator") }}</button>
    </span>
  </div>
</template>

<!-- 一新 B (印 data-look="forge"、U-41・U-48・U-49) の時だけ: 紹介文は 13px なので明朝の見出しの字間 (.g-antique → U-48 の 6) を外し本文の字へ (明朝は 16px 以上だけ、U-41)。帯は面 2 段目と線。
     入口の 2 つの札は絵を使わず面と線と CSS の印。新しい記事の光は動かさない (U-49e の 7 つに足さない)、乗せ / 押しは ⑦ の速さ。色は style.css の --exile-* だけ (12-11 エミュ部長) -->
<style>
:root:root[data-look="forge"] [data-home-bar] {
  border-color: var(--exile-color-border-subtle);
  border-radius: var(--exile-radius-base);
  background: var(--exile-color-bg-elevated);
}
:root:root[data-look="forge"] [data-home-bar] > p.g-antique {
  font-family: var(--exile-font-family-sans);
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--exile-color-text-secondary);
}
[data-home-bar] .hb-links { display: flex; flex-shrink: 0; align-items: stretch; gap: 8px; }
[data-home-bar] .hb-link {
  position: relative; display: flex; align-items: center; gap: 9px; min-width: 0;
  padding: 5px 14px 5px 8px; text-align: left; cursor: pointer;
  border: 1px solid var(--exile-color-border-subtle); border-radius: calc(var(--exile-radius-base) - 2px);
  background: linear-gradient(180deg, var(--exile-forge-sheen, transparent), transparent 70%), var(--exile-color-bg-raise, var(--exile-color-bg-elevated));
  color: var(--exile-color-text-primary);
  transition: border-color 110ms cubic-bezier(.16,1,.3,1), background-color 110ms cubic-bezier(.16,1,.3,1), transform 110ms cubic-bezier(.16,1,.3,1), box-shadow 220ms cubic-bezier(.16,1,.3,1);
}
[data-home-bar] .hb-link:hover { border-color: color-mix(in srgb, var(--exile-color-accent-focus) 45%, var(--exile-color-border-subtle)); }
[data-home-bar] .hb-link:active { transform: translateY(1px) scale(0.97); }
[data-home-bar] .hb-link:focus-visible { outline: 2px solid var(--exile-color-accent-focus); outline-offset: 2px; }
[data-home-bar] .hb-words { display: flex; min-width: 0; flex-direction: column; line-height: 1.15; }
[data-home-bar] .hb-words b { font-size: 13px; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; }
[data-home-bar] .hb-words small { font-size: 11px; color: var(--exile-color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 印: 26px の角の丸い枠の中に CSS で描く (絵は使わない) */
[data-home-bar] .hb-mark {
  position: relative; flex-shrink: 0; width: 26px; height: 26px; border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--exile-color-accent-focus) 35%, var(--exile-color-border-subtle));
  background: color-mix(in srgb, var(--exile-color-accent-focus) 10%, transparent);
}
/* 記事 = 紙 (右上の折れ) に字の線 3 本 */
[data-home-bar] .hb-mark-page i {
  position: absolute; left: 7px; top: 5px; width: 12px; height: 15px; border-radius: 1.5px;
  border: 1.5px solid var(--exile-color-accent-focus);
  background:
    linear-gradient(var(--exile-color-accent-focus), var(--exile-color-accent-focus)) 2px 4px / 6px 1.5px no-repeat,
    linear-gradient(var(--exile-color-accent-focus), var(--exile-color-accent-focus)) 2px 7.5px / 5px 1.5px no-repeat,
    linear-gradient(var(--exile-color-accent-focus), var(--exile-color-accent-focus)) 2px 11px / 4px 1.5px no-repeat;
  clip-path: polygon(0 0, 65% 0, 100% 28%, 100% 100%, 0 100%);
}
/* チュートリアル = 丸の中の三角 (始める) */
[data-home-bar] .hb-mark-play i {
  position: absolute; inset: 5px; border-radius: 50%; border: 1.5px solid var(--exile-color-accent-focus);
}
/* 三角は丸の真ん中に置く (前は left 5.5px・top 3.5px の固定で、丸の内側 約 9px より大きい 7×9px が右下へはみ出していた。12-12 オーナー「アイコンがズレて生成されてる」)。
   横は三角の重心 (幅の 1/3) を丸の真ん中に合わせるので -35% */
[data-home-bar] .hb-mark-play i::after {
  content: ""; position: absolute; left: 50%; top: 50%; transform: translate(-35%, -50%);
  border-style: solid; border-width: 3px 0 3px 5px;
  border-color: transparent transparent transparent var(--exile-color-accent-focus);
}

/* 新しい記事: 橙の線と静かな光・左上の点・一言を橙に (動かさない) */
[data-home-bar] .hb-link[data-fresh] {
  border-color: var(--exile-color-accent-focus);
  box-shadow: 0 0 0 3px var(--exile-color-accent-soft, transparent), 0 0 18px var(--exile-color-accent-soft, transparent);
}
[data-home-bar] .hb-link[data-fresh] small { color: var(--exile-color-accent-focus); font-weight: 700; }
[data-home-bar] .hb-link[data-fresh]::before {
  content: ""; position: absolute; top: -4px; left: -4px; width: 9px; height: 9px; border-radius: 50%;
  background: var(--exile-color-accent-focus);
  box-shadow: 0 0 0 2px var(--exile-color-bg-base, var(--exile-color-bg-elevated)), 0 0 8px var(--exile-color-accent-focus);
}
[data-home-bar] .hb-link[data-fresh] .hb-mark { background: var(--exile-color-accent-soft, transparent); border-color: var(--exile-color-accent-focus); }

@media (max-width: 767.98px) {
  [data-home-bar] .hb-links { flex: 1 1 100%; }
  [data-home-bar] .hb-link { flex: 1 1 0; padding: 4px 8px 4px 6px; gap: 7px; }
  [data-home-bar] .hb-mark { width: 22px; height: 22px; }
  [data-home-bar] .hb-mark-page i { left: 5px; top: 3px; }
  [data-home-bar] .hb-mark-play i { inset: 3px; }
}
@media (prefers-reduced-motion: reduce) {
  [data-home-bar] .hb-link { transition-duration: 1ms; }
}
</style>
