<!--
  HomeAppTradeNote.vue — 取引所のボタンの横の知らせ (U-56、共通管理 for-share)。ホームに追加したアプリの窓 (スマホ・タブレット) の時だけ出す。
  「アプリでは取引所にログインできない・ブラウザで開いて」と、押した後は「URL を写した / 写す」。作りは utils/home-app-trade.ts
-->
<script setup lang="ts">
import { tr } from "../../../i18n/lang";
import { copyTradeUrl, homeAppPhone, homeGuideOpen, lastTradeUrl, tradeCopied } from "../../../utils/home-app-trade";

function copyAgain(): void {
  if (lastTradeUrl.value) void copyTradeUrl(lastTradeUrl.value);
}
</script>

<template>
  <p v-if="homeAppPhone" data-home-app-trade-note class="w-full break-words text-[11px] leading-snug text-amber-200/85">
    {{ tr("ホームに追加したアプリでは取引所にログインできません。ブラウザ (Safari・Chrome) で開いてください。", "You can’t log in to the trade site from the home-screen app. Please open it in your browser (Safari or Chrome).") }}
    <template v-if="lastTradeUrl">
      <span v-if="tradeCopied" data-home-app-trade-copied class="text-emerald-300">{{ tr("URL を写しました。ブラウザのアドレス欄に貼ってください。", "Link copied. Paste it into your browser’s address bar.") }}</span>
      <button v-else type="button" data-ui="home-app-trade-copy" class="g-btn sm tap ml-1" @click="copyAgain">{{ tr("URL を写す", "Copy link") }}</button>
    </template>
    <button type="button" data-ui="home-app-trade-guide" class="g-plain tap-y ml-1 underline" @click="homeGuideOpen = true">{{ tr("Safari で開く形に追加し直すには", "How to re-add it to open in Safari") }}</button>
  </p>
</template>
