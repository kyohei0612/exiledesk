<!--
  PressPopups.vue — 人が次に押した時に出すポップアップを 1 か所に置く (WebApp.vue に 1 つ)。出す順と「同時に 2 つは出さない」は web/force-update.ts。
  強制更新 (U-35、スイッチ forceUpdate)・初めての人の言語選び (U-37、スイッチ langAsk。これだけ開いてすぐ)・全体アナウンス (U-37c・Y-118、スイッチ無し)・要望への返事 (U-36、スイッチ replyPopup)・
  記事のコメントの知らせ (post.md P-79b、スイッチ postNotify。中身は後から読む = 最初の束を重くしない)
-->
<script setup lang="ts">
import { defineAsyncComponent } from "vue";
import ForceUpdateAsk from "./ForceUpdateAsk.vue";
import ReplyAsk from "./ReplyAsk.vue";
import LangAsk from "./LangAsk.vue";
import AnnounceAsk from "./AnnounceAsk.vue";
import { FORCE_ON } from "./force-update";
import { REPLY_POPUP } from "../state/feedback-replies";
import { flag } from "./release-flags";

const PostNoticeAsk = defineAsyncComponent(() => import("./PostNoticeAsk.vue"));
const NOTICE_ON = flag("postNotify");
</script>

<template>
  <ForceUpdateAsk v-if="FORCE_ON" />
  <!-- 言語選び (U-37、スイッチ langAsk) は開いてすぐ。出している間は更新・返事を出さない -->
  <LangAsk />
  <!-- 全体アナウンス (U-37c・Y-118、スイッチ無し = 管理画面で置いていない間は出ない) -->
  <AnnounceAsk />
  <ReplyAsk v-if="REPLY_POPUP" />
  <!-- 記事のコメントの知らせ (P-79b、スイッチ postNotify) -->
  <PostNoticeAsk v-if="NOTICE_ON" />
</template>
