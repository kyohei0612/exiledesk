<!--
  TreeGoalFlux.vue — 完成形に耐性フラックスの適用を置く (S-31k 案 A、スイッチ goalFlux、要望 r/Arxl3TMg)。
  オーナー 11-26「あとはフラックスを付けて完成させる旨をＭＯＤ決めるところで実装出来たら終わり」。
  pick = MOD を決めるページの選ぶ欄 (なし / 火炎・冷却・雷撃・虚無。完成形の狙いの耐性が変わるフラックスだけ)。pick でない時は札の下の 1 行「◇ 使用: <名前> (最後に打つ)」だけ。
  変えた形はエンジン (tree-goal-flux の fluxed)。木の前提 (TreeDoc.goalFlux) に保存し、1 つ戻すで戻せる
-->
<script setup lang="ts">
import { computed } from "vue";
import { craftStage as s } from "../../../state/craft-stage";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { tr } from "../../../i18n/lang";
import { flag, type Flag } from "../../../web/release-flags";
import { fluxed, goalFluxOf, GOAL_FLUX_KEYS } from "../../../services/simulator/tree/tree-goal-flux";
import { useTree } from "./use-tree";

const props = defineProps<{ pick?: boolean }>();
const t = useTree();
/** MOD の行の「フラックス」(TreeFluxPick、スイッチ fluxBtn) に移した後は、札の下の欄も帯も出さない (オーナー 11-26「今のやつ全部廃止」) */
const btnOn = computed(() => flag("fluxBtn" as Flag));
const on = computed(() => (btnOn.value ? null : goalFluxOf(t.doc.value)));
/** 完成形の耐性が変わるフラックス (変える物が無い物は出さない) */
const choices = computed(() => {
  const d = s.data.value, it = t.goalItem.value?.item;
  if (!flag("goalFlux") || btnOn.value || !d || !it || t.goalRarity.value !== "rare") return [];
  return GOAL_FLUX_KEYS.filter((k) => !!fluxed(d, it, k)).map((k) => ({ k, name: nameOfKey(k, null) }));
});
const set = (k: string): void => t.edit((d) => { if (k) d.goalFlux = k; else delete d.goalFlux; });
</script>

<template>
  <div v-if="props.pick && (choices.length || on)" data-tree-goal-flux class="flex items-center gap-2 px-1 text-[12px]">
    <span class="flex-1 opacity-80" :title="tr('完成形の耐性をこのフラックスで変えた形にする。狙い (MOD 一覧・手の窓) は変える前の耐性のまま、木の最後にフラックスを打って完成', 'Show the final item after this Flux. Targets stay the resistances before it; use the Flux last in the tree to finish')">{{ tr("耐性フラックス適用", "Resistance Flux") }}</span>
    <select data-tree-goal-flux-pick :aria-label="tr('耐性フラックス適用', 'Resistance Flux')" class="h-7 max-w-[60%] rounded-md border border-white/15 bg-black/40 px-1 text-[12px]" :value="on ?? ''" @change="set(($event.target as HTMLSelectElement).value)">
      <option value="">{{ tr("なし", "None") }}</option>
      <option v-for="c in choices" :key="c.k" :value="c.k">{{ c.name }}</option>
    </select>
  </div>
  <p v-if="on" data-tree-goal-flux-note class="mx-1 mt-1 rounded-md border border-violet-400/40 bg-violet-500/10 px-2 py-1 text-[12px] text-violet-100">
    {{ tr(`◇ 使用: ${nameOfKey(on, null)} (最後に打つ)`, `◇ Uses: ${nameOfKey(on, null)} (last)`) }}
  </p>
</template>
