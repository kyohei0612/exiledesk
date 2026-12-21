<!--
  HowToDialog.vue — ヴァールの天秤 (Web) の「作り方」のポップアップ (U-49g、オーナー 12-22「作り方はここの欄でいつでも見れるように作り方ってボタンあると便利よねポップアップでやったらいいかもね」)
  見出し「ヴァールの天秤」の行の「作り方」(data-ui vaal-howto-open) で開く。中は最初の画面と同じ手順の部品 (CraftSteps.vue)。
  閉じるは ×・外側を押す・Esc。開いている間はページのスクロールを止めない (短い札なので)
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import CraftSteps from "./CraftSteps.vue";

const emit = defineEmits<{ close: [] }>();
const box = ref<HTMLElement | null>(null);
const onKey = (e: KeyboardEvent): void => {
  if (e.key === "Escape") emit("close");
};
onMounted(() => {
  window.addEventListener("keydown", onKey);
  box.value?.focus();
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div class="vw-dlg-back" data-ui="vaal-howto-back" @click.self="emit('close')">
    <div ref="box" class="vw-dlg" role="dialog" aria-modal="true" :aria-label="tr('作り方', 'How to craft')" tabindex="-1">
      <div class="vw-dlg-h">
        <h2>{{ tr("作り方", "How to craft") }}</h2>
        <button type="button" class="vw-dlg-x" :aria-label="tr('閉じる', 'Close')" data-ui="vaal-howto-close" @click="emit('close')">×</button>
      </div>
      <CraftSteps />
    </div>
  </div>
</template>
