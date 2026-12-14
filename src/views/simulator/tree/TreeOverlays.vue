<!--
  TreeOverlays.vue — ツリーの箱を押した時の重ね窓をまとめて置く所 (2026-10-22 オーナー「箱を押す → 重ね窓で選ぶ → 閉じる で完結」)。
  0 完成形の設定 (TreeGoalPage)・スタート (TreeStartPage)。開いている印は use-tree の goalPage・startPage。
  シミュのどの画面でも Ctrl+V でアイテムの文を取り込む口もここ (tree-paste.ts の usePasteAnywhere、PC とスマホの両方で付いている部品なので)
-->
<script setup lang="ts">
import TreeGoalPage from "./TreeGoalPage.vue";
import TreeStartPage from "./TreeStartPage.vue";
import TreeBoxModList from "./TreeBoxModList.vue";
import TreeLaneAsk from "./TreeLaneAsk.vue";
import TreeMateAsk from "./TreeMateAsk.vue";
import TreeRuneAsk from "./TreeRuneAsk.vue";
import TreeWhittleQuit from "./TreeWhittleQuit.vue";
import TreeFracStop from "./TreeFracStop.vue";
import TreeRoomModal from "./TreeRoomModal.vue";
import TreePre10Ask from "./TreePre10Ask.vue";
import { useTree } from "./use-tree";
import { usePasteAnywhere } from "./tree-paste";

const t = useTree();
usePasteAnywhere();
</script>

<template>
  <TreeGoalPage v-if="t.goalPage.value" />
  <TreeStartPage v-else-if="t.startPage.value" />
  <!-- 箱から開く「MOD 一覧」の窓 (layout J5。ボタンは次に打つ手の窓と箱の大きい写しの窓) -->
  <TreeBoxModList />
  <!-- 削減の手を消す・打ち直す前の一言 (box G13、ほかの枠の手が消える時だけ) -->
  <TreeLaneAsk />
  <!-- 手を替える時の「ほかの同じ箱も変更しますか」(run E9、兄弟に手がある時だけ) -->
  <TreeMateAsk />
  <!-- 最終チェックで刺し忘れのルーンが見つかった時の窓 (S-201d) -->
  <TreeRuneAsk />
  <!-- 帯の右の「削減をやめる」の確かめ (box G14) -->
  <TreeWhittleQuit />
  <!-- 確定フラクチャーが置けない時のポップアップ (S-43a、選んだ MOD が冒涜で付いた / 品に無い) -->
  <TreeFracStop />
  <!-- レシピが 15 個ある時に新しく保存しようとした時の一覧の窓 (S-101b ①) -->
  <TreeRoomModal />
  <!-- 1.0 より前のレシピを触ろうとした時の案内 (recipe C12、スイッチ pre10View) -->
  <TreePre10Ask />
</template>
