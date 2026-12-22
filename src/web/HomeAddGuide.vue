<!--
  HomeAddGuide.vue — 「ホーム画面に追加する時の注意」の窓 (U-56b、オーナー 12-22「アプリ化のスイッチ切るよう画像つかで説明いるかもな」)。
  iPhone のホームの Web アプリは取引所にログインできないので、追加する時に「ウェブアプリとして開く」を切る手順を手で描いた図で見せる。
  項目の名前は Apple の iPhone ユーザガイド「ウェブアプリとして開く」(support.apple.com/ja-jp/guide/iphone/iphea86e5236、英語 “Open as Web App”) で確かめた (12-22)。
  開くのはフッターのリンク (指の端末だけ、WebFooter) と取引所の知らせ (for-share/trade/HomeAppTradeNote) のリンク。状態は utils/home-app-trade の homeGuideOpen
-->
<script setup lang="ts">
import { tr } from "../i18n/lang";
import ModalShell from "../components/ui/ModalShell.vue";
import { homeGuideOpen } from "../utils/home-app-trade";

const close = (): void => { homeGuideOpen.value = false; };
</script>

<template>
  <ModalShell :open="homeGuideOpen" :title="tr('ホーム画面追加の注意', 'Adding to Home Screen')" width="w-full max-w-[30rem]" body-class="px-4 py-2" @close="close">
    <div data-home-add-guide class="flex flex-col gap-3 text-[13px] leading-relaxed text-[var(--exile-color-text-primary)]">
      <p>{{ tr("iPhone で「ホーム画面に追加」したアプリの窓では、取引所 (pathofexile.com) にログインできません。アプリの窓は Safari とログインを別に持つためです。", "On iPhone, the app window you get from “Add to Home Screen” can’t log in to the trade site (pathofexile.com), because it keeps its own login separate from Safari.") }}</p>
      <p class="rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-amber-100">{{ tr("追加する時に「ウェブアプリとして開く」を切ってください。アイコンから Safari で開くので、取引所のログインもそのまま使えます。", "Turn off “Open as Web App” when you add it. The icon then opens in Safari, so your trade site login keeps working.") }}</p>

      <!-- 手で描いた図 (iPhone の画面の写しは使わない) -->
      <div class="grid grid-cols-2 gap-3">
        <figure class="flex flex-col items-center gap-1">
          <svg viewBox="0 0 160 260" class="w-full max-w-[150px]" role="img" :aria-label="tr('共有のメニューで「ホーム画面に追加」を押す', 'Tap “Add to Home Screen” in the Share menu')">
            <rect x="4" y="4" width="152" height="252" rx="22" style="fill: var(--exile-color-bg-surface); stroke: var(--exile-color-text-secondary)" stroke-width="3" />
            <rect x="58" y="12" width="44" height="8" rx="4" style="fill: var(--exile-color-border-subtle)" />
            <rect x="16" y="96" width="128" height="148" rx="12" style="fill: var(--exile-color-bg-elevated)" />
            <text x="80" y="116" text-anchor="middle" font-size="10" style="fill: var(--exile-color-text-primary)">{{ tr("共有", "Share") }}</text>
            <rect x="24" y="126" width="112" height="24" rx="5" style="fill: var(--exile-color-border-subtle)" /><text x="32" y="142" font-size="9" style="fill: var(--exile-color-text-secondary)">{{ tr("コピー", "Copy") }}</text>
            <rect x="24" y="156" width="112" height="24" rx="5" style="fill: var(--exile-color-border-subtle)" /><text x="32" y="172" font-size="9" style="fill: var(--exile-color-text-secondary)">{{ tr("ブックマークを追加", "Add Bookmark") }}</text>
            <rect x="24" y="186" width="112" height="24" rx="5" style="fill: var(--exile-color-card-unique-inner); stroke: var(--exile-color-accent-focus)" stroke-width="2" /><text x="32" y="202" font-size="9" style="fill: var(--exile-color-text-title)" font-weight="bold">{{ tr("ホーム画面に追加", "Add to Home Screen") }}</text>
            <path d="M146 198 l10 -6 v12 z" style="fill: var(--exile-color-accent-focus)" />
          </svg>
          <figcaption class="text-center text-[11px] text-[var(--exile-color-text-secondary)]">{{ tr("① Safari の「共有」→「ホーム画面に追加」", "① Safari “Share” → “Add to Home Screen”") }}</figcaption>
        </figure>
        <figure class="flex flex-col items-center gap-1">
          <svg viewBox="0 0 160 260" class="w-full max-w-[150px]" role="img" :aria-label="tr('「ウェブアプリとして開く」を切ってから「追加」', 'Turn off “Open as Web App”, then tap “Add”')">
            <rect x="4" y="4" width="152" height="252" rx="22" style="fill: var(--exile-color-bg-surface); stroke: var(--exile-color-text-secondary)" stroke-width="3" />
            <rect x="58" y="12" width="44" height="8" rx="4" style="fill: var(--exile-color-border-subtle)" />
            <text x="18" y="44" font-size="9" style="fill: var(--exile-color-text-secondary)">{{ tr("キャンセル", "Cancel") }}</text>
            <text x="142" y="44" text-anchor="end" font-size="10" style="fill: var(--exile-color-text-title)" font-weight="bold">{{ tr("追加", "Add") }}</text>
            <circle cx="132" cy="40" r="15" fill="none" style="stroke: var(--exile-color-accent-focus)" stroke-width="2" stroke-dasharray="3 2" />
            <rect x="16" y="60" width="128" height="52" rx="10" style="fill: var(--exile-color-bg-elevated)" />
            <rect x="24" y="68" width="36" height="36" rx="8" style="fill: var(--exile-color-border-brass)" /><text x="42" y="91" text-anchor="middle" font-size="12" style="fill: var(--exile-color-text-title)">E</text>
            <text x="68" y="84" font-size="10" style="fill: var(--exile-color-text-primary)">ExileDesk</text><text x="68" y="98" font-size="7" style="fill: var(--exile-color-text-secondary)">exiledesk.com</text>
            <rect x="16" y="124" width="128" height="34" rx="8" style="fill: var(--exile-color-card-unique-inner); stroke: var(--exile-color-accent-focus)" stroke-width="2" />
            <text x="22" y="144" font-size="7.4" style="fill: var(--exile-color-text-title)" font-weight="bold" textLength="84" lengthAdjust="spacingAndGlyphs">{{ tr("ウェブアプリとして開く", "Open as Web App") }}</text>
            <rect x="112" y="132" width="28" height="16" rx="8" style="fill: var(--exile-color-card-keyword-line)" /><circle cx="120" cy="140" r="6" style="fill: var(--exile-color-card-keyword-name)" />
            <text x="126" y="172" text-anchor="middle" font-size="9" style="fill: var(--exile-color-accent-focus)" font-weight="bold">{{ tr("切る", "OFF") }}</text>
            <path d="M126 162 v-10" style="stroke: var(--exile-color-accent-focus)" stroke-width="2" />
          </svg>
          <figcaption class="text-center text-[11px] text-[var(--exile-color-text-secondary)]">{{ tr("② 「ウェブアプリとして開く」を切って「追加」", "② Turn off “Open as Web App”, then “Add”") }}</figcaption>
        </figure>
      </div>

      <p>{{ tr("もう追加した人: ホーム画面のアイコンを長押しして削除し、上の手順で追加し直してください。", "Already added it? Long-press the icon on your Home Screen, remove it, and add it again with the steps above.") }}</p>
      <p class="text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("Android の Chrome でこれから追加するアイコンは、ふだんの Chrome で開きます。", "On Android, icons you add from Chrome from now on open in regular Chrome.") }}</p>
    </div>
    <template #footer>
      <button type="button" class="g-btn sm ml-auto" data-ui=".close" @click="close">{{ tr("閉じる", "Close") }}</button>
    </template>
  </ModalShell>
</template>
