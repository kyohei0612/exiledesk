<!--
  DailyAimCard.vue — お題の狙いを完成形のカードで見せる (D-37e)。シミュの完成形と同じ placeWithSlots でベースに狙いを付け、段は「以上」。
  共有の木 (useTree) には触らない (締めた日のお題・投稿のページで木を壊さない)。値はティアの下限 (D-60e2)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import StageItemCard from "../../components/for-share/item/StageItemCard.vue";
import { craftStage as s } from "../../state/craft-stage";
import { usePhone } from "../../utils/use-phone";
import { anyEleMod, sameModId, tierRankLabel } from "../../services/craft-stage/engine";
import { eleAnyText } from "../../services/simulator/tree/tree-ele-any";
import { eleCardTags } from "./daily-ele";
import type { RowTag } from "../../components/for-share/item/stage-item-row-tag";
import { withTopicQuality } from "./daily-quality-item";
import { withoutAutoAstrid } from "./daily-show-item";
import { placeWithSlots } from "../simulator/tree/tree-slot-mods";
import type { DailyAim } from "./daily-api";
import DailyEssNote from "./DailyEssNote.vue";
import DailyRuneLine from "./DailyRuneLine.vue";
import type { TopicQuality } from "./daily-quality";

/** width = カードの幅 (無ければ PC 400・スマホ 340) */
/** essNote = カードの下に「エッセンスで代用可」の注意書きを出す (お題の完成形の時だけ。投稿の確かめでは出さない、D-37e3) */
/** fractured = 狙いと同じ順のフラクチャーの印 (投稿の確かめで、読んだ品の印を見せるだけ。D-14b) */
/** ele = 忍者産のお題 (D-06c): 火・冷気・雷の狙いを 1 本ずつ「いずれかの元素耐性」の行で見せる (2 つなら 2 行。「× n」の 1 行では 1 つで完成と読めるため、オーナー 11-20。✦ の狙いは元素のまま) */
const props = defineProps<{ ele?: boolean; base: string; ilvl: number; aims: readonly DailyAim[]; width?: number; essNote?: boolean; fractured?: readonly boolean[]; /** お題の id (注意書きの字を完成の物差しの日の門に合わせる、D-37e3) */ day?: string; /** 完成形の品質 (D-03d)。カードの品質の行に出す */ quality?: TopicQuality | null }>();
const phone = usePhone();
const placed = computed(() => {
  const data = s.data.value;
  if (!data) return null;
  // 読んだ品のフラクチャーの印 (狙いと同じ順) はそのままエンジンの口へ流す (印の付いた MOD として置くのはエンジン、画面の側で品を書き換えない)
  const fr = props.fractured;
  // 「いずれか」も狙いの数だけ置く (行ごとに「いずれかの元素耐性」の札、D-06c ④)
  // 値はティアの下限 (D-60e2: ティアに入れば下限で完成)
  const roll = 0;
  return placeWithSlots(data, props.base, props.ilvl, props.aims.map((a, i) => ({ modId: a.modId, tier: a.tier, fractured: !!fr?.[i] })), [], () => roll);
});
// 品質のあるお題は品にその品質と種類を載せる (カードの品質の行・品質で伸びた値がゲームの品と同じに出る、D-03d)
const item = computed(() => {
  const it = placed.value?.item ?? null, data = s.data.value;
  // 見本は自動のアストリッドを外して見せる (D-37e5)
  return it && data ? withoutAutoAstrid(withTopicQuality(data, it, props.quality)) : it;
});
// 「いずれか」の行の札は daily-ele の 1 か所で作る (フラクチャーを選ぶ画面のカードと同じ、D-06d ①)
// 投稿の確かめ (読んだ品の ✦) も「いずれか」の字で (D-06e ⑤ = 単体の行を出さない。✦ の印は品の側で出る)。一覧・締めた日のカードはもともと fractured を渡さない
const eleTags = computed((): Map<string, RowTag> | null => { const data = s.data.value; return props.ele && data ? eleCardTags(data, props.aims) : null; });
/** カードに乗らない狙いの字: 「いずれか」で見せるカードは火・冷気・雷の語を替える (D-06e ⑤。印つきの狙いは字がもう「いずれか」) */
const leftText = (a: DailyAim): string => { const data = s.data.value, t = tr(a.ja, a.en); return props.ele && data && anyEleMod(data, a.modId) ? eleAnyText(t) : t; };
/** カードに乗らなかった狙い (枠が足りない等)。黙って消さず文で下に出す */
const left = computed(() => (placed.value?.left ?? []).map((x) => props.aims.find((a) => sameModId(a.modId, x.modId))).filter((a): a is DailyAim => !!a));
</script>

<template>
  <div data-daily-aim-card class="daily-aim-card">
    <!-- 並びはシミュの完成形と同じ 全部プレ → 全部サフィ (row-group を渡す。渡さないとゲームの説明文の順でサフィが上に来る、オーナー 12-04「プレフィックスとサフィックス逆転してる」D-37e) -->
    <StageItemCard v-if="item" :row-group="null" :item="item" :added="[]" :removed="[]" :holding="false" :flash-key="0" :width="width ?? (phone ? 340 : 400)" compact tier-at-least :row-tags="eleTags" />
    <p v-else class="text-[14px] opacity-70">{{ tr("読み込み中", "Loading") }}</p>
    <DailyRuneLine v-if="item" :base="base" :ilvl="ilvl" :aims="aims" />
    <DailyEssNote v-if="essNote && item" :day="day" :quality="quality" :style="{ width: '100%', maxWidth: `${width ?? (phone ? 340 : 400)}px` }" />
    <ul v-if="left.length" data-daily-aim-left class="mt-2 text-[14px]">
      <li v-for="a in left" :key="a.modId">{{ tr("カードに乗らない狙い: ", "Not on the card: ") }}{{ leftText(a) }} <small>{{ tierRankLabel(a.tier) }}</small></li>
    </ul>
  </div>
</template>
