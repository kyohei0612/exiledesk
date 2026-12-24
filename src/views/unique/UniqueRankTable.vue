<!--
  UniqueRankTable.vue — タブ「ユニーク」の表 (app.md A-19b)。1 品 = 1 行。
  列: # / ☆ と絵と名前 (下にベース、名前にカーソルでカード) / 値段 (表示通貨、カレンシーの表と同じ選び) / 出品数 / 過去 7 日 / 取引所 ↗ (検索を開くだけ、Y-42b)
  行を押すと右の欄に値段の推移 (A-17b の部品)。☆ / ★ はカレンシーの ★ (A-17c、RankingTable.vue の .cur-star) と同じ形と言葉
-->
<script setup lang="ts">
import { computed } from "vue";
import { fmt } from "../currency/format";
import { tr } from "../../i18n/lang";
import { currencyJa, rankingCurrency } from "../../state/display-currency";
import Sparkline from "../../components/currency/Sparkline.vue";
import { isUniqueFav, toggleUniqueFav } from "./unique-fav";
import type { UniqueShown } from "./unique-table";

const props = defineProps<{ rows: UniqueShown[]; divineIcon: string; chaosIcon: string; exaltedIcon: string; openId?: string | null; /** 右の欄 (推移) を開いている間は 出品・7 日・トレードの列を出さない (欄に同じ物がある) */ compact?: boolean }>();
const emit = defineEmits<{ hover: [r: UniqueShown, ev: MouseEvent]; leave: []; select: [r: UniqueShown]; trade: [r: UniqueShown]; favFull: [] }>();

type Cur = "divine" | "chaos" | "exalted";
/** 表示通貨の値段 (カレンシーの表 RankingTable.vue の unitOf と同じ段: 最安値は 神 → 1 未満はカオス → 高貴) */
function unitOf(r: UniqueShown): { value: number; cur: Cur } {
  const by: Record<Cur, number> = { divine: r.divinePrice, chaos: r.chaosPrice, exalted: r.exaltedPrice };
  const ch = rankingCurrency.choice.value;
  if (ch !== "cheapest") return { value: by[ch], cur: ch };
  for (const c of ["divine", "chaos"] as const) if (by[c] >= 1) return { value: by[c], cur: c };
  return { value: by.exalted, cur: "exalted" };
}
const cells = computed(() => new Map(props.rows.map((r) => [r.id, unitOf(r)])));
const iconOf = (c: Cur): string => (c === "divine" ? props.divineIcon : c === "chaos" ? props.chaosIcon : props.exaltedIcon);
function onStar(r: UniqueShown) {
  if (toggleUniqueFav(r.id) === "full") emit("favFull");
}
</script>

