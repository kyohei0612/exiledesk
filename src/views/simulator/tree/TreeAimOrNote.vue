<!--
  TreeAimOrNote.vue — 手の窓の「狙う MOD」の上の 1 行 (S-22h ③、スイッチ orAimNote)。☑ が 2 つ以上の時は「どれか 1 つ付けば当たり」を枠付きの帯で出す
  (猫ごたつさんの要望 ③ = 今も OR なのに小さい字 1 行で読めなかった)。☑ が 0・1 の時とスイッチを切った時は前の字 (plain) のまま
-->
<script setup lang="ts">
import { tr } from "../../../i18n/lang";
import { flag, type Flag } from "../../../web/release-flags"; // orAimNote の表の行はデザインの持ち場なので足すまで as Flag

const props = defineProps<{ checked: number; plain: string; big?: boolean }>();
const on = (): boolean => flag("orAimNote" as Flag) && props.checked >= 2;
</script>

<template>
  <span v-if="on()" data-tree-hand-aim-or class="block rounded border-l-2 border-amber-400/70 bg-amber-400/[.10] px-2 py-1 font-bold text-amber-100" :class="big ? 'text-[13px]' : 'text-[12px]'">{{ tr("どれか 1 つ付けば当たり。当たりの箱ごとに「完成」を押せる", "Any one landing is a hit. You can press \"Done\" on each hit box") }}</span>
  <span v-else class="opacity-80">{{ plain }}</span>
</template>
