<!--
  ModNameTip.vue — MOD の表の MOD 名の吹き出し (U-12o。作りは use-name-tip.ts)。
  見た目はホバーのカード (decor/GameItemCard の keyword の枠) に寄せた小さい札: 上に MOD 名、細い線の下に「ファミリー: Strength」(英語は Family:)。
  マウスを通す (pointer-events-none)、重なりはホバーのカードと同じ 1400 (U-17)。
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { sideOf, verticalOf } from "../../../utils/anchor-place";
import { toCss } from "../../../utils/zoom";
import { tr } from "../../../i18n/lang";
import type { NameTip } from "./use-name-tip";

const props = defineProps<{ tip: NameTip | null }>();
const EDGE = 12;
const el = ref<HTMLElement | null>(null);
const size = ref({ w: 0, h: 0 });
watch(() => props.tip, async (t) => {
  if (!t) return;
  await nextTick();
  if (el.value) size.value = { w: el.value.offsetWidth, h: el.value.offsetHeight };
}, { immediate: true });
const pos = computed(() => {
  const t = props.tip;
  if (!t || !size.value.w) return { left: -9999, top: -9999 };
  return { left: sideOf(t.box, size.value.w, toCss(window.innerWidth), EDGE), top: verticalOf(t.box, size.value.h, toCss(window.innerHeight), EDGE, "above") };
});
</script>

<template>
  <Teleport to="body">
    <div v-if="tip" ref="el" data-mod-name-tip role="tooltip" class="mnt pointer-events-none fixed" :style="{ left: `${pos.left}px`, top: `${pos.top}px`, zIndex: 1400 }">
      <p class="mnt-name">{{ tip.text }}</p>
      <template v-if="tip.same">
        <p class="mnt-fam"><span class="mnt-label">{{ tr("同一ファミリー", "Same family") }}:</span> <template v-if="!tip.same.length">{{ tr("なし", "None") }}</template></p>
        <p v-for="s in tip.same" :key="s" class="mnt-fam">{{ s }}</p>
      </template>
      <p v-else-if="tip.families.length" class="mnt-fam"><span class="mnt-label">{{ tr("ファミリー", "Family") }}:</span> {{ tip.families.join(" / ") }}</p>
    </div>
  </Teleport>
</template>

<style scoped>
.mnt {
  max-width: 380px;
  padding: 6px 12px 7px;
  font-family: "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", Georgia, serif;
  font-size: 13.5px;
  line-height: 1.45;
  text-align: center;
  white-space: pre-line;
  background: linear-gradient(180deg, var(--exile-color-card-bg-top) 0%, var(--exile-color-card-bg) 100%);
  border: 1px solid var(--exile-color-card-keyword-edge);
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px var(--exile-color-black), 0 0 0 1px var(--exile-color-black), 0 6px 24px rgba(0, 0, 0, 0.75);
}
.mnt-name { color: var(--color-rarity-magic); font-weight: 600; }
.mnt-fam { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--exile-color-card-keyword-line); color: var(--exile-color-card-dim); font-size: 12.5px; }
.mnt-label { color: var(--exile-color-card-keyword-name); }
</style>
