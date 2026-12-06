<!--
  AnnounceAsk.vue — 全体アナウンスのポップアップ (Y-118・U-37c)。お知らせは web/announce.ts の announcePending (合図のサイトの announce.json)。
  出すのは強制更新・返事と同じく人が次に押した時 (web/force-update.ts の addPressAsker、強制更新が先・同時に 2 つは出さない)。
  閉じる・×・Esc・後ろを押すで閉じたら見た事にして、同じお知らせは 2 度と出さない。日本語の画面は ja、英語の画面は en。
-->
<script setup lang="ts">
import { ref, watch } from "vue";
import ModalShell from "../components/ui/ModalShell.vue";
import LinkText from "../components/ui/LinkText.vue";
import { tr } from "../i18n/lang";
import { announcePending, markAnnounceSeen } from "./announce";
import { addPressAsker } from "./force-update";

const open = ref(false);
addPressAsker(() => { if (!announcePending.value) return false; open.value = true; return true; }, () => open.value);
// 開いている間に下げられた (次の読みで {}・404) ら閉じる。open が残るとほかのポップが出なくなる
watch(announcePending, (a) => { if (!a) open.value = false; });

function close(): void { open.value = false; markAnnounceSeen(); }
</script>

<template>
  <ModalShell :open="open && !!announcePending" :title="tr('お知らせ', 'Announcement')" layer="confirm" width="w-full max-w-md" body-class="px-4 py-3" rec="announce-popup" @close="close">
    <p v-if="announcePending" data-announce-text class="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[var(--exile-color-text-primary)]"><LinkText :text="tr(announcePending.ja, announcePending.en)" /></p>
    <template #footer>
      <button type="button" data-announce-close class="g-btn sm ml-auto" autofocus @click="close">{{ tr("閉じる", "Close") }}</button>
    </template>
  </ModalShell>
</template>
