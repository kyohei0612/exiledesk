<!--
  GuideHowToCard.vue — 使い方・コツのページの頭の 1 段: クラフト台の題の下から外した説明 2 行 (U-49、オーナー 11-29「任せる」)。
  箱と字は同じページの GuideVideoCard (使い方の動画) に合わせ、新しい色や枠は作らない。差し込みは CourseHost の main の最初 (guidePage の時)。
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
</script>

<template>
  <section data-guide-howto class="mb-4 flex min-w-0 flex-col gap-1 rounded-lg border border-white/10 bg-black/30 p-3">
    <h2 class="font-display text-[18px] tracking-wider text-[var(--exile-color-text-title)]">{{ tr("クラフト台の使い方", "Using the craft table") }}</h2>
    <p class="text-[12px] text-[var(--exile-color-text-secondary)] [overflow-wrap:anywhere]">{{ tr("カレンシー・骨・エッセンスを押して持ち、アイテムを押すと 1 回使います (持ったまま連打できます)。お告げは持っている物の下に出るので、押して掛けます。確率はクラフト計算機と同じ規則です。", "Click a currency, Abyssal Bone or essence to hold it, then click the item to use it once (keep clicking while holding). Omens for it appear below the held item; click to apply. Chances follow the craft calculator's rules.") }}</p>
  </section>
</template>
