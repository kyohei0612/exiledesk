<!--
  EntryTable.vue — 売れた品の一覧 (日付ごとにまとめて、その日の合計つき)
  2026-09-19 に TradeHistory.vue から切り出した。
  12-27: 公式トレードの履歴と同じ並び (A-24)。1 行 = 絵と名前 → すぐ右に「3x カオスオーブ」→ 右の端に時刻。
  幅は 680px までで左寄せ (時間・名前・売値を 1 枚に小さく撮れるように)。数は 2 個以上の時だけ名前の後ろに「×20」。
  行ごとの換算は出さない。日付の横の合計は換算のまま。
-->
<script setup lang="ts">
import { computed } from "vue";
import { displayCurrency } from "../../state/display-currency";
import { currencyFullName } from "../../services/trade-history/currency-name";
import { jaTypeName, jaUniqueName } from "../../services/trade2/localize";
import { rareNameJa } from "../../services/pob-check/item-text";
import { toExalted } from "../../services/trade2/pricing";
import { marketStore } from "../../state/market-store";
import { dayKey, dayLabel, fmtAmount, fmtHM, rarityClass, startOfDay } from "./format";
import type { TradeEntry } from "../../services/trade-history";

const props = defineProps<{ entries: TradeEntry[]; visible: TradeEntry[]; game: string }>();
const entries = computed(() => props.entries);
const game = computed(() => props.game);
const money = (n: number | null | undefined): string => displayCurrency.money(n);
/** 売値は公式トレードの履歴と同じ「3x」+ 少し落とした色の「カオスオーブ」(名前はジンのデータの正式名、A-24) */
const priceAmount = (e: TradeEntry): string => (e.amount != null ? `${fmtAmount(e.amount)}x` : "—");
const priceCur = (e: TradeEntry): string => (e.amount != null ? currencyFullName(e.currency) : "");
/**
 * クライアントと同じ日本語名 (ユニーク名とベース名を別々に引く)。
 * レアの名前は rare-names-ja.json の前と後ろをつなぐ (「激変する握り」、A-24)。片方でも辞書に無ければ英語のまま (半分だけの訳は出さない)
 */
const jaName = (e: TradeEntry): string => (!e.name ? "" : e.rarity === "Rare" ? (rareNameJa(e.name) ?? e.name) : jaUniqueName(e.name));
const jaType = (e: TradeEntry): string => (e.typeLine ? jaTypeName(e.typeLine) : "");
/** PoE2 の通貨だけ高貴に換算できる (換算レートは PoE2 の相場) */
function exaltedOf(e: TradeEntry): number | null {
  if (game.value !== "poe2" || e.amount == null || !e.currency) return null;
  return toExalted(e.amount, e.currency, marketStore.rates.value);
}
const valueOf = (e: TradeEntry): number => exaltedOf(e) ?? 0;

/** 一覧は日付ごとにまとめる (新しい日が上) */
const dayGroups = computed(() => {
  const map = new Map<string, { start: number; list: TradeEntry[]; total: number }>();
  for (const e of props.visible) {
    const k = dayKey(e.time);
    const g = map.get(k) ?? { start: startOfDay(e.time), list: [], total: 0 };
    g.list.push(e);
    g.total += valueOf(e);
    map.set(k, g);
  }
  const out = [...map.values()].sort((a, b) => b.start - a.start);
  for (const g of out) g.list.sort((a, b) => b.time - a.time);
  return out;
});
</script>

<template>
    <!-- 外の枠 (TradeHistory の g-panel) の中なので、ここは枠を付けずに上の線だけ (2026-10-10 UI 見直し)。
         並びは公式トレードの履歴に合わせる (A-24、12-27): 幅 680px まで・左寄せ、名前のすぐ右に売値、右の端に時刻 -->
    <div class="border-t border-[var(--exile-color-border-subtle)] pt-1 text-[12px]">
      <p v-if="entries.length === 0" class="py-4 text-[var(--exile-color-text-tertiary)]">
        まだ履歴がありません。ログインして「履歴を取得」を押すと、公式サイトのマーチャント履歴がここに入ります。
      </p>
      <p v-else-if="visible.length === 0" class="py-4 text-center text-[var(--exile-color-text-tertiary)]">この期間に売れた物はありません</p>
      <div v-else class="max-w-[680px]" data-trade-list>
        <section v-for="g in dayGroups" :key="g.start">
          <!-- 日付の見出し (その日の合計つき) -->
          <div class="flex items-baseline gap-3 border-t border-[var(--exile-color-border-brass)] pt-3 pb-1">
            <span class="text-[13px] font-bold text-amber-100">{{ dayLabel(g.start) }}</span>
            <span v-if="game === 'poe2'" class="tabular-nums text-emerald-300">{{ money(g.total) }}</span>
            <span class="text-[11px] text-[var(--exile-color-text-tertiary)] tabular-nums">{{ g.list.length }} 件</span>
          </div>
          <div v-for="e in g.list" :key="e.key" class="flex items-center gap-2 py-1 border-t border-[var(--exile-color-border-subtle)] min-w-0">
            <img v-if="e.icon" :src="e.icon" alt="" class="w-6 h-6 object-contain shrink-0" loading="lazy" />
            <span class="min-w-0 truncate" :class="rarityClass(e.rarity)" :title="`${e.name} ${e.typeLine}`.trim()">
              <span v-if="e.name" class="mr-1.5">{{ jaName(e) }}</span><span :class="e.name ? 'text-[var(--exile-color-text-secondary)]' : ''">{{ jaType(e) }}</span>
              <span v-if="e.ilvl" class="text-[10px] text-[var(--exile-color-text-tertiary)]"> ilvl {{ e.ilvl }}</span>
            </span>
            <span v-if="(e.stack ?? 0) >= 2" class="shrink-0 tabular-nums text-[var(--exile-color-text-secondary)]">×{{ e.stack }}</span>
            <span class="shrink-0 ml-2 whitespace-nowrap tabular-nums">{{ priceAmount(e) }}<span v-if="priceCur(e)" class="ml-1 text-[var(--exile-color-text-secondary)]">{{ priceCur(e) }}</span></span>
            <span class="shrink-0 ml-auto pl-3 tabular-nums whitespace-nowrap text-[var(--exile-color-text-tertiary)]">{{ fmtHM(e.time) }}</span>
          </div>
        </section>
      </div>
    </div>
</template>
