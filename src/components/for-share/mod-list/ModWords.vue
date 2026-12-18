<!--
  ModWords.vue — MOD 一覧の文の 1 かけら (U-12u、12-18 にスイッチ modWords を片付けた。オーナー 12-15「破線でカーソルで詳細db仕様で」「スキルとかはスキル表示して」)。
  言葉に印を付けて ([[mod-words.ts]]) RichText の表の形 (破線・0.25 秒でキーワードの説明) で出す。
  「スキルを付与: 〇〇」の行はスキル名を ModSkillName (スキルの絵と、ゲームの形のスキルの札)。
-->
<script setup lang="ts">
import { computed } from "vue";
import { lang } from "../../../i18n/lang";
import RichText from "../../decor/RichText.vue";
import ModSkillName from "./ModSkillName.vue";
import { grantedSkillLine, markTerms } from "./mod-words";

const props = defineProps<{ text: string }>();
const skill = computed(() => grantedSkillLine(props.text));
const marked = computed(() => (!skill.value ? markTerms(props.text, lang.value) : props.text));
</script>

<template>
  <ModSkillName v-if="skill" :head="skill.head" :name="skill.name" />
  <RichText v-else :text="marked" table />
</template>
