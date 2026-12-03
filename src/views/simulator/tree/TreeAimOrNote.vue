<!--
  TreeAimOrNote.vue — 手の窓の「狙う MOD」の上の 1 行 (hand C13 ③)。枠付きの帯で「狙いたい MOD は複数選択可能」
  (猫ごたつさんの要望 ③ = 今も OR なのに小さい字 1 行で読めなかった。文はオーナー 11-28「普通に狙いたいMODは複数選択可能でいいんじゃね」)。スイッチを切った時は前の字 (plain) のまま
-->
<script setup lang="ts">
import { tr } from "../../../i18n/lang";

defineProps<{ plain: string; big?: boolean }>();
</script>

<template>
  <span data-tree-hand-aim-or class="block rounded border-l-2 border-amber-400/70 bg-amber-400/[.10] px-2 py-1 font-bold text-amber-100" :class="big ? 'text-[13px]' : 'text-[12px]'">{{ tr("狙いたい MOD は複数選択可能", "You can pick more than one target mod") }}</span>
</template>
