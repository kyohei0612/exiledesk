<script setup lang="ts">
/** 状態の札 (6c): 高さ 20px・字 12px・薄い背景 + 同じ色の字 + 1px の枠。色だけで分けず頭に 1 字 */
import { computed } from "vue";

import type { Tone } from "./tone";
const props = defineProps<{ tone: Tone; text: string }>();

const MARK: Record<Tone, string> = { wait: "!", ok: "✓", hold: "…", drop: "−", bug: "!", info: "", used: "✓", err: "×", pend: "◷" };
const VAR: Record<Tone, string> = {
  wait: "--ui-warn", ok: "--ui-ok", hold: "--ui-ink-2", drop: "--ui-ink-2", bug: "--ui-bug",
  info: "--ui-info", used: "--ui-ok", err: "--ui-err", pend: "--ui-info",
};
const style = computed(() => {
  const c = `var(${VAR[props.tone]})`;
  return {
    color: c,
    borderColor: `color-mix(in srgb, ${c} 50%, transparent)`,
    background: props.tone === "used" || props.tone === "drop" ? "transparent" : `color-mix(in srgb, ${c} 12%, transparent)`,
  };
});
</script>

<template>
  <span class="inline-flex h-5 items-center gap-1 whitespace-nowrap rounded border px-1.5 text-xs leading-none" :style="style">
    <span v-if="MARK[tone]" aria-hidden="true">{{ MARK[tone] }}</span>{{ text }}
  </span>
</template>
