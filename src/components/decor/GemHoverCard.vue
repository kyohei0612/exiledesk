<!--
  GemHoverCard.vue — スキルジェム / リネージュサポートの名前にカーソルを乗せた時のカード (2026-09-26)

  オーナー:「スキルジェム関連にも同じように、名前の下に下線で詳細カード、仕組み同じにして」
  「リネージュサポはゲーム内表記くらい詳しく書いて。スキルジェムも同じくらい詳しく」「品質と追加品質は分けて、それぞれ」。
  ゲームのジェムのカードの並び: 種類とタグ → 装備条件 → (レベルの数値) コスト・クールダウン・効果 → 説明 → 品質 → フレーバー。
  レベルは 1 / 20 / 21 を切り替えて見る (全部並べると縦に長すぎる)。最初は 20。
  中身は [[gem-hover.ts]] (クライアント原本、scripts/build-gem-hover-ja.mjs)。下線からさらに奥へ辿れる ([[RichText.vue]])。
-->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import GameItemCard from "./GameItemCard.vue";
import RichText from "./RichText.vue";
import GemLevelBlock from "./GemLevelBlock.vue";
import GemIcon from "./GemIcon.vue";
import { gemHoverOf, loadGemHover, type GemLevelInfo } from "../../i18n/gem-hover";
import grantedSkills from "../../data/granted-skills.json";
import { lang, tr } from "../../i18n/lang";
import GemCardGame from "./GemCardGame.vue";
import { flag } from "../../web/release-flags";

const props = defineProps<{ en: string; x: number; y: number; layerKey: number; pinned: boolean; z: number }>();
onMounted(() => void loadGemHover()); // 言語を切り替えた時は gemHoverOf がその言語の辞書を読み込む

const gem = computed(() => gemHoverOf(props.en));
/** ゲームの札の並び (スイッチ gemCardGame、skillcard1216。オーナー 12-16「ゲーム仕様にしてくれ他と同じく」「札の形をゲームに」)。ジェムの表に無い付与スキルは下の今の形 */
const GAME = flag("gemCardGame");
const g2 = computed(() => (grantedSkills as Record<string, { ja: string; dja: string; den: string }>)[props.en] ?? null);
const grantedName = computed(() => (g2.value ? (lang.value === "en" ? props.en : g2.value.ja) : null));
const granted = computed(() => (g2.value ? (lang.value === "en" ? g2.value.den : g2.value.dja) || null : null));
/** 種類の行 (「スキルジェム · スピリット」「リネージュサポートジェム」) */
const kindLine = computed(() => {
  const g = gem.value;
  if (!g) return "";
  const k = g.k === "support" ? (g.lineage ? tr("リネージュサポートジェム", "Lineage Support Gem") : tr("サポートジェム", "Support Gem")) : g.k === "meta" ? tr("メタジェム", "Meta Gem") : tr("スキルジェム", "Skill Gem");
  return [k, g.s ? tr("スピリット", "Spirit") : ""].filter(Boolean).join(" · ");
});
/** 能力値の配分 (「筋力 100%」) */
const attrLine = computed(() => {
  const r = gem.value?.req;
  if (!r) return "";
  return [r.str ? `${tr("筋力", "Strength")} ${r.str}%` : "", r.dex ? `${tr("器用さ", "Dexterity")} ${r.dex}%` : "", r.int ? `${tr("知性", "Intelligence")} ${r.int}%` : ""].filter(Boolean).join(" · ");
});

