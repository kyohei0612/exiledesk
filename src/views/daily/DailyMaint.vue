<!--
  DailyMaint.vue — デイリーのメンテナンス中の画面 (D-104)。門の間 DailyPage.vue の中身をこれに替える (門は daily-maint.ts → web/maint.ts)。
  中身は共通のメンテの画面 PageMaint.vue (シミュ・エミュを止めた時と同じ物、U-37b ①)。上の切り替えタブはそのまま出し、ほかの画面へ移れるように。
-->
<script setup lang="ts">
import PageMaint from "../../components/for-share/PageMaint.vue";
import { closeDailyPage } from "../../web/page";
</script>

<template>
  <div data-daily-page data-daily-maint-page class="contents">
    <PageMaint page="daily" data-daily-maint @pick="closeDailyPage" />
  </div>
</template>
