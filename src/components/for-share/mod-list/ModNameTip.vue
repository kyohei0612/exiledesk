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
import ModSrcIcon from "./ModSrcIcon.vue";
import { iconOfEn } from "../../../state/for-share/craft-stage-shelf";
import type { SameRow } from "./family-names";
import { isGoldEss } from "./stage-mod-list-look";
import { hoverStack } from "../../../state/hover-stack";

const props = defineProps<{ tip: NameTip | null }>();
/** 文の言葉・スキル名の札 (U-12u) が開いている間は出さない (同じ行の上で 2 枚重ならないように。ピン留め・見るだけの札は数えない) */
const cardOpen = computed(() => hoverStack.layers.value.some((l) => !l.pinned && !l.passive));
/** U-12r3 ④ (オーナー 12-02「上は同一ファミリーって書いて、下をその他同一ファミリーって名前に変えて」、0.1.857 で本番入りしたスイッチ essFamilyRows は 12-05 に片付けた G-56): 乗せた行の MOD (own) を上の「同一ファミリー」に 1 MOD 1 行、残りを「その他同一ファミリー」に。行の始まりを左で揃える */
const own = computed((): SameRow[] => (props.tip?.same ?? []).filter((s): s is SameRow => typeof s !== "string" && !!s.own));
const rest = computed(() => (props.tip?.same ?? []).filter((s) => typeof s === "string" || !s.own));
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
    <div v-if="tip && !cardOpen" ref="el" data-mod-name-tip role="tooltip" class="mnt mnt-left pointer-events-none fixed" :style="{ left: `${pos.left}px`, top: `${pos.top}px`, zIndex: 1400 }">
      <template v-if="own.length">
        <p data-tip-own-head class="mnt-own-head mnt-label">{{ tr("同一ファミリー", "Same family") }}</p>
        <p v-for="(s, i) in own" :key="i" data-same-row data-same-own class="mnt-name mnt-row"><ModSrcIcon :g="s.g" :rune="s.rune" :jewel="s.jewel" class="mnt-icon" />{{ s.text }}</p>
      </template>
      <p v-else class="mnt-name">{{ tip.text }}</p>
      <template v-if="tip.same">
        <p class="mnt-fam"><span class="mnt-label">{{ own.length ? tr("その他同一ファミリー", "Other same family") : tr("同一ファミリー", "Same family") }}:</span> <template v-if="!rest.length">{{ tr("なし", "None") }}</template></p>
        <template v-for="(s, i) in rest" :key="i">
          <p v-if="typeof s === 'string'" class="mnt-fam">{{ s }}</p>
          <!-- 1 MOD 1 行・頭に出どころの絵 (スイッチ modJumpHint2、オーナー 12-02)。一般は絵なし -->
          <p v-else-if="s.ess" data-same-row data-same-ess class="mnt-fam mnt-row"><img v-if="iconOfEn(s.ess.en)" :src="iconOfEn(s.ess.en)" alt="" class="mnt-icon object-contain" /><span :data-ess-perfect="isGoldEss(s.ess.en) || undefined">{{ tr(s.ess.ja, s.ess.en) }}</span></p>
          <p v-else data-same-row class="mnt-fam mnt-row"><ModSrcIcon :g="s.g" :rune="s.rune" :jewel="s.jewel" class="mnt-icon" />{{ s.text }}<span v-if="s.tierCount" data-same-tiers class="mnt-tiers">{{ s.tierCount > 1 ? tr(`(ティア1-${s.tierCount})`, `(Tier 1-${s.tierCount})`) : tr("(ティア1)", "(Tier 1)") }}</span></p>
        </template>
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
.mnt-row { display: flex; align-items: center; justify-content: center; gap: 6px; }
.mnt-row + .mnt-row { margin-top: 0; border-top-color: transparent; padding-top: 2px; }
.mnt-icon { width: 18px; height: 18px; }
.mnt-tiers { margin-left: -2px; color: var(--exile-color-card-dim); opacity: 0.8; font-size: 11.5px; }
.mnt-label { color: var(--exile-color-card-keyword-name); }
/* U-12r3 ④: 上の「同一ファミリー」の見出しと、行の始まり (出どころの絵) を左で揃える */
.mnt-own-head { font-size: 12.5px; }
.mnt-left { text-align: left; }
.mnt-left .mnt-row { justify-content: flex-start; }
.mnt-left .mnt-name.mnt-row { margin-top: 2px; }
/* U-12r3 ⑤: 欄の名前を明るく (前 --exile-color-card-dim)。パーフェクトエッセンスの名前は金の縁 */
.mnt-left .mnt-fam { color: var(--exile-color-mod-family); }
.mnt-left [data-ess-perfect] { padding: 0 4px; border: 1px solid var(--exile-color-accent-focus); border-radius: 3px; }
</style>
