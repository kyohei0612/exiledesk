<!--
  StageSanctifyBar.vue — 聖別の数値を手で決める小さい帯 (品質の帯のすぐ下、聖別したアイテムだけ)。
  2026-10-20 オーナー「聖別の数値も手で決めて使えるといい」(運に頼らず最大まで振れたらどうなるかを試す)。
  打った時の運の結果はそのまま出て、ここで後から倍率 (聖別のお告げの幅、エンジンの SANCTIFY_MIN〜MAX) を全部の MOD にそろえて決め直す (sset の手、apply-vaal.ts)。
  最大 = 段の最大 × 幅の上、最小 = 段の最小 × 幅の下。運の結果のように MOD ごとに倍率が違う時はプルダウンが「MOD ごと」
-->
<script setup lang="ts">
import { TIER } from "../../state/for-share/tier-word";
import { allMods, SANCTIFY_MAX, SANCTIFY_MIN, type StageItem } from "../../services/craft-stage/engine";
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import DataNote from "../../components/ui/DataNote.vue";
import { SANCTIFY_SELECT, SANCTIFY_STEPS, sanctifyLabel } from "../../components/for-share/shelf/sanctify-steps";

const props = defineProps<{ item: StageItem }>();
const emit = defineEmits<{ set: [k: number | "max" | "min"] }>();

const mods = computed(() => allMods(props.item).filter((m) => m.sanctify));
/** 全部の MOD の倍率が同じならその値 (×100)、違えば null */
const common = computed(() => {
  const ks = [...new Set(mods.value.map((m) => Math.round(m.sanctify!.k * 100)))];
  return ks.length === 1 ? ks[0]! : null;
});
/** 聖別の幅 (エンジンの定数 ×100 → 倍率の文字) */
const LO = SANCTIFY_MIN / 100, HI = SANCTIFY_MAX / 100;
const steps = SANCTIFY_STEPS, label = sanctifyLabel, sel = SANCTIFY_SELECT;
// 品質の帯と同じ形 (24px の高さ)
const wbtn = "g-plain h-6 rounded border border-white/15 px-1.5 text-white/70 hover:bg-white/10";
</script>

<template>
  <div v-if="item.sanctified && mods.length" class="flex w-full flex-wrap items-center justify-end gap-1 text-[11px] leading-none text-white/60" @click.stop>
    <DataNote mark :hint="[tr('ゲームは聖別の倍率の幅を公表していない', 'The game doesn\'t publish the sanctify multiplier range'), tr('幅は Wiki の値を使っている', 'The range comes from the wiki'), tr('最小・最大は目安として見る', 'Treat min / max as estimates')]" />
    <span class="text-amber-200/80">{{ tr("聖別", "Sanctified") }}</span>
    <button data-ui="stage-sanctify-min" type="button" :class="wbtn" :title="tr(`${TIER}の最小 × ${LO}`, `Tier min × ${LO}`)" @click="emit('set', 'min')">{{ tr("最小", "Min") }}</button>
    <select data-ui="stage-sanctify-all" :class="sel" :value="common ?? ''" :title="tr(`全部の MOD の倍率 (聖別のお告げの ${LO}〜${HI})`, `Multiplier for all mods (Omen of Sanctification: ${LO}-${HI})`)" @change="emit('set', Number(($event.target as HTMLSelectElement).value))">
      <option v-if="common == null" value="" disabled>{{ tr("MOD ごと", "Per mod") }}</option>
      <option v-for="n in steps" :key="n" :value="n">{{ label(n) }}</option>
    </select>
    <button data-ui="stage-sanctify-max" type="button" :class="wbtn" :title="tr(`${TIER}の最大 × ${HI}`, `Tier max × ${HI}`)" @click="emit('set', 'max')">{{ tr("最大", "Max") }}</button>
  </div>
</template>
