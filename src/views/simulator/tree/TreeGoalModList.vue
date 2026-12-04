<!--
  TreeGoalModList.vue — 完成形の設定 2「完成の MOD」の表の目次 (一般・冒涜専用・…・エッセンス) の右の「MOD 一覧」ボタンと窓 (start E17、スイッチ goalModList)。
  オーナー 12-04「ここのエッセンスの横にいつもつかうMOD一覧ボタン欲しいな。…見本についてる奴の重さが知れないからフラクチャーしたいMODわかんない」。
  窓は共通の ModListWin (U-12e、帯の「MOD 一覧」と同じ。窓の中身は start E17b)。品 =木のベース・アイテムレベルの何も付いていない品 (全部の行に出やすさが出る)。
  ボタンは木の上の段の「☰ MOD 一覧」と同じ見た目 (sim-forge.css、オーナー 12-04「MOD一覧のデザインはシミュのデザインと一緒でおｋ」)。
  見本 (右の完成形のカード) に入れた MOD の行には「付いている」の札 (見本の品で開くと同じ系統は付かないので 0% になり、重さが見えないため)。見るだけで木には何もしない
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import ModListWin from "../../../components/for-share/mod-list/ModListWin.vue";
import { craftStage as s } from "../../../state/craft-stage";
import { freshItem, type ListRow } from "../../../services/craft-stage/engine";
import { tiersOfMod } from "../../../services/craft-stage/mod-list";
import { tr } from "../../../i18n/lang";
import { treeHidden } from "../use-sim-shelf";
import { useTree } from "./use-tree";
import { SIM_FORGE_VARS } from "./sim-forge";

const t = useTree();
const open = ref(false);
/** 窓で見る品 (開いている時だけ作る) */
const blank = computed(() => { const d = s.data.value; try { return open.value && d && !t.needBase.value ? freshItem(d, t.doc.value.base, t.doc.value.itemLevel, "rare") : null; } catch { return null; } });
/** 見本に入れた MOD の id */
const onIds = computed(() => { const it = open.value ? t.goalItem.value?.item : null; return new Set(it ? [...it.prefixes, ...it.suffixes].map((m) => m.modId) : []); });
/** 行の「付いている」= 行そのもの、または行の段 (エンジンの tiersOfMod、まとめた行は段ごとの MOD) が見本にある */
const onOf = (r: ListRow): boolean => [...onIds.value].some((id) => r.id === id || tiersOfMod(r, id).length > 0);
</script>

<template>
  <button type="button" data-tree-goal-modlist class="shrink-0" :style="SIM_FORGE_VARS" :title="tr('このベースに付く MOD の出やすさとカレンシーの棚 (見本に入れた MOD は「付いている」の札)', 'Mods for this base with their weights and the currency shelf (mods in the sample are marked “On item”)')" @click="open = true">{{ tr("MOD 一覧", "Mod list") }}</button>
  <ModListWin :open="open" :blank="blank" :blank-on-of="onOf" :hidden="treeHidden" @close="open = false" />
</template>
