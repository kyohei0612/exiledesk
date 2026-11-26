<!--
  DailyMaint.vue — デイリーのメンテナンス中の窓 (D-104)。開く・閉じるは daily-maint.ts の maintOpen。WebApp.vue に 1 つ置く。
  枠は今あるポップと同じ ModalShell。工具の絵 + 「ただいまメンテナンス中」+ 再開の目安 + 閉じる。
-->
<script setup lang="ts">
import ModalShell from "../../components/ui/ModalShell.vue";
import { tr } from "../../i18n/lang";
import { maintOpen } from "./daily-maint";
</script>

<template>
  <ModalShell :open="maintOpen" :title="tr('メンテナンス中', 'Maintenance')" width="w-full max-w-md" body-class="px-5 py-6" rec="daily-maint" @close="maintOpen = false">
    <div data-daily-maint class="flex flex-col items-center gap-3 text-center">
      <div class="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--exile-color-border-subtle)] text-[var(--exile-color-accent,#d4a64a)]">
        <svg viewBox="0 0 24 24" class="h-9 w-9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      </div>
      <p class="text-[16px] font-bold text-[var(--exile-color-text-primary)]">{{ tr("デイリーはただいまメンテナンス中です", "Daily is under maintenance") }}</p>
      <p class="text-[13px] leading-relaxed text-[var(--exile-color-text-secondary)]">{{ tr("再開は 18:00 頃の予定です", "Expected back around 18:00 JST") }}</p>
      <p class="text-[12px] leading-relaxed text-[var(--exile-color-text-secondary)] opacity-80">{{ tr("エミュレーター・シミュレーターはこのまま使えます。", "The emulator and simulator are still available.") }}</p>
    </div>
    <template #footer>
      <button type="button" data-daily-maint-close class="g-btn sm mx-auto min-w-[120px]" @click="maintOpen = false">{{ tr("閉じる", "Close") }}</button>
    </template>
  </ModalShell>
</template>
