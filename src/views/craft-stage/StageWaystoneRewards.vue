<!--
  StageWaystoneRewards.vue — ウェイストーンの品の上の「ご褒美の合計」の欄 (M-16d、2026-12-26 エミュ部長、ブラック 274 の頼み)。
  オーナー 12-25「MODによってなんかウェイストーンやレアリティが上がる仕組みがいまいちなんだよね」= MOD を足すほど上がるのが目で分かるように。
  - 5 行 = エンジンの waystoneRewardsOf (付いている MOD のご褒美の足し算、E-18h)。行ごとに「何本の MOD から」と、直前の手で増えた / 減った分
  - 本数 = 今の MOD の数 / 品のレア度 (ノーマル / マジック / レア) で決まる上限 (エンジンの limitOf)。ご褒美を増やす = 本数を増やす
  - 「品のレア度」と「アイテムレアリティ (%)」を取り違えない言い方にする (頼みの紙 2)
  中身は数えない (エンジンの関数を呼ぶだけ、G-06)。
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { craftStage } from "../../state/craft-stage";
import { allMods, limitOf, waystoneRewardOf, waystoneRewardsOf, WAYSTONE_REWARDS, WAYSTONE_REWARD_WORDS, type StageItem, type WaystoneReward } from "../../services/craft-stage/engine";
import DataNote from "../../components/ui/DataNote.vue";

const props = defineProps<{ item: StageItem }>();
const RARITY = { normal: ["ノーマル", "Normal"], magic: ["マジック", "Magic"], rare: ["レア", "Rare"], unique: ["ユニーク", "Unique"] } as const;

const now = computed(() => waystoneRewardsOf(props.item));
/** 直前の手で変わった分 (今の品がその手の後の品の時だけ。戻した・選び直した時は出さない) */
const delta = computed((): Partial<Record<WaystoneReward, number>> => {
  const last = craftStage.log.value[craftStage.log.value.length - 1];
  if (!last || last.after !== props.item) return {};
  const a = waystoneRewardsOf(last.after);
  const b = waystoneRewardsOf(last.before);
  if (!a || !b) return {};
  return Object.fromEntries(WAYSTONE_REWARDS.map((k) => [k, a[k] - b[k]]).filter(([, d]) => d !== 0));
});
/** ご褒美ごとに、それをくれる MOD の数 */
const from = computed(() => {
  const out = Object.fromEntries(WAYSTONE_REWARDS.map((k) => [k, 0])) as Record<WaystoneReward, number>;
  for (const m of allMods(props.item)) {
    if (m.unrevealed) continue;
    const r = waystoneRewardOf(m.modId);
    for (const k of WAYSTONE_REWARDS) if ((r[k] ?? 0) > 0) out[k]++;
  }
  return out;
});
const count = computed(() => allMods(props.item).length);
const cap = computed(() => limitOf(props.item, "prefix") + limitOf(props.item, "suffix"));
const rarityWord = computed(() => { const r = RARITY[props.item.rarity] ?? RARITY.normal; return tr(r[0], r[1]); });
const NOTE = (): string[] => [
  tr("MOD 1 本 = 難しさ (幅あり) + ご褒美 (固定の値)。ご褒美はティアで変わらない", "Each mod = a difficulty (rolled range) + a fixed reward. Rewards don't change with tier"),
  tr("合計は付いている MOD の足し算 (Craft of Exile と同じ。ゲームの合算の式は公表なし = 仮)", "The total is the sum over the mods (same as Craft of Exile; the game's formula isn't published = provisional)"),
  tr("未発現の MOD (冒涜) は中身が決まるまで数えない", "Unrevealed (desecrated) mods count once revealed"),
];
</script>

<template>
  <section v-if="now" data-waystone-rewards class="w-full max-w-[480px] rounded border border-amber-200/20 bg-black/40 px-3 py-2 text-[12px]">
    <p class="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <b class="text-amber-100">{{ tr("ご褒美の合計", "Reward totals") }}</b>
      <span class="text-white/60">{{ tr(`MOD ${count} / ${cap} 本 (品のレア度: ${rarityWord})`, `${count} / ${cap} mods (item rarity tier: ${rarityWord})`) }}</span>
      <DataNote small :text="tr('足し算 (仮)', 'Summed (provisional)')" :hint="NOTE()" tip="right" />
    </p>
    <ul class="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-3">
      <li v-for="k in WAYSTONE_REWARDS" :key="k" :data-waystone-reward="k" class="contents">
        <span :class="now[k] ? 'text-white/85' : 'text-white/40'">{{ tr(WAYSTONE_REWARD_WORDS[k].ja, WAYSTONE_REWARD_WORDS[k].en) }}<span v-if="from[k]" class="ml-1 text-[10px] text-white/45">{{ tr(`(MOD ${from[k]} 本から)`, `(from ${from[k]} mod${from[k] > 1 ? "s" : ""})`) }}</span></span>
        <span class="text-right tabular-nums" :class="now[k] ? 'text-rarity-magic' : 'text-white/40'">+{{ now[k] }}%</span>
        <span class="min-w-[3.5em] text-right text-[11px] tabular-nums" :class="(delta[k] ?? 0) > 0 ? 'text-emerald-300' : 'text-rose-300'">{{ delta[k] ? `${delta[k]! > 0 ? "▲" : "▼"}${Math.abs(delta[k]!)}` : "" }}</span>
      </li>
    </ul>
    <p class="mt-1 text-[11px] leading-snug text-white/55">{{ count ? tr(`MOD を足すほど上がり、消すと下がる。本数の上限は品のレア度で決まる${item.rarity === "magic" ? " (レアにすると増やせる)" : ""}。`, `Adding mods raises these; removing lowers them. The mod cap comes from the item's rarity${item.rarity === "magic" ? " (Rare holds more)" : ""}.`) : tr("ノーマルは MOD 0 本 = ご褒美 0。変成・錬金で MOD を付けると、MOD ごとのご褒美がここに足される。", "A Normal waystone has no mods = no rewards. Each mod you add brings its own reward, summed here.") }}</p>
  </section>
</template>
