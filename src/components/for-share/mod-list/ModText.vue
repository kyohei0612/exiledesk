<!--
  ModText.vue — MOD 一覧の行の MOD の文 (U-12r2 ④ 仮、スイッチ modJumpHint2。オーナー 12-02「db 通りの表示の仕方をまねしよう MOD 名の表示だけね」)。
  poe2db の MOD 一覧と同じ出し方: 1 つの MOD の中の文 (「 / 」区切りの stat の行) は 1 文 1 行、同じ系統をまとめた行は MOD ごとに細い線で区切って全部、
  数値の塊は白 (幅のつなぎ「-」は灰)。数値の塊は途中で折らない (U-12r2 ③)。タグ・列・色は ModTable のまま。off は文 1 つ (今の本番)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { ListRow } from "../../../services/craft-stage/engine";
import { numParts } from "./stage-mod-list-look";

const props = defineProps<{ row?: ListRow; text: string; on: boolean }>();

/** MOD ごとの文の行。まとめた行は段の modId ごとに一番上の段の文 (段は MOD ごとに上の段から並ぶ) */
const mods = computed((): string[][] => {
  const r = props.row;
  const texts: string[] = [];
  if (r?.tiers.length) {
    const seen = new Set<string>();
    for (const t of r.tiers) { const id = t.modId ?? r.id; if (!seen.has(id)) { seen.add(id); texts.push(t.text); } }
  } else texts.push(props.text);
  return texts.map((s) => s.split(" / "));
});
/** 数値の塊を「数」と「幅のつなぎ」に分ける ((15-20)% → (15 / - / 20)%) */
const dashParts = (s: string): Array<{ t: string; d: boolean }> => s.split(/(?<=\d)([-–])(?=\d)/).map((t, i) => ({ t, d: i % 2 === 1 }));
</script>

<template>
  <template v-if="!on">{{ text }}</template>
  <template v-else>
    <template v-for="(lines, m) in mods" :key="m">
      <span v-if="m > 0" data-mod-sep class="my-1 block border-t border-white/10" aria-hidden="true" />
      <template v-for="(line, l) in lines" :key="l">
        <br v-if="l > 0" />
        <template v-for="(p, i) in numParts(line, true)" :key="i">
          <span v-if="p.n" data-mod-num class="whitespace-nowrap text-white"><template v-for="(d, j) in dashParts(p.t)" :key="j"><span v-if="d.d" class="text-white/45">–</span><template v-else>{{ d.t }}</template></template></span>
          <template v-else>{{ p.t }}</template>
        </template>
      </template>
    </template>
  </template>
</template>
