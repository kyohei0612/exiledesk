<script setup lang="ts">
/**
 * ModSrcIcon.vue — 特殊な出どころの MOD の札・見出しの小さい絵 (スイッチ modSource、U-12p 案)。
 * MOD 一覧の目次の札と節の見出し (ModTable = エミュの MOD 一覧・シミュの完成形・MOD 一覧の窓・デイリー) で同じ物を使う。
 * 大きさはルーンの ON / OFF の札の絵 (size-5) と同じ。絵が無い (一般・創生の樹など) かスイッチが切れていれば何も出さない
 */
import { computed } from "vue";
import type { ModGroup } from "../../../services/craft-stage/engine";
import { runeEnOf } from "../../../services/craft-stage/mod-list";
import { modSourceIcon } from "./mod-source";

const props = defineProps<{ g: ModGroup; rune?: string | null; jewel?: boolean }>();
const src = computed(() => modSourceIcon(props.g, props.rune ? runeEnOf(props.rune) : null, !!props.jewel));
</script>

<template>
  <img v-if="src" :src="src" alt="" aria-hidden="true" data-mod-src-icon class="inline-block size-5 shrink-0 object-contain align-middle" />
</template>
