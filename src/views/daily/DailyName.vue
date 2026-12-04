<!-- DailyName.vue — 名前と称号の札 (D-54)。札は本人が選んだ称号、選んでいなければ格の一番高い物。名前を出す所はどこもこれを通す -->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { titleOfName, twoOn } from "./daily-api";
import { COURSE_MARKS, type MarkId } from "./daily-rows-table";

/** mark = そのお題での師範代 / 見習いの印 (D-39g、順位の行だけ。名前の字は表 COURSE_MARKS) */
const props = defineProps<{ name: string; stamp?: number; mark?: MarkId }>();
const markOn = computed(() => (props.mark && twoOn() ? props.mark : null));
const title = computed(() => { void props.stamp; return titleOfName(props.name); });
</script>

<template>
  <span class="min-w-0 break-words">{{ name }}<span v-if="markOn" data-daily-mark :class="['daily-mark', markOn]">{{ tr(COURSE_MARKS[markOn].ja, COURSE_MARKS[markOn].en) }}</span><span v-if="title" data-daily-tag class="daily-tag" :class="title.rank >= 10 ? 'top' : ''">{{ tr(title.ja, title.en) }}</span></span>
</template>
