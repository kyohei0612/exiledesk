<!--
  CountInput.vue — 収支の「使った数」「売れた数」の欄 (2026-09-20)

  2026-12-21 オーナー「ここは期待値でデフォで入力しといてくれ」(足し 14、A-35): 空欄 + 灰色の期待値をやめ、
  期待値を入った値として出す。値の意味は今まで通り: null = 自動 (期待値を使う)、数 = 手で直した値 (呼ぶ側が琥珀の枠を付ける)。
  欄にいる間に消した時は空のままにする (打ち直す途中で期待値がすぐ戻らないように)。抜けたら期待値に戻る。
  2026-12-21 (A-35): 期待値は小数 (1.61 など) なので、欄の step は "any" (NumStep の integer を渡さない。step 1 だと小数が invalid)。
  手で打った数は今まで通り整数に切り下げる (onSet、矢印・ホイールは stepFrom が整数を返す)。
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import NumStep from "./NumStep.vue";

const props = withDefaults(
  defineProps<{
    /** 期待値 (手で直していない時に入っている値) */
    placeholderValue?: number | null;
    placeholderText?: string;
    width?: string;
  }>(),
  { placeholderValue: null, placeholderText: "0", width: "w-20" },
);
const model = defineModel<number | null>({ default: null });

/** 欄にいる間に消した */
const cleared = ref(false);
/** 期待値は小数 2 桁まで (期待値そのまま、A-35) */
const expected = computed(() => (props.placeholderValue == null ? null : Math.round(props.placeholderValue * 100) / 100));
const shown = computed(() => model.value ?? (cleared.value ? null : expected.value));

function onSet(v: number | null): void {
  cleared.value = v == null;
  model.value = v == null ? null : Math.floor(v);
}
</script>

<template>
  <NumStep
    :model-value="shown"
    :placeholder-value="placeholderValue"
    :placeholder-text="placeholderText"
    :width="width"
    @update:model-value="onSet"
    @focusout="cleared = false"
  />
</template>
