<!--
  TreeJewelNote.vue — ジュエルの木・レシピを開こうとして開かなかった時の 1 行 (S-12f、スイッチ jewelLock)。上のタブの行の下に出し、× で消す。
  見た目は TreeOldRecipe と同じ帯の線 (新しい形は作らない)。木・レシピは消さない (開かないだけ)
-->
<script setup lang="ts">
import { tr } from "../../../i18n/lang";
import { jaTypeName } from "../../../i18n/item-names-ja";
import { jewelBlocked, jewelLockText } from "./tree-jewel-lock";
</script>

<template>
  <p v-if="jewelBlocked" data-tree-jewel-note role="status" class="m-0 mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-l-2 border-[var(--exile-color-border-brass)] pl-2 text-[12px] leading-snug text-[var(--exile-color-text-secondary)]">
    <span class="text-[var(--exile-color-text-title)]">{{ tr(`ジュエル (${jaTypeName(jewelBlocked)}) のツリーは開けません: ${jewelLockText()}。レシピは消さずに残しています。`, `Jewel trees (${jewelBlocked}) can't be opened: ${jewelLockText()}. The recipe is kept.`) }}</span>
    <button type="button" data-tree-jewel-note-close class="g-btn sm shrink-0" :aria-label="tr('閉じる', 'Close')" @click="jewelBlocked = null">×</button>
  </p>
</template>