<template>
  <div class="g-plain overflow-hidden">
    <table class="w-full text-base">
      <thead class="bg-[var(--exile-color-bg-surface)] text-xs uppercase tracking-wider text-[var(--exile-color-text-secondary)]">
        <tr>
          <th class="text-left px-3 py-3 whitespace-nowrap max-sm:hidden">#</th>
          <th class="text-left px-3 py-3 whitespace-nowrap max-sm:px-2">{{ tr("アイテム", "Item") }}</th>
          <th class="text-right px-3 py-3 whitespace-nowrap max-sm:px-1">{{ tr("値段", "Price") }}</th>
          <th v-if="!compact" class="text-right px-3 py-3 whitespace-nowrap max-[1400px]:hidden" :title="tr('poe.ninja が数えた出品の数', 'Listings counted by poe.ninja')">{{ tr("出品", "Listed") }}</th>
          <th v-if="!compact" class="text-right px-3 py-3 whitespace-nowrap max-sm:hidden">{{ tr("過去7日間", "Last 7 days") }}</th>
          <th v-if="!compact" class="px-2 py-3 max-md:hidden" />
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(r, i) in rows"
          :key="r.id"
          class="hover:bg-[var(--exile-color-bg-elevated)] transition cursor-pointer"
          :class="[i % 2 ? 'bg-white/[0.025]' : '', openId === r.id ? '!bg-[var(--exile-color-bg-elevated)]' : '']"
          data-ui="unique-row"
          @click="emit('select', r)"
        >
          <td class="px-3 py-2 text-[var(--exile-color-text-secondary)] tabular-nums whitespace-nowrap max-sm:hidden">{{ i + 1 }}</td>
          <td class="px-3 py-2 max-sm:px-2">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="cur-star"
                :class="{ on: isUniqueFav(r.id) }"
                :aria-pressed="isUniqueFav(r.id)"
                :title="isUniqueFav(r.id) ? tr('お気に入りから外す', 'Unfavorite') : tr('お気に入り', 'Favorite')"
                data-ui="unique-fav"
                @click.stop="onStar(r)"
              >{{ isUniqueFav(r.id) ? "★" : "☆" }}</button>
              <img v-if="r.icon" :src="r.icon" :alt="r.name" class="w-8 h-8 object-contain shrink-0" loading="lazy" referrerpolicy="no-referrer" />
              <div class="min-w-0">
                <span class="g-hover-name text-[var(--color-rarity-unique)]" @mouseenter="(ev) => emit('hover', r, ev)" @mouseleave="emit('leave')">{{ r.nameShown }}</span>
                <span v-if="r.corrupted" class="ml-1.5 text-[11px] text-red-400">{{ tr("コラプト", "Corrupted") }}</span>
                <p class="text-[11px] text-[var(--exile-color-text-tertiary)] truncate max-sm:whitespace-normal">{{ r.baseShown }}</p>
              </div>
            </div>
          </td>
          <td class="px-2 py-2 text-right max-sm:px-1">
            <div class="flex items-center justify-end gap-1 text-sm tabular-nums whitespace-nowrap">
              <span class="text-[var(--exile-color-accent-focus)]">{{ fmt(cells.get(r.id)!.value) }}</span>
              <img v-if="iconOf(cells.get(r.id)!.cur)" :src="iconOf(cells.get(r.id)!.cur)" :alt="currencyJa(cells.get(r.id)!.cur)" class="w-5 h-5 object-contain" loading="lazy" />
              <span v-else class="text-xs text-[var(--exile-color-text-secondary)]">{{ currencyJa(cells.get(r.id)!.cur) }}</span>
            </div>
          </td>
          <td v-if="!compact" class="px-2 py-2 text-right text-xs tabular-nums max-[1400px]:hidden text-[var(--exile-color-text-secondary)]">{{ r.listings }}</td>
          <td v-if="!compact" class="px-2 py-2 max-sm:hidden">
            <Sparkline v-if="r.spark.length >= 2" :trend="{ spark: r.spark, changePct: r.change }" class="gap-2" />
            <div v-else class="text-right text-xs text-[var(--exile-color-text-tertiary)] pr-1">—</div>
          </td>
          <td v-if="!compact" class="px-2 py-2 text-right whitespace-nowrap max-md:hidden">
            <button type="button" class="g-plain text-[12px] text-[var(--exile-color-text-secondary)] underline-offset-2 hover:text-[var(--exile-color-accent-focus)] hover:underline" :title="tr('取引所で名前とベースの即時購入を探す画面を開きます (取得はしません)', 'Open the trade site search for this name and base (instant buyout)')" data-ui="unique-trade" @click.stop="emit('trade', r)">{{ tr("トレード ↗", "Trade ↗") }}</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* ★ お気に入り (A-17c と同じ形。☆ は薄い字、★ は差し色) */
.cur-star { flex-shrink: 0; width: 20px; color: var(--exile-color-text-tertiary); font-size: 18px; line-height: 1; transition: color 0.15s; }
.cur-star.on { color: var(--exile-color-accent-focus); }
.cur-star:hover { color: var(--exile-color-text-primary); }
.cur-star.on:hover { color: var(--exile-color-accent-focus); filter: brightness(1.25); }
</style>