/** どのレベルを見るか (無ければ 20、それも無ければ最後) */
const pick = ref<number | null>(null);
const levels = computed(() => gem.value?.at ?? []);
const current = computed<GemLevelInfo | null>(() => {
  const ls = levels.value;
  if (!ls.length) return null;
  const want = pick.value ?? 20;
  return ls.find((l) => l.g === want) ?? ls[ls.length - 1]!;
});
/** 装備条件のレベル (そのジェムレベルの要求、無ければジェムの最低) */
const reqLv = computed(() => current.value?.req || gem.value?.req?.lv || gem.value?.lv || 0);
function subLevel(at: GemLevelInfo[] | undefined): GemLevelInfo | null {
  if (!at?.length) return null;
  const g = current.value?.g;
  return at.find((l) => l.g === g) ?? at[at.length - 1]!;
}
function paras(t: string | undefined): string[] {
  return (t ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
</script>

<template>
  <GemCardGame v-if="GAME && gem" :en="en" :x="x" :y="y" :layer-key="layerKey" :pinned="pinned" :z="z" />
  <GameItemCard v-else :show="true" :x="x" :y="y" :name="gem?.n ?? grantedName ?? en" tone="gem" :width="420" :layer-key="layerKey" :pinned="pinned" :z="z">
    <template v-if="gem">
      <p class="g-dim text-[12px]">{{ kindLine }}</p>
      <p v-if="gem.tags?.length" class="g-white text-[12px]">{{ gem.tags.join(", ") }}</p>
      <!-- ジェムの絵 (宝石。無ければスキルのアイコン、どちらも無ければ出さない) (2026-10-03、オーナー「アイコンで比較できる UI」) -->
      <div class="flex justify-center">
        <GemIcon :en="en" kind="gem" :size="56" class="my-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]" />
      </div>
      <!-- レベルの切り替え (ゲームは今のレベルの数値だけを出す) -->
      <div v-if="levels.length > 1" class="flex justify-center gap-1 mt-1.5">
        <button
          v-for="l in levels"
          :key="l.g"
          type="button"
          class="px-2 py-0.5 rounded border text-[11px] leading-none"
          :class="current?.g === l.g ? 'border-card-gem-name text-card-gem-on bg-card-gem-inner' : 'border-card-tab-line text-card-tab-off hover:text-card-tab-hover'"
          @click.stop="pick = l.g"
        >
          {{ tr("レベル", "Level") }} {{ l.g }}
        </button>
      </div>
      <p v-else-if="current" class="g-dim text-[12px]">{{ tr("レベル", "Level") }} {{ current.g }}</p>
      <p v-if="reqLv" class="g-dim mt-1">{{ tr("装備条件:", "Requires:") }} <span class="g-white">{{ tr("レベル", "Level") }} {{ reqLv }}</span><template v-if="attrLine"> · {{ attrLine }}</template></p>
      <template v-if="current">
        <div class="g-sep" />
        <GemLevelBlock :lv="current" />
        <template v-for="(st, si) in current.sets ?? []" :key="'set' + si">
          <p class="g-head2 mt-1.5">{{ st.l }}</p>
          <GemLevelBlock :lv="st" />
        </template>
      </template>
      <template v-if="gem.d">
        <div class="g-sep" />
        <p v-for="(p, i) in paras(gem.d)" :key="'d' + i" class="g-desc text-left text-[13px]" :class="i > 0 ? 'mt-1.5' : ''"><RichText :text="p" /></p>
      </template>
      <!-- 付随するスキル (シールドウェーブなど)。同じレベルの数値 -->
      <template v-for="(sb, si) in gem.sub ?? []" :key="'s' + si">
        <div class="g-sep" />
        <p class="g-head2">{{ sb.n }}</p>
        <p v-if="sb.d" class="g-desc text-left text-[12.5px]"><RichText :text="sb.d" /></p>
        <GemLevelBlock v-if="subLevel(sb.at)" :lv="subLevel(sb.at)!" />
      </template>
      <!-- 品質と追加の品質は分けて出す (オーナー 2026-09-26「それぞれ分けてカード内に表示」) -->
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
    </template>
    <!-- ジェムの表に無い付与スキル (スピアスロー・レイズシールドなど): ゲームのスキルの表の説明 (granted-skills.json、2026-10-10) -->
    <template v-else-if="granted">
      <div class="flex justify-center"><GemIcon :en="en" :size="48" class="my-1.5" /></div>
      <p class="g-white text-[13px] leading-relaxed"><RichText :text="granted" /></p>
    </template>
    <p v-else class="g-dim text-[12px]">{{ tr("説明のデータがありません", "No description data") }}</p>
  </GameItemCard>
</template>
