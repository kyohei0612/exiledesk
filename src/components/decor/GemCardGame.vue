<!--
  GemCardGame.vue — スキルの札をゲームの札の並びで (スイッチ gemCardGame、skillcard1216、shared-ui U-12u)

  オーナー 12-16「その破線のスキル、ゲーム仕様にしてくれ他と同じく」→「札の形をゲームに」。手本はゲームのインペイリングブレードの札:
    頭 = 左右にスキルの絵・名前・その下に種類 (スキルは 1 つ目のタグ「アタック」、サポート・メタはジェムの種類)
    → 残りのタグ (破線、キーワードの札) → レベル: (1—20)・クールダウン時間・アタックダメージ: 基本の(110—343)%・装備条件: レベル (1—90)
    → 区切り・説明 (斜体) → 区切り・効果の行 (青) → (付随するスキル・品質・フレーバー) → 区切り・灰色の決まり文句と英語名。
  値はレベルの切り替えではなく幅で出す (gem-card-game.ts)。中身は今の札と同じ gem-hover (クライアント 1.0)。
  決まり文句はクライアントの ClientStrings (ItemDescriptionActiveSkillGem / SupportSkillGem / MetaSkillGem)。
-->
<script setup lang="ts">
import { computed } from "vue";
import GameItemCard from "./GameItemCard.vue";
import RichText from "./RichText.vue";
import GemLevelBlock from "./GemLevelBlock.vue";
import { gemHoverOf } from "../../i18n/gem-hover";
import { skillIcon } from "../art/skill-art";
import { lang, tr } from "../../i18n/lang";
import { ends, markTag, mergeStats, span, type ShownStats } from "./gem-card-game";

const props = defineProps<{ en: string; x: number; y: number; layerKey: number; pinned: boolean; z: number }>();
const gem = computed(() => gemHoverOf(props.en));
const icon = computed(() => skillIcon(props.en));

/** 頭の 2 行目 (スキル = 1 つ目のタグ、サポート・メタ = ジェムの種類) と、タグの行 (残り) */
const head = computed(() => {
  const g = gem.value;
  if (!g) return { sub: null as string | null, tags: [] as string[] };
  const tags = g.tags ?? [];
  if (g.k === "skill") return { sub: tags[0] ?? tr("スキルジェム", "Skill Gem"), tags: tags.slice(1) };
  const kind = g.k === "support" ? (g.lineage ? tr("リネージュサポートジェム", "Lineage Support Gem") : tr("サポートジェム", "Support Gem")) : tr("メタジェム", "Meta Gem");
  return { sub: kind, tags: tags.filter((t) => t !== "サポート" && t !== "Support") };
});
const tagLine = computed(() => head.value.tags.map(markTag).join(", "));

