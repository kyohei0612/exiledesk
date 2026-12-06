<script setup lang="ts">
/** 四隅の計器の枠: 角の括弧・英字の札・今の計器は LIVE。真ん中を広げる間は細い柱 (数と名前だけ) になる */
import Dec from "../Dec.vue";
import CountUp from "../CountUp.vue";

const props = defineProps<{ pos: "tl" | "tr" | "bl" | "br"; tag: string; at: number; d: number; live: boolean; warn?: boolean; railN?: number; railV: string; title: string }>();
const emit = defineEmits<{ go: [] }>();
const right = props.pos === "tr" || props.pos === "br";
</script>

<template>
  <section
    class="g frame"
    :class="[pos, { on: live, warn }]"
    :style="{ '--d': d }"
    :data-gauge="pos"
    role="button"
    tabindex="-1"
    :aria-label="title"
    @click="emit('go')"
  >
    <span class="tagline" :class="{ r: right }">
      <span v-if="right && live" class="live">LIVE ▸ </span><Dec :text="tag" :at="at" /><span v-if="!right && live" class="live"> ◂ LIVE</span>
    </span>
    <div class="body"><slot /></div>
    <div class="rail" aria-hidden="true">
      <span v-if="railN !== undefined" class="n"><CountUp :value="railN" /></span>
      <span class="v">{{ railV }}</span>
    </div>
  </section>
</template>
