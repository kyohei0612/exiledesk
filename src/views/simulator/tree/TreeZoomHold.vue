<!--
  TreeZoomHold.vue — 木の面の倍率と移動が掛かる層 (Vue Flow の .vue-flow__transformationpane) へ出す中身を包むだけの部品 (S-09c2、スイッチ paneHold、11-26)。
  前は中身を Vue Flow の #zoom-pane に置いていて、Vue Flow が木を動かすたびにこの層を描き直し、中身 (線・打つ手の札・畳みの重ね・＋・合流・回した層) を
  1 動きごとに全部作り直していた (畳みの重ねごとに箱の高さを DOM から読み、大の木で 30 歩 5〜9 秒 / CPU 4 倍遅く。共有メモ progress/phone-heavy.md)。
  #zoom-pane は渡すだけの差し込み口なので、中の部品は値が同じでも描き直させられる。そこで TreeCanvas の描き方の中にこの部品を置いて Teleport で層へ出し、
  中身は使う値が替わった時だけ描き直す。描く物は同じ。
  tick: スイッチを閉じた時に前と同じく動かすたびに描き直すための印 (視点の x|y|倍率)
-->
<script setup lang="ts">
defineProps<{ tick?: string }>();
</script>

<template>
  <slot />
</template>
