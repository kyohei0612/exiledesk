<!--
  DailyMaint.vue — デイリーのメンテナンス中の画面 (D-104)。門の間 DailyPage.vue の中身をこれに替える (門は daily-maint.ts)。
  上の切り替えタブはそのまま出し、ほかの画面へ移れるように。真ん中に工具の絵 + 「ただいまメンテナンス中」+ 再開の目安。
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import { closeDailyPage } from "../../web/page";
</script>

<template>
  <section data-daily-page data-daily-maint-page class="min-w-0 flex-1 p-3">
    <ModeTabs class="mb-3" :active="null" @pick="closeDailyPage" />
    <div data-daily-maint class="g-panel mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 px-6 py-10 text-center max-md:mt-6">
      <div class="flex h-20 w-20 items-center justify-center rounded-full border border-[var(--exile-color-border-subtle)] text-[var(--exile-color-accent,#d4a64a)]">
        <svg viewBox="0 0 24 24" class="h-11 w-11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      </div>
      <h2 class="text-[18px] font-bold text-[var(--exile-color-text-primary)]">{{ tr("デイリーはただいまメンテナンス中です", "Daily is under maintenance") }}</h2>
      <p class="text-[14px] leading-relaxed text-[var(--exile-color-text-secondary)]">{{ tr("再開は 18:00 頃の予定です", "Expected back around 18:00 JST") }}</p>
      <p class="text-[12px] leading-relaxed text-[var(--exile-color-text-secondary)] opacity-80">{{ tr("エミュレーター・シミュレーターはこのまま使えます。", "The emulator and simulator are still available.") }}</p>
    </div>
  </section>
</template>
