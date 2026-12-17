<!--
  ModText.vue — MOD 一覧の行の MOD の文 (U-12r2 ④。オーナー 12-02「db 通りの表示の仕方をまねしよう MOD 名の表示だけね」)。
  poe2db の MOD 一覧と同じ出し方: 1 つの MOD の中の文 (「 / 」区切りの stat の行) は 1 文 1 行、同じ系統をまとめた行は MOD ごとに細い線で区切って全部、
  数値の塊は白 (幅のつなぎ「-」は灰)。数値の塊は途中で折らない (U-12r2 ③)。タグ・列・色は ModTable のまま
-->
<script setup lang="ts">
import { computed } from "vue";
import type { ListRow } from "../../../services/craft-stage/engine";
import { isGoldEss, numParts } from "./stage-mod-list-look";
import { tr } from "../../../i18n/lang";
import { tagLabel } from "../../../services/craft-stage/engine";
import { TAG_STYLE } from "../../../services/craft-stage/mod-list";
import ModWords from "./ModWords.vue"; // 言葉の破線とスキルの札 (U-12u、スイッチ modWords)
import { grantedSkillLine } from "./mod-words";
import { flag } from "../../../web/release-flags";
const skillLine = (line: string): boolean => flag("modWords") && !!grantedSkillLine(line);

const props = defineProps<{ row?: ListRow; text: string; /** まとめたエッセンスの行: MOD ごとに付けるエッセンスの札 (U-12r3 ①) */ essEach?: boolean; /** まとめた行: MOD ごとのタグ (データの MOD の displayTags / tags。U-12r3 ①) */ tagsOf?: (modId: string) => string[] }>();

/** MOD ごとの文の行。まとめた行は段の modId ごとに一番上の段の文 (段は MOD ごとに上の段から並ぶ) */
const mods = computed((): Array<{ id: string; lines: string[]; ess: string[]; tags: string[]; perfect: boolean }> => {
  const r = props.row;
  const out: Array<{ id: string; text: string; ess: string[]; perfect?: boolean }> = [];
  if (r?.tiers.length) {
    for (const t of r.tiers) {
      const id = t.modId ?? r.id;
      let m = out.find((x) => x.id === id);
      if (!m) { m = { id, text: t.text, ess: [] }; out.push(m); }
      const n = t.essence ? tr(t.essence.ja, t.essence.en) : null; // 名前はエンジンの段の t.essence (ゲームのデータの日本語名・英語名)
      if (props.essEach && n && !m.ess.includes(n)) { if (!m.ess.length) m.perfect = isGoldEss(t.essence!.en); m.ess.push(n); } // 金の縁はパーフェクトエッセンス・合金・アビスのエッセンス (U-12r3 ⑤)
    }
  } else out.push({ id: "", text: props.text, ess: [] });
  return out.map((m) => ({ id: m.id, lines: m.text.split(" / "), ess: m.ess, tags: m.id && props.tagsOf ? props.tagsOf(m.id) : [], perfect: !!m.perfect }));
});
/** 数値の塊を「数」と「幅のつなぎ」に分ける ((15-20)% → (15 / - / 20)%) */
const dashParts = (s: string): Array<{ t: string; d: boolean }> => s.split(/(?<=\d)([-–])(?=\d)/).map((t, i) => ({ t, d: i % 2 === 1 }));
</script>

<template>
    <template v-for="({ id, lines, ess, tags, perfect }, m) in mods" :key="m">
      <span v-if="m > 0" data-mod-sep class="my-1 block border-t border-white/10" aria-hidden="true" />
      <template v-for="(line, l) in lines" :key="l">
        <br v-if="l > 0" />
        <ModWords v-if="skillLine(line)" :text="line" /><!-- 「スキルを付与: レベル18 〇〇」は数で分けない (名前とレベルを 1 つの破線に、U-12u) -->
        <template v-for="(p, i) in skillLine(line) ? [] : numParts(line, true)" :key="i">
          <span v-if="p.n" data-mod-num class="whitespace-nowrap text-white"><template v-for="(d, j) in dashParts(p.t)" :key="j"><span v-if="d.d" class="text-white/45">–</span><template v-else>{{ d.t }}</template></template></span>
          <ModWords v-else :text="p.t" />
        </template>
      </template>
      <span v-for="g in tags" :key="g" data-mod-tag-each class="ml-1 inline-block whitespace-nowrap rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span>
      <span v-if="ess.length" data-ess-each :data-ess-perfect="perfect || undefined" class="ml-1 inline-block whitespace-nowrap rounded-sm border border-sky-400/40 px-1 py-px align-[1px] text-[10px] leading-none text-sky-200">⚗ {{ ess[0] }}{{ ess.length > 1 ? tr("他", " +") : "" }}</span><!-- 2 種類以上 (レッサー・グレーターなど) は 1 つ目の名前に「他」(オーナー 12-02、U-12r3 ①) -->
      <slot v-if="id" name="mod-end" :mod-id="id" /><!-- まとめた行: その MOD の後ろの札 (「付いている」「完成形」、ModTable。12-17 束の最後の行に付いて見えた) -->
    </template>
</template>