const range = computed(() => ends(gem.value?.at));
const reqOf = (r: number | undefined): number => r || gem.value?.req?.lv || gem.value?.lv || 0;
/** レベル: (1—20) / 装備条件: レベル (1—90) */
const levelText = computed(() => (range.value ? span(String(range.value.lo.g), String(range.value.hi.g)) : ""));
const reqText = computed(() => {
  const r = range.value;
  const lo = reqOf(r?.lo.req), hi = reqOf(r?.hi.req);
  return hi ? span(String(lo), String(hi)) : "";
});
const shown = computed<ShownStats | null>(() => (range.value ? mergeStats(range.value.lo, range.value.hi) : null));
/** 別の型 (スパークの「コールドインフューズ」など)。同じ並びの時だけ幅に、違えば上のレベル */
const sets = computed(() => {
  const r = range.value;
  if (!r?.hi.sets?.length) return [];
  return r.hi.sets.map((st, i) => {
    const lo = r.lo.sets?.[i];
    return { l: st.l, lv: lo && lo.l === st.l ? mergeStats(lo, st) : mergeStats(st, st) };
  });
});
function subShown(at: Parameters<typeof ends>[0]): ShownStats | null {
  const r = ends(at);
  return r ? mergeStats(r.lo, r.hi) : null;
}
function paras(t: string | undefined): string[] {
  return (t ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
/** 一番下の灰色の決まり文句 (ClientStrings) */
const foot = computed(() => {
  const k = gem.value?.k;
  if (k === "support") return tr("スキルパネル上でスキルのサポートジェムソケットにはめることで、スキルに効果が適用される。スキルに同じカテゴリーのサポートジェムを複数ソケットすることはできない。", "Place into a Skill's Support Gem socket in the Skills Panel to apply its effects to that Skill. You cannot have multiple Support Gems of the same Category socketed within one Skill.");
  if (k === "meta") return tr("スキルパネル上で1個以上のスキルジェムをこのメタジェムにソケットする。ソケットされたスキルはメタジェムの効果に組み込まれれる。", "Place one or more Skill Gems into this Meta Gem's sockets in the Skills Panel. The socketed Skills will be incorporated into the Meta Gem's effect.");
  return tr("スキルはスキルジェムパネルで管理できる。", "Skills can be managed in the Skills Panel.");
});
</script>

<template>
  <GameItemCard :show="true" :x="x" :y="y" :name="gem?.n ?? en" :sub="head.sub" :icon="icon" tone="gem" :width="420" :layer-key="layerKey" :pinned="pinned" :z="z">
    <template v-if="gem">
      <p v-if="tagLine" class="g-dim text-[12.5px]"><RichText :text="tagLine" table /></p>
      <p v-if="levelText" class="g-dim">{{ tr("レベル", "Level") }}: <span class="g-white">{{ levelText }}</span></p>
      <GemLevelBlock v-if="shown" :lv="shown" part="top" />
      <p v-if="reqText" class="g-dim">{{ tr("装備条件", "Requires") }}: <span class="g-white">{{ tr("レベル", "Level") }} {{ reqText }}</span></p>
      <template v-if="gem.d">
        <div class="g-sep" />
        <p v-for="(p, i) in paras(gem.d)" :key="'d' + i" class="g-desc italic text-[13px]" :class="i > 0 ? 'mt-1.5' : ''"><RichText :text="p" /></p>
      </template>
      <template v-if="shown?.stats?.length || sets.length">
        <div class="g-sep" />
        <GemLevelBlock v-if="shown" :lv="shown" part="stats" />
        <template v-for="(st, si) in sets" :key="'set' + si">
          <p class="g-head2 mt-1.5">{{ st.l }}</p>
          <GemLevelBlock :lv="st.lv" />
        </template>
      </template>
      <!-- 付随するスキル (シールドウェーブなど) -->
      <template v-for="(sb, si) in gem.sub ?? []" :key="'s' + si">
        <div class="g-sep" />
        <p class="g-head2">{{ sb.n }}</p>
        <p v-if="sb.d" class="g-desc italic text-[12.5px]"><RichText :text="sb.d" /></p>
        <GemLevelBlock v-if="subShown(sb.at)" :lv="subShown(sb.at)!" />
      </template>
      <template v-if="gem.q?.length">
        <div class="g-sep" />
        <p class="g-head2">{{ gem.qh || tr("品質による追加の効果", "Additional Effects From Quality") }}<span v-if="gem.qq" class="g-dim text-[10.5px]"> ({{ tr("品質", "Quality") }} {{ gem.qq }}%)</span></p>
        <p v-for="(q, i) in gem.q" :key="'q' + i" class="g-mod"><RichText :text="q" /></p>
      </template>
      <template v-if="gem.q2?.length">
        <div class="g-sep" />
        <p class="g-head2">{{ gem.q2h || tr("追加の品質の効果", "Additional Quality Effects") }}<span v-if="gem.qq" class="g-dim text-[10.5px]"> ({{ tr("品質", "Quality") }} {{ gem.qq }}%)</span></p>
        <p v-for="(q, i) in gem.q2" :key="'q2' + i" class="g-mod"><RichText :text="q" /></p>
      </template>
      <template v-if="gem.fl">
        <div class="g-sep" />
        <p class="g-flavour">{{ gem.fl }}</p>
      </template>
      <div class="g-sep" />
      <p class="g-dim text-[12px]">{{ foot }}</p>
      <p v-if="lang !== 'en'" class="g-dim text-[12px]">{{ en }}</p>
    </template>
    <p v-else class="g-dim text-[12px]">{{ tr("説明のデータがありません", "No description data") }}</p>
  </GameItemCard>
</template>
