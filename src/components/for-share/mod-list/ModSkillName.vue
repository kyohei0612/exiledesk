<!--
  ModSkillName.vue — MOD 一覧の「スキルを付与: 〇〇」の行 (U-12u、スイッチ modWords。オーナー 12-15「スキルとかはスキル表示して」)。
  ゲームの装備の行と同じく、行の頭に小さなスキルの絵 → 「スキルを付与: 」→ 破線のスキル名 (「レベル18 ハートオブアイス」のレベルも名前の側)。
  マウスを 0.7 秒乗せるとスキルの札 (GemHoverCard、クライアント 1.0 の中身と絵) を段 0 で開く
  (表の上でカーソルを動かすだけで開かないよう、カードの中の下線と同じ待ち。指・スマホの形では開かない)。
  名前 → スキルと絵はジン部長の表 skill-grants.json (key = gemHoverOf の英語名、art = public/skill-art の絵。絵の名前は名前どおりでない物があるので art を使う)。
  表に無い名前・札の無い名前 (miss) は字だけ (破線にしない)。
-->
<script setup lang="ts">
import { computed, onBeforeUnmount } from "vue";
import { hoverStack } from "../../../state/hover-stack";
import { toCss } from "../../../utils/zoom";
import { isPhoneShape } from "../../../utils/phone-shape";
import { assetUrl } from "../../../services/assets/asset-packs";
import { skillOfGrant } from "./mod-words";

/** head = 名前の前の文 (「スキルを付与: 」)、name = その後ろ (レベル込み) */
const props = defineProps<{ name: string; head?: string }>();
const skill = computed(() => skillOfGrant(props.name));
const icon = computed(() => (skill.value?.art ? assetUrl("skill-art", `${skill.value.art}.webp`) : null));

const OPEN_DELAY = 700;
let timer: ReturnType<typeof setTimeout> | null = null;
function stop(): void { if (timer) clearTimeout(timer); timer = null; }
function enter(ev: PointerEvent): void {
  if (ev.pointerType !== "mouse" || isPhoneShape() || !skill.value) return;
  stop();
  const el = ev.currentTarget as HTMLElement;
  const key = skill.value.key;
  timer = setTimeout(() => {
    timer = null;
    const r = el.getBoundingClientRect();
    hoverStack.openRoot({ kind: "gem", en: key }, toCss(r.right) - 8, toCss(r.top + r.height / 2));
  }, OPEN_DELAY);
}
function leave(): void { stop(); hoverStack.leave(); }
onBeforeUnmount(stop);
</script>

<template>
  <span data-mod-skill class="inline-flex items-baseline gap-1"
    ><img v-if="icon" :src="icon" alt="" loading="lazy" draggable="false" class="h-4 w-4 shrink-0 self-center rounded-sm object-contain" /><span
      >{{ head }}<span v-if="skill" class="mod-dash" @pointerenter="enter" @pointerleave="leave">{{ name }}</span><template v-else>{{ name }}</template></span
    ></span
  >
</template>

<style scoped>
.mod-dash { cursor: help; text-decoration: underline dashed; text-decoration-color: rgb(255 255 255 / 0.45); text-underline-offset: 3px; }
.mod-dash:hover { color: var(--exile-color-accent-focus); text-decoration-color: currentColor; }
</style>
