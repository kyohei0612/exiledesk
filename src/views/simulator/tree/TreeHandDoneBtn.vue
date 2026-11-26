<!--
  TreeHandDoneBtn.vue — 次に打つ手の窓の「MOD 一覧」の右の「完成」(S-145i、スイッチ handDone)。
  その箱が「完成にする」を付けられる時だけ出す (灰色にしない)。押すと箱の「完成」と同じ (親が受けて窓を閉じる)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../../i18n/lang";
import { flag, type Flag } from "../../../web/release-flags";
import { useTree } from "./use-tree";
import { handDoneShown } from "./tree-hand-done";

const props = defineProps<{ boxId: string }>();
const emit = defineEmits<{ done: [] }>();
const t = useTree();
const shown = computed(() => flag("handDone" as Flag) && handDoneShown(t.doc.value, props.boxId));
</script>

<template>
  <button v-if="shown" type="button" data-tree-hand-done class="g-btn sm shrink-0 whitespace-nowrap"
    :title="tr('この箱を完成にする (回す時はここに着いた人を完成と数える)', 'Mark this box as finished (runs that arrive here count as finished)')"
    @click.stop="emit('done')">{{ tr("完成", "Done") }}</button>
</template>
