<!--
  DailyRuneLine.vue — お題の完成形のカードの下の「刺すルーン: …」の 1 行 (D-37e4)。完成形はルーンの刺さった形 (placeMods → runeSocketed) で、
  カードではソケットの丸の小さな絵だけなので、字でも見せる。出すのは狙いのルーンの MOD のルーンだけ (アストリッドの創造性は出さない、知らせの絵 D-85b と同じ)。
  完成の判定はルーンの有無を見ず MOD だけのまま (オーナー 11-28「MOD揃ってればええやろ」)。オーナー 11-28「完成系に絶対刺さるルーンないの」「カトラだけでええよ見せるの」
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { craftStage as s } from "../../state/craft-stage";
import { RUNES } from "../../services/craft-stage/stage-runes";
import { requiredRunes } from "../../services/simulator/sim-engine/start-fracture";
import { flag } from "../../web/release-flags";

const props = defineProps<{ base: string; ilvl: number; aims: ReadonlyArray<{ modId: string; tier: number }> }>();
const names = computed((): string[] => {
  const data = s.data.value;
  if (!data || !flag("dailyRuneLine") || !props.aims.length) return [];
  return requiredRunes(data, props.base, props.ilvl, props.aims.map((a) => ({ modId: a.modId, tier: a.tier })))
    .filter((x) => x.why === "rune-mod")
    .map((x) => tr(RUNES[x.en]?.ja ?? x.en, x.en));
});
</script>

<template>
  <p v-if="names.length" data-daily-rune-line class="mt-1.5 text-[14px] text-rarity-magic">{{ tr("刺すルーン: ", "Socketed rune: ") }}{{ names.join(tr("・", ", ")) }}</p>
</template>
